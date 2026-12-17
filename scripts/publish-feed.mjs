import fs from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import {files,read} from './source.mjs'
const origin='https://study.coulson-finance.com'
const manifest='cache/publish-plan.json'
async function get(path) {
  const res=await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!res.ok) throw Error('Site HTTP '+res.status)
  return res
}
const extract = html => JSON.parse(html.match(/const NEWS = (.*);\r?\nconst BUILD_STAMP = /)[1])
const state=async()=> (await get('/api/feed')).json()
const meta=await state()
if(process.argv.includes('--prepare')){
  const base=files().flatMap(read).map(r=>r.id)
  const live=extract(await (await get('/')).text())
  if(!live.length || !meta.version) throw Error('Invalid public feed')
  const seed=live.filter(r=>!base.includes(r.id)&&!meta.ids.includes(r.id))
  fs.writeFileSync(manifest,JSON.stringify({base,seed,version:meta.version,urls:live.flatMap(r=>[r.url,r.extra]).filter(Boolean)}))
  console.log('Published',live.length,'pending migration',seed.length)
} else {
  const plan=read(manifest)
  if(plan.version!==meta.version) throw Error('Feed changed')
  const data=extract(fs.readFileSync('cloudflare/dist/index.html','utf8'))
  const rows=[...plan.seed,...data.filter(r=>!plan.base.includes(r.id)&&!plan.urls.includes(r.url))]
  for(const r of rows) for(const key of ['formatted','fullHtml']){
    r[key]=(r[key]||'').replace(/ (?:onerror|style)="[^"]*"/g,'')
  }
  const raw=read('cache/candidates-latest.json').totalRaw
  if(!process.env.ARTICLE_PUBLISH_TOKEN) throw Error('Missing article token')
  const res=await fetch(origin+'/api/feed',{method:'POST',redirect:'error',headers:{
    Authorization:'Bearer '+process.env.ARTICLE_PUBLISH_TOKEN,'Content-Type':'application/json'
  },body:JSON.stringify({version:plan.version,raw,rows})})
  if(!res.ok)throw Error('Publish HTTP '+res.status)
  const report=await res.json()
  console.log(report)
  for(let i=0;i<16;i++){
    await sleep(6000)
    if((await state()).version!==report.version) continue
    const live=extract(await (await get('/')).text())
    if(!rows.every(r=>live.some(a=>r.id===a.id))) continue
    console.log('Verified published articles',live.length)
    process.exit(0)
  }
  throw Error('Public verification timed out')
}
