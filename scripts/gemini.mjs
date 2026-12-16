import {env,curl,proxy} from './source.mjs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
export const model=process.env.GEMINI_MODEL||env.GEMINI_MODEL||'gemini-3.8-flash'
export const decisionModel=process.env.GEMINI_DECISION_MODEL||env.GEMINI_DECISION_MODEL||'gemini-decision-2'
export const effort=(process.env.GEMINI_THINKING_LEVEL||env.GEMINI_THINKING_LEVEL||'low').toLowerCase()
export async function api(method,payload){
 const secret=process.env.GEMINI_API_KEY||env.GEMINI_API_KEY
 if(!secret||!/^[\w.-]+$/.test(secret))throw Error('API key not configured')
 const args=['-sS','--max-time','240','--compressed',...(proxy?['-x',proxy]:[]),'-H','@-','-H','Content-Type: application/json']
 let f
 const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path')
 if(payload){f=path.join(os.tmpdir(),'ai-read-'+crypto.randomUUID()+'.json');fs.writeFileSync(f,JSON.stringify(payload),{mode:0o600});args.push('--data-binary','@'+f)}
 args.push('https://generativelanguage.googleapis.com/v1beta/'+method)
 try{return await new Promise((resolve,reject)=>{
 const p=spawn(curl,args,{windowsHide:true});let out=''
 p.stdout.setEncoding('utf8');p.stdout.on('data',x=>out+=x);p.stderr.resume()
 p.on('error',()=>reject(Error('curl failed')));p.stdin.on('error',()=>{});p.stdin.end('x-goog-api-key: '+secret+'\n')
 p.on('close',code=>{if(code)return reject(Error('network '+code))
 try{let r=JSON.parse(out);if(r.error)return reject(Error(r.error.code+' '+String(r.error.message).replaceAll(secret,'***').slice(0,160)));resolve(r)}catch{reject(Error('invalid API response'))}})
 })}finally{if(f&&fs.existsSync(f))fs.unlinkSync(f)}
}
export async function generate(prompt,selected=model,level=effort){
 if(!/^[a-z0-9.-]+$/.test(selected))throw Error('invalid model')
 const result=await api('models/'+selected+':generateContent',{contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:0.2,thinkingConfig:{thinkingLevel:level},responseMimeType:'application/json'}})
 const c=result.candidates?.[0]
 if(c?.finishReason!=='STOP')throw Error('generation incomplete '+c?.finishReason)
 const text=c.content.parts.filter(p=>!p.thought).map(p=>p.text||'').join('')
 let data;try{data=JSON.parse(text)}catch{throw Error('JSON parse failed')}
 return {data,model:result.modelVersion,usage:result.usageMetadata}
}
export async function decide(input,questions,selected=decisionModel){
 if(!/^[a-z0-9.-]+$/.test(selected))throw Error('invalid decision model')
 const result=await api('decisions',{model:selected,input,questions})
 if(result?.prompt_feedback?.block_reason)throw Error('decision blocked: '+result.prompt_feedback.block_reason)
 if(!result?.answers)throw Error('empty decision answers')
 return {answers:result.answers,usage:result.usage,model:selected}
}
export async function searchWithGrounding(prompt,selected=model){
 if(!/^[a-z0-9.-]+$/.test(selected))throw Error('invalid model')
 const result=await api('models/'+selected+':generateContent',{contents:[{role:'user',parts:[{text:prompt}]}],tools:[{google_search:{}}],generationConfig:{temperature:0,thinkingConfig:{thinkingLevel:'low'},maxOutputTokens:8192}})
 const c=result.candidates?.[0]
 const text=(c?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('')
 const chunks=c?.groundingMetadata?.groundingChunks||[]
 return {text,chunks}
}
export async function generateText(prompt,selected=model,level=effort){
 if(!/^[a-z0-9.-]+$/.test(selected))throw Error('invalid model')
 const result=await api('models/'+selected+':generateContent',{contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:0.2,thinkingConfig:{thinkingLevel:level},maxOutputTokens:65536}})
 const c=result.candidates?.[0]
 if(c?.finishReason!=='STOP')throw Error('generation incomplete '+c?.finishReason)
 const text=c.content.parts.filter(p=>!p.thought).map(p=>p.text||'').join('').trim()
 if(!text)throw Error('empty text response')
 return {text,model:result.modelVersion,usage:result.usageMetadata}
}
export async function fetchUrlContext(url,selected=model,level=effort){
 if(!/^https:\/\//i.test(url))throw Error('非 HTTPS')
 if(!/^[a-z0-9.-]+$/.test(selected))throw Error('invalid model')
 const prompt='Fetch and extract the main article content from this URL: '+url+'\n'+
 'Rules:\n'+
 '1. Output ONLY the extracted article content in clean Markdown (first line `# Title`, followed by headings, paragraphs, lists, code blocks, and tables) in the original language.\n'+
 '2. Do NOT summarize, translate, or fabricate any content from memory.\n'+
 '3. If the URL cannot be retrieved, is blocked by anti-bot/login/paywall, or returns no readable main text, output ONLY `FETCH_FAILED`.'
 const result=await api('models/'+selected+':generateContent',{contents:[{role:'user',parts:[{text:prompt}]}],tools:[{urlContext:{}}],generationConfig:{temperature:0.1,thinkingConfig:{thinkingLevel:level},maxOutputTokens:32768}})
 const c=result.candidates?.[0]
 const urlMeta=c?.urlContextMetadata?.urlMetadata||c?.url_context_metadata?.url_metadata||[]
 if(urlMeta.length&&!urlMeta.some(m=>String(m.urlRetrievalStatus||m.url_retrieval_status||'').includes('SUCCESS'))){
  const st=urlMeta.map(m=>m.urlRetrievalStatus||m.url_retrieval_status||'UNKNOWN').join(',')
  throw Error('URL Context 抓取失败: '+st)
 }
 if(c?.finishReason!=='STOP')throw Error('urlContext incomplete '+c?.finishReason)
 let text=(c.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('').trim()
 const fence=text.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i)
 if(fence)text=fence[1].trim()
 if(!text||/^FETCH_FAILED\b/i.test(text)||text.length<250)throw Error('URL Context 正文不足或受限')
 const mTitle=text.match(/^#\s+(.+)$/m)
 const title=mTitle?mTitle[1].trim():''
 return {title,articleMd:text,text,model:result.modelVersion||selected,urlMetadata:urlMeta}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const models=(await api('models?pageSize=1000')).models.filter(x=>x.name.includes('flash')&&x.name.includes('3.')).map(x=>x.name)
 console.log('configured',model,effort,'available',models)
 if(models.includes('models/gemini-3.8-flash'))console.log(await generate('Return JSON {"ok":true}.','gemini-3.8-flash','low'))
}
