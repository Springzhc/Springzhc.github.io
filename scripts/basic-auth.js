// hexo-admin 前置认证（Basic Auth）。
// 原因：hexo-admin 自带的 connect + express-session 登录在 node16/connect2 组合下 session 不落盘，
// 导致登录后 API 仍被 302。改用标准 Basic Auth，浏览器自动携带凭据。
// 凭据来自环境变量 ADMIN_USER / ADMIN_PASSWORD，不写入仓库。
console.log("[basic-auth] loaded, user=" + (process.env.ADMIN_USER || "(unset)"));

hexo.extend.filter.register("server_middleware", function (app) {
  var user = process.env.ADMIN_USER || "";
  var pass = process.env.ADMIN_PASSWORD || "";

  app.use(function (req, res, next) {
    if (req.url.indexOf("/admin") !== 0) return next();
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
}, 1);
