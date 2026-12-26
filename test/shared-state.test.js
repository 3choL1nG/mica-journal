import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import { makeServer } from '../server/http.js';
import {
  changeRecord, createRecord, dayMillis, deleteBrand, deleteRecord, deleteTemplate, getCatalog, getHistory, getMonth,
  getRecord, getStats, getWater, listReminders, openStore, restoreRecord, saveBrand, savePreferences,
  setMember, setSticker, startSession, today
} from '../server/store.js';

const fixture = { date: '2026-12-04', brand: 'Alpha Cafe', drinkName: 'Ice', drinkerId: 'a', amount: '12.00' };
function add(db, changes = {}) {
  return createRecord(db, { id: 'b' }, { ...fixture, requestId: randomUUID(), ...changes }).record;
}

function database(t) {
  const db = openStore(':memory:');
  for (const id of ['a', 'b']) {
    setMember(db, id, { name: id, username: 'member-' + id, password: randomUUID(), openid: 'shared_test_' + id });
  }
  t.after(() => db.close());
  return db;
}

async function api(t) {
  const db = database(t);
  const server = makeServer({ db, origin: 'http://localhost', reminder: { templateId: 'test' } });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'http://127.0.0.1:' + server.address().port + '/api/';
  const web = { Cookie: 'mica_session=' + startSession(db, { id: 'b' }, 'web') };
  const mini = { Authorization: 'Bearer ' + startSession(db, { id: 'a' }, 'mini') };
  async function request(path, headers, body) {
    const response = await fetch(origin + path, {
      method: body ? 'POST' : 'GET', headers: { ...headers, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: response.status, data: await response.json() };
  }
  return { db, web, mini, request, origin };
}

test('the acting member must match the session while recording for either member remains allowed', async t => {
  const { db, web, request } = await api(t);
  const stale = { ...web, 'X-Mica-Member': 'a' };
  const water = { amount: 250, date: today(), requestId: randomUUID() };
  for (const [path, body] of [['water', water], ['month'], ['logout', {}]]) {
    const result = await request(path, stale, body);
    assert.equal(result.status, 409);
    assert.equal(result.data.code, 'MEMBER_CHANGED');
  }
  for (const owner of ['a', 'b']) assert.equal(getWater(db, owner, today()).total, 0);
  const entry = await request('records', { ...web, 'X-Mica-Member': 'b' }, { ...fixture, requestId: randomUUID() });
  assert.equal(entry.status, 201);
  assert.equal(entry.data.record.recorderId, 'b');
  assert.equal(entry.data.record.drinkerId, 'a');
  assert.equal((await request('session', web)).status, 200);
});

test('the public menu can be reused without caching private counts, shelf entries or templates', async t => {
  const { db, web, mini, request } = await api(t);
  add(db);
  add(db, { brand: '', drinkName: '矿泉水' });
  add(db, { drinkerId: 'b', brand: 'Manner', drinkName: '澳白' });
  const alice = (await request('catalog?view=compact&person=a', web)).data;
  const bob = (await request('catalog?view=compact&person=b', web)).data;
  assert.deepEqual(alice.counts, { 'Alpha Cafe': 1, '': 1 });
  assert.deepEqual(bob.counts, { Manner: 1 });
  assert.ok(alice.personalBrands.some(b => b.name === fixture.brand && b.id));
  assert.ok(alice.brands.every(b => !Object.hasOwn(b, 'count') && !b.id && b.name !== fixture.brand));
  assert.deepEqual(alice.brands, bob.brands);
  assert.deepEqual(alice.products, bob.products);
  const cached = (await request('catalog?view=compact&person=b&known=' + alice.publicVersion, web)).data;
  assert.equal(cached.brands, undefined);
  assert.equal(cached.products, undefined);
  assert.deepEqual(cached.counts, bob.counts);
  assert.deepEqual(cached.personalBrands, []);
  const mobile = (await request('catalog?view=mobile&person=b', mini)).data;
  assert.equal(mobile.counts, undefined);
  assert.deepEqual(mobile.brands, bob.brands);
  const legacy = (await request('catalog?person=b', web)).data;
  assert.ok(legacy.brands.find(b => b.name === 'Manner').drinks.length);
  assert.equal(legacy.brands.find(b => b.name === 'Manner').count, 1);
});

test('reminders reject an out-of-date confirmation and return the current preference', async t => {
  const { db, mini, request } = await api(t);
  savePreferences(db, 'a', { reminderAt: '10:00' });
  const date = today(new Date(Date.now() + dayMillis));
  const { reminderAt: expectedClock } = (await request('reminders', mini)).data;
  assert.equal(expectedClock, '10:00');
  savePreferences(db, 'a', { reminderAt: '15:30' });
  const conflict = await request('reminders', mini, { date, expectedClock });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.data.code, 'REMINDER_CHANGED');
  assert.equal(conflict.data.reminderAt, '15:30');
  assert.deepEqual(listReminders(db, 'a'), []);
  const confirmed = await request('reminders', mini, { date, expectedClock: conflict.data.reminderAt });
  assert.equal(confirmed.status, 201);
  assert.equal(confirmed.data.reminder.clock, '15:30');
});

test('old clients refresh on changed history instead of appending the first page a second time', async t => {
  const { db, mini, web, request } = await api(t);
  const path = 'history?start=2026-12-01&end=2026-12-31';
  for (let i = 0; i < 45; i++) add(db);
  const first = (await request(path + '&page=1', mini)).data;
  const next = path + '&page=1&cursor=' + first.next;
  assert.equal((await request(next, mini)).data.records.length, 5);
  const { id, version } = first.records[0];
  changeRecord(db, id, { ...fixture, version, notes: 'edited' });
  for (const client of [mini, web]) {
    const old = await request(next, client);
    assert.equal(old.status, 409);
    assert.equal(old.data.code, 'HISTORY_CHANGED');
    assert.equal(old.data.records, undefined);
    const current = (await request(next + '&reset=1', client)).data;
    assert.equal(current.reset, true);
    assert.equal(current.records.length, 40);
    assert.equal(current.records[0].notes, 'edited');
    assert.equal((await request(path, client)).data.records.length, 45);
  }
});

test('paged history resets on reorder, removal and restore without duplicate or missing records', t => {
  const db = database(t);
  const page = cursor => getHistory(db, '2026-12-01', '2026-12-31', 'all', 'ice', { cursor, paged: true });
  const ids = Array.from({ length: 45 }, () => add(db).id);
  const first = page();
  assert.equal(first.records.length, 40);
  const last = first.records.at(-1);
  assert.equal(page(last.id).records.length, 5);
  assert.equal(page(first.next).records.length, 5);
  assert.throws(() => page('bad-cursor'), { status: 422 });
  assert.throws(() => page('v1.0.2026-12-32.0.1'), { status: 422 });
  function checkReset(cursor, expected) {
    const head = page(cursor);
    assert.equal(head.reset, true);
    const tail = page(head.next);
    assert.equal(tail.reset, undefined);
    const rows = [...head.records, ...tail.records];
    assert.equal(rows.length, expected.length);
    assert.deepEqual(new Set(rows.map(row => row.id)), new Set(expected));
    assert.deepEqual(rows, getHistory(db, '2026-12-01', '2026-12-31', 'all', 'ice').records);
    return head.next;
  }
  let cursor = first.next, version = last.version;
  for (const date of ['2026-12-03', '2026-12-05']) {
    version = changeRecord(db, last.id, { ...fixture, date, version }).version;
    cursor = checkReset(cursor, ids);
  }
  deleteRecord(db, last.id, version);
  cursor = checkReset(cursor, ids.filter(id => id !== last.id));
  restoreRecord(db, last.id);
  checkReset(cursor, ids);
});

test('editing old notes or prices cannot reinsert deleted templates or renamed brands', t => {
  const db = database(t);
  const record = add(db);
  const before = getCatalog(db, 'a');
  const rename = saveBrand(db, 'a', { name: 'Beta Cafe' }, before.personalBrands[0].id);
  const updated = changeRecord(db, record.id, { ...fixture, notes: 'note', version: record.version });
  assert.deepEqual(getCatalog(db, 'a').personalBrands.map(row => row.name), [rename.name]);
  deleteTemplate(db, 'a', before.templates[0].id);
  const saved = changeRecord(db, record.id, { ...fixture, amount: '15', version: updated.version });
  const catalog = getCatalog(db, 'a');
  assert.deepEqual(catalog.templates, []);
  assert.deepEqual(catalog.personal, []);
  assert.deepEqual(catalog.personalBrands.map(row => row.name), [rename.name]);
  assert.equal(getRecord(db, record.id).brand, fixture.brand);
  deleteBrand(db, 'a', rename.id);
  const last = changeRecord(db, record.id, { ...fixture, notes: 'edited once more', version: saved.version });
  assert.deepEqual(getCatalog(db, 'a').personalBrands, []);
  changeRecord(db, record.id, { ...fixture, drinkerId: 'b', version: last.version });
  assert.equal(getCatalog(db, 'b').templates.length, 1);
  const recreated = saveBrand(db, 'a', { name: 'ALPHA CAFE' });
  add(db);
  const active = getCatalog(db, 'a');
  assert.notEqual(recreated.id, rename.id);
  assert.deepEqual(active.personalBrands.map(row => row.id), [recreated.id]);
  assert.equal(active.templates[0].brand, recreated.name);
  assert.equal(active.recent[0].brand, recreated.name);
});

test('brand and product normalization matches calendar, library and stats while preserving currencies', t => {
  const db = database(t);
  add(db);
  add(db, { brand: '  ＡLPHA  CAFE ', drinkName: 'ice', currency: 'USD' });
  assert.equal(getMonth(db, '2026-12').summary.favorite.count, 2);
  const report = getStats(db, '2026-12-01', '2026-12-31', 'all', true);
  for (const group of [report.brands, report.ranking]) {
    assert.equal(group.length, 1);
    assert.equal(group[0].cups, 2);
    assert.deepEqual(group[0].totals, { CNY: 1200, USD: 1200 });
  }
  assert.equal(report.ranking[0].label, fixture.brand + ' · ' + fixture.drinkName);
  for (const mobile of [true, false]) {
    const catalog = getCatalog(db, 'a', 'a', mobile);
    assert.equal(catalog.personalBrands.length, 1);
    assert.ok(catalog.personalBrands[0].id);
    if (!mobile) assert.equal(catalog.personalBrands[0].count, 2);
    for (const collection of [catalog.personal, catalog.recent, catalog.templates]) {
      assert.equal(collection.length, 1);
      assert.equal(collection[0].brand, fixture.brand);
      assert.equal(collection[0].drinkName, fixture.drinkName);
    }
  }
  add(db, { brand: 'manner', drinkName: '澳白' });
  const catalog = getCatalog(db, 'a');
  assert.equal(catalog.personalBrands.length, 1);
  assert.equal(catalog.recent[0].brand, 'Manner');
  assert.equal(catalog.brands.find(b => b.name === 'Manner').count, 1);
});

test('restored record carries the same photo and sticker flags as subsequent reads', t => {
  const db = database(t);
  const data = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+2Y5sAAAAASUVORK5CYII=';
  const r = add(db, { photo: { mime: 'image/png', data } });
  setSticker(db, r.id, { version: r.version, data });
  deleteRecord(db, r.id, r.version + 1);
  const restored = restoreRecord(db, r.id);
  assert.deepEqual(restored, getRecord(db, r.id));
  assert.equal(restored.hasPhoto, true);
  assert.equal(restored.hasSticker, true);
});

test('catalog response negotiates gzip, handles a stale public version and preserves the original payload', async t => {
  const { origin, mini } = await api(t);
  const get = encoding => fetch(origin + 'catalog?view=mobile&known=outdated', {
    headers: { ...mini, 'Accept-Encoding': encoding }
  });
  const plain = await get('gzip;q=0, identity');
  const zipped = await get('gzip');
  assert.equal(plain.headers.get('content-encoding'), null);
  assert.equal(zipped.headers.get('content-encoding'), 'gzip');
  assert.match(zipped.headers.get('vary'), /Accept-Encoding/);
  assert.ok(Number(zipped.headers.get('content-length')) < Number(plain.headers.get('content-length')));
  const data = await zipped.json();
  assert.ok(data.publicVersion && data.products.length >= 1100 && data.brands.length >= 474);
  assert.deepEqual(data, await plain.json());
});
