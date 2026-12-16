const fs = require('fs');
const path = require('path');
const {createHash} = require('node:crypto');
const {loadFullTranslation} = require('./scripts/layout.cjs');

function loadFullMdWithImages(r) {
  const hash = createHash('sha256').update(r.url).digest('hex').slice(0, 24);
  const srcFile = path.join(__dirname, 'cache/read-v3', hash + '.src.json');
  const doc = fs.existsSync(srcFile) ? JSON.parse(fs.readFileSync(srcFile, 'utf8')) : {};
  const fullDoc = loadFullTranslation(r.url, doc);
  if (!fullDoc || !fullDoc.translatedMd) return '';
  const imgs = (fullDoc.images ?? doc.images ?? []).filter(
    (x) => x && /^https:\/\//i.test(x.url)
  );
  const byId = new Map();
  imgs.forEach((img, idx) => byId.set(Number(img.id) || idx + 1, img));
  return fullDoc.translatedMd.replace(/\[\[IMG:(\d+)\]\]/g, (_, idStr) => {
    const img = byId.get(Number(idStr));
    if (!img) return '';
    const alt = String(img.caption || img.alt || '原文配图').replace(/[\[\]\r\n]/g, ' ').trim();
    return `\n![${alt}](${img.url})\n`;
  });
}

