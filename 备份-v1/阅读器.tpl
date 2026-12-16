<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AI 早晚读</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f6fa;color:#182337;font:16px/1.8 "Microsoft YaHei",sans-serif}main{width:min(820px,94%);margin:0 auto 90px}header,nav,footer,.line,.filter{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between;padding:30px 4px 19px}h1{font-size:27px;letter-spacing:1px;margin:0;display:flex;align-items:center;gap:12px}i{font:italic 800 20px Arial;color:white;background:#2955ca;padding:9px;border-radius:12px}small,.line,a{font-size:14px;color:#59687f}button,select,input{font:inherit;font-size:14px;background:none;color:#475776;border:0;cursor:pointer;padding:7px 13px;border-radius:9px}button:hover,a:hover{background:#eaf0ff;color:#1747b5}button.active{background:#193665;color:white}nav{border-bottom:1px solid #dbe1eb;padding-bottom:14px;gap:4px}input,select{background:white;border:1px solid #dbe1eb;min-width:0}input{margin-left:auto;width:180px;cursor:text}.filter{margin:15px 0;justify-content:space-between}article{background:white;padding:23px 28px 18px;margin-bottom:16px;border:1px solid #e1e6ee;border-radius:16px;box-shadow:0 3px 8px #15315b04}h2{font-size:22px;line-height:1.5;margin:13px 0 8px}p{margin:8px 0;color:#344259}a{text-decoration:none;margin-left:auto;color:#2856bf}.tag{font-size:13px;border-radius:6px;background:#e9efff;color:#2952b2;padding:2px 8px;font-weight:bold}.t1{background:#e4f6ef;color:#087453}.t2{background:#f3ecff;color:#7549ac}.t3{background:#fff1db;color:#91540a}summary{cursor:pointer;color:#2655b9;font-size:14px;font-weight:bold}details{margin-top:15px;background:#f5f8ff;border-radius:10px;padding:10px 14px;font-size:15px}details button,.save{background:#e9efff;color:#234fb8;font-weight:bold}footer{margin-top:15px;justify-content:flex-end}footer button{border:1px solid #e0e6ef}.danger:hover{background:#ffeded;color:#a22}#toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#142746;color:white;border-radius:10px;padding:8px 20px;white-space:nowrap;box-shadow:0 4px 14px #1233}#toast button{color:#c6dcff;text-decoration:underline}#toast button:hover{color:#173e95}#warn{color:#a03021}.muted{text-align:center;font-size:13px;color:#69788f} @media(max-width:620px){article{padding:17px}h2{font-size:20px}input{width:100%;margin-top:6px}header{padding:16px 0 10px}nav button{flex:1;padding:6px}a{margin-left:0}.line{gap:6px;font-size:13px}}
.source{background:#214fc1;color:white;border-radius:8px;padding:7px 15px;font-weight:700;white-space:nowrap}.source:hover{background:#14347e;color:white}.line time{font-size:16px;font-weight:700;color:#183761;font-variant-numeric:tabular-nums}.by{margin-top:13px;font-size:14px;display:flex;align-items:center;gap:9px;flex-wrap:wrap;color:#556783}.by a{margin-left:0;text-decoration:underline}.level{font-weight:700;color:#93521c}.yes{color:#067450}.no{color:#a33632}.scope{background:#e8eef8;margin:0 0 15px}.scope summary{color:#30486b}.scope a{text-decoration:underline}.rule{font-size:13px;color:#526682;margin:0 0 12px}.filter{justify-content:flex-start}.filter small{margin-left:auto}.age{color:#687687;font-size:13px}header{padding-bottom:10px}.line{justify-content:space-between}.line a{margin-left:auto}.line time{letter-spacing:.2px}#list article{scroll-margin:10px}@media(max-width:500px){.line time{font-size:14px}.source{padding:6px 10px}.filter small{width:100%}.filter{gap:6px}}
.readmore{background:#eff5ff;padding:14px 18px;font-size:16px}.readmore summary{font-size:16px}.readmore p{margin:14px 0}.readmore small{color:#526581}.readmore[open]{border-left:3px solid #2955ca}.source{font-size:14px}article:target{border-color:#6289de}
</style><main><header><h1><i>AI</i>早晚读</h1><small id="stamp"></small></header>
<details class="scope"><summary id="scopeTitle">来源与筛选范围</summary><p>日常优先查 OpenAI、Google / DeepMind、Grok、Anthropic、DeepSeek、Qwen 等官方发布与模型卡。再查 GitHub 更新、工程师博客、工作流访谈、开放论文及学术期刊。覆盖公开可核验的内容；不会持续读取全网、私密群、付费墙内文或所有社交动态。</p><p>下面是当前页面实际引用的来源，点击可直接筛选。官方测试只代表其测试条件，个人经验只作为方法参考。判断标签是编辑建议。</p><div id="sources"></div></details>
<style>
#routes{display:flex;gap:6px;flex-wrap:wrap;margin:18px 0}#routes button{font-weight:bold;padding:9px 13px;background:white;border:1px solid #dce4f5}#routes button.active{background:#214fc1;color:white}#routes button:hover{box-shadow:0 0 0 2px #a5b9ff}#summary{font-size:14px;color:#475776;margin-bottom:15px}.brief{color:#173d95;font-weight:bold}.interview h3{font-size:17px;color:#165449;margin:17px 0 5px}.interview a{margin-right:16px}#backup{background:white;border:1px solid #dbe1eb;margin:8px 0}#backup button{color:#1943ab;background:#edf3ff;margin:4px}#week{max-width:100%}[hidden]{display:none!important}#tabs button{white-space:nowrap}#weekline{display:flex;gap:9px;flex-wrap:wrap;margin:15px 0}#weekline input{flex:1;min-width:160px}.line{row-gap:6px}
</style>
<div id="routes"></div>
<div id="summary"></div>
<div id="weekline" hidden><select id="week" aria-label="面试周次"><option>全部 8 周</option></select><input id="ask" type="search" aria-label="搜索面试" placeholder="搜问题、答案或术语"></div>
<div id="feed">
<nav id="tabs"><input id="find" type="search" placeholder="搜索标题、内容、来源" aria-label="搜索"></nav>
<div class="filter"><select aria-label="按主题筛选"></select><select id="priority" aria-label="按建议筛选"><option>全部建议</option><option>立即采用</option><option>值得观察</option><option>暂时跳过</option></select><small id="count"></small></div>
<p class="rule">按原文发布时间从新到旧 ↓　精确时间为北京时间。只有日期时沿用来源标注，排在同日有时刻的内容后。无日期资料排末尾。</p>
</div>
<details id="backup"><summary>收藏管理 · 导出与恢复</summary><p>资料和面试答案已自动归档到本地知识库。个人保留和回收站状态只存在此浏览器，换设备或清缓存前可备份。恢复会合并记录，冲突时保留当前选择。</p><button id="exportMD">下载保留的全文</button><button id="exportState">备份选择</button><button id="restore">恢复选择</button><input id="file" hidden type="file" accept=".json"></details>
<div id="warn" role="alert"></div><div id="list"></div><p class="muted">新一期生成后刷新即可看到。原文标注的事件日期与收录时间分开计算。</p>
<div id="toast" hidden role="status"></div></main>
<script>
const news=/*NEWS*/,q=s=>document.querySelector(s),tabs=['收件箱','已保留','回收站'],cats=[...new Set(news.map(x=>x[1]))],key='ai-reader-2026-v1'
let mode=0,state={},timer
function warn(){q('#warn').textContent='浏览器未允许本地存储，本次操作只在当前页面有效。'}
try{state=JSON.parse(localStorage.getItem(key)||'{}')}catch{warn()}
function make(tag,text,cls,fn){let b=document.createElement(tag);b.textContent=text;if(cls)b.className=cls;if(fn)b.onclick=fn;return b}
const select=q('.filter select'),search=q('#find'),priority=q('#priority'),stamp='/*STAMP*/';
const qa=/*QUESTIONS*/,today=stamp.slice(0,10),recent=r=>r[3]&&r[3]<=today&&Date.parse(today)-Date.parse(r[3])<30*86400000
const weeks=['定位检索问题','验证应用质量','智能体分工和恢复','Java 工具调用','Java 服务与知识更新','训练数据与微调','偏好优化和训练诊断','案例表达与证据边界']
let view=0
const routes=['全部资料','近 30 天','高手问答','8 周面试']
for(const [i,name] of routes.entries())q('#routes').append(make('button',name,'',()=>{view=i;mode=0;reset()}))
weeks.forEach((v,i)=>q('#week').append(make('option','第 '+(i+1)+' 周 · '+v)))
q('#week').onchange=q('#ask').oninput=()=>render()
function interview(){
 const list=q('#list');list.replaceChildren()
 let w=q('#week').selectedIndex,term=q('#ask').value.trim().toLowerCase()
 let count=0
 for(const [n,cat,title,ans,follow,reply,id,doc] of qa){
 if((w&&w!==n)||![cat,title,ans,follow,reply].join(' ').toLowerCase().includes(term))continue
 count++
 const r=news.find(x=>x[0]===id),a=make('article','','interview')
 a.append(make('span','第 '+n+' 周 · '+cat,'tag'),make('h2',title),make('p',ans),make('h3','追问 · '+follow),make('p',reply))
 let d=make('details',''),summary=make('summary','关联案例 · '+r[4]);d.append(summary,make('p',r[5]),make('p',r[6]))
 for(const line of r[12].split('\n'))d.append(make('p',line))
 a.append(d)
 for(const [name,url] of [['案例原文 ↗',r[8]],['技术文档 ↗',doc]])if(url){let x=make('a',name);x.href=url;x.target='_blank';x.rel='noopener noreferrer';a.append(x)}
 list.append(a)
 }
 q('#summary').textContent=count+' 道主问题 · 每题含追问、参考回答和可展开的真实案例。直接阅读，无需提交。'
 if(!count)list.append(make('article','当前范围没有匹配结果。'))
}
function download(name,content){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
q('#exportState').onclick=()=>download('早晚读选择-'+today+'.json',JSON.stringify({format:key,state},null,2))
q('#exportMD').onclick=()=>{let rows=news.filter(r=>state[r[0]]===1);if(!rows.length)return toast('还没有保留的文章');download('早晚读收藏-'+today+'.md',rows.map(r=>'## '+r[4]+'\n\n'+r[3]+' '+r[10]+' ['+r[2]+']('+r[8]+')\n\n'+[r[5],r[6],r[12],r[7],r[11]].filter(Boolean).join('\n\n')).join('\n\n---\n\n'))}
q('#restore').onclick=()=>q('#file').click()
q('#file').onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());if(data.format!==key||!data.state)throw Error()
 const next={...state};let n=0;for(const [id,v] of Object.entries(data.state))if(!Object.hasOwn(next,id)&&news.some(r=>r[0]===id)&&[1,2].includes(v)){next[id]=v;n++}
 localStorage.setItem(key,JSON.stringify(next));state=next;render();toast('已合并 '+n+' 条记录')}catch{toast('未导入，请检查文件或存储权限')}finally{e.target.value=''}}
