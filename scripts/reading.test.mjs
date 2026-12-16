import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {base,read,files,cache,key} from './source.mjs'
import {validate,prepare} from './reading.mjs'
import {model,effort} from './gemini.mjs'
import {extract} from './source.mjs'
import {parseHTML} from 'linkedom'
const html=fs.readFileSync(path.join(base,'开始学习.html'),'utf8')
const rows=JSON.parse(html.match(/const NEWS = (.*);/)[1])
assert.equal(rows.length,files().flatMap(read).length)
assert.equal(new Set(rows.map(x=>x.id)).size,rows.length)
assert(rows.every(r=>r.reading&&r.zh&&r.zh.includes('【')))
assert.deepEqual([model,effort],['gemini-3.8-flash','low'])
for(const r of rows){
 const md=fs.readFileSync(path.join(base,'知识库','资料',r.id+'.md'),'utf8')
 assert(md.includes(r.title)&&md.includes(r.zh.split('\n').at(-1)))
}
const ibm=rows.find(x=>x.id==='ibm-proginf')
const s=prepare(ibm,read(path.join(cache,key(ibm.url)+'.src.json')))
assert(s.size>12000&&s.lines.at(-1).includes('latency'))
assert.throws(()=>prepare(ibm,{url:ibm.url,text:'HN score=95, comments=66'}))
assert.throws(()=>validate(s,{title:'无证据',body:'短文',sections:[]}))
const bad={title:'不匹配',body:'内容',sections:Array(5).fill({line:2,proof:'this is totally fabricated',heading:'标题',explain:'这是反例'})}
assert.throws(()=>validate(s,bad),/证据未匹配/)
assert(ibm.zh.includes('631')&&ibm.zh.includes('175'))
assert(!rows.find(r=>r.id==='gemini-google-overview-agent').title.includes('Antigravity'))
const rust=rows.find(x=>x.id==='messages-rust')
const {document}=parseHTML('<html><body></body></html>')
const render=new Function('document',html.slice(html.indexOf('function appendReading('),html.indexOf('function getBJTDateStr('))+';return appendReading')(document)
render(document.body,rust.zh)
assert.equal(document.querySelectorAll('tbody tr').length,5)
assert(document.querySelector('table').textContent.includes('99.6%'))
assert(html.includes('id="backTop"')&&html.includes('.main-nav{position:sticky'))
assert(extract('<article><p>'+'正文'.repeat(240)+'</p><img alt="The last data point on this chart was 99.6%"></article>').text.includes('99.6%'))
const sample={kind:'长文',lines:Array(6).fill('the best result was 24%')}
const good={title:'测试',body:'内容',sections:['decision','case','mechanism','limits','case','case'].map((role,i)=>({role,line:i+1,heading:'测试',explain:'正文'.repeat(120),proof:sample.lines[i]})),metrics:[{name:'匹配',value:'24%',scope:'样本',line:1,proof:sample.lines[0]}]}
assert(validate(sample,good).includes('| 匹配 | 24%'))
good.metrics[0].value='25%'
assert.throws(()=>validate(sample,good),/指标证据不足/)
console.log('PASS',rows.length,'HTML/Markdown · table · alt · evidence · navigation markup · model settings')

