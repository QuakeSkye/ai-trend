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
      async list({ prefix, cursor, limit }) {
        const keys = [...kvStore.keys()].filter(key => key.startsWith(prefix)).sort();
        const offset = Number(cursor || 0);
        const page = keys.slice(offset, offset + Math.min(1, limit));
        return { keys: page.map(name => ({ name })), list_complete: offset + page.length >= keys.length,
          cursor: String(offset + page.length) };
      },
      async get(key, type) {
        if (Array.isArray(key)) return new Map(await Promise.all(key.map(async k => [k, await this.get(k, type)])));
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

  {
    // Authenticated personal notes, including two-device edit conflicts and deletion.
    const notesRequest = (path = '', data, headers = {}) => worker.fetch(
      new Request('https://study.coulson-finance.com/api/notes' + path, {
        method: data === undefined ? 'GET' : 'PUT',
        headers: { Cookie: cookieHeader, 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(data),
      }), env);
    const draft = { note: { id: 'n1', title: '  原型  ', steps: '采访\n做原型', sourceUrl: 'https://example.org/a', version: 'untrusted', updatedAt: 2 } };
    for (const headers of [{ Cookie: '' }, { Origin: 'https://example.org' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
      assert.equal((await notesRequest('', undefined, headers)).status, 404);
      assert.equal((await notesRequest('/n1', draft, headers)).status, 404);
    }
    assert.equal((await notesRequest('/n1', draft, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await notesRequest('/n1', { note: { title: 'x'.repeat(270000) } })).status, 413);
    for (const patch of [{ id: 'other' }, { title: '  ' }, { original: 'x'.repeat(60001) },
      { steps: [] }, { sourceUrl: 'javascript:alert(1)' }, { deleted: 1 }]) {
      assert.equal((await notesRequest('/n1', { note: { ...draft.note, ...patch } })).status, 400);
    }
    assert.deepEqual(await (await notesRequest()).json(), { notes: [], cursor: null });
    const res = await notesRequest('/n1', draft);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    const { note: first } = await res.json();
    assert.equal(first.title, '原型');
    assert.equal(first.steps, draft.note.steps);
    assert.notEqual(first.version, draft.note.version);
    assert(first.updatedAt > 2);
    const { note: revision } = await (await notesRequest('/n1', {
      note: { ...first, thoughts: '试一下' }, baseVersion: first.version,
    })).json();
    assert.notEqual(revision.version, first.version);
    assert(revision.updatedAt > first.updatedAt);
    const conflict = await notesRequest('/n1', { ...draft, baseVersion: first.version });
    assert.equal(conflict.status, 409);
    assert.deepEqual(await conflict.json(), { note: revision });
    const { note: second } = await (await notesRequest('/n2', { note: { title: '另一篇' } })).json();
    const page = await (await notesRequest()).json();
    assert.deepEqual(page.notes, [revision]);
    assert(page.cursor);
    assert.deepEqual(await (await notesRequest('?cursor=' + page.cursor)).json(), { notes: [second], cursor: null });
    const { note: tombstone } = await (await notesRequest('/n1', {
      note: { ...revision, deleted: true }, baseVersion: revision.version,
    })).json();
    assert.equal(tombstone.deleted, true);
    assert.equal(tombstone.thoughts, undefined);
    assert.equal((await notesRequest('/n1', draft)).status, 409);
    assert.deepEqual((await (await notesRequest()).json()).notes, [tombstone]);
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

  env.ARTICLE_PUBLISH_TOKEN='test-publish'
  const article={id:'sample-feed',title:'Example',date:'2026-12-17',clock:'04:00',url:'https://example.com/post',formatted:'<p>Article</p>',fullHtml:''}
  const push=(token,entry=article)=>worker.fetch(new Request('https://example.org/api/feed',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify({version:'initial',raw:100,rows:[entry]})}),env)
  assert.equal((await push('invalid')).status,404)
  assert.equal((await push('test-publish',{...article,fullHtml:'<img src="x" onerror="alert(1)">'})).status,400)
  assert.equal((await push('test-publish')).status,200)
  assert.equal((await push('test-publish')).status,409)
  const page=await worker.fetch(new Request('https://example.org/'),env)
  assert.match(await page.text(),/sample-feed/)
  console.log('Cloudflare Worker unit test PASS');
}

run();
