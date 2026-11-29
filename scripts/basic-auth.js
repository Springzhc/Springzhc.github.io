// hexo-admin-panel 前置认证（Basic Auth）。
// 原因：管理后台暴露在局域网，panel 自带的登录只保护 /admin/api/* 的数据接口，
// 而 /admin/ 的前端页面与静态资源无任何保护，这里统一加一层 HTTP Basic Auth。
//
// 关键：/admin/api/* 必须放行 —— panel 的 API 用 "Authorization: Bearer <jwt>" 鉴权，
// 与 Basic Auth 抢同一个请求头，若不放行会互相打架导致 API 永远 Unauthorized。
//
// 覆盖范围：hexo-admin-panel 挂在 /admin/，历史遗留的 hexo-admin 也可能在 /panel/。
// 凭据来自环境变量 ADMIN_USER / ADMIN_PASSWORD，不写入仓库。
console.log("[basic-auth] loaded, user=" + (process.env.ADMIN_USER || "(unset)"));

hexo.extend.filter.register("server_middleware", function (app) {
  var user = process.env.ADMIN_USER || "";
  var pass = process.env.ADMIN_PASSWORD || "";

  app.use(function (req, res, next) {
    var url = req.url || "";
    if (url.indexOf("/admin") !== 0 && url.indexOf("/panel") !== 0) return next();
    // panel 自己的 API 用 Bearer token 鉴权，不能被 Basic Auth 拦截
    if (url.indexOf("/admin/api") === 0 || url.indexOf("/panel/api") === 0) return next();
    if (!user && !pass) return next(); // 未配置则不拦截

    var header = req.headers["authorization"] || "";
    var ok = false;
    if (header.indexOf("Basic ") === 0) {
      try {
        var decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
        var idx = decoded.indexOf(":");
        var u = decoded.slice(0, idx);
        var p = decoded.slice(idx + 1);
        ok = (u === user) && (p === pass);
      } catch (e) { ok = false; }
    }
    if (ok) return next();

    res.setHeader("WWW-Authenticate", 'Basic realm="Hexo Admin"');
    res.writeHead(401, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Unauthorized");
  });
}, 0);
