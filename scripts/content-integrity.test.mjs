import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {base, cache, read, key, extract} from './source.mjs'
import {sameArticle, cleanArticle} from './article-content.cjs'
import {layout, loadFullTranslation} from './layout.cjs'

const url = 'https://gemini.google/overview/agent'
const doc = read(path.join(cache, key(url)+'.src.json'))
assert(sameArticle(doc.text, doc.articleMd))
assert(!sameArticle(doc.text, 'ご紹介 今すぐアップグレードして'.repeat(70)))
assert.equal(loadFullTranslation(url,{...doc,articleMdHash:'obsolete'}), null)
assert.equal(loadFullTranslation(url,{...doc,articleMd:'wrong redirect'}), null)
const rendered = layout({url,zh:'示例'})
assert.match(rendered.fullHtml,/修改日历/)
assert.doesNotMatch(rendered.fullHtml,/YouTube Premium|Nano Banana|Google AI Ultra|<img/)
assert.deepEqual(rendered.images,[])
const blog = 'https://blog.google/sample'
const sentence = 'The model checks calendar conflicts before drafting a reply. '
const result = extract('<html><body><article><p>'+sentence.repeat(12)+'</p><h2>Get the latest news from Google in your inbox</h2><p>Subscribe now. You can unsubscribe later.</p></article></body></html>', blog)
for (const text of [result.text,result.articleMd]) {
  assert.match(text,/calendar/)
  assert.doesNotMatch(text,/Subscribe now/)
}
const real = '## 如何在收件箱中管理订阅\n\n订阅和退订都需要同步账号状态。'
assert.equal(cleanArticle(blog,real),real)
assert.equal(cleanArticle('https://openai.com/example','正文\n## 继续阅读\n\n[[IMG:3]]\n\n研究'), '正文')
const archive = path.join(base,'知识库','资料','gemini-google-overview-agent.md')
const content = fs.readFileSync(archive,'utf8')
assert.match(content,/## 原文全译\n/)
assert.doesNotMatch(content,/YouTube Premium|Google AI Ultra|!\[/)
console.log('PASS article identity, exact cache binding, boilerplate removal and image-free archive')

const newsletter='https://www.lennysnewsletter.com/p/how-i-ai-gpt-63-astra-review-how'
const text=layout({url:newsletter,zh:''}).fullHtml
assert.doesNotMatch(text,/WorkOS|Vanta|本期赞助商|即刻收听|下周见/)
assert.match(text,/Claire/)
assert.match(text,/Metaview/)
assert.match(text,/Slack Agent/)
const sample='正文\nBrought to you by:\n\nTestCo—Buy now\n\nAnother—More sales\n\nNext section'
assert.equal(cleanArticle(newsletter,sample),'正文\n\nNext section')
assert.equal(cleanArticle('https://example.org/',sample),sample)
console.log('PASS podcast sponsor removal with both episodes preserved')
