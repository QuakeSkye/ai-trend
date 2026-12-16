// Optional local evaluation. No external requests or private notes.
import fs from 'node:fs'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const js=fs.readFileSync(new URL('./notebook.js', import.meta.url),'utf8')
const localOnly=(url,options)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/chat')
  return fetch(url,options)
}
const extract=new Function('fetch',js.slice(js.indexOf('async function extract('),js.indexOf('  function edit('))+';return extract')(localOnly)
const t=JSON.parse(fs.readFileSync(new URL('../cache/read-v3/cb7b64f194874371a7c90a2e.src.json', import.meta.url),'utf8')).text.split('互动数据')[0]
const cases=[
['原帖',t],
['引用归属','甲的问题：是不是只要开缓存就能把延迟降一半？乙引用了丙的一句话：“肯定能省一半”。乙接着说：我不同意。我们还没测过。先固定输入长度，在同一台机器上分别跑冷缓存和热缓存各三十次，再比较首字延迟的中位数。'],
['无信息','好东西！太棒了，未来可期！新版本马上见，敬请期待，点个赞。'],
['边界', '只对内部测试环境做下面的实验。先在一台机器上记录五分钟基线，然后只改一个参数并复测。错误率高于 2% 时立即恢复旧参数。今天没有测生产环境，不要在生产环境试。'],
['观点','我还不清楚哪个工具最好。上周试了三个，各有优缺点，数据没留下，暂时不能下结论。']
];
for (const [name,material] of cases) {
  const start=performance.now()
  const x=await extract(material)
  console.log(name, Math.round(performance.now()-start)+'ms',x)
  if(name==='原帖') {
    assert(!/90%|电商|客服/.test(x.prompt))
    assert.equal(x.steps.split('\n').length,5)
    assert(/偏离|偏差/.test(x.steps.split('\n').at(-1)))
  }
  if(name==='边界') assert(x.prompt.includes('2%') && x.prompt.includes('内部'))
  if(name==='无信息'||name==='观点') assert(!x.steps && !x.prompt)
}
