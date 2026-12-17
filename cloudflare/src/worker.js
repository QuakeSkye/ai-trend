import {loadFeed,publish,withFeed} from './feed.js';
import { PRIVATE_TEMPLATE } from './private-workbench.generated.js';

const STATE_KV_KEY = 'user-state:v2';
const COOKIE_NAME = 'study_session';
const SESSION_MAX_AGE_SEC = 2592000; // 30 days
const LOGIN_FAIL_WINDOW_SEC = 900; // 15 min
const LOGIN_FAIL_MAX = 10;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function notFound() {
  return new Response('Not Found', {
    status: 404,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(String(a || ''));
  const bb = enc.encode(String(b || ''));
  const maxLen = Math.max(ba.length, bb.length);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ba[i] || 0) ^ (bb[i] || 0);
  }
  return diff === 0;
}

function normalizeLoginPath(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const p = s.startsWith('/') ? s : '/' + s;
  if (p === '/' || p.length < 6) return '';
  return p;
}

async function getSigningSecret(env) {
  const user = String(env?.ADMIN_USERNAME || '');
  const pass = String(env?.ADMIN_PASSWORD || '');
  const path = normalizeLoginPath(env?.ADMIN_LOGIN_PATH);
  if (!user || !pass || !path) return '';
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${user}\0${pass}\0${path}`)
  );
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function signSession(secret, payload) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${payload}.${b64}`;
}

function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return '';
}

async function isAuthorized(request, env) {
  const secret = await getSigningSecret(env);
  if (!secret) return false;
  const token = getCookie(request, COOKIE_NAME);
  if (!token || !token.includes('.')) return false;
  const [payload] = token.split('.');
  if (!payload || !/^\d+$/.test(payload)) return false;
  const issuedSec = Number(payload);
  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec - issuedSec > SESSION_MAX_AGE_SEC || issuedSec - nowSec > 300) return false;
  const expected = await signSession(secret, payload);
  return timingSafeEqualStr(token, expected);
}

