const fs=require('fs')
module.exports=(all,questions,now)=>{
 const byId=new Map(all.map(r=>[r[0],r]))
 const root='知识库/'
 const files=new Map()
 for(const r of all)if(!/^[a-zA-Z0-9_-]+$/.test(r[0]))throw Error('无效标识 '+r[0])
 const ref=r=>'['+r[4]+'](资料/'+r[0]+'.md)'
 const links=r=>'['+r[2]+']('+r[8]+')'+(r[11]?' · [对照资料]('+r[11]+')':'')
 const recent=all.filter(r=>r[3]&&Date.parse(now.slice(0,10))-Date.parse(r[3])<30*86400000&&r[3]<=now.slice(0,10))
 const plan=['定位检索问题','验证应用质量','智能体分工和恢复','Java 工具调用','Java 服务与知识更新','训练数据与微调','偏好优化和训练诊断','案例表达与证据边界']
 let main='# AI 面试知识库\n\n'+now+' 生成 · 北京时间 · '+all.length+' 条资料 · 近 30 天 '+recent.length+' 条 · '+questions.length+' 道面试主问题\n\n[近 30 天](近30天.md) · [全部资料](资料索引.md) · [连续阅读面试答案](面试精读.md)\n\n本目录由早晚读生成，含所有来源。网页收藏和回收站只影响个人视图。手写补充请另存，自动生成文档会随资料更新。\n\n'
 let course='# 八周面试精读\n\n以下是参考回答和设计思路，公开案例不等于个人经历。\n'
 main+='[首月综述与白板题](近月综述-20261215.md)\n'
 const back={}
 for(let w=1;w<=8;w++){
 const title='第 '+w+' 周 · '+plan[w-1]
 main+='\n## '+title+'\n\n';course+='\n## '+title+'\n\n'
 for(const [week,track,q,a,f,b,id,url] of questions.filter(t=>t[0]===w)){
 const r=byId.get(id);if(!r)throw Error('案例缺失 '+id)
 const key='Q'+String(questions.findIndex(t=>t[2]===q)+1).padStart(2,'0')
 const detail='### '+q+'\n\n'+a+'\n\n**追问**　'+f+'\n\n'+b+'\n\n资料　'+links(r)+(url?' · [技术文档]('+url+')':'')+'\n\n'
 main+='- ['+q+'](面试/'+key+'.md)　'+track+'\n'
 course+=detail+ref(r)+'\n\n'
 files.set('面试/'+key+'.md','# '+title+'\n\n'+detail+'[关联案例](../资料/'+id+'.md) · [总目录](../索引.md)\n')
 ;(back[id]??=[]).push('['+q+'](../面试/'+key+'.md)')
 }}
 for(const [id,cat,src,date,title,body,tip,prompt,url,level,clock,extra,zh] of all){
 files.set('资料/'+id+'.md','# '+title+'\n\n'+(date||'未标日期')+' '+clock+' · '+cat+' · '+level+'\n\n'+links(byId.get(id))+'\n\n'+body+'\n\n'+tip+'\n\n## 中文精读\n\n'+zh.replaceAll('\n','\n\n')+(prompt?'\n\n## 可复制指令\n\n'+prompt:'')+(back[id]?'\n\n## 关联面试问题\n\n'+back[id].join('\n\n'):'')+'\n\n[返回索引](../索引.md)\n')
 }
 files.set('索引.md',main);files.set('面试精读.md',course)
 for(const [name,rows] of [['近30天',recent],['资料索引',all]]){
 let s='# '+name+' · '+rows.length+' 条\n\n[总目录](索引.md)\n\n',date=null
 for(const r of rows){if(date!==r[3]){date=r[3];s+='\n## '+(date||'未标日期')+'\n\n'}s+='- '+r[10]+' '+ref(r)+' · '+r[1]+' · '+links(r)+'\n'}files.set(name+'.md',s)
 }
 for(const [name,body] of files){const p=root+name;fs.mkdirSync(require('path').dirname(p),{recursive:true});if(!fs.existsSync(p)||fs.readFileSync(p,'utf8')!==body)fs.writeFileSync(p,body)}
 console.log('Markdown',files.size,'近30天',recent.length,'面试',questions.length)
}
