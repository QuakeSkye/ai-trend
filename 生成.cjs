const fs = require('fs');
const path = require('path');

process.chdir(__dirname);

const briefDir = path.join(__dirname, '简报');
const files = fs
  .readdirSync(briefDir)
  .filter((f) => /^\d{4}-\d\d-\d\d-\d{4}\.json$/.test(f))
  .sort()
  .reverse();

const all = [];
const ids = new Set();
const urls = new Set();
const VALID_LEVELS = new Set(['立即采用', '值得观察', '暂时跳过']);
const VALID_LANES = new Set(['engineering', 'horizon']);

for (const f of files) {
  const rows = JSON.parse(
    fs.readFileSync(path.join(briefDir, f), 'utf8').replace(/^\uFEFF/, '')
  );
  if (!Array.isArray(rows)) throw new Error('简报非数组: ' + f);
  for (const r of rows) {
    if (
      !r ||
      typeof r !== 'object' ||
      Array.isArray(r) ||
      !r.id ||
      !VALID_LANES.has(r.lane) ||
      !r.cat ||
      !r.title ||
      !r.body ||
      !r.zh ||
      !String(r.zh).trim() ||
      !/^https?:\/\//.test(r.url || '') ||
      !VALID_LEVELS.has(r.level) ||
      (r.clock && !/^([01]\d|2[0-3]):[0-5]\d$/.test(r.clock)) ||
      (r.date && !/^\d{4}-\d\d-\d\d$/.test(r.date)) ||
      (r.extra && !/^https?:\/\//.test(r.extra))
    ) {
      throw new Error('简报字段校验失败: ' + f + ' -> ' + (r && r.id));
    }
    if (ids.has(r.id) || urls.has(r.url)) {
      throw new Error('简报重复条目: ' + r.id);
    }
    ids.add(r.id);
    urls.add(r.url);
    all.push({
      id: r.id,
      lane: r.lane,
      cat: r.cat,
      src: r.src || '',
      date: r.date || '',
      clock: r.clock || '',
      title: r.title,
      body: r.body,
      tip: r.tip || '',
      prompt: r.prompt || '',
      url: r.url,
      level: r.level,
      extra: r.extra || '',
      zh: r.zh,
      reading: r.reading || null,
      zhFull: r.zhFull || '',
    });
  }
}

if (!all.length) throw new Error('简报为空');
all.sort((a, b) => ((b.date || '') + (b.clock || '')).localeCompare((a.date || '') + (a.clock || '')));

const questions = JSON.parse(
  fs.readFileSync(path.join(__dirname, '面试题库.json'), 'utf8').replace(/^\uFEFF/, '')
);
if (!Array.isArray(questions) || !questions.length) {
  throw new Error('面试题库为空');
}
const qIds = new Set();
for (const q of questions) {
  if (
    !q.id ||
    qIds.has(q.id) ||
    typeof q.week !== 'number' ||
    !q.track ||
    !q.question ||
    !q.thinkHint ||
    !q.answer ||
    !Array.isArray(q.followUps) ||
    !q.followUps.length
  ) {
    throw new Error('面试题字段不完整: ' + (q && q.id));
  }
  qIds.add(q.id);
  for (const cid of q.relatedCaseIds || []) {
    if (!ids.has(cid)) {
      throw new Error(`面试题 ${q.id} 引用了不存在的案例 ${cid}`);
    }
  }
}

const now = new Date(Date.now() + 28800000)
  .toISOString()
  .slice(0, 16)
  .replace('T', ' ');
const encoded = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
const localDir=path.join(__dirname,'本地精读');
if(fs.existsSync(localDir)){
 const touched=new Set();
 for(const f of fs.readdirSync(localDir).filter(x=>x.endsWith('.json'))){
  const edits=JSON.parse(fs.readFileSync(path.join(localDir,f),'utf8'));
  for(const [id,v] of Object.entries(edits)){
   const r=all.find(row=>row.id===id);
   if(!r||touched.has(id)||!v.zh?.trim())throw Error('精读覆盖异常 '+id);
   touched.add(id);
   const by=['05.json','06.json','07.json'].includes(f)?'Gemini 3.8 Flash · Low 初稿，Codex 对照原文改写':'Codex 对照原文整理';
   Object.assign(r,v,{zhFull:'',reading:{kind:r.id.startsWith('hn-')||r.id.startsWith('simonwillison-')||v.zh.length<300?'短讯':v.zh.length>=520?'长文':'文章',by}})
  }
 }
 console.log('本地修订',touched.size);
}
const layoutRows = all.map(require("./scripts/layout.cjs").layout);
// Only send fields used by the readers. Keep model provenance in the source archive.
const encodedNews = encoded(layoutRows.map(({reading, ...row}) => ({
  ...row, reading: {kind: reading?.kind}
})));
const encodedQuestions = encoded(questions);
function loadReaderTemplate(file) {
  const shared = {
    '/*VIEWER_CSS*/':'figure-viewer.css',
    '/*VIEWER_JS*/':'figure-viewer.js',
    '<!--VIEWER_HTML-->':'figure-viewer.html',
    '/*PANE_CSS*/':'reader-pane.css',
    '/*PANE_JS*/':'reader-pane.js',
  };
  let tpl=fs.readFileSync(path.join(__dirname,file),'utf8');
  for (const [marker,asset] of Object.entries(shared)) {
    if(tpl.split(marker).length!==2)throw Error(file+' 模块占位异常 '+marker);
    tpl=tpl.replace(marker,()=>fs.readFileSync(path.join(__dirname,'scripts',asset),'utf8'));
  }
  return tpl;
}
const workbenchBase = loadReaderTemplate('阅读器.tpl')
  .replace('/*STAMP*/', now)
  .replace('/*QUESTIONS*/', () => encodedQuestions);
const quote = JSON.parse(fs.readFileSync('cache/read-v3/cb7b64f194874371a7c90a2e.src.json','utf8')).text
  .replace(/^Thariq \(@trq212\)\s*/, '').split('互动数据：')[0].trim();
// Include only verified excerpts with matching source hashes and line references.
const excerpts = {};
for (const row of all) {
  if (!row.reading?.evidence?.length) continue;
  const key = require('node:crypto').createHash('sha256').update(row.url).digest('hex').slice(0,24);
  const file = path.join('cache','read-v3',key+'.src.json');
  if (!fs.existsSync(file)) continue;
  const doc = JSON.parse(fs.readFileSync(file,'utf8'));
  if (!doc.hash || doc.hash !== row.reading.hash || doc.url !== row.url) continue;
  const lines = doc.text.split('\n').filter(Boolean);
  const selected = [...new Set(row.reading.evidence)].map(i => lines[i-1]).filter(Boolean).join('\n…\n');
  if (selected && selected.length <= 6500) excerpts[row.id] = selected;
}
const notes = fs.readFileSync('scripts/notebook.js','utf8')
  .replace("'/*ORIGINAL*/'", () => encoded(quote))
  .replace("'/*QUOTES*/'", () => encoded(excerpts));
const styled = workbenchBase.replace('/*NOTE_STYLE*/', () => fs.readFileSync('scripts/notebook.css','utf8'));
const privateTplWithQuestions = styled.replace('/*NOTE_APP*/', () => notes);
const html = styled.replace('/*NOTE_APP*/','const notebook = null;').replace('/*NEWS*/', () => encodedNews);
new Function(privateTplWithQuestions.replace('/*NEWS*/','[]').split('<script>')[1].split('</script>')[0]);

const scriptBody = html.split('<script>')[1].split('</script>')[0];
new Function(scriptBody);

require('./归档.cjs')(all, questions, now);

fs.writeFileSync(path.join(__dirname, '开始学习.html'), html, 'utf8');

if(fs.existsSync(path.join(__dirname,'仅本地预览')) && process.env.AI_STUDY_FORCE_DIST !== '1'){
 console.log('仅本地预览，保留原 Cloudflare 产物');
 process.exit(0);
}
const homeCss = fs.readFileSync('assets/home/home.css','utf8')
  .replace('/*GLASS*/', () => fs.readFileSync('assets/home/glass.jpg').toString('base64'))
  .replace('/*FIBER*/', () => fs.readFileSync('assets/home/fiber.jpg').toString('base64'));
const publicHtml = loadReaderTemplate('公开阅读器.tpl')
  .replace('/*HOME_STYLE*/', () => homeCss)
  .replace('/*STAMP*/', now)
  .replace('/*NEWS*/', () => encodedNews);
const publicScriptBody = publicHtml.split('<script>')[1].split('</script>')[0];
new Function(publicScriptBody);

const cfDistDir = path.join(__dirname, 'cloudflare', 'dist');
fs.mkdirSync(cfDistDir, { recursive: true });
fs.writeFileSync(path.join(cfDistDir, 'index.html'), publicHtml, 'utf8');

const privateModulePath = path.join(__dirname, 'cloudflare', 'src', 'private-workbench.generated.js');
fs.writeFileSync(
  privateModulePath,
  '// Auto-generated by 生成.cjs — do not edit manually or expose in dist/\n' +
    'export const PRIVATE_TEMPLATE = ' +
    JSON.stringify(privateTplWithQuestions) +
    ';\n',
  'utf8'
);

console.log(`${all.length} 条资料 + ${questions.length} 道面试题已生成（离线完整版 & Cloudflare 公开/私密隔离产物同步更新）`);