function buildSessionCookie(value, maxAge, isHttps) {
  return (
    `${COOKIE_NAME}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}` +
    (isHttps ? '; Secure' : '')
  );
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLoginPage(loginPath, errMsg = '', status = 200) {
  const errHtml = errMsg ? `<p class="err" role="alert">${escapeHtml(errMsg)}</p>` : '';
  const html = `<!doctype html>
<html lang="zh-CN" translate="no">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="google" content="notranslate">
<meta name="robots" content="noindex,nofollow">
<title>工作台验证</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:20px;background:#f3f6fb;color:#162238;font:15px/1.6 "Microsoft YaHei","PingFang SC",system-ui,sans-serif}
.box{width:min(380px,100%);background:#fff;border:1px solid #dfe5f0;border-radius:16px;padding:26px 24px;box-shadow:0 8px 28px #15315b12}
h1{margin:0 0 18px;font-size:20px}
label{display:block;font-size:13px;color:#5a6a85;margin:12px 0 6px;font-weight:600}
input{width:100%;padding:10px 12px;border:1px solid #dfe5f0;border-radius:10px;font:inherit;outline:none}
input:focus{border-color:#214fc1}
button{width:100%;margin-top:18px;padding:11px;border:0;border-radius:10px;background:#214fc1;color:#fff;font:inherit;font-weight:700;cursor:pointer}
button:hover{background:#14368a}
.err{margin:12px 0 0;color:#a82a2a;font-size:13px;font-weight:600}
</style>
</head>
<body>
<form class="box" method="post" action="${escapeHtml(loginPath)}">
  <h1>管理员登录</h1>
  <label for="u">用户名</label>
  <input id="u" name="username" type="text" autocomplete="username" required autofocus>
  <label for="p">密码</label>
  <input id="p" name="password" type="password" autocomplete="current-password" required>
  <button type="submit">登录</button>
  ${errHtml}
</form>
</body>
</html>`;
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

function stitchPrivateHtml(publicHtml) {
  const news = publicHtml.match(/const NEWS = (.*);\r?\nconst BUILD_STAMP = /);
  if (!news || !news[1].startsWith('[') || !news[1].endsWith(']')) return null;
  return PRIVATE_TEMPLATE.replace('/*NEWS*/', () => news[1]);
}

async function parseCredentials(request) {
  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  if (ct.includes('application/json')) {
    const body = await request.json().catch(() => ({}));
    return {
      isJson: true,
      username: String(body?.username || ''),
      password: String(body?.password || ''),
    };
  }
  const form = await request.formData().catch(() => null);
  return {
    isJson: false,
    username: String(form?.get('username') || ''),
    password: String(form?.get('password') || ''),
  };
}

export function mergeStates(a, b) {
  // A clock without a value is a reset. Keep it across exports and offline merges.
  const time = (v) => Number.isSafeInteger(v) && v >= 0 && v < 8640000000000000 ? v : 0;
  const out = {
    updatedAt: Math.max(time(a?.updatedAt), time(b?.updatedAt)),
    examDate: '',
    changedAt: { examDate: 0, news: {}, qa: {} },
    news: {},
    qa: {},
  };
  for (const src of [a, b]) {
    if (!src || typeof src !== 'object') continue;
    // Older backups had only one timestamp. Snapshot it once per existing record.
    const legacy = time(src.updatedAt);
    const exam = time(src.changedAt?.examDate ?? legacy);
    if (src.examDate && (exam > out.changedAt.examDate ||
        (exam === out.changedAt.examDate && src.examDate > out.examDate))) {
      out.examDate = src.examDate;
      out.changedAt.examDate = exam;
      out.updatedAt = Math.max(out.updatedAt, exam);
    }
    for (const group of ['news', 'qa']) {
      const values = src[group] || {};
      const stamps = src.changedAt?.[group] || {};
      const clock = out.changedAt[group];
      const ids = new Set([...Object.keys(values), ...Object.keys(stamps)]);
      for (const id of ids) {
        if (id === '__proto__') continue;
        const at = time(stamps[id] ?? legacy);
        const value = Object.hasOwn(values, id) ? values[id] : null;
        // For simultaneous edits choose deterministically, preferring a reset.
        if (Object.hasOwn(clock, id) && (at < clock[id] ||
            (at === clock[id] && value != null && (!Object.hasOwn(out[group], id) || JSON.stringify(value) <= JSON.stringify(out[group][id]))))) continue;
        clock[id] = at;
        out.updatedAt = Math.max(out.updatedAt, at);
        if (value == null) delete out[group][id];
        else out[group][id] = value;
      }
    }
  }
  return out;
}

const NOTE_PREFIX = 'private-note:v1:';
const NOTE_FIELDS = {
  title: 256, source: 16000, sourceUrl: 2048, original: 60000, idea: 16000,
  steps: 16000, application: 16000, prompt: 16000, thoughts: 16000,
};
const NOTE_LIMIT = 256 * 1024;

function validateNote(id, data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if (data.id !== undefined && data.id !== id) return null;
  if (data.deleted !== undefined && typeof data.deleted !== 'boolean') return null;
  if (data.deleted) return { id, deleted: true };
  const note = { id, deleted: false };
  for (const [field, max] of Object.entries(NOTE_FIELDS)) {
    const value = data[field] ?? '';
    if (typeof value !== 'string' || value.length > max) return null;
    note[field] = value;
  }
  note.title = note.title.trim();
  if (!note.title) return null;
  if (note.sourceUrl) {
    try {
      const url = new URL(note.sourceUrl);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
      note.sourceUrl = url.href;
      if (note.sourceUrl.length > NOTE_FIELDS.sourceUrl) return null;
    } catch {
      return null;
    }
  }
  return note;
}

async function handleNotes(request, url, kv) {
  const origin = request.headers.get('Origin');
  const site = request.headers.get('Sec-Fetch-Site');
  if ((origin && origin !== url.origin) || (site && !['same-origin', 'none'].includes(site))) {
    return notFound();
  }
  if (url.pathname === '/api/notes' && request.method === 'GET') {
    const cursor = url.searchParams.get('cursor') || undefined;
    if (cursor?.length > 2048) return json({ error: 'Invalid cursor' }, 400);
    const page = await kv.list({ prefix: NOTE_PREFIX, cursor, limit: 50 });
    const keys = page.keys.map(item => item.name);
    const values = keys.length ? await kv.get(keys, 'json') : new Map();
    return json({ notes: keys.map(key => values.get(key)).filter(Boolean),
      cursor: page.list_complete ? null : page.cursor });
  }
  const id = url.pathname.match(/^\/api\/notes\/([a-zA-Z0-9_-]{1,128})$/)?.[1];
  if (!id || request.method !== 'PUT') return notFound();
  const type = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return json({ error: 'Expected JSON' }, 415);
  const tooLarge = () => json({ error: 'Note too large' }, 413);
  if (Number(request.headers.get('Content-Length')) > NOTE_LIMIT) return tooLarge();
  let body;
  try {
    let bytes = 0;
    const bounded = new TransformStream({
      transform(chunk, controller) {
        bytes += chunk.byteLength;
        if (bytes > NOTE_LIMIT) throw new RangeError();
        controller.enqueue(chunk);
      },
    });
    body = await new Response(request.body.pipeThrough(bounded)).json();
  } catch (error) {
    return error instanceof RangeError ? tooLarge() : json({ error: 'Invalid JSON' }, 400);
  }
  const note = validateNote(id, body?.note);
  if (!note) return json({ error: 'Invalid note' }, 400);
  const key = NOTE_PREFIX + id;
  const current = await kv.get(key, 'json');
  // Optimistic check only: KV has no atomic compare-and-swap across locations.
  if ((body.baseVersion ?? null) !== (current?.version ?? null)) return json({ note: current }, 409);
  if (note.deleted && !current && id !== 'thariq-prototype') return notFound();
  note.updatedAt = Math.max(Date.now(), (current?.updatedAt || 0) + 1);
  note.version = crypto.randomUUID();
  await kv.put(key, JSON.stringify(note));
  return json({ note });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isHttps = url.protocol === 'https:';
    const loginPath = normalizeLoginPath(env?.ADMIN_LOGIN_PATH);

    if (url.pathname === '/api/feed') {
      if (request.method === 'GET') {
        const {rows,...report} = await loadFeed(env);
        return json({...report,ids:rows.map(r=>r.id)});
      }
      if (request.method !== 'POST' || !env.ARTICLE_PUBLISH_TOKEN ||
          !timingSafeEqualStr(request.headers.get('Authorization'),'Bearer '+env.ARTICLE_PUBLISH_TOKEN)) return notFound();
      return publish(request,env,json);
    }
    if (url.pathname === '/api/health') {
      return json({ ok: true });
    }

    if (loginPath && timingSafeEqualStr(url.pathname, loginPath)) {
      if (request.method === 'GET') {
        if (await isAuthorized(request, env)) {
          return Response.redirect(new URL('/', url).toString(), 302);
        }
        return renderLoginPage(loginPath);
      }

      if (request.method === 'POST') {
        const ip = request.headers.get('CF-Connecting-IP') || 'local';
        const failKey = `login-fail:${ip}`;
        const rawFails = env.STUDY_KV ? await env.STUDY_KV.get(failKey) : null;
        const failCount = Number(rawFails) || 0;
        const { isJson, username, password } = await parseCredentials(request);

        if (failCount >= LOGIN_FAIL_MAX) {
          return isJson
            ? json({ error: 'Too many failed attempts' }, 429)
            : renderLoginPage(loginPath, '尝试次数过多，请 15 分钟后再试', 429);
        }

        const userOk = timingSafeEqualStr(username, env?.ADMIN_USERNAME || '');
        const passOk = timingSafeEqualStr(password, env?.ADMIN_PASSWORD || '');
        if (!env?.ADMIN_USERNAME || !env?.ADMIN_PASSWORD || !(userOk && passOk)) {
          if (env.STUDY_KV) {
            await env.STUDY_KV.put(failKey, String(failCount + 1), {
              expirationTtl: LOGIN_FAIL_WINDOW_SEC,
            });
          }
          return isJson
            ? json({ error: 'Invalid credentials' }, 401)
            : renderLoginPage(loginPath, '用户名或密码错误', 401);
        }

        if (env.STUDY_KV && typeof env.STUDY_KV.delete === 'function') {
          await env.STUDY_KV.delete(failKey);
        } else if (env.STUDY_KV) {
          await env.STUDY_KV.put(failKey, '0', { expirationTtl: 60 });
        }

        const secret = await getSigningSecret(env);
        const payload = String(Math.floor(Date.now() / 1000));
        const token = await signSession(secret, payload);
        const cookie = buildSessionCookie(token, SESSION_MAX_AGE_SEC, isHttps);

        if (isJson) {
          return json({ ok: true }, 200, { 'Set-Cookie': cookie });
        }
        return new Response(null, {
          status: 302,
          headers: {
            Location: '/',
            'Set-Cookie': cookie,
            'Cache-Control': 'no-store',
          },
        });
      }

      return notFound();
    }

    if (url.pathname === '/api/logout' && request.method === 'POST') {
      if (!(await isAuthorized(request, env))) {
        return notFound();
      }
      return json(
        { ok: true },
        200,
        { 'Set-Cookie': buildSessionCookie('', 0, isHttps) }
      );
    }

    if (url.pathname === '/api/notes' || url.pathname.startsWith('/api/notes/')) {
      if (!(await isAuthorized(request, env))) return notFound();
      try {
        return await handleNotes(request, url, env.STUDY_KV);
      } catch {
        return json({ error: 'Note storage unavailable' }, 503);
      }
    }

    if (url.pathname === '/api/state') {
      if (!(await isAuthorized(request, env))) {
        return notFound();
      }
      if (request.method === 'GET') {
        const stored = await env.STUDY_KV.get(STATE_KV_KEY, 'json');
        return json(mergeStates(null, stored));
      }
      if (request.method === 'PUT') {
        let incoming;
        try {
          incoming = await request.json();
        } catch {
          return json({ error: 'Invalid JSON' }, 400);
        }
        const existing = await env.STUDY_KV.get(STATE_KV_KEY, 'json');
        const merged = mergeStates(existing, incoming);
        if (JSON.stringify(merged) !== JSON.stringify(existing)) {
          await env.STUDY_KV.put(STATE_KV_KEY, JSON.stringify(merged));
        }
        return json({ ok: true, updatedAt: merged.updatedAt, state: merged });
      }
      return notFound();
    }

    if (url.pathname.startsWith('/api/')) {
      return notFound();
    }

    if ((url.pathname === '/' || url.pathname === '/index.html') && (request.method === 'GET' || request.method === 'HEAD')) {
      const [assetRes,feed,privateMode] = await Promise.all([
        env.ASSETS.fetch(new Request(new URL('/',request.url))),loadFeed(env),isAuthorized(request,env)
      ]);
      if (!assetRes.ok) return json({error:'Reader unavailable'},503);
      const html = withFeed(await assetRes.text(),feed);
      if (privateMode) {
        const privateHtml = stitchPrivateHtml(html);
        if (!privateHtml) return json({ error: 'Reader unavailable' }, 503);
        return new Response(request.method === 'HEAD' ? null : privateHtml, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'private, no-store',
            Vary: 'Cookie',
            'X-Robots-Tag': 'noindex, nofollow',
          },
        });
      }

      const headers = new Headers({'Content-Type':'text/html; charset=utf-8'});
      headers.set('Cache-Control', 'private, no-cache');
      headers.set('Vary', 'Cookie');
      return new Response(request.method === "HEAD" ? null : html, {
        status: 200,
        headers,
      });
    }

    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status === 404) {
      return notFound();
    }
    return assetRes;
  },
};
