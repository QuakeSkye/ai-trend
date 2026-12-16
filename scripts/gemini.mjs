import {env,curl,proxy} from './source.mjs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
export const model=process.env.GEMINI_MODEL||env.GEMINI_MODEL||'gemini-3.8-flash'
export const effort=(process.env.GEMINI_THINKING_LEVEL||env.GEMINI_THINKING_LEVEL||'low').toLowerCase()
export async function api(method,payload){
 const secret=process.env.GEMINI_API_KEY||env.GEMINI_API_KEY
 if(!secret||!/^[\w.-]+$/.test(secret))throw Error('API key not configured')
 const args=['-sS','--max-time','150','--compressed',...(proxy?['-x',proxy]:[]),'-H','@-','-H','Content-Type: application/json']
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
export async function generateText(prompt,selected=model,level=effort){
 if(!/^[a-z0-9.-]+$/.test(selected))throw Error('invalid model')
 const result=await api('models/'+selected+':generateContent',{contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:0.2,thinkingConfig:{thinkingLevel:level},maxOutputTokens:16384}})
 const c=result.candidates?.[0]
 if(c?.finishReason!=='STOP')throw Error('generation incomplete '+c?.finishReason)
 const text=c.content.parts.filter(p=>!p.thought).map(p=>p.text||'').join('').trim()
 if(!text)throw Error('empty text response')
 return {text,model:result.modelVersion,usage:result.usageMetadata}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const models=(await api('models?pageSize=1000')).models.filter(x=>x.name.includes('flash')&&x.name.includes('3.')).map(x=>x.name)
 console.log('configured',model,effort,'available',models)
 if(models.includes('models/gemini-3.8-flash'))console.log(await generate('Return JSON {"ok":true}.','gemini-3.8-flash','low'))
}
