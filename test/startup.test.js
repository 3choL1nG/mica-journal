import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { makeServer } from '../server/http.js';
import { createRecord, openStore, savePreferences, setMember, startSession, today } from '../server/store.js';
import { createClient } from '../miniprogram/lib/api.js';

async function fixture(t) {
  const db = openStore(':memory:');
  for (const id of ['a', 'b']) setMember(db, id, { name: id, username: 'test-' + id, password: randomUUID(), openid: 'startup_user_' + id });
  const server = makeServer({ db, origin: 'http://localhost', exchangeWx: async code => code });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(done => server.close(done));
    db.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const storage = new Map(), requests = [];
  let account = 'a';
  const wx = {
    getStorageSync: key => storage.get(key),
    setStorageSync: (key, data) => storage.set(key, data),
    removeStorageSync: key => storage.delete(key),
    getStorage({ key, success, fail }) {
      queueMicrotask(() => storage.has(key) ? success({ data: structuredClone(storage.get(key)) }) : fail());
    },
    setStorage({ key, data }) { storage.set(key, structuredClone(data)); },
    login: ({ success }) => success({ code: 'startup_user_' + account }),
    async request({ url, data, method, header, success, fail }) {
      requests.push(url.slice(base.length));
      try {
        const response = await fetch(url, { method, headers: header, body: data && JSON.stringify(data) });
        success({ statusCode: response.status, data: response.status === 204 ? null : await response.json() });
      } catch (error) { fail(error); }
    }
  };
  const add = (id, name) => createRecord(db, { id }, { date: today(), drinkerId: id, brand: '我的品牌-' + id,
    drinkName: name, notes: '仅用于测试', requestId: randomUUID() });
  return { base, wx, db, add, requests, storage, switchTo(id) { account = id; } };
}

test('startup combines authentication with the month and never reuses a launch across logout', async t => {
  const { wx, base, requests, add, switchTo } = await fixture(t);
  add('a', '开机测试');
  const api = createClient(wx, base);
  api.primeSession();
  api.primeSession();
  const session = await api.request('/session?include=month');
  assert.deepEqual(requests, ['/api/wechat']);
  assert.equal(session.month.summary.cups, 1);
  assert.equal(session.user.id, 'a');
  assert.equal(session.token, undefined);
  api.primeSession();
  await api.logout();
  switchTo('b');
  const other = await api.request('/session?include=month');
  assert.equal(other.user.id, 'b');
  assert.equal(requests.at(-1), '/api/wechat');
});

test('resuming a month checks both members, filter and settings before skipping the response', async t => {
  const { base, wx, db, add } = await fixture(t);
  const api = createClient(wx, base);
  const { month } = await api.request('/session?include=month');
  assert.ok(month.viewVersion);
  const read = (person, known) => api.request('/month?month=' + month.month + '&person=' + person + '&known=' + known);
  const initial = await read('all', month.viewVersion);
  assert.deepEqual(initial, { unchanged: true, viewVersion: month.viewVersion });
  assert.ok((await read('a', month.viewVersion)).cells);
  add('b', '共同记录');
  const updated = await read('all', month.viewVersion);
  assert.equal(updated.summary.cups, 1);
  savePreferences(db, 'a', { theme: 'night' });
  assert.equal((await read('all', updated.viewVersion)).preferences.theme, 'night');
});

test('public menu survives a new client while personal entries and stale storage do not', async t => {
  const { wx, base, requests, storage, add, switchTo } = await fixture(t);
  add('a', '甲的饮品');
  add('b', '乙的饮品');
  const a = createClient(wx, base);
  const catalog = await a.request('/catalog?view=mobile&person=a');
  const key = [...storage.keys()].find(k => k.startsWith('mica:public-menu:'));
  const stored = storage.get(key);
  assert.deepEqual(Object.keys(stored).sort(), ['brands', 'products', 'publicVersion']);
  assert.doesNotMatch(JSON.stringify(stored), /甲的饮品|乙的饮品|我的品牌-|仅用于测试/);
  await a.logout();
  switchTo('b');
  const b = createClient(wx, base);
  const next = await b.request('/catalog?view=mobile&person=b');
  assert.ok(requests.at(-1).endsWith('&known=' + catalog.publicVersion));
  assert.deepEqual(next.products, catalog.products);
  assert.deepEqual(next.personal.map(item => item.drinkName), ['乙的饮品']);
  stored.publicVersion = 'outdated';
  const refreshed = await createClient(wx, base).request('/catalog?view=mobile&person=b');
  assert.equal(refreshed.publicVersion, catalog.publicVersion);
  assert.equal(storage.get(key).publicVersion, catalog.publicVersion);
  storage.set(key, { ...stored, products: [] });
  wx.setStorage = () => { throw new Error('quota'); };
  const fresh = await createClient(wx, base).request('/catalog?view=mobile&person=b');
  assert.equal(fresh.products.length, catalog.products.length);
  assert.doesNotMatch(requests.at(-1), /known=/);
});

test('only public static content can be revalidated with its ETag', async t => {
  const { base, db } = await fixture(t);
  const js = await fetch(base + '/app.js');
  const tag = js.headers.get('etag');
  assert.ok(tag);
  await js.text();
  const headers = { 'If-None-Match': tag };
  const same = await fetch(base + '/app.js', { headers });
  assert.equal(same.status, 304);
  assert.equal(await same.text(), '');
  assert.equal((await fetch(base + '/styles.css', { headers })).status, 200);
  const session = await fetch(base + '/api/session', { headers: { ...headers, Authorization: 'Bearer ' + startSession(db, { id: 'b' }, 'mini') } });
  assert.equal(session.headers.get('cache-control'), 'no-store');
  assert.equal(session.headers.get('etag'), null);
  assert.equal((await session.json()).user.id, 'b');
});
