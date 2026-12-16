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
import {fetchUrlContext} from './gemini.mjs'
assert.equal(typeof fetchUrlContext, 'function', 'gemini.mjs 应导出 fetchUrlContext')
assert.equal(splitMarkdownChunks('a\n\n'.repeat(5000)).length, 1, '25KB 级长文应默认单次调用不分块')
const wf = fs.readFileSync(path.join(base, '.github', 'workflows', 'ai-study-pipeline.yml'), 'utf8')
assert(wf.includes('GEMINI_API_KEY') && wf.includes('scripts/run-pipeline.mjs'), 'GitHub Actions 工作流应配置完整')
console.log('PASS 65K single-shot chunking / url_context export / GitHub Actions workflow')
