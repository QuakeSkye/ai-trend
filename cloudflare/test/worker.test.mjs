import assert from 'node:assert/strict';
import worker from '../src/worker.js';

function makeEnv(passcode = 'StudyAI2026') {
  const kvStore = new Map();
  return {
    STUDY_PASSCODE: passcode,
    STUDY_KV: {
      async get(key, type) {
        const raw = kvStore.get(key);
        if (raw === undefined) return null;
        return type === 'json' ? JSON.parse(raw) : raw;
      },
      async put(key, val) {
        kvStore.set(key, val);
      },
    },
    ASSETS: {
      async fetch() {
        return new Response('<html>study-ok</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        });
      },
    },
  };
}

async function run() {
  const env = makeEnv();

  const rHome = await worker.fetch(new Request('https://study.coulson-finance.com/'), env);
  assert.equal(rHome.status, 200);
  assert.match(await rHome.text(), /study-ok/);

  const r401 = await worker.fetch(new Request('https://study.coulson-finance.com/api/state'), env);
  assert.equal(r401.status, 401);

  const rBad = await worker.fetch(
    new Request('https://study.coulson-finance.com/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'wrong' }),
    }),
    env
  );
  assert.equal(rBad.status, 401);

  const rAuth = await worker.fetch(
    new Request('https://study.coulson-finance.com/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'StudyAI2026' }),
    }),
    env
  );
  assert.equal(rAuth.status, 200);
  const setCookie = rAuth.headers.get('Set-Cookie');
  assert(setCookie && setCookie.includes('study_session='));
  const cookieHeader = setCookie.split(';')[0];

  const rPut1 = await worker.fetch(
    new Request('https://study.coulson-finance.com/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        updatedAt: 1000,
        examDate: '2027-02-13',
        news: { skydive: 1 },
        qa: { Q01: { level: 3, next: '2026-12-22', count: 1, last: '2026-12-15' } },
      }),
    }),
    env
  );
  assert.equal(rPut1.status, 200);

  const rPut2 = await worker.fetch(
    new Request('https://study.coulson-finance.com/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        updatedAt: 2000,
        examDate: '2027-02-13',
        news: { 'memory-test': 1 },
        qa: { Q02: { level: 1, next: '2026-12-16', count: 1, last: '2026-12-15' } },
      }),
    }),
    env
  );
  assert.equal(rPut2.status, 200);

  const rGet = await worker.fetch(
    new Request('https://study.coulson-finance.com/api/state', {
      headers: { Cookie: cookieHeader },
    }),
    env
  );
  assert.equal(rGet.status, 200);
  const merged = await rGet.json();
  assert.equal(merged.news.skydive, 1);
  assert.equal(merged.news['memory-test'], 1);
  assert.equal(merged.qa.Q01.level, 3);
  assert.equal(merged.qa.Q02.level, 1);

  console.log('Cloudflare Worker unit test PASS');
}

run();
