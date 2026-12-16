const fs = require('fs');
const path = require('path');

const baseDir = path.resolve(__dirname, '..');
const briefDir = path.join(baseDir, '简报');

const ENGINEERING_CATS = new Set([
  'AI 应用',
  'Agent',
  'Java + AI',
  '工程实现',
  '模型训练',
  '推理基础',
  '避坑',
  '高手问答',
]);

const ENGINEERING_IDS = new Set([
  'ibm-proginf',
  'messages-rust',
  'teams-rules',
  'agent-jagged',
]);

function classifyLane(id, cat) {
  if (ENGINEERING_CATS.has(cat) || ENGINEERING_IDS.has(id)) {
    return 'engineering';
  }
  return 'horizon';
}

const files = fs
  .readdirSync(briefDir)
  .filter((f) => /^\d{4}-\d\d-\d\d-\d{4}\.json$/.test(f))
  .sort();

let total = 0;
let engCount = 0;
let horCount = 0;
const seenIds = new Set();
const seenUrls = new Set();

for (const file of files) {
  const fullPath = path.join(briefDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, '');
  const rows = JSON.parse(raw);
  const migrated = rows.map((r) => {
    if (Array.isArray(r)) {
      if (r.length !== 13) {
        throw new Error(`Invalid tuple length in ${file}: ${r[0]}`);
      }
      const [id, cat, src, date, title, body, tip, prompt, url, level, clock, extra, zh] = r;
      return {
        id,
        lane: classifyLane(id, cat),
        cat,
        src,
        date,
        clock,
        title,
        body,
        tip,
        prompt,
        url,
        level,
        extra,
        zh,
        zhFull: '',
      };
    }
    if (r && typeof r === 'object' && r.id) {
      return {
        id: r.id,
        lane: r.lane || classifyLane(r.id, r.cat),
        cat: r.cat || '',
        src: r.src || '',
        date: r.date || '',
        clock: r.clock || '',
        title: r.title || '',
        body: r.body || '',
        tip: r.tip || '',
        prompt: r.prompt || '',
        url: r.url || '',
        level: r.level || '值得观察',
        extra: r.extra || '',
        zh: r.zh || '',
        zhFull: r.zhFull || '',
      };
    }
    throw new Error(`Unknown item shape in ${file}`);
  });

  for (const item of migrated) {
    if (seenIds.has(item.id) || seenUrls.has(item.url)) {
      throw new Error(`Duplicate entry detected: ${item.id} / ${item.url}`);
    }
    seenIds.add(item.id);
    seenUrls.add(item.url);
    total++;
    if (item.lane === 'engineering') engCount++;
    else horCount++;
  }

  fs.writeFileSync(fullPath, JSON.stringify(migrated, null, 2) + '\n', 'utf8');
}

console.log(`Migrated ${files.length} files, total=${total}, engineering=${engCount}, horizon=${horCount}`);