module.exports = (all, questions, now) => {
  const byId = new Map(all.map((r) => [r.id, r]));
  const root = path.resolve(__dirname, '知识库');
  const files = new Map();

  for (const r of all) {
    if (!/^[a-zA-Z0-9_-]+$/.test(r.id)) {
      throw new Error('无效标识 ' + r.id);
    }
  }

  const ref = (r, prefix = '') => `[${r.title}](${prefix}资料/${r.id}.md)`;
  const links = (r) =>
    `[${r.src}](${r.url})` + (r.extra ? ` · [对照资料](${r.extra})` : '');
  const todayStr = now.slice(0, 10);
  const recent = all.filter(
    (r) =>
      r.date &&
      r.date <= todayStr &&
      Date.parse(todayStr) - Date.parse(r.date) < 30 * 86400000
  );

  const plan = [
    'RAG 解析与检索',
    'RAG 评测与生成质量',
    'Agent 编排与安全',
    'Java + Spring AI 工具与流式',
    'Java 服务架构与可靠性',
    '推理与部署够用常识',
    '模型训练够用常识',
    '综合系统设计与表达',
  ];

  const engCount = all.filter((r) => r.lane === 'engineering').length;
  const horCount = all.filter((r) => r.lane === 'horizon').length;

  let main =
    `# AI 面试与前沿知识库\n\n` +
    `${now} 生成 · 北京时间 · 共 ${all.length} 条资料（高信号工程 ${engCount} / 前沿视野 ${horCount}）· 近 30 天 ${recent.length} 条 · ${questions.length} 道面试主问题\n\n` +
    `[近 30 天](近30天.md) · [全部资料](资料索引.md) · [连续阅读面试答案](面试精读.md) · [首月综述与白板题](近月综述-20261215.md)\n\n` +
    `本目录由流水线自动构建。网页收藏、回收站和刷题进度可通过浏览器本地或 Cloudflare KV 云端同步保存。手写补充请另存，自动生成文档会随资料更新并清理已移除的旧文件。\n\n`;

  let course =
    `# 八周面试精读（80/20 工程主线）\n\n` +
    `80% 主攻 Java + AI / RAG / Agent 工程落地，20% 掌握推理与训练够用常识。以下是参考回答和追问思路，公开案例不等于个人项目经历。\n`;

  const back = {};

  for (let w = 1; w <= 8; w++) {
    const title = `第 ${w} 周 · ${plan[w - 1]}`;
    main += `\n## ${title}\n\n`;
    course += `\n## ${title}\n\n`;

    for (const item of questions.filter((q) => q.week === w)) {
      const followText = item.followUps
        .map((f, idx) => `**追问 ${idx + 1}：${f.q}**\n\n${f.a}`)
        .join('\n\n');
      const codeBlock = item.codeOrDiagram
        ? `\n\n\`\`\`text\n${item.codeOrDiagram}\n\`\`\``
        : '';
      const relatedItems = (item.relatedCaseIds || [])
        .map((cid) => byId.get(cid))
        .filter(Boolean);
      const docLine =
        item.docUrls && item.docUrls.length
          ? '\n\n**技术文档**　' +
            item.docUrls.map((d) => `[${d.label}](${d.url})`).join(' · ')
          : '';
      const mkDetail = (prefix) => {
        const caseLine = relatedItems.length
          ? '\n\n**关联案例**　' +
            relatedItems.map((r) => `${ref(r, prefix)}（${links(r)}）`).join(' · ')
          : '';
        return (
          `### ${item.id} · ${item.question}（${item.priority}）\n\n` +
          `**思路提示**：${item.thinkHint}\n\n` +
          `${item.answer}${codeBlock}\n\n` +
          `${followText}${caseLine}${docLine}\n\n`
        );
      };

      main += `- [${item.id} · ${item.question}](面试/${item.id}.md)　${item.track} · ${item.priority}\n`;
      course += mkDetail('');

      files.set(
        `面试/${item.id}.md`,
        `# ${title}\n\n${mkDetail('../')}[总目录](../索引.md)\n`
      );

      for (const r of relatedItems) {
        (back[r.id] ??= []).push(`[${item.id} · ${item.question}](../面试/${item.id}.md)`);
      }
    }
  }

  for (const r of all) {
    const laneLabel = r.lane === 'engineering' ? '高信号工程' : '前沿视野';
    const zhBlock = r.zh.replace(/^【(.+)】$/gm,'### $1').replace(/^(?!\|)(.+)\n/gm,'$1\n\n').replace(/\|\n(?=[^|])/g,'|\n\n');
    const fullTranslatedMd = loadFullMdWithImages(r);
    const zhFullBlock = fullTranslatedMd
      ? `\n\n## 原文全译${fullTranslatedMd.includes('![') ? '（含图）' : ''}\n\n${fullTranslatedMd}`
      : r.zhFull
      ? `\n\n## 核心原文中文译文\n\n${r.zhFull.replaceAll('\n', '\n\n')}`
      : '';
    const promptBlock = r.prompt ? `\n\n## 可复制指令\n\n${r.prompt}` : '';
    const backBlock = back[r.id]
      ? `\n\n## 关联面试问题\n\n${back[r.id].join('\n\n')}`
      : '';

    files.set(
      `资料/${r.id}.md`,
      `# ${r.title}\n\n` +
        `${r.date || '未标日期'} ${r.clock} · ${laneLabel} · ${r.cat} · ${r.level}\n\n` +
        `${links(r)}\n\n` +
        `${r.body}\n\n` +
        `${r.tip}\n\n` +
        `## ${r.reading ? (r.reading.kind==='短讯'?'原帖解读':'中文精读'):'旧版导读，待核对'}\n\n${r.reading?.by||''}\n\n${zhBlock}` +
        `${zhFullBlock}${promptBlock}${backBlock}\n\n[返回索引](../索引.md)\n`
    );
  }

  files.set('索引.md', main);
  files.set('面试精读.md', course);

  for (const [name, rows] of [
    ['近30天', recent],
    ['资料索引', all],
  ]) {
    let s = `# ${name} · ${rows.length} 条\n\n[总目录](索引.md)\n\n`;
    let date = null;
    for (const r of rows) {
      if (date !== r.date) {
        date = r.date;
        s += `\n## ${date || '未标日期'}\n\n`;
      }
      const laneTag = r.lane === 'engineering' ? '工程' : '视野';
      s += `- ${r.clock} [${laneTag}] ${ref(r)} · ${r.cat} · ${links(r)}\n`;
    }
    files.set(`${name}.md`, s);
  }

  for (const [rel, body] of files) {
    const fullPath = path.join(root, rel);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    if (!fs.existsSync(fullPath) || fs.readFileSync(fullPath, 'utf8') !== body) {
      fs.writeFileSync(fullPath, body, 'utf8');
    }
  }

  // 清理已移除的孤儿 Markdown 文件
  for (const sub of ['资料', '面试']) {
    const dir = path.join(root, sub);
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.endsWith('.md')) continue;
      const rel = `${sub}/${entry}`;
      if (!files.has(rel)) {
        console.warn('保留非本次生成的文档', entry);
      }
    }
  }

  console.log('Markdown', files.size, '近30天', recent.length, '面试', questions.length);
};