q('#stamp').textContent='本页更新于 '+stamp+' 北京时间'
const sources=[...new Set(news.map(r=>r[2]))]
q('#scopeTitle').textContent='查看来源与筛选范围 · '+sources.length+' 个来源栏目'
for(const s of sources)q('#sources').append(make('button',s,'save',()=>{view=0;select.selectedIndex=priority.selectedIndex=0;search.value=s;q('.scope').open=false;render()}))
function reset(){priority.selectedIndex=select.selectedIndex=0;search.value='';render()}
tabs.forEach((v,i)=>q('nav').insertBefore(make('button',v,'',()=>{mode=i;reset()}),search))
for(const c of ['全部主题',...cats])select.append(make('option',c))
priority.onchange=select.onchange=search.oninput=()=>render()
function toast(t,fn){let box=q('#toast');clearTimeout(timer);box.textContent=t;if(fn)box.append(make('button','撤销','',()=>{box.hidden=true;fn()}));box.hidden=false;timer=setTimeout(()=>box.hidden=true,4800)}
function change(id,n,undo=false){
 const old=state[id]||0;state[id]=n
 try{localStorage.setItem(key,JSON.stringify(state))}catch{warn()}
 render()
 if(!undo)toast(['已移回收件箱','已保留','已移到回收站'][n],()=>change(id,old,true))
}
async function copy(p){try{await navigator.clipboard.writeText(p.textContent);toast('指令已复制')}catch{let r=document.createRange();r.selectNodeContents(p);let s=getSelection();s.removeAllRanges();s.addRange(r);let ok=false;try{ok=document.execCommand('copy')}catch{}toast(ok?'指令已复制':'已选中，请按 Ctrl+C 复制')}}
function render(){
 q('#routes').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',i===view))
 q('#feed').hidden=view===3;q('#weekline').hidden=view!==3
 if(view===3)return interview()
 const pool=view===1?news.filter(recent):view===2?news.filter(r=>r[1]==='高手问答'):news
 q('#summary').textContent='归档 '+news.length+' 条 · 今日发布 '+news.filter(r=>r[3]===today).length+' 条 · 近 30 天 '+news.filter(recent).length+' 条 · 面试主问题 '+qa.length+' 道'
 q('nav').querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===mode);b.textContent=tabs[i]+' '+pool.filter(r=>(state[r[0]]||0)===i).length})
 let rows=pool.filter(r=>(state[r[0]]||0)===mode&&(!select.selectedIndex||r[1]===select.value)&&[...r.slice(1,8),r[12]].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))
 if(priority.selectedIndex)rows=rows.filter(r=>r[9]===priority.value)
 let list=q('#list');list.replaceChildren();q('#count').textContent=rows.length+' 条 · 最新优先'
 if(!rows.length){let e=make('article',search.value||select.selectedIndex?'没有匹配的内容。':['这期看完了，新内容会排在最前面。','点「保留」的文章会收在这里。','回收站是空的。'][mode]);e.append(make('button','返回收件箱','save',()=>{mode=0;reset()}));list.append(e)}
 for(const [id,cat,src,date,title,body,tip,prompt,url,level,clock,extra,zh] of rows){
 let a=make('article',''),line=make('div','','line'),link=make('a','查看原文 ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer'
 a.id=id;link.className='source';link.setAttribute('aria-label','查看原文 · '+title)
 const when=make('time',date?date+(clock?' '+clock:' · 仅日期'):'未标发布日期')
 if(date)when.dateTime=date+(clock?'T'+clock+':00+08:00':'')
 line.append(when,link)
 const by=make('div','','by'),age=Math.floor((Date.parse(new Date(Date.now()+28800000).toISOString().slice(0,10))-Date.parse(date))/86400000)
 by.append(make('span',cat,'tag t'+cats.indexOf(cat)%4),make('span',level,'level '+(level==='立即采用'?'yes':level==='暂时跳过'?'no':'')),make('span',src))
 if(age>=30||!date)by.append(make('span',date?'历史资料 · '+age+' 天前':'常用参考','age'))
 if(extra){let x=make('a','对照来源 ↗');x.href=extra;x.target='_blank';x.rel='noopener noreferrer';by.append(x)}
 a.append(line,by,make('h2',title),make('p',body));if(tip)a.append(make('p',tip))
 let more=make('details','','readmore'),label=make('summary','展开中文精读')
 more.append(label,make('small','根据原文整理，含举例与解读，非逐字翻译'))
 for(const part of zh.split('\n'))more.append(make('p',part))
 more.ontoggle=()=>label.textContent=more.open?'收起中文精读':'展开中文精读'
 a.append(more)
 if(prompt){let d=make('details',''),p=make('p',prompt);d.append(make('summary','直接用这条指令'),p,make('button','复制指令','',()=>copy(p)));a.append(d)}
 let f=make('footer','')
 if(mode!==2)f.append(make('button','删除','danger',()=>change(id,2)))
 if(mode!==0)f.append(make('button',mode===2?'恢复':'移回收件箱','',()=>change(id,0)))
 if(mode!==1)f.append(make('button','☆ 保留','save',()=>change(id,1)))
 a.append(f);list.append(a)
 }}
window.addEventListener('storage',e=>{if(e.key===key){state=JSON.parse(e.newValue||'{}');render()}})
function openReading(){let id=location.hash.slice(1);if(id==='interview'){view=3;render();return}if(!id||!news.some(r=>r[0]===id))return;view=0;mode=state[id]||0;reset();let a=document.getElementById(id);a.querySelector('.readmore').open=true;a.scrollIntoView()}
render();openReading();window.addEventListener('hashchange',openReading)
</script></html>
