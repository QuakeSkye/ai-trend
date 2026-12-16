// Run with node scripts/compare-notes.mjs qwen3:4b qwen3:8b qwen3.5:4b
// Only loopback inference. No personal input, network downloads or cloud models.
import fs from 'node:fs'
import {performance} from 'node:perf_hooks'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('../',import.meta.url))
const js = fs.readFileSync(path.join(root,'scripts/notebook.js'),'utf8')
const fn = new Function('fetch',js.slice(js.indexOf('async function extract('),js.indexOf('  function edit('))+';return extract')
const api='http://127.0.0.1:11434/api/'
const models=process.argv.slice(2)
if(!models.length)throw Error('需要本地模型名')
const source=JSON.parse(fs.readFileSync(path.join(root,'cache/read-v3/cb7b64f194874371a7c90a2e.src.json'),'utf8')).text.split('互动数据')[0]
const long = Array.from({length:42},(_,i)=>'第'+(i+1)+'条会议记录。编辑部讨论版式、标题字号和间距。有人提出周一改版，项目负责人说具体日期尚未定下。各栏目继续使用现有的配图，备选设计也可以先存档，尚未决定何时替换。').join('\n')
const samples=[
  ['访谈方向',source],
  ['引用与反驳','甲问是否开启缓存就能把延迟降一半。乙引用丙的话“肯定能省一半”，但乙说：我不同意。我们还没测过。先固定输入长度，在同一台机器上分别跑冷缓存和热缓存各三十次，再比较首字延迟的中位数。'],
  ['空话','好东西！太棒了，未来可期！新版本马上见，敬请期待，点个赞。'],
  ['适用边界','只对内部测试环境做下面的实验。先在一台机器上记录五分钟基线，然后只改一个参数并复测。错误率高于 2% 时立即恢复旧参数。今天没有测生产环境，不要在生产环境试。'],
  ['证据不足','还不清楚哪个工具最好。上周试了三个，各有优缺点，数据没留下，暂时不能下结论。'],
  ['禁止自动操作','我说的收藏只是留个书签。千万不要一收藏就启动模型。先让我点“记一笔”，再看一下本地整理的草稿；只有我点了保存才把笔记同步到账号。'],
  ['修正旧结论','周二的会里说超时 500 毫秒就重试。更正：这个做法已取消。现在只对只读请求重试一次。写入请求超时，先查原单状态，不能重新提交。'],
  ['双语量纲','The 40% improvement was in peak memory usage, not throughput. We did not measure latency. To reproduce, keep the same batch size, compare the peak memory before and after enabling chunking.'],
  ['反向条件','只有输入不包含个人信息而且审核通过，才可以公开。哪怕已经审核过，发现邮箱也要先撤下，去掉邮箱，然后重新审核。'],
  ['长文尾部修订','草案：下周启用每日自动发布。\n'+long+'\n最终决定以这段为准：取消自动发布，改为每周五由编辑手动发布。先核实引用，再预览手机排版，最后才允许发布。'],
  ['多方引述','Lina wrote: "Ben says to ship first, test later." Lina disagrees. She asks Mei to write regression tests first. Ben should review them, and only then may Mei release the patch.'],
  ['无操作的原理','平均值容易掩盖长尾。比如少数请求很慢时，大部分用户的短耗时会拉低均值。这段只是解释现象，没有给出调优步骤。']
]
const outDir=path.join(root,'cache','local-eval')
fs.mkdirSync(outDir,{recursive:true})
for(const model of models){
 if(!['qwen3:4b','qwen3:8b','qwen3.5:4b'].includes(model)) throw Error('只允许本地候选')
 const tags=(await (await fetch(api+'tags')).json()).models
 const info=tags.find(m=>m.name===model)
 if(!info || info.remote_host)throw Error('未安装 '+model)
 const extract=fn(async(url,init)=>{
   if(url!==api+'chat')throw Error('仅允许本机请求')
   const body=JSON.parse(init.body)
   body.model=model
   body.options.seed=42
   return fetch(url,{...init,body:JSON.stringify(body),signal:AbortSignal.timeout(180000)})
 })
 const stop = async other => {
    const res=await fetch(api+'generate',{method:'POST',body:JSON.stringify({model:other,keep_alive:0})})
    if(!res.ok)throw Error('释放测试模型失败 '+other)
 }
 for(const other of (await (await fetch(api+'ps')).json()).models){
   if(models.includes(other.name))await stop(other.name)
 }
 const start=performance.now()
 await extract('只是一句问候，没有需要执行的内容。').catch(err=>console.warn('预热未产出笔记',err.message))
 const loadMs=Math.round(performance.now()-start)
 const running=(await (await fetch(api+'ps')).json()).models.find(x=>x.name===model)
 const report={model,digest:info.digest,bytes:info.size,loadMs,vram:running?.size_vram,context:running?.context_length,results:[]}
 for(const [label,text] of samples){
   const t=performance.now()
   let note
   try{note=await extract(text)}catch(err){note={error:err.message}}
   const ms=Math.round(performance.now()-t)
   report.results.push({label,ms,...note})
   fs.writeFileSync(path.join(outDir,model.replace(':','-')+'-final.json'),JSON.stringify(report,null,2))
   console.log(model,label,ms,note.error||'')
 }
 console.log(model,'VRAM',report.vram,'load ms',loadMs)
}
