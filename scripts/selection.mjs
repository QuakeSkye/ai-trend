import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const isXUrl = url => /^https:\/\/(?:(?:mobile|www)\.)?(?:x\.com|twitter\.com)\//i.test(url);

export function canonicalPost(url) {
  const match = url.match(/^https:\/\/(?:(?:mobile|www)\.)?(?:x\.com|twitter\.com)\/([\w]+)\/(?:status|article)\/(\d+)(?=$|[/?#])/i);
  return match ? 'https://x.com/' + match[1].toLowerCase() + '/status/' + match[2] : url;
}

export function verifyPost(tweet, expectedHandle, expectedId) {
  const handle = tweet?.author?.screen_name;
  if (!handle || handle.toLowerCase() !== expectedHandle.toLowerCase() || String(tweet.id) !== expectedId)
    throw Error('X 作者或帖子 ID 未匹配');
  return handle;
}

export function fitsSource(url, length) {
  const short = isXUrl(url) || /^https?:\/\/(?:www\.)?(?:news\.ycombinator\.com|simonwillison\.net|lobste\.rs)\//i.test(url);
  return length >= (short ? 100 : 300) && length <= 95000;
}

export function evaluateStage2Gate(d, textLen, url) {
  const engineering = d.lane === 'engineering';
  const pass = fitsSource(url, textLen) && (engineering || d.lane === 'horizon') &&
    d.is_ai_tech >= 0.6 && d.is_ad_or_pr < 0.35 && d.is_thin < 0.35 &&
    d.utility >= (engineering ? 0.65 : 0.55) && d.score >= 2.6;
  const immediate = pass && engineering && d.actionable >= 0.8 && d.utility >= 0.8 && d.score >= 3;
  return { pass, lane: pass ? d.lane : 'reject', level: immediate ? '立即采用' : '值得观察' };
}

// Invalidate on any material input, rubric or model change. Never persist source text.
export function cachedJudge(dir, model, request) {
  fs.mkdirSync(dir, {recursive: true});
  const ttl = 45 * 86400000;
  const fresh = file => Date.now() - fs.statSync(file).mtimeMs < ttl;
  for (const name of fs.readdirSync(dir)) {
    if (/^(?:[a-f0-9]{64}\.json|[a-f0-9]{24}\.skip)$/.test(name) && !fresh(path.join(dir, name))) fs.rmSync(path.join(dir, name), {force:true});
  }
  const pending = new Map();
  const stats = { hits: 0, requests: 0 };
  function valid(answers, questions) {
    return Object.entries(questions).every(([key, q]) => {
      const value = answers?.[key]?.[q.type];
      if (q.type === 'choice') return typeof value === 'string' && Object.hasOwn(q.criteria, value);
      return Number.isFinite(value) && value >= 0 && value <= (q.type === 'noul' ? 1 : q.criteria.length);
    });
  }
  async function decide(input, questions) {
    const digest = createHash('sha256').update(JSON.stringify([model, questions, input])).digest('hex');
    const file = path.join(dir, digest + '.json');
    if (pending.has(file)) { stats.hits++; return pending.get(file); }
    try {
      const answers = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (valid(answers, questions)) { stats.hits++; return {answers, model}; }
    } catch (error) {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
    }
    stats.requests++;
    const task = request(input, questions, model).then(result => {
      if (!valid(result.answers, questions)) throw Error('判定结果缺失或格式异常');
      const tmp = file + '.' + process.pid + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(result.answers));
      fs.renameSync(tmp, file);
      return result;
    }).finally(() => pending.delete(file));
    pending.set(file, task);
    return task;
  }
  return {decide, stats};
}

export function freshFirst(today) {
  return (a,b) => Number(b.date === today) - Number(a.date === today)
    || (b.stage1?.score ?? b.score) - (a.stage1?.score ?? a.score)
    || (b.date + b.clock).localeCompare(a.date + a.clock)
}
