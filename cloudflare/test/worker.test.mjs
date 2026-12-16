import assert from 'node:assert/strict';
import worker, { mergeStates } from '../src/worker.js';

const LOGIN_PATH = '/_portal_secret_9a8f7c';
const USERNAME = 'coulson';
const PASSWORD = 'StrongPassword!2026';

function makeEnv() {
  const kvStore = new Map();
  const publicHtml =
    '<!doctype html><html lang="zh-CN" translate="no"><body>' +
    '<script>const NEWS = [{"id":"n1","title":"Public News"}];\nconst BUILD_STAMP = \'2026-12-16\';</script>' +
    '</body></html>';
  return {
    ADMIN_LOGIN_PATH: LOGIN_PATH,
    ADMIN_USERNAME: USERNAME,
    ADMIN_PASSWORD: PASSWORD,
    STUDY_KV: {
      async get(key, type) {
        const raw = kvStore.get(key);
        if (raw === undefined) return null;
        return type === 'json' ? JSON.parse(raw) : raw;
      },
      async put(key, val) {
        kvStore.set(key, String(val));
      },
      async delete(key) {
        kvStore.delete(key);
      },
    },
    ASSETS: {
      async fetch(req) {
        const u = new URL(req.url);
        if (u.pathname === '/' || u.pathname === '/index.html') {
          return new Response(publicHtml, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        return new Response('Not Found', { status: 404 });
      },
    },
  };
}

async function run() {
  const env = makeEnv();

  // 1. Unauthenticated / serves pure public news only
  const rHome = await worker.fetch(new Request('https://study.coulson-finance.com/'), env);
  assert.equal(rHome.status, 200);
  const homeHtml = await rHome.text();
  assert(homeHtml.includes('Public News'));
  assert(!homeHtml.includes('今日刷题') && !homeHtml.includes('const QA ='));

  // 2. Probing auth/admin/api endpoints while logged out MUST return 404
  for (const probe of [
    ['GET', '/login'],
    ['GET', '/admin'],
    ['GET', '/api/state'],
    ['POST', '/api/auth'],
    ['POST', '/api/logout'],
    ['GET', '/api/unknown'],
  ]) {
    const res = await worker.fetch(
      new Request(`https://study.coulson-finance.com${probe[1]}`, { method: probe[0] }),
      env
    );
    assert.equal(res.status, 404, `${probe[0]} ${probe[1]} should return 404`);
  }

  // 3. Hidden login page renders form with noindex
  const rLoginPage = await worker.fetch(
    new Request(`https://study.coulson-finance.com${LOGIN_PATH}`),
    env
  );
  assert.equal(rLoginPage.status, 200);
  assert.equal(rLoginPage.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  const loginHtml = await rLoginPage.text();
  assert(loginHtml.includes('name="username"') && loginHtml.includes('name="password"'));

  // 4. Wrong credentials rejected with 401 and no cookie
  const rBad = await worker.fetch(
    new Request(`https://study.coulson-finance.com${LOGIN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: USERNAME, password: 'wrong' }),
    }),
    env
  );
  assert.equal(rBad.status, 401);
  assert(!rBad.headers.get('Set-Cookie'));

  // 5. Valid credentials set HttpOnly cookie
  const rAuth = await worker.fetch(
    new Request(`https://study.coulson-finance.com${LOGIN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
    }),
    env
  );
  assert.equal(rAuth.status, 200);
  const setCookie = rAuth.headers.get('Set-Cookie');
  assert(setCookie && setCookie.includes('study_session=') && setCookie.includes('HttpOnly'));
  const cookieHeader = setCookie.split(';')[0];

  // 6. Authenticated GET / returns stitched private workbench with NEWS + QA
  const rPrivateHome = await worker.fetch(
    new Request('https://study.coulson-finance.com/', {
      headers: { Cookie: cookieHeader },
    }),
    env
  );
  assert.equal(rPrivateHome.status, 200);
  assert.equal(rPrivateHome.headers.get('Cache-Control'), 'private, no-store');
  const privateHtml = await rPrivateHome.text();
  assert(privateHtml.includes('今日刷题') && privateHtml.includes('8周题库'));
  assert(privateHtml.includes('Public News') && privateHtml.includes('const QA ='));

  for (const status of [200, 404, 302]) {
    const missing = await worker.fetch(new Request('https://study.coulson-finance.com/', {
      headers: { Cookie: cookieHeader },
    }), { ...env, ASSETS: { fetch: async () => new Response('Missing data', { status }) } });
    assert.equal(missing.status, 503);
  }

  // 7. Authenticated state sync works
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

  // Check the same merge implementation is bundled in both offline and online readers.
  assert(privateHtml.includes(mergeStates.toString()), 'reader and worker merge logic must match');
  assert.equal(merged.changedAt.news.skydive, 1000);
  assert.equal(merged.changedAt.qa.Q02, 2000);
  const offline = {
    updatedAt: 4000, news: { skydive: 2, newItem: 1 }, qa: { Q01: merged.qa.Q01 },
    changedAt: { news: { skydive: 1000, newItem: 4000 }, qa: { Q01: 1000 } },
  };
  const reset = { updatedAt: 3000, changedAt: { news: { skydive: 3000 }, qa: { Q01: 3000 } } };
  for (const patch of [reset, offline]) {
    const response = await worker.fetch(new Request('https://study.coulson-finance.com/api/state', {
      method: 'PUT', headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }), env);
    const { state } = await response.json();
    assert.equal(state.news.skydive, undefined);
    assert.equal(state.qa.Q01, undefined);
    assert.equal(state.changedAt.qa.Q01, 3000);
    assert.equal(state.news['memory-test'], 1);
    assert.equal(state.qa.Q02.level, 1);
    if (patch === offline) assert.equal(state.news.newItem, 1);
    assert.deepEqual(mergeStates(state, merged), state);
  }
  assert.deepEqual(mergeStates(reset, offline), mergeStates(offline, reset));
  const restore = { news: { skydive: 1 }, changedAt: { news: { skydive: 5000 } } };
  assert.equal(mergeStates(reset, restore).news.skydive, 1);

  // 8. Logout clears session cookie
  const rLogout = await worker.fetch(
    new Request('https://study.coulson-finance.com/api/logout', {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    }),
    env
  );
  assert.equal(rLogout.status, 200);
  assert(rLogout.headers.get('Set-Cookie')?.includes('Max-Age=0'));

  console.log('Cloudflare Worker unit test PASS');
}

run();