import {format, formatWithImages} from './layout.cjs'
assert.equal(parseHTML(rust.formatted).document.querySelectorAll('tbody tr').length,5)
assert(format('**重点**').includes('<strong>重点</strong>'))
assert(!format('<script>oops</script> [x](javascript:alert(1)) ![x](https://example.com)').match(/<script|href="javascript:|<img/))
assert(!html.includes('点击联网查看'), '应移除假折叠点击联网查看配图')
assert(!html.includes('translate.google.com/translate'), '应移除外部 Google 翻译跳转')
assert(html.includes('reader-tabs')&&html.includes('article-fig')&&html.includes('renderArticleContent(host, r, activeTab)'))
assert(rows.every(r=>r.images.every(x=>x.url.startsWith('https://'))))
const withFull = rows.filter(r => r.fullHtml && r.fullHtml.includes('article-fig'))
assert(withFull.length >= 40, '含图全文译文数量不足: ' + withFull.length)
assert(ibm.fullHtml && ibm.fullHtml.includes('<img src="https://'), 'ibm-proginf 应包含自动加载的全文配图')
const ibmMd = fs.readFileSync(path.join(base, '知识库', '资料', 'ibm-proginf.md'), 'utf8')
assert(ibmMd.includes('## 原文全译（含图）') && ibmMd.includes('!['), 'Markdown 知识库应归档带图原文全译')
const secCheck = formatWithImages('安全测试\n\n[[IMG:1]]\n\n![evil](https://evil.example/x.png)', [{id: 1, url: 'https://ok.example/a.png', caption: '合法插图'}])
assert(secCheck.includes('<img src="https://ok.example/a.png"') && !secCheck.includes('<img src="https://evil.example'))
assert(secCheck.includes('class="fig-zoom-btn"') && !/<a[^>]*>\s*<img\b/i.test(secCheck), '文章配图应使用页内放大按钮，不应被 <a> 链接包裹')
assert(html.includes('id="imgLightbox"') && html.includes('function openLightbox('), '阅读器应包含页内图片灯箱预览组件')
console.log('PASS Markdown / auto-loaded figures / full translation / archive / lightbox · withFull=' + withFull.length)

import {splitMarkdownChunks} from './translate-full.mjs'
import {fetchUrlContext, decide, decisionModel} from './gemini.mjs'
assert.equal(typeof fetchUrlContext, 'function', 'gemini.mjs 应导出 fetchUrlContext')
assert.equal(typeof decide, 'function', 'gemini.mjs 应导出 decide')
assert.equal(decisionModel, 'gemini-decision-2', '默认决策模型应为 gemini-decision-2')
assert.equal(splitMarkdownChunks('a\n\n'.repeat(5000)).length, 1, '25KB 级长文应默认单次调用不分块')
const wf = fs.readFileSync(path.join(base, '.github', 'workflows', 'ai-study-pipeline.yml'), 'utf8')
assert(wf.includes('GEMINI_API_KEY') && wf.includes('scripts/run-pipeline.mjs'), 'GitHub Actions 工作流应配置完整')
console.log('PASS 65K single-shot chunking / url_context & decisionModel export / GitHub Actions workflow')

const opml = fs.readFileSync(path.join(base, 'AI.opml'), 'utf8')
assert(opml.includes('https://news.smol.ai/rss.xml'), 'AI.opml 应包含 smol.ai AINews 免费源')
assert(
  opml.includes('https://www.bestblogs.dev/zh/feeds/rss?category=ai&amp;minScore=85&amp;timeFilter=1w&amp;featured=y') &&
    opml.includes('https://www.bestblogs.dev/zh/feeds/rss?category=programming&amp;minScore=85&amp;timeFilter=1w&amp;featured=y'),
  'AI.opml 应包含合法 XML 转义的 BestBlogs 公开精选源'
)
const noisyHtml = `<!doctype html>
<html>
<head><title>KV Cache Optimization - Tech Blog</title></head>
<body>
  <header><nav><a href="/">Home</a><a href="/pricing">Pricing</a></nav></header>
  <div class="cookie-banner">Accept all cookies to continue browsing this site.</div>
  <aside class="sidebar">Subscribe to our newsletter for weekly updates!</aside>
  <article>
    <h1>KV Cache Optimization in Production</h1>
    <p>When serving long-context LLM requests across distributed GPU workers, prefix caching and KV cache reuse directly govern time-to-first-token latency and memory bandwidth pressure. Without deterministic cache eviction and block-aligned page tables, multi-tenant inference clusters suffer severe tail latency spikes during burst traffic.</p>
    <p>In our production benchmark across 64 H100 nodes, moving from naive LRU eviction to radix-tree prefix sharing reduced median TTFT by 42% while keeping throughput stable at 18,400 tokens/sec under mixed agentic workloads.</p>
    <pre><code>const blockSize = 16;
function alignTokens(len) { return Math.floor(len / blockSize) * blockSize; }</code></pre>
    <table>
      <thead><tr><th>Strategy</th><th>TTFT p50</th><th>Throughput</th></tr></thead>
      <tbody><tr><td>Naive LRU</td><td>410ms</td><td>14200 tok/s</td></tr><tr><td>Radix Prefix</td><td>238ms</td><td>18400 tok/s</td></tr></tbody>
    </table>
    <figure>
      <img src="https://example.com/chart.png" alt="Architecture chart showing 42% speedup across H100 nodes" width="800" height="450">
      <figcaption>Fig 1: Prefix sharing latency breakdown</figcaption>
    </figure>
  </article>
  <div class="related-posts"><h3>Related Posts</h3><p>Check out other posts here.</p></div>
</body>
</html>`
const defRes = extract(noisyHtml, 'https://example.com/posts/kv-cache')
assert.equal(defRes.extractor, 'defuddle', '现代网页应优先使用 Defuddle 提取正文')
assert(!defRes.text.includes('Accept all cookies') && !defRes.text.includes('Subscribe to our newsletter'), 'Defuddle 应剔除 cookie 横幅与侧边栏噪声')
assert(defRes.text.includes('42% speedup') && defRes.text.includes('18,400 tokens/sec'), 'Defuddle 应完整保留正文数据与图片 alt 说明')
assert(defRes.articleMd.includes('alignTokens') && defRes.articleMd.includes('| Radix Prefix | 238ms |'), 'Defuddle 应保留代码块与表格')
assert.equal(defRes.images.length, 1, 'Defuddle 应保留正文配图')
assert.equal(defRes.images[0].url, 'https://example.com/chart.png')
assert(defRes.articleMd.includes('[[IMG:1]]'), 'Defuddle 正文 Markdown 应保留 [[IMG:1]] 占位符')
console.log('PASS AI.opml free feeds & Defuddle extraction / noise removal / code / table / image markers')

const publicDistPath = path.join(base, 'cloudflare', 'dist', 'index.html')
assert(fs.existsSync(publicDistPath), 'cloudflare/dist/index.html 必须存在')
const publicDist = fs.readFileSync(publicDistPath, 'utf8')
const {PRIVATE_TEMPLATE} = await import('../cloudflare/src/private-workbench.generated.js')
assert(PRIVATE_TEMPLATE.includes('thariq-prototype') && PRIVATE_TEMPLATE.includes('I think the best way to build'))
assert(!PRIVATE_TEMPLATE.includes('/*QUOTES*/') && !PRIVATE_TEMPLATE.includes('/*ORIGINAL*/'))
assert(!html.includes('thariq-prototype') && !html.includes('/api/notes'))
const nb = fs.readFileSync(path.join(base,'scripts','notebook.js'),'utf8')
assert(nb.includes("http://127.0.0.1:11434/api/chat") && !/gemini|generativelanguage|localStorage\./i.test(nb))
assert(!/fetch\(['"]https:/.test(nb))
assert(publicDist.includes('translate="no"') && publicDist.includes('content="notranslate"'), '公开页应禁止翻译插件误触发')
assert.equal((publicDist.split('</style>')[0].match(/data:image\/jpeg;base64,/g)||[]).length,2)
assert(publicDist.includes('id="themeSwitch"') && !publicDist.includes('/*HOME_STYLE*/'))
const published = JSON.parse(publicDist.match(/const NEWS = (.*);\r?\nconst BUILD_STAMP = /)[1])
assert.deepEqual(published.map(r=>r.id), rows.map(r=>r.id))
assert(published.every(r=>!r.reading?.by))
const local = {news:{},changedAt:{}}
const changeArticle = new Function('state','storageBlocked','saveState','refreshAfterSave','showToast',
  publicDist.slice(publicDist.indexOf('function changeNewsState('),publicDist.indexOf('function renderNewsView('))+';return changeNewsState'
)(local,true,()=>{},()=>{},()=>{})
changeArticle('a',1)
const first = local.changedAt.a
changeArticle('b',2)
assert.equal(local.changedAt.a,first)
changeArticle('a',0,true)
assert(!local.news.a && local.changedAt.a > first && local.news.b === 2)
for(const page of [html,publicDist]) {
  assert(page.includes('id="readerSave"') && page.includes('id="splitHandle"'))
  assert.equal(page.split('function openLightbox(').length,2)
  for(const name of ['renderNewsListOnly','render']){
    const body=page.split('function '+name+'(')[1].split('\n}')[0]
    assert(!body.includes('closeReader('), name+' 刷新列表时不能关闭右侧正文')
    if(name==='renderNewsListOnly')assert(body.includes('relinkReaderCard()'))
  }
  const template = page.replace(/const NEWS = .*;/,'')
  for(const label of ['结构化中文精读','原文配图已按原位自动加载','中文全文翻译','reading?.by']) assert(!template.includes(label),label)
}
console.log('PASS published articles',published.length,'full text',published.filter(r=>r.fullHtml).length)
// Scan all rendered markup and code. First verify, then remove the two known
// JPEG payloads: random base64 triples such as Q01 are not question IDs.
let publicMarkup=publicDist
for(const image of ['glass.jpg','fiber.jpg']){
  const uri='data:image/jpeg;base64,'+fs.readFileSync(path.join(base,'assets','home',image)).toString('base64')
  assert(publicMarkup.includes(uri))
  publicMarkup=publicMarkup.replace(uri,'')
}
for (const forbidden of [
  '面试题库',
  '今日刷题',
  '8周题库',
  'const QA =',
  'examDate',
  '/api/auth',
  '/api/state',
  '/api/logout',
  'STUDY_PASSCODE',
  'passcode',
  '访问口令',
  '云端进度同步',
  'ADMIN_LOGIN_PATH',
  '/api/notes',
  'thariq-prototype',
  '127.0.0.1:11434',
  '记一笔',
  'Q01',
]) {
  assert(!publicMarkup.includes(forbidden), `公开静态产物零泄漏检查失败，发现敏感标识: ${forbidden}`)
}
assert(html.includes('translate="no"') && !html.includes('authModal'), '完整工作台应移除口令弹窗并禁止翻译插件误触发')
console.log('PASS Zero-leak public/private split audit on cloudflare/dist/index.html')
await import('./content-integrity.test.mjs')
