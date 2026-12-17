// Only public article data is accepted. This endpoint never accepts a KV key or a template.
const KEY = 'published:feed:v1'
export async function loadFeed(env) {
  return await env.STUDY_KV.get(KEY,'json') || {version:'initial',rows:[]}
}
const web = s => typeof s === 'string' && /^https?:\/\/[^<>"\s]+$/i.test(s)
function safeMarkup(html) {
  if(typeof html !== 'string') return false
  for(const part of html.split('<').slice(1)) {
    const tag = part.slice(0,part.indexOf('>')+1)
    if(!/^\/?(?:h[1-6]|p|a|figure|button|img|figcaption|div|table|thead|tr|th|tbody|td|ol|li|strong|code|ul|blockquote|pre|br|em|hr)(?: (?:type|class|data-zoom-src|data-zoom-caption|aria-label|title|src|alt|loading|referrerpolicy|href|target|rel|start)="[^"<>]*")*>$/.test(tag)) return false
    for(const [,url] of tag.matchAll(/ (?:href|src|data-zoom-src)="([^"]*)"/g)) if(!web(url)) return false
  }
  return true
}
export function validRow(r) {
  return r && typeof r.id==="string" && typeof r.clock==="string" && /^[a-zA-Z0-9_-]{1,160}$/.test(r.id) && web(r.url) && (!r.extra || web(r.extra))
    && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && typeof r.title==='string' && r.title.trim()
    && safeMarkup(r.formatted) && safeMarkup(r.fullHtml)
}
export async function publish(req,env,json) {
  if(Number(req.headers.get('content-length'))>5000000) return json({},413)
  const input=await req.json().catch(()=>null)
  if(!Array.isArray(input?.rows) || input.rows.length>20 || !input.rows.every(validRow)
    || !Number.isSafeInteger(input.raw) || input.raw<1) return json({error:'invalid articles'},400)
  const previous=await loadFeed(env)
  if(input.version!==previous.version) return json({error:'stale version'},409)
  const ids=new Set(previous.rows.map(r=>r.id)), urls=new Set(previous.rows.map(r=>r.url))
  for(const row of input.rows) {
    if(ids.has(row.id)||urls.has(row.url)) return json({error:'duplicate article'},409)
    ids.add(row.id); urls.add(row.url)
  }
  const report={version:crypto.randomUUID(),updatedAt:new Date().toISOString(),raw:input.raw,added:input.rows.length}
  const rows=[...input.rows,...previous.rows]
  // Keep a bounded hot set within KV and Worker response limits.
  let size=0
  const limit=rows.findIndex(row=>(size+=new TextEncoder().encode(JSON.stringify(row)).length)>12000000)
  if(limit!==-1) return json({error:'archive required'},507)
  await env.STUDY_KV.put(KEY,JSON.stringify({...report,rows}))
  return json(report)
}
export function withFeed(html,feed) {
  if(!feed.rows.length) return html
  return html.replace(/const NEWS = (.*);\r?\nconst BUILD_STAMP = '[^']*';/,(_,data)=>{
    const base=JSON.parse(data), ids=new Set(base.map(r=>r.id)), urls=new Set(base.map(r=>r.url))
    const merged=[...base,...feed.rows.filter(r=>!ids.has(r.id)&&!urls.has(r.url))]
    merged.sort((a,b)=>String(b.date||'').concat(b.clock||'').localeCompare(String(a.date||'')+(a.clock||'')))
    const date=new Date(Date.parse(feed.updatedAt)+28800000).toISOString().slice(0,10)
    return 'const NEWS = '+JSON.stringify(merged).replace(/</g,'\\u003c')+";\nconst BUILD_STAMP = '"+date+"';"
  })
}
