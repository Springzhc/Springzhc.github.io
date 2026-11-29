// 首页摘要按字数截断（默认 200 字，可在 _config.yml 用 excerpt_length 调整）
//
// 背景（踩过的坑）：
//   · hexo 8 的 excerpt 逻辑（dist/plugins/filter/after_post_render/excerpt.js）
//     只在文章正文里有 <!-- more --> 时才生成 excerpt，否则 excerpt 为空，
//     next 8.29 的首页就会直接渲染全文（next/_macro/post.njk 的 post.excerpt 分支落空）。
//   · hexo-excerpt 插件是按 **DOM 层级**（excerpt.depth，默认 10）截断，不是按字数，
//     表格类文章（资源分享之类）会把整张表塞进摘要，仍然很长。
//   · next 8.29 已移除 auto_excerpt 选项，旧 next.yml 里的 auto_excerpt.length 不再生效。
//
// 做法：在 template_locals 阶段按“纯文本字数”截断 HTML，写回 post.excerpt。
//   · template_locals 在**每个页面渲染前**都会执行（首页列表也走这里）；
//     after_post_render 只在渲染文章页时触发，首页根本不经过它（踩过）。
//   · hexo-excerpt 的 generator 见到 post.excerpt 非空就会跳过，不会覆盖这里的结果。
//   · 内置 excerpt filter 见到 excerpt 已定义也只会把正文放进 post.more（“阅读全文”锚点照常可用）。
//   · 文章页渲染的是 post.content，不受影响，仍然是全文。
'use strict';

var MORE_RE = /<!--\s*more\s*-->/i;
var VOID_TAG_RE = /^<(br|hr|img|meta|link|input|source|area|base|col|embed|param|track|wbr)\b[^>]*>/i;

// 按纯文本字数截断 HTML，并保证标签闭合
function truncateHtml(html, limit) {
  var out = '';
  var textLen = 0;
  var stack = [];
  var i = 0;

  while (i < html.length && textLen < limit) {
    var lt = html.indexOf('<', i);
    if (lt === -1) {
      var rest = html.slice(i);
      var room = limit - textLen;
      out += rest.slice(0, room);
      textLen += Math.min(room, rest.length);
      break;
    }

    var text = html.slice(i, lt);
    var room2 = limit - textLen;
    if (text.length >= room2) {
      out += text.slice(0, room2);
      textLen = limit;
      break;
    }
    out += text;
    textLen += text.length;

    var gt = html.indexOf('>', lt);
    if (gt === -1) break;
    var tag = html.slice(lt, gt + 1);
    out += tag;

    var m = tag.match(/^<\s*(\/?)\s*([a-z0-9]+)/i);
    if (m) {
      if (m[1]) {
        for (var k = stack.length - 1; k >= 0; k--) {
          if (stack[k] === m[2].toLowerCase()) { stack.length = k; break; }
        }
      } else if (!VOID_TAG_RE.test(tag) && !/\/>$/.test(tag)) {
        stack.push(m[2].toLowerCase());
      }
    }
    i = gt + 1;
  }

  while (stack.length) out += '</' + stack.pop() + '>';
  return out.trim();
}

function applyExcerpt(post) {
  if (!post || post.layout !== 'post') return false;
  if (!post.content) return false;
  if (MORE_RE.test(post.content)) return false;   // 尊重作者手写的 <!-- more -->

  var limit = parseInt(hexo.config.excerpt_length, 10);
  if (!limit || limit <= 0) limit = 200;

  // 注意：这里必须**覆盖**已有 excerpt —— hexo-excerpt 的 generator 会按 DOM 层级
  // (excerpt.depth) 先填好一坨（表格类文章整张表都进去），不覆盖等于没生效。
  var html = truncateHtml(String(post.content), limit);
  if (!html) return false;
  post.excerpt = html;
  return true;
}

hexo.extend.filter.register('template_locals', function (data) {
  var locals = data && data.locals;
  if (!locals) return;
  var count = 0;
  if (locals.posts && locals.posts.length) {
    locals.posts.forEach(function (post) { if (applyExcerpt(post)) count++; });
  }
  if (locals.post) applyExcerpt(locals.post);
  if (count) console.log('[excerpt-length] 首页摘要已按 ' + (parseInt(hexo.config.excerpt_length, 10) || 200) + ' 字截断: ' + count + ' 篇');
}, 10);
