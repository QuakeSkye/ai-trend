<!doctype html>
<html lang="zh-CN" translate="no">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="google" content="notranslate">
<title>AI 面试与前沿工作台</title>
<style>
*{box-sizing:border-box}
:root{
  --bg:#f3f6fb;--card:#ffffff;--ink:#162238;--muted:#5a6a85;
  --line:#dfe5f0;--pri:#214fc1;--pri-soft:#eaf0ff;--pri-dark:#14368a;
  --ok:#087453;--ok-bg:#e5f7ef;--warn:#9a5508;--warn-bg:#fff2dc;
  --bad:#a82a2a;--bad-bg:#ffecec;--code-bg:#0f172a;--code-ink:#e2e8f0;
}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.75 "Microsoft YaHei","PingFang SC",system-ui,sans-serif}
main{width:min(880px,95%);margin:0 auto 96px}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:22px 4px 12px}
h1{margin:0;font-size:24px;display:flex;align-items:center;gap:10px;letter-spacing:.5px}
h1 i{font:italic 800 18px Arial,sans-serif;color:#fff;background:var(--pri);padding:7px 10px;border-radius:10px}
.head-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--muted)}
.pill{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:#e8eef8;color:#334a6d}
.pill.ok{background:var(--ok-bg);color:var(--ok)}
.pill.warn{background:var(--warn-bg);color:var(--warn)}
button,select,input{font:inherit;font-size:14px;border:0;border-radius:10px;cursor:pointer}
button{background:var(--pri-soft);color:var(--pri);padding:8px 14px;font-weight:700;transition:background .15s,transform .05s}
button:hover{background:#dce7ff}
button:active{transform:translateY(1px)}
button.ghost{background:#fff;color:var(--muted);border:1px solid var(--line);font-weight:600}
button.ghost:hover{background:#f5f8ff;color:var(--pri)}
button.primary{background:var(--pri);color:#fff}
button.primary:hover{background:var(--pri-dark)}
button.danger{background:#fff;color:var(--bad);border:1px solid #f2d0d0}
button.danger:hover{background:var(--bad-bg)}
select,input{background:#fff;border:1px solid var(--line);padding:7px 11px;color:var(--ink);min-width:0}
input[type="search"]{cursor:text}
a{color:var(--pri);text-decoration:none}
a:hover{text-decoration:underline}

html{scroll-padding-top:var(--nav-height,72px)}
.main-nav{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:8px;background:var(--bg);padding:8px 0 10px;border-bottom:1px solid var(--line);margin-bottom:8px}
#routes{display:grid;flex:1;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
#backTop{position:fixed;right:max(20px,calc(50% - 508px));bottom:32px;width:44px;height:44px;padding:0;border-radius:50%;font-size:22px;box-shadow:0 3px 12px #14284830}
@media(max-width:1030px){
  #backTop{position:static;flex:none}
  #backTop[hidden]{display:block!important;visibility:hidden}
}
#routes button{background:#fff;color:#334766;border:1px solid var(--line);padding:10px 8px;text-align:center;font-size:14px;box-shadow:0 1px 3px #14284808}
#routes button.active{background:var(--pri);color:#fff;border-color:var(--pri);box-shadow:0 4px 12px #214fc126}

.panel{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 22px;margin-bottom:16px;box-shadow:0 3px 10px #15315b08}
.dash{display:flex;flex-direction:column;gap:12px}
.dash-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.stat-row{display:flex;gap:10px;flex-wrap:wrap;font-size:13px;color:var(--muted)}
.stat-chip{background:#f5f8ff;border:1px solid #e1e8f5;padding:4px 10px;border-radius:8px;font-weight:700;color:#274066}
.bar-wrap{height:10px;background:#e8eef7;border-radius:999px;overflow:hidden;display:flex}
.bar-seg{height:100%;transition:width .25s}
.seg-3{background:#12946a}.seg-2{background:#e59e24}.seg-1{background:#d94a4a}

.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px 24px 18px;margin-bottom:16px;box-shadow:0 3px 10px #15315b06}
.card:target{border-color:#5f87e0}
.card h2{font-size:20px;line-height:1.45;margin:12px 0 10px;color:#122038}
.card p{margin:8px 0;color:#2f3e57}
.meta-line{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--muted)}
.badges{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.tag{font-size:12px;border-radius:6px;padding:2px 8px;font-weight:700;background:#e9efff;color:#234eb8}
.tag.p0{background:#ffe9e9;color:#a82424}
.tag.p1{background:#edf2fb;color:#3d5377}
.tag.m1{background:var(--bad-bg);color:var(--bad)}
.tag.m2{background:var(--warn-bg);color:var(--warn)}
.tag.m3{background:var(--ok-bg);color:var(--ok)}
.tag.t0{background:#e4f6ef;color:#087453}
.tag.t1{background:#f3ecff;color:#7549ac}
.tag.t2{background:#fff1db;color:#91540a}
.tag.t3{background:#e9efff;color:#234eb8}

.source-btn{background:var(--pri);color:#fff;border-radius:8px;padding:6px 13px;font-size:13px;font-weight:700;white-space:nowrap}
.source-btn:hover{background:var(--pri-dark);color:#fff;text-decoration:none}
.time-txt{font-size:14px;font-weight:700;color:#193863;font-variant-numeric:tabular-nums}

.reveal-box{background:#f6f9ff;border:1px solid #dde6f7;border-radius:12px;padding:14px 16px;margin:12px 0}
.reveal-box.hint{background:#fffaf0;border-color:#f4dfba;color:#6f4506}
.follow-item{border:1px solid #e2e8f4;border-radius:12px;padding:12px 14px;margin-top:10px;background:#fafcff}
.follow-q{font-weight:700;color:#1a3d7c;display:flex;justify-content:space-between;align-items:center;gap:10px}
.follow-a{margin-top:10px;padding-top:10px;border-top:1px dashed #d7e1f2;color:#2b3a54}
pre{background:var(--code-bg);color:var(--code-ink);padding:13px 15px;border-radius:10px;overflow-x:auto;font:13px/1.6 Consolas,ui-monospace,monospace;margin:12px 0}

.actions-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.rate-bar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}
.rate-btn{padding:12px 8px;border-radius:12px;font-size:14px;text-align:center}
.rate-1{background:var(--bad-bg);color:var(--bad);border:1px solid #f4c6c6}
.rate-1:hover{background:#ffdcdc}
.rate-2{background:var(--warn-bg);color:var(--warn);border:1px solid #f2d5a7}
.rate-2:hover{background:#ffe5be}
.rate-3{background:var(--ok-bg);color:var(--ok);border:1px solid #bce8d6}
.rate-3:hover{background:#d0f1e3}

.filter-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}
.filter-bar input[type="search"]{flex:1;min-width:180px}
.subtabs{display:flex;gap:6px;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:12px}
.subtabs button.active{background:#183663;color:#fff}
details.readmore{margin-top:12px;background:#f3f7ff;border-radius:12px;padding:11px 15px;border:1px solid #e1eaf9}
details.readmore[open]{border-left:4px solid var(--pri)}
details.readmore summary{cursor:pointer;font-weight:700;color:#214fc1;font-size:14px}
.readmore p{margin:10px 0;line-height:1.95}
.readmore h3{font-size:17px;line-height:1.6;color:#17396e;margin:21px 0 6px}
.readmore small{display:block;margin-top:12px;color:#526382}
.open-reading{margin:8px 8px 0 0;text-align:left;overflow-wrap:anywhere}
.open-reading[aria-expanded=true]{background:var(--pri);color:white}
#reader{position:fixed;inset:14px max(2%,calc(50% - 824px)) 14px auto;width:min(47%,810px);height:calc(100% - 28px);max-height:none;max-width:none;margin:0;padding:0;color:var(--ink);border:1px solid var(--line);border-radius:18px;box-shadow:0 8px 30px #18366312;z-index:30;overflow:hidden}
#reader[open]{display:flex;flex-direction:column}
.reader-bar{display:flex;align-items:center;gap:8px;padding:10px 16px;border-bottom:1px solid var(--line)}
.reader-bar strong{margin-right:auto;color:var(--pri-dark)}
#readerScroll{overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere;flex:1;padding:0 clamp(18px,2.3vw,38px) calc(44px + env(safe-area-inset-bottom));font-size:16px}
#readerScroll:focus-visible{outline:2px solid var(--pri);outline-offset:-3px}
#readerTitle{font-size:clamp(20px,1.6vw,26px);line-height:1.45;margin:22px 0 12px}
.reader-meta{font-size:13px;color:var(--muted);border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:16px}
.reader-meta a{display:inline-block;margin-right:16px;font-weight:bold;padding:6px 0}
.split-reading main{width:min(46%,800px);margin-left:max(2%,calc(50% - 824px))}
.split-reading #backTop{position:static;flex:none}
.split-reading #backTop[hidden]{display:block!important;visibility:hidden}
.split-reading #routes button{padding:8px 2px;font-size:13px}
.split-reading .card{overflow-wrap:anywhere}
body.lock-reading{position:fixed;width:100%;overflow:hidden}
body.lock-reading #reader{inset:0;width:100%;height:100%;height:100dvh;border:none;border-radius:0;padding-top:env(safe-area-inset-top)}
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
details.scope{background:#e9eff9;border-radius:12px;padding:10px 14px;margin:0 0 12px;font-size:14px}
details.scope summary{cursor:pointer;font-weight:700;color:#2b446c}
#sources{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
#sources button{padding:5px 10px;font-size:12px}
.card-footer{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:10px;border-top:1px solid #eef2f8}

#backupBox{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:14px}
#backupBox summary{cursor:pointer;font-weight:700;color:#2c4368}
#backupActions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}

#toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#132645;color:#fff;border-radius:10px;padding:9px 18px;display:flex;align-items:center;gap:12px;box-shadow:0 6px 18px #0f244744;z-index:50;max-width:92%}
#toast button{background:transparent;color:#bcd5ff;padding:2px 6px;text-decoration:underline}
.modal-mask{position:fixed;inset:0;background:#0e1b3388;display:flex;align-items:center;justify-content:center;padding:16px;z-index:100}
.modal{background:#fff;border-radius:16px;padding:24px;width:min(400px,100%);box-shadow:0 12px 32px #09152940}
.modal h3{margin:0 0 8px}
.modal input{width:100%;margin:10px 0 14px}
.muted{text-align:center;font-size:13px;color:var(--muted)}
[hidden]{display:none!important}

@media(max-width:640px){
  #routes{grid-template-columns:repeat(2,minmax(0,1fr))}
  #routes button{padding:6px 2px;font-size:13px}
  .card{padding:16px 15px 14px}
  .card h2{font-size:18px}
  .rate-bar{grid-template-columns:1fr}
}
.readmore code{background:#eaf0fb;padding:2px 4px;border-radius:4px}
.readmore pre{overflow:auto;background:var(--code-bg);color:var(--code-ink);padding:14px;border-radius:10px;line-height:1.65}
.readmore pre code{background:transparent;color:inherit;padding:0;border-radius:0}
.readmore blockquote{margin:1em 0;padding-left:14px;border-left:3px solid #97b0f2}
.readmore li{line-height:1.8;margin-bottom:5px}
.reader-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 4px}
.reader-tabs button{padding:7px 14px;border-radius:9px;font-size:13px;background:#eef3fc;color:#2c4368;border:1px solid var(--line)}
.reader-tabs button.active{background:var(--pri);color:#fff;border-color:var(--pri)}
.reader-tabs button:disabled{opacity:.48;cursor:not-allowed}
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
.full-read-btn{background:#eaf7f1;color:#087453;border:1px solid #bde5d2}
.full-read-btn:hover{background:#d7f1e5}
/*NOTE_STYLE*/
</style>
</head>
<body>
<main>
  <header>
    <h1><i>AI</i>面试与前沿工作台</h1>
    <div class="head-meta">
      <span id="stamp"></span>
      <span id="syncBadge" class="pill">本地模式</span>
      <button id="logoutBtn" type="button" class="ghost" hidden>退出登录</button>
    </div>
  </header>

  <nav class="main-nav" aria-label="主导航">
    <div id="routes"></div>
    <button id="backTop" class="primary" type="button" aria-label="回到顶部" title="回到顶部" hidden>↑</button>
  </nav>

  <details id="backupBox">
    <summary>目标日期与备份</summary>
    <div id="backupActions">
      <label style="font-size:13px;color:var(--muted)">面试目标日：<input id="examDateInput" type="date"></label>
      <button id="exportMD" type="button">备份收藏</button>
      <button id="exportState" type="button" class="ghost">备份全部进度 (.json)</button>
      <button id="restoreBtn" type="button" class="ghost">恢复进度</button>
      <input id="fileInput" hidden type="file" accept=".json">
    </div>
  </details>

  <div id="warn" style="color:var(--bad);font-size:13px;margin-bottom:8px" role="alert"></div>
  <div id="app"></div>
  <p class="muted">80% 主攻 Java+AI / RAG / Agent 工程落地 · 20% 推理与训练够用常识 · 一条旧资讯不删，按工程案例与前沿视野双轨分流。</p>
</main>

<dialog id="reader" aria-labelledby="readerTitle">
  <div class="reader-bar">
    <strong id="readerKind"></strong>
    <button type="button" id="readerTop" class="ghost">↑ 页首</button>
    <button type="button" id="readerClose" title="关闭阅读 (Esc)">关闭 ×</button>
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
const QA = /*QUESTIONS*/;
const BUILD_STAMP = '/*STAMP*/';

const LEGACY_KEY = 'ai-reader-2026-v1';
const STATE_KEY = 'ai-study-state-v2';
const WEEKS = [
  'RAG 解析与检索',
  'RAG 评测与生成质量',
  'Agent 编排与安全',
  'Java + Spring AI 工具与流式',
  'Java 服务架构与可靠性',
  '推理与部署够用常识',
  '模型训练够用常识',
  '综合系统设计与表达',
];
const ROUTES = ['今日刷题', '8周题库', '工程实践', '前沿视野'];
const NEWS_BY_ID = new Map(NEWS.map((r) => [r.id, r]));
const QA_BY_ID = new Map(QA.map((item) => [item.id, item]));

const q = (s) => document.querySelector(s);
function renderArticleContent(host, r, tab = 'digest') {
  if (tab === 'full' && r.fullHtml?.trim()) {
    const full = make('div');
    full.innerHTML = r.fullHtml;
    host.append(full);
    return;
  }
  if (tab === 'full' && r.zhFull?.trim()) {
    appendReading(host, r.zhFull);
    return;
  }
  const content = make('div');
  if (r.formatted) content.innerHTML = r.formatted;
  else appendReading(content, r.zh);
  host.append(content);
}
function appendReading(host,zh) {
  let table,body;
  for(const raw of zh.split('\n')){
    const line=raw.trim();
    if(!line)continue;
    if(/^\|[^|]+\|[^|]+\|[^|]+\|$/.test(line)){
      const cells=line.slice(1,-1).split('|').map(s=>s.trim());
      if(cells.every(s=>/^:?-+:?$/.test(s)))continue;
      const row=make('tr');
      for(const cell of cells) row.append(make(table?'td':'th',cell));
      if(!table){
        table=make('table','','reading-data');
        const head=make('thead');
        body=make('tbody');
        head.append(row); table.append(head,body); host.append(table);
      }else body.append(row);
      continue;
    }
    table=null;
    host.append(/^【.*】$/.test(line)?make('h3',line.slice(1,-1)):make('p',line));
  }
}

function make(tag, text, cls, fn) {
  const el = document.createElement(tag);
  if (text !== undefined && text !== null) el.textContent = text;
  if (cls) el.className = cls;
  if (fn) el.onclick = fn;
  return el;
}

function getBJTDateStr(offsetDays = 0) {
  return new Date(Date.now() + 28800000 + offsetDays * 86400000)
    .toISOString()
    .slice(0, 10);
}

function defaultState() {
  return {
    updatedAt: 0,
    examDate: getBJTDateStr(60),
    news: {},
    qa: {},
  };
}

let state = defaultState();
let storageBlocked = false;

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return mergeStates(defaultState(), parsed);
    }
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      const migrated = defaultState();
      // Legacy selections have no reliable modification date.
      for (const [id, v] of Object.entries(legacy || {})) {
        if (NEWS_BY_ID.has(id) && (v === 1 || v === 2)) {
          migrated.news[id] = v;
        }
      }
      localStorage.setItem(STATE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    storageBlocked = true;
    q('#warn').textContent = '浏览器限制了本地存储，本次操作只在当前页面内生效。';
  }
  return defaultState();
}

state = mergeStates(null, loadLocalState());

let view = 0;
let newsMode = 0; // 0=收件箱 1=已保留 2=回收站
let newsFilters = { cat: '', level: '', search: '' };
let qaFilters = { week: 0, track: '', mastery: '', priority: '', search: '' };
let queueMode = 'today'; // 'today' | 'mock5' | 'extra5' | 'single'
let activeQueue = [];
let queueIndex = 0;
let toastTimer = null;
let syncTimer = null;
let cloudAvailable = false;
let cloudUnlocked = false;
const isHttp = location.protocol === 'http:' || location.protocol === 'https:';

function setSyncBadge(text, kind) {
  const b = q('#syncBadge');
  b.textContent = text;
  b.className = 'pill' + (kind ? ' ' + kind : '');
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

function markChange(group, id) {
  const at = Math.max(Date.now(), state.updatedAt + 1);
  state.updatedAt = at;
  if (group === 'examDate') state.changedAt.examDate = at;
  else state.changedAt[group][id] = at;
}

function saveState(sync = true) {
  if (!storageBlocked) {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      storageBlocked = true;
    }
  }
  if (sync && cloudAvailable && cloudUnlocked) {
    setSyncBadge('同步中…', 'warn');
    clearTimeout(syncTimer);
    syncTimer = setTimeout(pushCloudState, 350);
  }
}

function mergeStates(a, b) {
  // A clock without a value is a reset. Keep it across exports and offline merges.
  const time = (v) => Number.isSafeInteger(v) && v >= 0 && v < 8640000000000000 ? v : 0;
  const out = {
    updatedAt: Math.max(time(a?.updatedAt), time(b?.updatedAt)),
    examDate: '',
    changedAt: { examDate: 0, news: {}, qa: {} },
    news: {},
    qa: {},
  };
  for (const src of [a, b]) {
    if (!src || typeof src !== 'object') continue;
    // Older backups had only one timestamp. Snapshot it once per existing record.
    const legacy = time(src.updatedAt);
    const exam = time(src.changedAt?.examDate ?? legacy);
    if (src.examDate && (exam > out.changedAt.examDate ||
        (exam === out.changedAt.examDate && src.examDate > out.examDate))) {
      out.examDate = src.examDate;
      out.changedAt.examDate = exam;
      out.updatedAt = Math.max(out.updatedAt, exam);
    }
    for (const group of ['news', 'qa']) {
      const values = src[group] || {};
      const stamps = src.changedAt?.[group] || {};
      const clock = out.changedAt[group];
      const ids = new Set([...Object.keys(values), ...Object.keys(stamps)]);
      for (const id of ids) {
        if (id === '__proto__') continue;
        const at = time(stamps[id] ?? legacy);
        const value = Object.hasOwn(values, id) ? values[id] : null;
        // For simultaneous edits choose deterministically, preferring a reset.
        if (Object.hasOwn(clock, id) && (at < clock[id] ||
            (at === clock[id] && value != null && (!Object.hasOwn(out[group], id) || JSON.stringify(value) <= JSON.stringify(out[group][id]))))) continue;
        clock[id] = at;
        out.updatedAt = Math.max(out.updatedAt, at);
        if (value == null) delete out[group][id];
        else out[group][id] = value;
      }
    }
  }
  return out;
}

let syncing = false;
let queued = false;

async function pushCloudState() {
  if (syncing) {
    queued = true;
    return;
  }
  if (!cloudAvailable || !cloudUnlocked) return;
  syncing = true;
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    if (res.status === 401 || res.status === 404) {
      cloudUnlocked = false;
      setSyncBadge('会话已过期', 'warn');
      q('#logoutBtn').hidden = true;
      return;
    }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const result = await res.json();
    const merged = mergeStates(state, result.state);
    if (JSON.stringify(merged) !== JSON.stringify(state)) {
      state = merged;
      saveState(false);
      render();
    }
    setSyncBadge('☁️ 云端已同步', 'ok');
  } catch {
    setSyncBadge('本地暂存(离线)', 'warn');
  } finally {
    syncing = false;
    if (queued) {
      queued = false;
      pushCloudState();
    }
  }
}

async function initCloudSync() {
  if (!isHttp) return;
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (res.status === 404 || res.status === 401) {
      cloudAvailable = false;
      cloudUnlocked = false;
      q('#logoutBtn').hidden = true;
      setSyncBadge('本地模式', '');
      return;
    }
    cloudAvailable = true;
    if (res.ok) {
      cloudUnlocked = true;
      q('#logoutBtn').hidden = false;
      const remote = await res.json();
      state = mergeStates(state, remote);
      saveState(false);
      setSyncBadge('☁️ 已登录 · 云端同步', 'ok');
      render();
      if (JSON.stringify(state) !== JSON.stringify(mergeStates(null, remote))) {
        pushCloudState();
      }
    }
  } catch {
    setSyncBadge('本地模式', '');
  }
}

q('#logoutBtn').onclick = async () => {
  try {
    await fetch('/api/logout', { method: 'POST' });
  } finally {
    location.replace('/');
  }
};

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
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {}
  ta.remove();
  showToast(ok ? okMsg || '已复制到剪贴板' : '复制受限，请手动全选复制');
}

function buildTodayQueue() {
  const today = getBJTDateStr(0);
  const due = [];
  const freshP0 = [];
  const freshP1 = [];
  for (const item of QA) {
    const rec = state.qa[item.id];
    if (rec) {
      if (!rec.next || rec.next <= today) due.push(item.id);
    } else if (item.priority === 'P0') {
      freshP0.push(item.id);
    } else {
      freshP1.push(item.id);
    }
  }
  due.sort((a, b) => (state.qa[a].level || 0) - (state.qa[b].level || 0));
  const newQuota = Math.max(0, 6 - Math.min(due.length, 4));
  const pickedNew = [...freshP0, ...freshP1].slice(0, newQuota);
  return [...due, ...pickedNew];
}

function rateQuestion(id, level, advance = true) {
  const prev = state.qa[id] ? { ...state.qa[id] } : null;
  const days = level === 1 ? 1 : level === 2 ? 3 : 7;
  const today = getBJTDateStr(0);
  state.qa[id] = {
    level,
    next: getBJTDateStr(days),
    count: ((prev && prev.count) || 0) + 1,
    last: today,
  };
  markChange('qa', id);
  saveState();
  if (advance && view === 0 && queueIndex < activeQueue.length) {
    queueIndex++;
  }
  render();
  const labels = ['', '已标「没答出」，明天自动复刷', '已标「模糊」，3 天后复刷', '已标「能讲清」，7 天后复刷'];
  showToast(labels[level], () => {
    if (prev) state.qa[id] = prev;
    else delete state.qa[id];
    if (advance && view === 0 && queueIndex > 0) queueIndex--;
    markChange('qa', id);
    saveState();
    render();
  });
}

function renderQuestionCard(item, options = {}) {
  const { showNav = false, indexLabel = '' } = options;
  const card = make('article', '', 'card');
  const rec = state.qa[item.id];

  const top = make('div', '', 'meta-line');
  const badges = make('div', '', 'badges');
  badges.append(
    make('span', `${item.id} · 第 ${item.week} 周`, 'tag t3'),
    make('span', item.track, 'tag t1'),
    make('span', item.priority === 'P0' ? 'P0 必考' : 'P1 进阶', item.priority === 'P0' ? 'tag p0' : 'tag p1')
  );
  if (rec) {
    const mCls = rec.level === 1 ? 'm1' : rec.level === 2 ? 'm2' : 'm3';
    const mTxt = rec.level === 1 ? '上次：没答出' : rec.level === 2 ? '上次：模糊' : '上次：能讲清';
    badges.append(make('span', `${mTxt} · 下次 ${rec.next}`, `tag ${mCls}`));
  } else {
    badges.append(make('span', '未刷', 'tag'));
  }
  top.append(badges);
  if (indexLabel) top.append(make('span', indexLabel, 'pill'));
  card.append(top);

  card.append(make('h2', item.question));

  const hintBox = make('div', `💡 思路提示：${item.thinkHint}`, 'reveal-box hint');
  hintBox.hidden = true;

  const ansBox = make('div', '', 'reveal-box');
  ansBox.hidden = true;
  ansBox.append(make('p', item.answer));
  if (item.codeOrDiagram) {
    const pre = document.createElement('pre');
    pre.textContent = item.codeOrDiagram;
    ansBox.append(pre);
  }

  const followWrap = make('div', '');
  followWrap.hidden = true;
  item.followUps.forEach((f, idx) => {
    const fItem = make('div', '', 'follow-item');
    const fAns = make('div', f.a, 'follow-a');
    fAns.hidden = true;
    const fBtn = make('button', '展开回答', 'ghost', () => {
      fAns.hidden = !fAns.hidden;
      fBtn.textContent = fAns.hidden ? '展开回答' : '收起回答';
    });
    const fHead = make('div', '', 'follow-q');
    fHead.append(make('span', `追问 ${idx + 1}：${f.q}`), fBtn);
    fItem.append(fHead, fAns);
    followWrap.append(fItem);
  });

  const actions = make('div', '', 'actions-row');
  const hintBtn = make('button', '💡 思路提示', 'ghost', () => {
    hintBox.hidden = !hintBox.hidden;
    hintBtn.textContent = hintBox.hidden ? '💡 思路提示' : '收起提示';
  });
  const ansBtn = make('button', '✅ 展开参考回答', 'primary', () => {
    const open = ansBox.hidden;
    ansBox.hidden = !open;
    followWrap.hidden = !open;
    ansBtn.textContent = open ? '收起回答与追问' : '✅ 展开参考回答';
  });
  const aiBtn = make('button', '🤖 复制给 AI 模拟追问', 'ghost', () => {
    const followList = item.followUps.map((f, i) => `${i + 1}. ${f.q}`).join('\n');
    const prompt = `请你扮演资深 Java + AI 架构师面试官，对我进行模拟面试。\n\n主问题（${item.track}）：${item.question}\n\n规则：\n1. 先只问上面这道主问题，等我口述/回答后再点评；\n2. 根据我的回答按由浅入深追问（可参考以下追问方向，但不要一次全抛出来）：\n${followList}\n3. 指出我遗漏的关键边界、数据口径或并发/幂等隐患，并给出改进后的 60 秒精炼口述版。`;
    copyText(prompt, '面试官模拟指令已复制，直接粘贴给 AI 即可');
  });
  actions.append(hintBtn, ansBtn, aiBtn);
  card.append(actions, hintBox, ansBox, followWrap);

  const validCases = (item.relatedCaseIds || [])
    .map((cid) => NEWS_BY_ID.get(cid))
    .filter(Boolean);
  if (validCases.length || (item.docUrls && item.docUrls.length)) {
    const refWrap = make('div', '');
    refWrap.style.marginTop = '12px';
    for (const r of validCases) {
      refWrap.append(readingButton(r, '📎 关联工程案例 · ' + r.title, '关联工程案例'));
    }
    if (item.docUrls && item.docUrls.length) {
      const docsLine = make('p', '官方文档参考：', '');
      docsLine.style.fontSize = '13px';
      item.docUrls.forEach((d, idx) => {
        if (idx > 0) docsLine.append(' · ');
        const a = make('a', d.label + ' ↗');
        a.href = d.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        docsLine.append(a);
      });
      refWrap.append(docsLine);
    }
    card.append(refWrap);
  }

  const rateBar = make('div', '', 'rate-bar');
  rateBar.append(
    make('button', '❌ 没答出（1 天后）', 'rate-btn rate-1', () => rateQuestion(item.id, 1, showNav)),
    make('button', '🟡 模糊（3 天后）', 'rate-btn rate-2', () => rateQuestion(item.id, 2, showNav)),
    make('button', '✅ 能讲清（7 天后）', 'rate-btn rate-3', () => rateQuestion(item.id, 3, showNav))
  );
  card.append(rateBar);

  if (showNav) {
    const navRow = make('div', '', 'card-footer');
    navRow.style.justifyContent = 'space-between';
    const prevBtn = make('button', '← 上一题', 'ghost', () => {
      if (queueIndex > 0) {
        queueIndex--;
        render();
      }
    });
    prevBtn.disabled = queueIndex <= 0;
    const skipBtn = make('button', '跳过看下一题 →', 'ghost', () => {
      queueIndex++;
      render();
    });
    navRow.append(prevBtn, skipBtn);
    card.append(navRow);
  }

  return card;
}

function renderTodayView(app) {
  const today = getBJTDateStr(0);
  const daysLeft = Math.max(0, Math.ceil((Date.parse(state.examDate || today) - Date.parse(today)) / 86400000));
  let c1 = 0, c2 = 0, c3 = 0, dueCount = 0;
  for (const item of QA) {
    const rec = state.qa[item.id];
    if (!rec) continue;
    if (rec.level === 1) c1++;
    else if (rec.level === 2) c2++;
    else if (rec.level === 3) c3++;
    if (!rec.next || rec.next <= today) dueCount++;
  }
  const c0 = QA.length - c1 - c2 - c3;

  const dash = make('section', '', 'panel dash');
  const dashTop = make('div', '', 'dash-top');
  const titleLeft = make('div', '');
  const targetSpan = make('span', `　·　目标日 ${state.examDate}`, '');
  targetSpan.style.fontSize = '13px';
  targetSpan.style.color = 'var(--muted)';
  titleLeft.append(
    make('strong', `📅 距离面试还有 ${daysLeft} 天`, ''),
    targetSpan
  );

  const modeBtns = make('div', '', 'actions-row');
  modeBtns.style.marginTop = '0';
  modeBtns.append(
    make('button', '🎯 今日任务', queueMode === 'today' ? 'primary' : 'ghost', () => {
      queueMode = 'today';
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

activeQueue = buildTodayQueue();
      queueIndex = 0;
      render();
    }),
    make('button', '🎲 随机抽 5 题模拟', queueMode === 'mock5' ? 'primary' : 'ghost', () => {
      queueMode = 'mock5';
      activeQueue = [...QA].sort(() => Math.random() - 0.5).slice(0, 5).map((x) => x.id);
      queueIndex = 0;
      render();
    })
  );
  dashTop.append(titleLeft, modeBtns);

  const stats = make('div', '', 'stat-row');
  stats.append(
    make('span', `总题库 ${QA.length} 题`, 'stat-chip'),
    make('span', `✅ 能讲清 ${c3}`, 'stat-chip'),
    make('span', `🟡 模糊 ${c2}`, 'stat-chip'),
    make('span', `❌ 没答出 ${c1}`, 'stat-chip'),
    make('span', `未刷 ${c0}`, 'stat-chip'),
    make('span', `今日到期复习 ${dueCount}`, 'stat-chip')
  );

  const bar = make('div', '', 'bar-wrap');
  const seg = (n, cls) => {
    const d = make('div', '', 'bar-seg ' + cls);
    d.style.width = ((n / QA.length) * 100).toFixed(2) + '%';
    return d;
  };
  bar.append(seg(c3, 'seg-3'), seg(c2, 'seg-2'), seg(c1, 'seg-1'));
  dash.append(dashTop, bar, stats);
  app.append(dash);

  if (!activeQueue.length && queueMode === 'today') {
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

activeQueue = buildTodayQueue();
  }

  if (queueIndex >= activeQueue.length) {
    const doneCard = make('article', '', 'card');
    doneCard.append(
      make('h2', activeQueue.length ? '🎉 本轮刷题队列已完成！' : '🎉 今日到期复习已全部清空！'),
      make('p', '记住原则：宁可把核心 80% 工程题讲透、经得起追问，也不要贪多走马观花。')
    );
    const act = make('div', '', 'actions-row');
    act.append(
      make('button', '➕ 再加练 5 道未刷新题', 'primary', () => {
        const fresh = QA.filter((x) => !state.qa[x.id]).slice(0, 5).map((x) => x.id);
        if (!fresh.length) return showToast('所有 64 题都已经刷过一轮啦，建议直接随机抽考！');
        queueMode = 'extra5';
        activeQueue = fresh;
        queueIndex = 0;
        render();
      }),
      make('button', '🎲 随机抽 5 题闭卷模拟', 'ghost', () => {
        queueMode = 'mock5';
        activeQueue = [...QA].sort(() => Math.random() - 0.5).slice(0, 5).map((x) => x.id);
        queueIndex = 0;
        render();
      }),
      make('button', '📚 去 8 周题库浏览', 'ghost', () => {
        view = 1;
        render();
      })
    );
    doneCard.append(act);
    app.append(doneCard);
    return;
  }

  const currentItem = QA_BY_ID.get(activeQueue[queueIndex]);
  if (currentItem) {
    const labelPrefix = queueMode === 'mock5' ? '随机模拟' : queueMode === 'extra5' ? '加练新题' : '今日队列';
    app.append(
      renderQuestionCard(currentItem, {
        showNav: true,
        indexLabel: `${labelPrefix} ${queueIndex + 1} / ${activeQueue.length}`,
      })
    );
  }
}

function renderBankView(app) {
  const bar = make('section', '', 'panel');
  const row = make('div', '', 'filter-bar');

  const weekSel = make('select');
  weekSel.append(make('option', '全部 8 周'));
  WEEKS.forEach((w, i) => weekSel.append(make('option', `第 ${i + 1} 周 · ${w}`)));
  weekSel.selectedIndex = qaFilters.week;
  weekSel.onchange = () => {
    qaFilters.week = weekSel.selectedIndex;
    render();
  };

  const tracks = ['全部赛道', ...new Set(QA.map((x) => x.track))];
  const trackSel = make('select');
  tracks.forEach((t) => trackSel.append(make('option', t)));
  trackSel.value = qaFilters.track || '全部赛道';
  trackSel.onchange = () => {
    qaFilters.track = trackSel.selectedIndex ? trackSel.value : '';
    render();
  };

  const mastSel = make('select');
  [
    ['', '全部掌握度'],
    ['unseen', '未刷'],
    ['1', '没答出'],
    ['2', '模糊'],
    ['3', '能讲清'],
  ].forEach(([val, txt]) => {
    const o = make('option', txt);
    o.value = val;
    mastSel.append(o);
  });
  mastSel.value = qaFilters.mastery;
  mastSel.onchange = () => {
    qaFilters.mastery = mastSel.value;
    render();
  };

  const priSel = make('select');
  ['全部优先级', 'P0', 'P1'].forEach((p) => priSel.append(make('option', p)));
  priSel.value = qaFilters.priority || '全部优先级';
  priSel.onchange = () => {
    qaFilters.priority = priSel.selectedIndex ? priSel.value : '';
    render();
  };

  const searchInp = document.createElement('input');
  searchInp.type = 'search';
  searchInp.placeholder = '搜题干、答案、追问或术语';
  searchInp.value = qaFilters.search;
  searchInp.oninput = () => {
    qaFilters.search = searchInp.value;
    renderBankListOnly();
  };

  row.append(weekSel, trackSel, mastSel, priSel, searchInp);
  bar.append(row);

  const infoRow = make('div', '', 'meta-line');
  const countSpan = make('span', '', '');
  countSpan.id = 'bankCount';
  const randBtn = make('button', '🎲 将当前筛选抽 5 题进入刷题', 'primary', () => {
    const filtered = getFilteredQA();
    if (!filtered.length) return showToast('当前筛选下没有题目');
    view = 0;
    queueMode = 'mock5';
    activeQueue = [...filtered].sort(() => Math.random() - 0.5).slice(0, 5).map((x) => x.id);
    queueIndex = 0;
    render();
  });
  infoRow.append(countSpan, randBtn);
  bar.append(infoRow);
  app.append(bar);

  const list = make('div', '');
  list.id = 'bankList';
  app.append(list);
  renderBankListOnly();
}

function getFilteredQA() {
  const term = qaFilters.search.trim().toLowerCase();
  return QA.filter((item) => {
    if (qaFilters.week && item.week !== qaFilters.week) return false;
    if (qaFilters.track && item.track !== qaFilters.track) return false;
    if (qaFilters.priority && item.priority !== qaFilters.priority) return false;
    const rec = state.qa[item.id];
    if (qaFilters.mastery === 'unseen' && rec) return false;
    if (['1', '2', '3'].includes(qaFilters.mastery) && (!rec || String(rec.level) !== qaFilters.mastery)) {
      return false;
    }
    if (term) {
      const hay = [
        item.id,
        item.track,
        item.question,
        item.thinkHint,
        item.answer,
        ...item.followUps.map((f) => f.q + ' ' + f.a),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });
}

function renderBankListOnly() {
  const list = q('#bankList');
  if (!list) return;
  const rows = getFilteredQA();
  q('#bankCount').textContent = `共匹配 ${rows.length} 道题（默认遮盖答案，点击按需展开）`;
  list.replaceChildren();
  if (!rows.length) {
    list.append(make('article', '当前条件下没有匹配题目。', 'card'));
    return;
  }
  for (const item of rows) {
    list.append(renderQuestionCard(item, { showNav: false }));
  }
}

function changeNewsState(id, nextState, undo = false) {
  const old = state.news[id] || 0;
  if (nextState === 0) delete state.news[id];
  else state.news[id] = nextState;
  markChange('news', id);
  saveState(true);
  render();
  if (!undo) {
    const msgs = ['已移回收件箱', '已保留到收藏', '已移到回收站'];
    showToast(msgs[nextState], () => changeNewsState(id, old, true));
  }
}

function renderNewsView(app, lane) {
  const today = getBJTDateStr(0);
  const lanePool = NEWS.filter((r) => r.lane === lane);

  const headPanel = make('section', '', 'panel');
  const desc =
    lane === 'engineering'
      ? '⚡ 聚焦面试加分与工程落地（RAG / Agent / Java+AI / 推理与训练坑点）。建议每天精读 3～5 条，不需要全背。'
      : '🌐 保留全部前沿 AI 新品、科研与高手用法（增加经验与阅历），独立分区避免干扰刷题。';
  const descP = make('p', desc, '');
  descP.style.margin = '0 0 10px';
  descP.style.fontSize = '14px';
  headPanel.append(descP);

  // 来源快筛（修复：点击重置 mode=0）
  const laneSources = [...new Set(lanePool.map((r) => r.src).filter(Boolean))];
  const scopeDet = make('details', '', 'scope');
  scopeDet.append(make('summary', `查看本区来源 (${laneSources.length} 个)`));
  const srcWrap = make('div', '');
  srcWrap.id = 'sources';
  for (const s of laneSources) {
    srcWrap.append(
      make('button', s, '', () => {
        newsMode = 0;
        newsFilters = { cat: '', level: '', search: s };
        render();
      })
    );
  }
  scopeDet.append(srcWrap);
  headPanel.append(scopeDet);

  // 收件箱 / 已保留 / 回收站
  const sub = make('div', '', 'subtabs');
  ['收件箱', '已保留', '回收站'].forEach((label, i) => {
    const cnt = lanePool.filter((r) => (state.news[r.id] || 0) === i).length;
    sub.append(
      make('button', `${label} ${cnt}`, i === newsMode ? 'ghost active' : 'ghost', () => {
        newsMode = i;
        render();
      })
    );
  });
  headPanel.append(sub);

  // 过滤栏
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
    sInp.placeholder = '搜标题、精读、来源';
  sInp.value = newsFilters.search;
  sInp.oninput = () => {
    newsFilters.search = sInp.value;
    renderNewsListOnly(lane, today);
  };

  const cntSpan = make('span', '', '');
  cntSpan.id = 'newsCount';
  cntSpan.style.fontSize = '13px';
  cntSpan.style.color = 'var(--muted)';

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

  q('#newsCount').textContent = `${rows.length} 条 · 最新优先`;
  list.replaceChildren();

  if (!rows.length) {
    const empty = make('article', '', 'card');
    const msg =
      newsFilters.search || newsFilters.cat || newsFilters.level
        ? '当前筛选条件下没有匹配条目。'
        : ['本区收件箱已经全部处理完！', '点「☆ 保留」的文章会收在这里。', '回收站是空的。'][newsMode];
    empty.append(make('p', msg));
    if (newsMode !== 0 || newsFilters.search || newsFilters.cat || newsFilters.level) {
      empty.append(
        make('button', '重置筛选并返回收件箱', '', () => {
          newsMode = 0;
          newsFilters = { cat: '', level: '', search: '' };
          render();
        })
      );
    }
    list.append(empty);
    return;
  }

  for (const r of rows) {
    const card = make('article', '', 'card');
    card.id = r.id;

    const top = make('div', '', 'meta-line');
    const whenTxt = r.date ? r.date + (r.clock ? ' ' + r.clock : ' · 仅日期') : '未标发布日期';
    const when = make('time', whenTxt, 'time-txt');
    if (r.date) when.dateTime = r.date + (r.clock ? 'T' + r.clock + ':00+08:00' : '');

    const srcBtn = make('a', '查看原文 ↗', 'source-btn');
    srcBtn.href = r.url;
    srcBtn.target = '_blank';
    srcBtn.rel = 'noopener noreferrer';
    top.append(when, srcBtn);

    const by = make('div', '', 'badges');
    by.style.marginTop = '8px';
    const lvTag = r.level === '立即采用' ? 'm3' : r.level === '暂时跳过' ? 'm1' : 'm2';
    by.append(make('span', r.cat, 'tag t3'), make('span', r.level, 'tag ' + lvTag), make('span', r.src, 'tag t1'));
    if (r.date) {
      const age = Math.floor((Date.parse(today) - Date.parse(r.date)) / 86400000);
      if (age >= 30) by.append(make('span', `历史资料 · ${age} 天前`, 'tag'));
    } else {
      by.append(make('span', '常青参考', 'tag'));
    }
    if (r.extra) {
      const ex = make('a', '对照来源 ↗');
      ex.href = r.extra;
      ex.target = '_blank';
      ex.rel = 'noopener noreferrer';
      ex.style.fontSize = '13px';
      by.append(ex);
    }

    card.append(top, by, make('h2', r.title), make('p', r.body));
    if (r.tip) card.append(make('p', r.tip));

    const rowBtns = make('div', '', 'actions-row');
    rowBtns.append(readingButton(r, '精读', '精读'));
    if (r.fullHtml?.trim() || r.zhFull?.trim()) {
      const fullBtn = readingButton(r, '全文', '全文', 'full');
      fullBtn.classList.add('full-read-btn');
      rowBtns.append(fullBtn);
    }
    if (cloudUnlocked && notebook) rowBtns.append(notebook.action(r));
    card.append(rowBtns);

    if (r.prompt) {
      const pDet = make('details', '', 'readmore');
      pDet.append(make('summary', '直接用这条 AI 指令'));
      pDet.append(make('p', r.prompt));
      pDet.append(make('button', '复制指令', '', () => copyText(r.prompt, '指令已复制')));
      card.append(pDet);
    }

    const footer = make('div', '', 'card-footer');
    if (newsMode !== 2) footer.append(make('button', '删除', 'danger', () => changeNewsState(r.id, 2)));
    if (newsMode !== 0) footer.append(make('button', newsMode === 2 ? '恢复到收件箱' : '移回收件箱', 'ghost', () => changeNewsState(r.id, 0)));
    if (newsMode !== 1) footer.append(make('button', '☆ 保留', '', () => changeNewsState(r.id, 1)));
    card.append(footer);
    list.append(card);
  }
}

const reader = q('#reader');
const readerScroll = q('#readerScroll');
const wideReader = matchMedia('(min-width:1100px)');
let readingFrom = null;
let lockedY = 0;

function readingButton(r, label, kind, tab = 'digest') {
  const btn = make('button', label, 'open-reading', () => openReader(btn, r, kind, tab));
  btn.type = 'button';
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
    // The list may have scrolled independently since the article was opened.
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
  const hasFull = Boolean(r.fullHtml?.trim() || r.zhFull?.trim());
  const activeTab = hasFull && (initialTab === true || initialTab === 'full') ? 'full' : 'digest';
  readingFrom?.setAttribute('aria-expanded', 'false');
  readingFrom = btn;
  btn.setAttribute('aria-expanded', 'true');
  q('.reader-bar .note-action')?.remove();
  if (cloudUnlocked && notebook) q('#readerTop').before(notebook.action(r));
  q('#readerKind').textContent = kind === '关联工程案例' ? kind : r.cat || '阅读';
  const heading = make('h2', r.title);
  heading.id = 'readerTitle';
  const meta = make('div', '', 'reader-meta');
  meta.append(make('div', [r.src, r.date || '未标发布日期', r.clock].filter(Boolean).join(' · ')));
  const srcLink = make('a', '查看原文 ↗');
  srcLink.href = r.url;
  srcLink.target = '_blank';
  srcLink.rel = 'noopener noreferrer';
  meta.append(srcLink);

  if (hasFull) {
    const tabs = make('div', '', 'reader-tabs');
    for (const [tab, label] of [['digest', '精读'], ['full', '全文']]) {
      const selected = tab === activeTab;
      const control = make('button', label, selected ? 'active' : '', () => openReader(btn, r, kind, tab));
      control.type = 'button';
      control.setAttribute('aria-pressed', String(selected));
      tabs.append(control);
    }
    meta.append(tabs);
  }

  const host = make('div', '', 'readmore');
  if (activeTab === 'digest' && kind === '关联工程案例') {
    host.append(make('p', r.body));
    if (r.tip) host.append(make('p', r.tip));
  }
  renderArticleContent(host, r, activeTab);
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
reader.addEventListener('cancel', e => { e.preventDefault(); closeReader(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.querySelector('#notebook[open]') && reader.open && !q('#imgLightbox')?.open) {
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
        if (i === 0 && !activeQueue.length) activeQueue = buildTodayQueue();
        render();
        window.scrollTo(0, 0);
      })
    );
  });

  if (cloudUnlocked && notebook) routesEl.append(make('button','笔记','notebook-link',()=>notebook.open()));
  q('#examDateInput').value = state.examDate || getBJTDateStr(60);
  const app = q('#app');
  app.replaceChildren();

  if (view === 0) renderTodayView(app);
  else if (view === 1) renderBankView(app);
  else if (view === 2) renderNewsView(app, 'engineering');
  else renderNewsView(app, 'horizon');
}

q('#stamp').textContent = `构建于 ${BUILD_STAMP} 北京时间`;
q('#examDateInput').onchange = (e) => {
  if (e.target.value) {
    state.examDate = e.target.value;
    markChange('examDate');
    saveState(true);
    render();
    showToast('已更新面试目标日期');
  }
};

function downloadFile(filename, text) {
  const blob = new Blob([text], { type: 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

q('#exportState').onclick = () => {
  downloadFile(
    `ai-study-backup-${getBJTDateStr(0)}.json`,
    JSON.stringify({ format: STATE_KEY, state }, null, 2)
  );
};

q('#exportMD').onclick = () => {
  const saved = NEWS.filter((r) => state.news[r.id] === 1);
  if (!saved.length) return showToast('还没有点「保留」的文章');
  const md = saved
    .map(
      (r) =>
        `## ${r.title}\n\n${r.date} ${r.clock} [${r.src}](${r.url})\n\n` +
        [r.body, r.tip, r.zh, r.zhFull, r.prompt, r.extra].filter(Boolean).join('\n\n')
    )
    .join('\n\n---\n\n');
  downloadFile(`ai-study-saved-${getBJTDateStr(0)}.md`, md);
};

q('#restoreBtn').onclick = () => q('#fileInput').click();
q('#fileInput').onchange = async (e) => {
  try {
    const raw = await e.target.files[0].text();
    const parsed = JSON.parse(raw);
    if (parsed.format === STATE_KEY && parsed.state) {
      state = mergeStates(state, parsed.state);
      saveState(true);
      render();
      showToast('已合并恢复全部刷题与收藏进度');
    } else if (parsed.format === LEGACY_KEY && parsed.state) {
      for (const [id, v] of Object.entries(parsed.state)) {
        if (!Object.hasOwn(state.changedAt.news, id) && NEWS_BY_ID.has(id) && (v === 1 || v === 2)) {
          state.news[id] = v;
          markChange('news', id);
        }
      }
      saveState(true);
      render();
      showToast('已兼容导入旧版收藏选择');
    } else {
      throw new Error('bad format');
    }
  } catch {
    showToast('导入失败，请检查 JSON 备份文件格式');
  } finally {
    e.target.value = '';
  }
};

window.addEventListener('storage', (e) => {
  if (e.key === STATE_KEY && e.newValue) {
    try {
      const incoming = JSON.parse(e.newValue);
      state = mergeStates(incoming, state);
      if (JSON.stringify(state) !== JSON.stringify(incoming)) saveState(false);
      render();
    } catch {}
  }
});

function handleHash() {
  closeReader(false);
  const hash = location.hash.slice(1);
  if (!hash) return;
  if (hash === 'bank') {
    view = 1;
    render();
    return;
  }
  if (QA_BY_ID.has(hash)) {
    view = 0;
    queueMode = 'single';
    activeQueue = [hash];
    queueIndex = 0;
    render();
    return;
  }
  const found = NEWS_BY_ID.get(hash);
  if (found) {
    view = found.lane === 'engineering' ? 2 : 3;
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

/*NOTE_APP*/
activeQueue = buildTodayQueue();
render();
measureNav();
handleHash();
window.addEventListener('hashchange', handleHash);
initCloudSync();
</script>
</body>
</html>
