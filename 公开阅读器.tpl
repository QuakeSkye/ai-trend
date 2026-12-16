<!doctype html>
<html lang="zh-CN" translate="no">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="google" content="notranslate">
<title>AI 前沿观察 · 技术精读</title>
<style>
*{box-sizing:border-box}
:root{--bg:#f5f5f7;--ink:#1d1d1f;--muted:#626268;--pri:#06c;--line:#dddde1;--bad:#b42318;--code-bg:#191a20;--code-ink:#fafafa;scroll-padding-top:var(--nav-height,68px)}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
main{max-width:1152px;padding:0 40px 80px;margin:auto;container-type:inline-size}
button,input,select{font:inherit;color:inherit;border:none;cursor:pointer;min-width:0;background:none;padding:0}
button,a,summary{transition:color .2s;cursor:pointer}
button:hover,a:hover,summary:hover,button.active,a{color:var(--pri)}
a{text-decoration:none}
:focus-visible{outline:2px solid var(--pri);outline-offset:3px}
.main-nav,.brand,#routes,.panel,.subtabs,.filter-bar,.actions,.reader-bar,.reader-meta,.reader-tabs,.byline{display:flex;align-items:center}
.main-nav{position:sticky;top:0;z-index:20;background:#f5f5f7eb;backdrop-filter:blur(20px);border-bottom:1px solid var(--line);min-height:72px;justify-content:space-between}
.brand{font-size:23px;letter-spacing:-.04em;gap:9px;margin:0}
.brand svg{width:30px;height:30px}
#routes{gap:3px;padding:4px;background:#e7e7eb;border-radius:24px;font-size:14px;font-weight:550}
#routes button{padding:0 18px;height:36px;white-space:nowrap;border-radius:20px;color:#505056}
#routes button.active{background:#202126;color:white;box-shadow:0 2px 5px #15152526}
#routes button:not(.active):hover{background:#ffffffad;color:var(--ink)}
#routes button,.subtabs button,.actions :is(button,a),.reader-bar button{transition:color .17s,background-color .17s,box-shadow .17s,transform .17s;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
:is(#routes,.subtabs,.actions,.reader-bar) :is(button,a):active{transform:scale(.95)}
#backTop{position:fixed;right:0;top:calc(100dvh - 74px);height:42px;width:42px;border-radius:50%;background:#252528;color:white;font-size:20px}
.panel{gap:20px;flex-wrap:wrap;justify-content:space-between;padding:24px 0;font-size:14px;color:var(--muted)}
.subtabs{gap:4px}
.subtabs button{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:12px;font-size:14px;font-weight:520;white-space:nowrap}
.subtabs button:hover{background:#eaeaf0;color:var(--ink)}
.subtabs .active{background:white;color:var(--pri);font-weight:650;box-shadow:0 1px 4px #11112412,0 0 0 1px #12122408}
.subtabs span{font-size:12px;min-width:21px;padding:0 5px;color:#5f6067;background:#e8e8ec;border-radius:12px;font-variant-numeric:tabular-nums}
.subtabs .active span{background:#e6f0ff;color:#0057bb}
.filter-bar{flex:1;justify-content:flex-end;gap:12px}
.filter-bar input,.filter-bar select{font-size:14px;border-radius:10px;background:#e9e9ed;padding:7px 12px;max-width:162px}
.filter-bar input{cursor:text;max-width:198px}
.filter-bar select{width:104px}
#newsCount{white-space:nowrap}
.card{display:grid;grid-template-columns:22% 1fr;gap:28px;padding:34px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}
.card:has([aria-expanded=true]) h2{color:var(--pri)}
.card h2,.card p{margin:0}
.card h2{font-size:25px;letter-spacing:-.025em;line-height:1.38;text-wrap:pretty}
.card h2 button{text-align:left;font-weight:inherit;letter-spacing:inherit}
.card p{color:#525258;line-height:1.8;margin:12px 0}
.byline{flex-direction:column;align-items:flex-start;color:var(--muted);font-size:14px;gap:4px;padding-top:3px}
.byline b{color:#21558a;background:#e6eef9;border-radius:7px;padding:3px 9px;margin-bottom:3px;font-size:13px;font-weight:600}
.actions{margin-top:18px;gap:8px;flex-wrap:wrap;font-size:14px;color:#53555d}
.actions :is(button,a),#readerTop{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:36px;border-radius:20px;padding:5px 12px;white-space:nowrap;background:#e9e9ee;color:#454850;font-weight:520}
.actions :is(button,a):hover,#readerTop:hover{background:#dddfe6;color:var(--ink)}
.actions .open-reading{color:#005bb8;background:#e2edfc;font-weight:600}
.actions .open-reading:hover{color:#004998;background:#d1e5ff}
.actions .open-reading:first-child,.actions .open-reading[aria-expanded=true]{color:white;background:#0069cf;box-shadow:0 2px 5px #0066cc16}
.actions .open-reading:first-child:hover{background:#0075e5}
.actions :is(.save,.remove){width:36px;padding:0}
.actions .save{margin-left:auto}
.actions .save[aria-pressed=true]{color:var(--pri);background:#dfecff}
.actions .remove:hover{color:var(--bad);background:#fce7e5}
.action-glyph{width:17px;height:17px;flex:none}
.card.lead{background:white;grid-template-columns:1.08fr 1fr;gap:0;padding:0;overflow:hidden;border:none;border-radius:26px;margin-bottom:16px}
.lead .copy{padding:clamp(26px,4cqw,50px)}
.lead .byline{flex-direction:row;flex-wrap:wrap;gap:6px 14px;margin-bottom:18px;font-size:13px}
.lead h2 button{text-wrap:balance}
.lead h2{font-size:clamp(28px,3.35cqw,40px);line-height:1.26;letter-spacing:-.04em}
.lead p{margin:18px 0;line-height:1.7}
.lead .actions{margin-top:24px;gap:6px}
@container(min-width:851px) and (max-width:1000px){.lead .actions .open-reading svg{display:none}.lead .actions a{width:36px;padding:0;gap:0;font-size:0}}
.art{overflow:hidden;position:relative;background:#c3d7f5}
.art svg{position:absolute;inset:0;height:100%;width:100%;transition:transform .65s cubic-bezier(.2,.7,.4,1)}
.art:hover svg{transform:scale(1.035)}
footer{font-size:13px;color:var(--muted);margin-top:28px;display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start}
footer #sourceMenu{flex:1}
#sources{display:flex;gap:6px 15px;flex-wrap:wrap;padding:14px 0}
#exportMD{color:var(--pri)}
.empty{padding:80px 12px;text-align:center}
.empty button{color:var(--pri)}
@container(max-width:850px){
.panel{gap:12px;padding:15px 0}
.filter-bar{flex-basis:100%;justify-content:start;gap:8px}
.filter-bar input{flex:1;max-width:none}
.card.lead{grid-template-columns:1fr}
.art{order:-1;height:clamp(175px,42cqw,295px)}
.lead .copy{padding:26px}
}
@container(max-width:600px){
.main-nav{min-height:60px}
.brand{font-size:18px;gap:6px}
.brand svg{width:24px}
#routes{gap:0;padding:3px;font-size:13px}
#routes button{height:32px;padding:0 9px}
.subtabs{font-size:13px}
.filter-bar select,.filter-bar input{padding:7px;font-size:13px;width:86px}
#newsCount{display:none}
.card{grid-template-columns:1fr;gap:10px;padding:25px 2px}
.card.lead{border-radius:19px;gap:0;margin:0}
.lead .copy{padding:20px}
.card h2{font-size:21px}
.lead h2{font-size:25px;line-height:1.32}
.card p{font-size:15px}
.byline{flex-direction:row;flex-wrap:wrap;font-size:12px;gap:4px 10px}
.lead .byline{margin-bottom:10px}
.actions{gap:6px;font-size:13px}
.actions :is(.open-reading,a){padding:5px 10px}
.actions .open-reading:first-child{padding:5px 14px}
.actions .open-reading svg{display:none}
.byline b{font-size:12px;margin:0}
}
@container(max-width:430px){
.main-nav{gap:6px}
.brand{font-size:16px;white-space:nowrap}
.brand svg{width:21px}
.subtabs{justify-content:space-between;width:100%;gap:0}
.subtabs button{padding:7px 9px;gap:5px}
.actions a{width:36px;font-size:0;padding:0;gap:0}
}
@container(max-width:350px){
.brand{font-size:15px}
.brand svg{display:none}
#routes button{padding:0 7px}
.lead .copy{padding:17px 14px}
.actions{gap:4px}
.actions :is(.open-reading:first-child,.open-reading){padding:5px 8px}
.subtabs button{padding:6px;gap:4px}
.subtabs button svg{display:none}
}
@media(max-width:760px){main{padding:0 17px 42px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
#reader{position:fixed;inset:0 0 0 auto;width:56%;height:100%;max-width:none;max-height:none;margin:0;border:0;border-left:1px solid var(--line);padding:0;color:var(--ink);overflow:hidden;z-index:30}
#reader[open]{display:flex;flex-direction:column}
.reader-bar{gap:10px;padding:12px 5%;border-bottom:1px solid var(--line);font-size:14px}
.reader-tabs{margin-right:auto;border-radius:24px;background:#eeeef1;padding:3px}
.reader-tabs button{padding:4px 18px;border-radius:24px}
.reader-tabs button.active{background:white;box-shadow:0 1px 4px #0002;color:inherit}
#readerTop{padding:0;width:36px;flex:none}
#readerClose{font-size:25px;flex:none;line-height:1;border-radius:50%;background:#eeeef1;width:34px;height:34px}
#readerScroll{overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere;flex:1;padding:0 max(6%,calc(50% - 350px)) calc(70px + env(safe-area-inset-bottom));font-size:17px;outline:none;scrollbar-gutter:stable}
#readerTitle{font-size:clamp(26px,2.45vw,40px);line-height:1.35;margin:1.3em 0 .55em;letter-spacing:-.03em}
.reader-meta{font-size:14px;flex-wrap:wrap;gap:12px;color:var(--muted);border-bottom:1px solid var(--line);padding-bottom:20px;margin-bottom:24px}
.readmore{color:#303139;letter-spacing:.012em;line-break:strict}
.readmore p{margin:1.1em 0;line-height:1.95;text-wrap:pretty}
.readmore :is(h1,h2,h3,h4){font-size:1.28em;font-weight:680;line-height:1.5;letter-spacing:-.015em;color:#18191e;margin:2em 0 .65em;position:relative;padding-left:16px;text-wrap:pretty}
.readmore :is(h1,h2,h3,h4)::before{content:"";position:absolute;left:0;top:.24em;width:5px;height:1.02em;background:linear-gradient(#2185ea,#035dc4);border-radius:6px}
.readmore :is(h1,h2,h3,h4):first-child{margin-top:1.25em}
.readmore :is(h1,h2,h3,h4)+p{margin-top:.7em}
.readmore :is(ul,ol){padding-inline-start:1.4em}
.readmore li::marker{color:#196fc5}
.readmore strong{color:#15161a;font-weight:650}
@media(max-width:550px){
.reader-bar{padding:10px 4%;gap:6px}
.reader-tabs button{padding:5px 13px}
#readerScroll{scrollbar-gutter:auto;font-size:16.5px;padding-inline:5.7%}
#readerTitle{font-size:25px;line-height:1.42;margin-top:1em;text-wrap:balance}
.reader-meta{gap:6px 10px;font-size:13px}
.readmore :is(h1,h2,h3,h4){font-size:20px;padding-left:13px}
.readmore p{line-height:1.9}
}
.readmore aside{padding:16px 20px;background:var(--bg);border-radius:14px;margin-top:28px;font-size:16px}
.readmore aside button{color:var(--pri)}
.split-reading main{width:44%;margin-left:0;padding:0 26px 60px}
body.lock-reading{position:fixed;width:100%;overflow:hidden}
body.lock-reading #reader{inset:0;width:100%;height:100%;height:100dvh;border:none;padding-top:env(safe-area-inset-top)}

.reading-data{border-collapse:collapse;width:100%;table-layout:fixed;background:white;font-size:14px;line-height:1.65}
.reading-data th,.reading-data td{padding:9px;border:1px solid #dae4f7;text-align:left;vertical-align:top;overflow-wrap:anywhere}
.reading-data th{background:#e3edff;color:#17396e}
.reading-data :is(td,th):first-child{width:22%;font-weight:650}
.reading-data :is(td,th):nth-child(2){width:26%;color:#174ab0;font-weight:650}
@media(max-width:560px){
.reading-data,.reading-data tbody,.reading-data tr,.reading-data td{display:block;width:auto!important}
.reading-data thead{display:none}
.reading-data tr{border-left:3px solid #5276ce;margin-bottom:10px}
.reading-data td{border:0;padding:4px 9px}
}

#toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#132645;color:#fff;border-radius:10px;padding:9px 18px;display:flex;align-items:center;gap:12px;box-shadow:0 6px 18px #0f244744;z-index:50;max-width:92%}
#toast button{background:transparent;color:#bcd5ff;padding:2px 6px;text-decoration:underline}
.muted{text-align:center;font-size:13px;color:var(--muted)}
[hidden]{display:none!important}


.readmore code{background:#eaf0fb;padding:2px 4px;border-radius:4px}
.readmore pre{overflow:auto;background:var(--code-bg);color:var(--code-ink);padding:14px;border-radius:10px;line-height:1.65}
.readmore pre code{background:transparent;color:inherit;padding:0;border-radius:0}
.readmore blockquote{margin:1em 0;padding-left:14px;border-left:3px solid #97b0f2}
.readmore li{line-height:1.8;margin-bottom:5px}

.article-fig{margin:18px 0;padding:12px;background:#f8fbff;border:1px solid #dbe5f5;border-radius:12px}
.article-fig .fig-zoom-btn{display:block;width:100%;padding:0;margin:0;border:none;background:transparent;cursor:zoom-in;border-radius:8px}
.article-fig .fig-zoom-btn:hover img{box-shadow:0 4px 18px #18366326}
.article-fig .fig-zoom-btn:focus-visible{outline:2px solid var(--pri);outline-offset:3px}
.article-fig img{display:block;max-width:100%;height:auto;max-height:66dvh;margin:0 auto;border-radius:8px;object-fit:contain;background:#fff;transition:box-shadow .18s ease}
.article-fig figcaption{margin-top:8px;font-size:13px;line-height:1.55;color:var(--muted);text-align:center}
.article-fig .img-fallback{display:none;text-align:center;font-size:13px;color:var(--muted);padding:10px}
.article-fig.img-err .fig-zoom-btn{display:none}
.article-fig.img-err .img-fallback{display:block}
#imgLightbox{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:none;background:transparent;color:#fff;overflow:hidden;z-index:200}
#imgLightbox[open]{display:flex;flex-direction:column}
#imgLightbox::backdrop{background:rgba(10,18,32,.88);backdrop-filter:blur(4px)}
.lb-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 16px;background:rgba(12,22,40,.92);border-bottom:1px solid rgba(255,255,255,.14);flex:none}
.lb-bar #lbCount{margin-right:auto;font-size:13px;color:#d6e3fa;font-weight:600}
.lb-bar button,.lb-bar a{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.22);border-radius:8px;padding:6px 11px;font-size:13px;line-height:1.2;text-decoration:none;cursor:pointer}
.lb-bar button:hover:not(:disabled),.lb-bar a:hover{background:rgba(255,255,255,.22)}
.lb-bar button:disabled{opacity:.38;cursor:not-allowed}
.lb-stage{flex:1;min-height:0;overflow:auto;display:flex;align-items:center;justify-content:center;padding:18px;cursor:zoom-out}
.lb-stage img{display:block;max-width:94vw;max-height:calc(100dvh - 140px);width:auto;height:auto;object-fit:contain;border-radius:8px;background:#fff;box-shadow:0 12px 42px rgba(0,0,0,.55);cursor:zoom-in;transform-origin:center center;transition:transform .14s ease}
.lb-stage img.is-zoomed{max-width:none;max-height:none;cursor:zoom-out}
.lb-cap{flex:none;padding:10px 18px calc(12px + env(safe-area-inset-bottom));background:rgba(12,22,40,.92);border-top:1px solid rgba(255,255,255,.12);font-size:13px;line-height:1.55;color:#e7eefc;text-align:center}
.lb-cap:empty{display:none}

</style>
</head>
<body>
<main>
  <nav class="main-nav" aria-label="主导航">
    <h1 class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 0 32 8 16 16 0 8ZM0 16l5-2.5L16 19l11-5.5 5 2.5-16 8ZM0 24l5-2.5L16 27l11-5.5 5 2.5-16 8Z"/></svg>AI 前沿观察</h1>
    <div id="routes"></div>
    <button id="backTop" type="button" aria-label="回到顶部" hidden>↑</button>
  </nav>
  <div id="warn" role="alert"></div>
  <div id="app"></div>
  <footer><details id="sourceMenu"></details><details class="more-options"><summary>更多</summary><button id="exportMD">导出收藏</button></details><span id="stamp"></span></footer>
</main>
<dialog id="reader" aria-labelledby="readerTitle">
  <div class="reader-bar">
    <div class="reader-tabs" aria-label="阅读模式"></div>
    <button type="button" id="readerTop" title="回到页首" aria-label="回到页首"><svg viewBox="0 0 24 24" class="action-glyph" aria-hidden="true"><path d="M5 4h14m-7 16V8m-6 6 6-6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></button>
    <button type="button" id="readerClose" aria-label="关闭阅读">×</button>
  </div>
  <div id="readerScroll" tabindex="0" role="region" aria-labelledby="readerTitle"></div>
</dialog>
<dialog id="imgLightbox" aria-label="图片放大预览">
  <div class="lb-bar">
    <span id="lbCount"></span>
    <button type="button" id="lbPrev" title="上一张 (←)">← 上一张</button>
    <button type="button" id="lbNext" title="下一张 (→)">下一张 →</button>
    <button type="button" id="lbZoomOut" title="缩小">−</button>
    <button type="button" id="lbZoomReset" title="重置为适配大小">100%</button>
    <button type="button" id="lbZoomIn" title="放大">+</button>
    <a id="lbOpenRaw" href="#" target="_blank" rel="noopener noreferrer">原图 ↗</a>
    <button type="button" id="lbClose" title="关闭预览 (Esc)">关闭 ×</button>
  </div>
  <div class="lb-stage" id="lbStage">
    <img id="lbImg" alt="" referrerpolicy="no-referrer">
  </div>
  <div class="lb-cap" id="lbCaption"></div>
</dialog>
<div id="toast" hidden role="status"></div>

<script>
const NEWS = /*NEWS*/;
const BUILD_STAMP = '/*STAMP*/';

const STATE_KEY = 'ai-news-reader-v1';
const ROUTES = ['工程实践', '前沿视野'];
const NEWS_BY_ID = new Map(NEWS.map((r) => [r.id, r]));

const q = (s) => document.querySelector(s);
function renderArticleContent(host, r, tab = 'digest') {
  if (tab === 'full') {
    if (r.fullHtml) {
      const content = make('div');
      content.innerHTML = r.fullHtml;
      host.append(content);
    } else if (r.zhFull?.trim()) {
      appendReading(host, r.zhFull);
    } else {
      appendReading(host, r.zh);
    }
    return;
  }
  const content = make('div');
  if (r.formatted) content.innerHTML = r.formatted;
  else appendReading(content, r.zh);
  host.append(content);
}
function appendReading(host, zh) {
  let table, body;
  for (const raw of zh.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (/^\|[^|]+\|[^|]+\|[^|]+\|$/.test(line)) {
      const cells = line.slice(1, -1).split('|').map((s) => s.trim());
      if (cells.every((s) => /^:?-+:?$/.test(s))) continue;
      const row = make('tr');
      for (const cell of cells) row.append(make(table ? 'td' : 'th', cell));
      if (!table) {
        table = make('table', '', 'reading-data');
        const head = make('thead');
        body = make('tbody');
        head.append(row);
        table.append(head, body);
        host.append(table);
      } else body.append(row);
      continue;
    }
    table = null;
    host.append(/^【.*】$/.test(line) ? make('h3', line.slice(1, -1)) : make('p', line));
  }
}

function make(tag, text, cls, fn) {
  const el = document.createElement(tag);
  if (text !== undefined && text !== null) el.textContent = text;
  if (cls) el.className = cls;
  if (fn) el.onclick = fn;
  return el;
}

function articleGlyph(name) {
  const shapes = {
    digest:'M12 3l2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3Z',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    save:'M5 20V5q0-2 2-2h10q2 0 2 2v15l-7-4Z',
    trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
    restore:'M4 10l6-6M4 10l6 6M4 10h10q6 0 6 6v3',
    link:'M10 5H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-5M14 3h7v7m0-7L10 14'
  };
  const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('class','action-glyph');
  icon.setAttribute('viewBox','0 0 24 24');
  icon.setAttribute('aria-hidden','true');
  icon.innerHTML = '<path d="'+shapes[name]+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
  return icon;
}
function articleIconButton(label, cls, icon, fn) {
  const btn = make('button','',cls,fn);
  btn.title = label;
  btn.setAttribute('aria-label',label);
  btn.append(articleGlyph(icon));
  return btn;
}

function getBJTDateStr(offsetDays = 0) {
  return new Date(Date.now() + 28800000 + offsetDays * 86400000)
    .toISOString()
    .slice(0, 10);
}

let storageBlocked = false;
function loadLocalState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        news: parsed.news && typeof parsed.news === 'object' ? parsed.news : {},
        changedAt: parsed.changedAt || {},
      };
    }
  } catch {
    storageBlocked = true;
    q('#warn').textContent = '浏览器限制了本地存储，本次操作只在当前页面内生效。';
  }
  return { news: {}, changedAt: {} };
}

let state = loadLocalState();
window.addEventListener('storage', event => {
  if (event.key === STATE_KEY) {
    state = loadLocalState();
    render();
  }
});
let view = 0;
let newsMode = 0; // 0=待读 1=收藏 2=回收站
let newsFilters = { cat: '', level: '', search: '' };
let toastTimer = null;

function saveState() {
  if (!storageBlocked) {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      storageBlocked = true;
    }
  }
}

function showToast(msg, undoFn) {
  const box = q('#toast');
  clearTimeout(toastTimer);
  box.replaceChildren(make('span', msg));
  if (undoFn) {
    box.append(
      make('button', '撤销', '', () => {
        box.hidden = true;
        undoFn();
      })
    );
  }
  box.hidden = false;
  toastTimer = setTimeout(() => {
    box.hidden = true;
  }, 4500);
}

function copyText(text, okMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast(okMsg || '已复制到剪贴板'))
      .catch(() => fallbackCopy(text, okMsg));
  } else {
    fallbackCopy(text, okMsg);
  }
}

function fallbackCopy(text, okMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(okMsg || '已复制到剪贴板');
  } catch {
    showToast('复制失败，请手动选中复制');
  }
  ta.remove();
}

function changeNewsState(id, nextState, undo = false) {
  if (!storageBlocked) state = loadLocalState();
  const old = state.news[id] || 0;
  state.changedAt[id] = Math.max(Date.now(), (Number(state.changedAt[id]) || 0) + 1);
  if (nextState === 0) delete state.news[id];
  else state.news[id] = nextState;
  saveState();
  render();
  if (!undo) {
    const msgs = ['已移至待读', '已收藏', '已移到回收站'];
    showToast(msgs[nextState], () => changeNewsState(id, old, true));
  }
}

function renderNewsView(app, lane) {
  const today = getBJTDateStr(0);
  const lanePool = NEWS.filter((r) => r.lane === lane);

  const headPanel = make('section', '', 'panel');

  const laneSources = [...new Set(lanePool.map((r) => r.src).filter(Boolean))];
  const scopeDet = q('#sourceMenu');
  scopeDet.replaceChildren();
  scopeDet.open = false;
  scopeDet.append(make('summary', `来源 (${laneSources.length})`));
  const srcWrap = make('div', '');
  srcWrap.id = 'sources';
  for (const s of laneSources) {
    srcWrap.append(
      make('button', s, '', () => {
        newsMode = 0;
        newsFilters = { cat: '', level: '', search: s };
        render();
        window.scrollTo(0,0);
      })
    );
  }
  scopeDet.append(srcWrap);


  const sub = make('div', '', 'subtabs');
  ['待读', '收藏', '回收站'].forEach((label, i) => {
    const cnt = lanePool.filter((r) => (state.news[r.id] || 0) === i).length;
    const tab = make('button','', i === newsMode ? 'ghost active' : 'ghost', () => {
      newsMode = i;
      render();
    });
    tab.append(articleGlyph(['book','save','trash'][i]),label,make('span',String(cnt)));
    tab.setAttribute('aria-pressed',String(i === newsMode));
    sub.append(tab);
  });
  headPanel.append(sub);

  const fbar = make('div', '', 'filter-bar');
  const cats = ['全部主题', ...new Set(lanePool.map((r) => r.cat))];
  const catSel = make('select');
  cats.forEach((c) => catSel.append(make('option', c)));
  catSel.value = newsFilters.cat || '全部主题';
  catSel.onchange = () => {
    newsFilters.cat = catSel.selectedIndex ? catSel.value : '';
    renderNewsListOnly(lane, today);
  };

  const lvSel = make('select');
  ['全部建议', '立即采用', '值得观察', '暂时跳过'].forEach((l) => lvSel.append(make('option', l)));
  lvSel.value = newsFilters.level || '全部建议';
  lvSel.onchange = () => {
    newsFilters.level = lvSel.selectedIndex ? lvSel.value : '';
    renderNewsListOnly(lane, today);
  };

  const sInp = document.createElement('input');
  sInp.type = 'search';
  sInp.placeholder = '搜索文章或来源';
  sInp.value = newsFilters.search;
  sInp.oninput = () => {
    newsFilters.search = sInp.value;
    renderNewsListOnly(lane, today);
  };

  const cntSpan = make('span', '', '');
  cntSpan.id = 'newsCount';
  cntSpan.style.fontSize = '13px';
  cntSpan.style.color = 'var(--muted)';

  catSel.setAttribute('aria-label','主题');
  lvSel.setAttribute('aria-label','建议');
  sInp.setAttribute('aria-label','搜索文章或来源');
  fbar.append(catSel, lvSel, sInp, cntSpan);
  headPanel.append(fbar);
  app.append(headPanel);

  const list = make('div', '');
  list.id = 'newsList';
  app.append(list);
  renderNewsListOnly(lane, today);
}
function renderNewsListOnly(lane, today) {
  closeReader(false);
  const list = q('#newsList');
  if (!list) return;
  const term = newsFilters.search.trim().toLowerCase();
  const rows = NEWS.filter((r) => {
    if (r.lane !== lane) return false;
    if ((state.news[r.id] || 0) !== newsMode) return false;
    if (newsFilters.cat && r.cat !== newsFilters.cat) return false;
    if (newsFilters.level && r.level !== newsFilters.level) return false;
    if (term) {
      const hay = [r.cat, r.src, r.title, r.body, r.tip, r.prompt, r.zh, r.zhFull]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  q('#newsCount').textContent = `${rows.length} 篇`;
  list.replaceChildren();

  if (!rows.length) {
    const empty = make('article', '', 'empty');
    const msg =
      newsFilters.search || newsFilters.cat || newsFilters.level
        ? '当前筛选条件下没有匹配条目。'
        : ['已读完。', '还没有收藏文章。', '回收站是空的。'][newsMode];
    empty.append(make('p', msg));
    if (newsMode !== 0 || newsFilters.search || newsFilters.cat || newsFilters.level) {
      empty.append(
        make('button', '返回待读', '', () => {
          newsMode = 0;
          newsFilters = { cat: '', level: '', search: '' };
          render();
        })
      );
    }
    list.append(empty);
    return;
  }
  for (const [i,r] of rows.entries()) {
    const lead = !i && !newsMode && !term && !newsFilters.cat && !newsFilters.level;
    const card = make('article', '', lead ? 'card lead' : 'card');
    card.id = r.id;
    const copy = make('div', '', 'copy');
    const by = make('div', '', 'byline');
    by.append(make('b', r.cat),make('span',r.src),make('time',r.date?.replace(/-/g,'.') || ''));
    (lead ? copy : card).append(by);
    const heading = make('h2');
    heading.append(readingButton(r,r.title,'精读'));
    const actions = make('div','','actions');
    actions.append(readingButton(r,'精读','精读'));
    if (r.fullHtml || r.zhFull?.trim()) actions.append(readingButton(r,r.fullHtml ? '全文' : '节选','全文','full'));
    const original = externalLink('原文',r.url);
    original.title = '打开原文';
    original.setAttribute('aria-label','打开原文');
    original.append(articleGlyph('link'));
    actions.append(original);
    const save = articleIconButton(newsMode === 1 ? '取消收藏' : '收藏','save','save',()=>changeNewsState(r.id,newsMode === 1 ? 0 : 1));
    save.setAttribute('aria-pressed',String(newsMode === 1));
    actions.append(save);
    actions.append(articleIconButton(newsMode === 2 ? '恢复' : '移除','remove',newsMode === 2 ? 'restore' : 'trash',()=>changeNewsState(r.id,newsMode === 2 ? 0 : 2)));
    copy.append(heading,make('p',r.body),actions);
    card.append(copy);
    if (lead) {
      const art = readingButton(r,'','精读');
      art.classList.add('art');
      art.setAttribute('aria-label',r.title);
      art.innerHTML = cover(lane);
      card.append(art);
    }
    list.append(card);
  }
}

function externalLink(label,url) {
  const link=make('a',label);
  link.href=url;
  link.target='_blank';
  link.rel='noopener noreferrer';
  return link;
}

// A stack of etched glass planes, drawn locally so the cover also works offline.
function cover(lane) {
  const warm = lane === 'horizon';
  const [sky,light,mid,deep] = warm
    ? ['#ffddbd','#fffbdb','#ff8364','#7e1649']
    : ['#bacfee','#e9fbff','#518dff','#081c74'];
  const planes = Array.from({length:14},(_,i)=>{
    const angle = (i-6)*3.8;
    const y = 379-i*20;
    return `<g transform="translate(250 ${y}) scale(1 .54) rotate(${angle+45})">
      <rect x="-153" y="-153" width="306" height="306" rx="30" fill="url(#edge)" transform="translate(6 6)" stroke="${light}" stroke-width="1"/>
      <rect x="-153" y="-153" width="306" height="306" rx="30" fill="url(#glass)" stroke="${light}" stroke-width="2" />
      <rect x="-140" y="-140" width="280" height="280" rx="22" fill="none" stroke="white" opacity=".48"/>
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 500 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2=".8" y2="1"><stop stop-color="${sky}"/><stop offset=".52" stop-color="${light}"/><stop offset="1" stop-color="${sky}"/></linearGradient>
      <linearGradient id="glass" x2="1" y2="1">
        <stop stop-color="white"/><stop offset=".24" stop-color="${light}" stop-opacity=".76"/>
        <stop offset=".58" stop-color="${mid}" stop-opacity=".42"/><stop offset=".82" stop-color="${deep}" stop-opacity=".84"/>
        <stop offset="1" stop-color="${mid}"/>
      </linearGradient>
      <linearGradient id="edge"><stop stop-color="${mid}"/><stop offset=".26" stop-color="${deep}"/><stop offset=".74" stop-color="${mid}"/><stop offset=".91" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="18"/></filter>
    </defs>
    <rect width="500" height="500" fill="url(#sky)"/>
    <ellipse cx="262" cy="418" rx="166" ry="42" fill="${deep}" opacity=".4" filter="url(#blur)"/>
    <g transform="translate(20 20) scale(.92)">${planes}</g>
  </svg>`;
}

const reader = q('#reader');
const readerScroll = q('#readerScroll');
const wideReader = matchMedia('(min-width:1100px)');
let readingFrom = null;
let lockedY = 0;

function readingButton(r, label, kind, tab = 'digest') {
  const btn = make('button', label, 'open-reading', () => openReader(btn, r, kind, tab));
  btn.type = 'button';
  if (label === '精读' || label === '全文' || label === '节选') btn.prepend(articleGlyph(tab === 'digest' ? 'digest' : 'book'));
  btn.setAttribute('aria-controls', 'reader');
  btn.setAttribute('aria-expanded', 'false');
  return btn;
}

function showReader() {
  if (wideReader.matches) {
    const before = readingFrom.getBoundingClientRect().top;
    document.body.classList.add('split-reading');
    reader.show();
    measureNav();
    window.scrollBy(0, readingFrom.getBoundingClientRect().top - before);
  } else {
    lockedY = window.scrollY;
    document.body.style.top = -lockedY + 'px';
    document.body.classList.add('lock-reading');
    reader.showModal();
  }
  readerScroll.focus({ preventScroll: true });
}

function hideReader() {
  if (document.body.classList.contains('lock-reading')) {
    reader.close();
    document.body.classList.remove('lock-reading');
    document.body.style.top = '';
    window.scrollTo(0, lockedY);
  } else {
    const trigger = readingFrom.getBoundingClientRect();
    const center = document.elementFromPoint(innerWidth / 4, innerHeight / 2);
    const anchor = trigger.bottom > mainNav.offsetHeight && trigger.top < innerHeight
      ? readingFrom : center?.closest('.card') || q('main');
    const before = anchor.getBoundingClientRect().top;
    reader.close();
    document.body.classList.remove('split-reading');
    measureNav();
    window.scrollBy(0, anchor.getBoundingClientRect().top - before);
  }
}

function closeReader(restoreFocus = true) {
  if (!reader.open) return;
  hideReader();
  readingFrom.setAttribute('aria-expanded', 'false');
  if (restoreFocus) readingFrom.focus({ preventScroll: true });
  readingFrom = null;
  readerScroll.replaceChildren();
}

function openReader(btn, r, kind, initialTab = 'digest') {
  const activeTab = initialTab === true ? 'full' : initialTab === false ? 'digest' : initialTab;
  readingFrom?.setAttribute('aria-expanded', 'false');
  readingFrom = btn;
  btn.setAttribute('aria-expanded', 'true');
  const heading = make('h2', r.title);
  heading.id = 'readerTitle';
  const meta = make('div', '', 'reader-meta');
  meta.append(make('div', [r.src, r.date || '未标发布日期', r.clock].filter(Boolean).join(' · ')));
  const srcLink = make('a', '查看原文 ↗');
  srcLink.href = r.url;
  srcLink.target = '_blank';
  srcLink.rel = 'noopener noreferrer';
  meta.append(srcLink);

  const hasFull = Boolean(r.fullHtml || r.zhFull?.trim());
  const tabs = q('.reader-tabs');
  tabs.replaceChildren();
  for (const [key,label] of [['digest','精读'],['full',r.fullHtml ? '全文' : '节选']]) {
    if (key === 'full' && !hasFull) continue;
    const tab = make('button',label,key === activeTab ? 'active' : '', () => openReader(btn,r,kind,key));
    tab.setAttribute('aria-pressed', String(key === activeTab));
    tabs.append(tab);
  }
  const host = make('div', '', 'readmore');
  renderArticleContent(host, r, activeTab);
  if (r.extra) meta.append(externalLink('对照来源 ↗',r.extra));
  if (r.tip && activeTab === 'digest') host.append(make('aside',r.tip));
  if (r.prompt) {
    const prompt = make('aside');
    prompt.append(make('p',r.prompt),make('button','复制指令','',()=>copyText(r.prompt,'已复制')));
    host.append(prompt);
  }
  readerScroll.replaceChildren(heading, meta, host);
  if (!reader.open) showReader();
  readerScroll.scrollTop = 0;
  readerScroll.focus({ preventScroll: true });
}

q('#readerClose').onclick = () => closeReader();
q('#readerTop').onclick = () => {
  readerScroll.scrollTop = 0;
  readerScroll.focus({ preventScroll: true });
};
reader.addEventListener('cancel', (e) => { e.preventDefault(); closeReader(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && reader.open && !q('#imgLightbox')?.open) {
    e.preventDefault();
    closeReader();
  }
});
wideReader.addEventListener('change', () => {
  if (!reader.open) return;
  const offset = readerScroll.scrollTop;
  hideReader();
  showReader();
  readerScroll.scrollTop = offset;
});

const mainNav = q('.main-nav');
const backTop = q('#backTop');
function syncBackTop() {
  backTop.hidden = window.scrollY < mainNav.offsetHeight;
}
function measureNav() {
  document.documentElement.style.setProperty('--nav-height', mainNav.offsetHeight + 'px');
  syncBackTop();
}
new ResizeObserver(measureNav).observe(mainNav);
window.addEventListener('scroll', syncBackTop, { passive: true });
backTop.addEventListener('click', () => {
  q('#routes .active')?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
});

function render() {
  closeReader(false);
  const routesEl = q('#routes');
  routesEl.replaceChildren();
  ROUTES.forEach((name, i) => {
    routesEl.append(
      make('button', name, i === view ? 'active' : '', () => {
        view = i;
        newsFilters.cat = '';
        render();
        window.scrollTo(0, 0);
      })
    );
  });
  [...routesEl.children].forEach((tab,i) => tab.setAttribute('aria-pressed',String(i === view)));
  const app = q('#app');
  app.replaceChildren();
  renderNewsView(app, view === 0 ? 'engineering' : 'horizon');
}

q('#stamp').textContent = BUILD_STAMP.slice(0,10).replace(/-/g,'.');

function downloadFile(filename, text) {
  const blob = new Blob([text], { type: 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

q('#exportMD').onclick = () => {
  const saved = NEWS.filter((r) => state.news[r.id] === 1);
  if (!saved.length) return showToast('还没有收藏文章');
  const md = saved
    .map(
      (r) =>
        `## ${r.title}\n\n${r.date} ${r.clock} [${r.src}](${r.url})\n\n` +
        [r.body, r.tip, r.zh, r.zhFull, r.prompt, r.extra].filter(Boolean).join('\n\n')
    )
    .join('\n\n---\n\n');
  downloadFile(`ai-news-saved-${getBJTDateStr(0)}.md`, md);
};

function handleHash() {
  closeReader(false);
  const hash = location.hash.slice(1);
  if (!hash) return;
  const found = NEWS_BY_ID.get(hash);
  if (found) {
    view = found.lane === 'engineering' ? 0 : 1;
    newsMode = state.news[hash] || 0;
    newsFilters = { cat: '', level: '', search: '' };
    render();
    const el = document.getElementById(hash);
    if (el) {
      el.scrollIntoView();
      el.querySelector('.open-reading')?.click();
    }
  }
}

const imgLightbox = q('#imgLightbox');
const lbStage = q('#lbStage');
const lbImg = q('#lbImg');
const lbCaption = q('#lbCaption');
const lbCount = q('#lbCount');
const lbPrev = q('#lbPrev');
const lbNext = q('#lbNext');
const lbZoomOut = q('#lbZoomOut');
const lbZoomReset = q('#lbZoomReset');
const lbZoomIn = q('#lbZoomIn');
const lbOpenRaw = q('#lbOpenRaw');
let lbItems = [];
let lbIndex = 0;
let lbScale = 1;
let lbTrigger = null;

function applyLightboxZoom(nextScale) {
  lbScale = Math.min(4, Math.max(0.5, Math.round(nextScale * 100) / 100));
  if (lbScale === 1) {
    lbImg.classList.remove('is-zoomed');
    lbImg.style.width = '';
    lbImg.style.transform = '';
  } else {
    lbImg.classList.add('is-zoomed');
    const natW = lbImg.naturalWidth || 0;
    if (natW > 0) {
      lbImg.style.width = Math.round(natW * lbScale * 0.85) + 'px';
      lbImg.style.transform = '';
    } else {
      lbImg.style.width = '';
      lbImg.style.transform = `scale(${lbScale})`;
    }
  }
  lbZoomReset.textContent = Math.round(lbScale * 100) + '%';
  lbZoomOut.disabled = lbScale <= 0.5;
  lbZoomIn.disabled = lbScale >= 4;
}

function renderLightboxSlide() {
  const item = lbItems[lbIndex];
  if (!item) return;
  lbImg.src = item.src;
  lbImg.alt = item.alt || item.caption || '原文配图';
  lbCaption.textContent = item.caption || '';
  lbOpenRaw.href = item.src;
  lbCount.textContent = lbItems.length > 1 ? `第 ${lbIndex + 1} / ${lbItems.length} 张` : '图片预览';
  lbPrev.hidden = lbItems.length <= 1;
  lbNext.hidden = lbItems.length <= 1;
  lbPrev.disabled = lbIndex <= 0;
  lbNext.disabled = lbIndex >= lbItems.length - 1;
  applyLightboxZoom(1);
  lbStage.scrollTop = 0;
  lbStage.scrollLeft = 0;
}

function openLightbox(items, index = 0, triggerEl = null) {
  if (!items || !items.length) return;
  lbItems = items;
  lbIndex = Math.max(0, Math.min(items.length - 1, index));
  lbTrigger = triggerEl;
  renderLightboxSlide();
  if (!imgLightbox.open) imgLightbox.showModal();
  q('#lbClose').focus({ preventScroll: true });
}

function closeLightbox() {
  if (!imgLightbox.open) return;
  imgLightbox.close();
  lbImg.removeAttribute('src');
  if (lbTrigger && typeof lbTrigger.focus === 'function' && lbTrigger.isConnected) {
    lbTrigger.focus({ preventScroll: true });
  }
  lbTrigger = null;
}

lbPrev.onclick = () => {
  if (lbIndex > 0) {
    lbIndex--;
    renderLightboxSlide();
  }
};
lbNext.onclick = () => {
  if (lbIndex < lbItems.length - 1) {
    lbIndex++;
    renderLightboxSlide();
  }
};
lbZoomOut.onclick = () => applyLightboxZoom(lbScale - 0.25);
lbZoomIn.onclick = () => applyLightboxZoom(lbScale + 0.25);
lbZoomReset.onclick = () => applyLightboxZoom(1);
q('#lbClose').onclick = () => closeLightbox();

lbImg.addEventListener('click', (e) => {
  e.stopPropagation();
  applyLightboxZoom(lbScale === 1 ? 2 : 1);
});

lbStage.addEventListener('click', (e) => {
  if (e.target === lbStage) closeLightbox();
});

lbStage.addEventListener('wheel', (e) => {
  if (!imgLightbox.open) return;
  if (e.ctrlKey || lbScale !== 1) {
    e.preventDefault();
    applyLightboxZoom(lbScale + (e.deltaY < 0 ? 0.2 : -0.2));
  }
}, { passive: false });

imgLightbox.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeLightbox();
});

document.addEventListener('keydown', (e) => {
  if (!imgLightbox.open) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeLightbox();
  } else if (e.key === 'ArrowLeft' && lbIndex > 0) {
    e.preventDefault();
    lbIndex--;
    renderLightboxSlide();
  } else if (e.key === 'ArrowRight' && lbIndex < lbItems.length - 1) {
    e.preventDefault();
    lbIndex++;
    renderLightboxSlide();
  } else if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    applyLightboxZoom(lbScale + 0.25);
  } else if (e.key === '-') {
    e.preventDefault();
    applyLightboxZoom(lbScale - 0.25);
  } else if (e.key === '0') {
    e.preventDefault();
    applyLightboxZoom(1);
  }
});

document.addEventListener('click', (e) => {
  const btn = e.target.closest?.('.article-fig:not(.img-err) .fig-zoom-btn');
  if (!btn) return;
  e.preventDefault();
  const container = btn.closest('#readerScroll') || btn.closest('.readmore') || document;
  const btns = [...container.querySelectorAll('.article-fig:not(.img-err) .fig-zoom-btn')];
  const items = btns.map((b) => {
    const img = b.querySelector('img');
    const figCap = b.closest('figure')?.querySelector('figcaption')?.textContent || '';
    return {
      src: b.dataset.zoomSrc || img?.currentSrc || img?.src || '',
      alt: img?.alt || '',
      caption: b.dataset.zoomCaption || figCap || '',
    };
  }).filter((x) => x.src);
  const idx = Math.max(0, btns.indexOf(btn));
  openLightbox(items, idx, btn);
});

render();
measureNav();
handleHash();
window.addEventListener('hashchange', handleHash);
</script>
</body>
</html>
