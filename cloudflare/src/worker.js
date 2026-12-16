const STATE_KV_KEY = 'user-state:v2';
const COOKIE_NAME = 'study_session';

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

function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(String(a || ''));
  const bb = enc.encode(String(b || ''));
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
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
  const secret = env.STUDY_PASSCODE;
  if (!secret) return false;
  const token = getCookie(request, COOKIE_NAME);
  if (!token || !token.includes('.')) return false;
  const [payload] = token.split('.');
  if (!payload || !/^\d+$/.test(payload)) return false;
  const issuedSec = Number(payload);
  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec - issuedSec > 2592000 || issuedSec - nowSec > 300) return false;
  const expected = await signSession(secret, payload);
  return timingSafeEqualStr(token, expected);
}

export function mergeStates(existing, incoming) {
  const base = existing && typeof existing === 'object' ? existing : { updatedAt: 0, news: {}, qa: {} };
  const next = incoming && typeof incoming === 'object' ? incoming : { updatedAt: 0, news: {}, qa: {} };
  const baseTs = Number(base.updatedAt) || 0;
  const nextTs = Number(next.updatedAt) || 0;
  const out = {
    updatedAt: Math.max(baseTs, nextTs, Date.now()),
    examDate: nextTs >= baseTs ? (next.examDate || base.examDate || '') : (base.examDate || next.examDate || ''),
    news: nextTs >= baseTs
      ? { ...(base.news || {}), ...(next.news || {}) }
      : { ...(next.news || {}), ...(base.news || {}) },
    qa: { ...(base.qa || {}) },
  };
  for (const [id, rec] of Object.entries(next.qa || {})) {
    const prev = out.qa[id];
    if (!prev || (rec.last || '') > (prev.last || '') || ((rec.last || '') === (prev.last || '') && (rec.count || 0) >= (prev.count || 0))) {
      out.qa[id] = rec;
    }
  }
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return json({ ok: true, service: 'ai-study' });
    }

    if (url.pathname === '/api/auth' && request.method === 'POST') {
      if (!env.STUDY_PASSCODE) {
        return json({ error: 'Passcode not configured' }, 503);
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON' }, 400);
      }
      if (!timingSafeEqualStr(body?.passcode || '', env.STUDY_PASSCODE)) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const payload = String(Math.floor(Date.now() / 1000));
      const token = await signSession(env.STUDY_PASSCODE, payload);
      return json(
        { ok: true },
        200,
        {
          'Set-Cookie': `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`,
        }
      );
    }

    if (url.pathname === '/api/state') {
      if (!(await isAuthorized(request, env))) {
        return json({ error: 'Unauthorized' }, 401);
      }
      if (request.method === 'GET') {
        const stored = await env.STUDY_KV.get(STATE_KV_KEY, 'json');
        return json(stored || { updatedAt: 0, news: {}, qa: {} });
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
        await env.STUDY_KV.put(STATE_KV_KEY, JSON.stringify(merged));
        return json({ ok: true, updatedAt: merged.updatedAt });
      }
      return json({ error: 'Method Not Allowed' }, 405);
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'Not Found' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
