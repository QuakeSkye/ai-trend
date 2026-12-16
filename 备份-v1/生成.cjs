const fs=require('fs'),path=require('path');
process.chdir(__dirname);
const files=fs.readdirSync('简报').filter(f=>/^\d{4}-\d\d-\d\d-\d{4}\.json$/.test(f)).sort().reverse()
const all=[],ids=new Set,urls=new Set
for(const f of files){
 const rows=JSON.parse(fs.readFileSync('简报/'+f,'utf8').replace(/^\uFEFF/,''))
 for(const r of rows){
 if(!Array.isArray(r)||r.length!==13||r.some(x=>typeof x!=='string')||!r[12].trim()||!/^https:\/\//.test(r[8])||!r[0]||!r[4]||!r[5]||!['立即采用','值得观察','暂时跳过'].includes(r[9])||(r[10]&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(r[10]))||(r[3]&&!/^\d{4}-\d\d-\d\d$/.test(r[3]))||(r[11]&&!r[11].startsWith('https://'))||(r[7]&&r[1]!=='高手用法'))throw Error('检查内容 '+f)
 if(ids.has(r[0])||urls.has(r[8]))throw Error('重复 '+r[0])
 ids.add(r[0]);urls.add(r[8]);all.push(r)
 }}
if(!all.length)throw Error('empty')
all.sort((a,b)=>(b[3]+b[10]).localeCompare(a[3]+a[10]))
const now=new Date(Date.now()+28800000).toISOString().slice(0,16).replace('T',' ')
const questions=JSON.parse(fs.readFileSync('面试专题.json','utf8').replace(/^\uFEFF/,''))
const encoded=x=>JSON.stringify(x).replace(/</g,'\\u003c')
const html=fs.readFileSync('阅读器.tpl','utf8').replace('/*STAMP*/',now).replace('/*QUESTIONS*/',()=>encoded(questions)).replace('/*NEWS*/',()=>encoded(all))
new Function(html.split('<script>')[1].split('</script>')[0])
require('./归档.cjs')(all,questions,now)
fs.writeFileSync('开始学习.html',html)
console.log(all.length+' 条已生成')
