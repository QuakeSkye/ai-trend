import fs from 'fs';
import {source} from './source.mjs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const baseDir = path.resolve(__dirname, '..');
const cacheDir = path.join(baseDir, 'cache');
fs.mkdirSync(cacheDir, { recursive: true });

function loadEnv() {
  const envPath = path.join(baseDir, '.env');
  const env = {};
  if (!fs.existsSync(envPath)) return env;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const idx = t.indexOf('=');
    if (idx > 0) env[t.slice(0, idx).trim()] = t.slice(idx + 1).trim();
  }
  return env;
}

const ENV = loadEnv();
const PROXY = process.env.HTTPS_PROXY || ENV.HTTPS_PROXY || ENV.HTTP_PROXY || '';
const CURL_BIN = process.platform === 'win32' ? 'curl.exe' : 'curl';

function fetchText(url, timeoutSec = 15) {
  const args = ['-fsSL', '--compressed', '--max-time', String(timeoutSec), '-A', 'AI-Lab-Fetcher/2.0'];
  if (PROXY) args.push('-x', PROXY);
  args.push(url);
  return execFileSync(CURL_BIN, args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
}

function normalizeUrl(raw) {
  try {
    const u = new URL(raw.trim());
    for (const k of [...u.searchParams.keys()]) {
      if (k.startsWith('utm_') || k === 'ref' || k === 'source' || k === 'fbclid') {
        u.searchParams.delete(k);
      }
    }
    u.hash = '';
    let s = u.toString();
    if (s.endsWith('/') && u.pathname !== '/') s = s.slice(0, -1);
    return s;
  } catch {
    return (raw || '').trim();
  }
}

function decodeEntities(str) {
  return (str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripHtml(html) {
  return decodeEntities(
    (html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? decodeEntities(m[1]).trim() : '';
}

function toBJTDateClock(rawDate) {
  if (!rawDate) return { date: '', clock: '' };
  const ms = Date.parse(rawDate);
  if (Number.isNaN(ms)) return { date: '', clock: '' };
  const iso = new Date(ms + 28800000).toISOString();
  const hasExplicitTime = /\d{2}:\d{2}/.test(rawDate) && !/T00:00:00(\.000)?Z?$/.test(rawDate);
  return {
    date: iso.slice(0, 10),
    clock: hasExplicitTime ? iso.slice(11, 16) : '',
  };
}

function parseFeed(xml, sourceName, defaultKind) {
  const items = [];
  const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
  const blocks = xml.match(isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi) || [];

  for (const b of blocks.slice(0, 12)) {
    const title = stripHtml(extractTag(b, 'title'));
    let link = '';
    if (isAtom) {
      const alt = b.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i);
      const any = b.match(/<link[^>]*href=["']([^"']+)["']/i);
      link = alt ? alt[1] : any ? any[1] : extractTag(b, 'link');
    } else {
      link = stripHtml(extractTag(b, 'link'));
    }
    const pubRaw = extractTag(b, 'pubDate') || extractTag(b, 'published') || extractTag(b, 'updated');
    const desc = stripHtml(extractTag(b, 'content') || extractTag(b, 'description') || extractTag(b, 'summary'));
    if (!title || !/^https?:\/\//.test(link)) continue;
    const { date, clock } = toBJTDateClock(pubRaw);
    items.push({
      url: normalizeUrl(link),
      rawTitle: title,
      src: sourceName,
      date,
      clock,
      snippet: desc.slice(0, 600),
      defaultKind,
    });
  }
  return items;
}

function parseOpmlFeeds() {
  const opmlPath = path.join(baseDir, 'AI.opml');
  if (!fs.existsSync(opmlPath)) return [];
  const xml = fs.readFileSync(opmlPath, 'utf8');
  const feeds = [];
  for (const m of xml.matchAll(/<outline[^>]*xmlUrl=["']([^"']+)["'][^>]*>/gi)) {
    const tag = m[0];
    const url = decodeEntities(m[1]);
    const textM = tag.match(/text=["']([^"']+)["']/i);
    const titleM = tag.match(/title=["']([^"']+)["']/i);
    const name = decodeEntities((textM && textM[1]) || (titleM && titleM[1]) || url);
    feeds.push({ url, name, defaultKind: /github|simon|hugging|raschka|latent/i.test(name + url) ? 'engineering' : 'horizon' });
  }
  return feeds;
}

const EXTRA_FEEDS = [
  { url: 'https://github.com/spring-projects/spring-ai/releases.atom', name: 'Spring AI · Releases', defaultKind: 'engineering' },
  { url: 'https://github.com/google/adk-java/releases.atom', name: 'Google ADK Java · Releases', defaultKind: 'engineering' },
  { url: 'https://github.com/anthropics/skills/commits/main.atom', name: 'Anthropic Skills · GitHub', defaultKind: 'engineering' },
  { url: 'https://github.com/openai/codex/releases.atom', name: 'OpenAI Codex · Releases', defaultKind: 'engineering' },
  { url: 'https://www.langchain.com/blog/rss.xml', name: 'LangChain · Blog', defaultKind: 'engineering' },
  { url: 'https://spring.io/blog.atom', name: 'Spring 官方博客', defaultKind: 'engineering' },
  { url: 'https://vllm.ai/blog/rss.xml', name: 'vLLM · 技术博客', defaultKind: 'engineering' },
];

const ENG_KEYWORDS = [
  'rag', 'retrieval', 'rerank', 'embedding', 'vector', 'agent', 'agentic', 'mcp', 'tool call', 'function call',
  'spring ai', 'java', 'adk', 'eval', 'benchmark', 'latency', 'throughput', 'kv cache', 'prefill', 'decode',
  'vllm', 'sglang', 'lora', 'dpo', 'fine-tun', 'quantiz', 'memory', 'workflow', 'harness', 'structured output',
  'prompt caching', 'guardrail', 'injection', 'context', 'sandbox', 'streaming', 'sse', 'release'
];

const AI_FILTER_KEYWORDS = [
  'ai', 'llm', 'gpt', 'claude', 'gemini', 'deepseek', 'qwen', 'grok', 'openai', 'anthropic',
  'rag', 'agent', 'mcp', 'spring ai', 'vllm', 'model', 'transformer', 'inference', 'training', 'embedding'
];

function scoreItem(item) {
  const text = `${item.rawTitle} ${item.snippet} ${item.src}`.toLowerCase();
  const isAiRelevant = AI_FILTER_KEYWORDS.some((kw) => text.includes(kw));
  if (!isAiRelevant) return { relevant: false, lane: 'horizon', score: 0 };

  let engHits = 0;
  for (const kw of ENG_KEYWORDS) {
    if (text.includes(kw)) engHits++;
  }
  const lane = engHits >= 2 || (item.defaultKind === 'engineering' && engHits >= 1) ? 'engineering' : 'horizon';
  let score = engHits * 3 + (item.hnScore ? Math.min(10, Math.floor(item.hnScore / 40)) : 0);
  const todayBJT = new Date(Date.now() + 28800000).toISOString().slice(0, 10);
  if (item.date === todayBJT) score += 8;
  else if (item.date && Date.parse(todayBJT) - Date.parse(item.date) <= 3 * 86400000) score += 4;
  return { relevant: true, lane, score };
}

function loadExistingUrls() {
  const seen = new Set();
  const briefDir = path.join(baseDir, '简报');
  for (const f of fs.readdirSync(briefDir).filter((x) => /^\d{4}-\d\d-\d\d-\d{4}\.json$/.test(x))) {
    const rows = JSON.parse(fs.readFileSync(path.join(briefDir, f), 'utf8').replace(/^\uFEFF/, ''));
    for (const r of rows) {
      if (r.url) seen.add(normalizeUrl(r.url));
      if (r.extra) seen.add(normalizeUrl(r.extra));
    }
  }
  return seen;
}

function fetchHackerNews() {
  const items = [];
  try {
    const ids = JSON.parse(fetchText('https://hacker-news.firebaseio.com/v0/topstories.json', 12)).slice(0, 35);
    for (const id of ids) {
      try {
        const post = JSON.parse(fetchText(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, 8));
        if (!post || !post.title) continue;
        const text = `${post.title}`.toLowerCase();
        if (!AI_FILTER_KEYWORDS.some((kw) => text.includes(kw))) continue;
        const { date, clock } = post.time ? toBJTDateClock(new Date(post.time * 1000).toISOString()) : { date: '', clock: '' };
        items.push({
          url: normalizeUrl(post.url || `https://news.ycombinator.com/item?id=${id}`),
          extra: post.url ? `https://news.ycombinator.com/item?id=${id}` : '',
          rawTitle: post.title,
          src: 'Hacker News · 社区精选',
          date,
          clock,
          snippet: `HN score=${post.score || 0}, comments=${post.descendants || 0}`,
          defaultKind: 'engineering',
          hnScore: post.score || 0,
        });
      } catch {}
    }
  } catch (e) {
    console.warn('HN fetch failed:', e.message);
  }
  return items;
}

async function main() {
  const seenUrls = loadExistingUrls();
  const feeds = [...parseOpmlFeeds(), ...EXTRA_FEEDS];
  const rawPool = [];

  for (const feed of feeds) {
    try {
      const xml = fetchText(feed.url, 12);
      const parsed = parseFeed(xml, feed.name, feed.defaultKind);
      rawPool.push(...parsed);
      console.log(`OK feed: ${feed.name} (${parsed.length})`);
    } catch (e) {
      console.warn(`SKIP feed: ${feed.name} -> ${e.message.split('\n')[0]}`);
    }
  }

  const hnItems = fetchHackerNews();
  rawPool.push(...hnItems);
  console.log(`OK HN filtered: ${hnItems.length}`);

  const deduped = new Map();
  const cutoff = new Date(Date.now() + 28800000 - 14 * 86400000).toISOString().slice(0, 10);

  for (const item of rawPool) {
    if (!item.url || seenUrls.has(item.url) || deduped.has(item.url)) continue;
    if (item.date && item.date < cutoff) continue;
    const { relevant, lane, score } = scoreItem(item);
    if (!relevant) continue;
    deduped.set(item.url, { ...item, lane, score });
  }

  const allScored = [...deduped.values()].sort((a, b) => b.score - a.score || (b.date + b.clock).localeCompare(a.date + a.clock));
  const engPick = allScored.filter((x) => x.lane === 'engineering').slice(0, 5);
  const horPick = allScored.filter((x) => x.lane === 'horizon').slice(0, 5);
  const selected = [...engPick, ...horPick];

  const enriched = [];
  for (const item of selected) {
    let doc;
    try {
      doc = await source(item.url,true);
    } catch (e) {
      console.warn('未取得正文，跳过', item.url);
      continue;
    }
    enriched.push({
      idSeed: item.url
        .replace(/^https?:\/\//, '')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 36)
        .toLowerCase(),
      lane: item.lane,
      src: item.src,
      date: item.date,
      clock: item.clock,
      rawTitle: item.rawTitle,
      url: item.url,
      extra: item.extra || '',
      score: item.score,
      sourceHash: doc.hash,
    });
  }

  const outPath = path.join(cacheDir, 'candidates-latest.json');
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        fetchedAt: new Date(Date.now() + 28800000).toISOString().slice(0, 16).replace('T', ' '),
        totalRaw: rawPool.length,
        totalNewRelevant: allScored.length,
        selectedCount: enriched.length,
        items: enriched,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );
  console.log(`Saved ${enriched.length} candidates (eng=${engPick.length}, hor=${horPick.length}) -> ${outPath}`);
}

main();
