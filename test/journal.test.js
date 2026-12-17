import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { makeServer } from '../server/http.js';
import { dayMillis, openStore, restoreRecord, setMember, today } from '../server/store.js';

test('two accounts share a journal with attribution, optimistic edits, and recoverable deletion', async (t) => {
  const db = openStore(':memory:');
  setMember(db, 'a', { name: '甲', username: 'first', password: 'fixture-a-123456', openid: 'mock_first_openid' });
  setMember(db, 'b', { name: '乙', username: 'second', password: 'fixture-b-123456', openid: 'mock_second_openid' });
  const server = makeServer({
    db, origin: 'http://localhost',
    exchangeWx: async (code) => code === 'code_a' ? 'mock_first_openid' : 'unbound_openid'
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise((done) => server.close(done));
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(path, method = 'GET', data, headers = {}) {
    const response = await fetch(base + path, {
      method, headers: { ...headers, ...(data ? { 'Content-Type': 'application/json' } : {}) },
      body: data ? JSON.stringify(data) : undefined
    });
    return { status: response.status, body: response.status === 204 ? null : await response.json(), headers: response.headers };
  }
  assert.equal((await request('/api/month')).status, 401);
  assert.equal((await request('/api/wechat', 'POST', { code: 'code_unknown' })).status, 403);
  assert.equal((await request('/api/login', 'POST', { username: 'second', password: 'wrong' })).status, 401);
  const mini = await request('/api/wechat', 'POST', { code: 'code_a' });
  assert.equal(mini.body.user.id, 'a');
  const miniHeaders = { Authorization: 'Bearer ' + mini.body.token };
  const login = await request('/api/login', 'POST', { username: 'second', password: 'fixture-b-123456' });
  assert.equal(login.body.user.id, 'b');
  const webHeaders = { Cookie: login.headers.get('set-cookie').split(';')[0] };
  assert.equal((await request('/api/session', 'GET', undefined, webHeaders)).body.members.length, 2);
  assert.equal((await request('/api/month?month=2026-11', 'GET', undefined, webHeaders)).body.summary.cups, 0);
  const input = {
    drinkerId: 'b', date: '2026-11-21', drinkName: '豆乳拿铁', brand: '示例咖啡',
    cup: '大杯', amount: '12.50', notes: '一起喝', requestId: 'test-record-identifier-001'
  };
  const made = await request('/api/records', 'POST', input, miniHeaders);
  assert.equal(made.status, 201);
  const { id } = made.body.record;
  assert.equal(made.body.record.recorderId, 'a');
  assert.equal(made.body.record.drinkerId, 'b');
  assert.equal((await request('/api/records', 'POST', input, miniHeaders)).body.record.id, id);
  const replayConflict = await request('/api/records', 'POST', { ...input, notes: '重试时修改的草稿' }, miniHeaders);
  assert.equal(replayConflict.status, 409);
  assert.equal(replayConflict.body.record.notes, '一起喝');
  const read = await request('/api/month?month=2026-11&person=b', 'GET', undefined, webHeaders);
  assert.equal(read.body.cells.find((cell) => cell.date === input.date).items[0].notes, '一起喝');
  assert.deepEqual(read.body.summary, {
    cups: 1, priced: 1, amountCents: 1250, favorite: { count: 1, drinkName: '豆乳拿铁', brand: '示例咖啡' }
  });
  assert.equal((await request('/api/month?month=2026-11&person=a', 'GET', undefined, miniHeaders)).body.summary.cups, 0);
  let catalog = await request('/api/catalog?person=b', 'GET', undefined, webHeaders);
  assert.ok(catalog.body.brands.some((brand) => brand.name === '一点点'));
  assert.equal(catalog.body.templates.find((item) => item.drinkName === '豆乳拿铁')?.variants[0].cup, '大杯');
  assert.deepEqual(catalog.body.recent, [{ brand: '示例咖啡', drinkName: '豆乳拿铁', cup: '大杯' }]);
  assert.equal((await request('/api/records/' + id, 'PUT', { ...input, version: 1 }, {
    ...webHeaders, Origin: 'https://other.example'
  })).status, 403);
  const revision = await request('/api/records/' + id, 'PUT',
    { ...input, date: '2026-10-31', amount: '0', version: 1 }, webHeaders);
  assert.equal(revision.body.record.amountCents, 0);
  assert.equal(revision.body.record.recorderId, 'a');
  const conflict = await request('/api/records/' + id, 'PUT', { ...input, version: 1 }, miniHeaders);
  assert.equal(conflict.status, 409);
  assert.equal(conflict.body.record.version, 2);
  assert.equal((await request('/api/records/' + id, 'DELETE', { version: 1 }, webHeaders)).status, 409);
  assert.equal((await request('/api/records/' + id, 'DELETE', { version: 2 }, webHeaders)).status, 204);
  assert.equal((await request('/api/month?month=2026-10', 'GET', undefined, miniHeaders)).body.summary.cups, 0);
  assert.equal(restoreRecord(db, id).version, 4);
  assert.equal((await request('/api/records/' + id, 'DELETE', { version: 2 }, webHeaders)).status, 409);
  assert.equal((await request('/api/month?month=2026-10', 'GET', undefined, miniHeaders)).body.summary.cups, 1);
  const badDate = await request('/api/records', 'POST',
    { ...input, date: '2026-02-30', requestId: 'test-record-identifier-002' }, miniHeaders);
  assert.equal(badDate.status, 422);
  assert.equal((await request('/api/records', 'POST',
    { ...input, amount: '', requestId: 'test-record-identifier-002' }, miniHeaders)).body.record.amountCents, null);
  catalog = await request('/api/catalog?person=b', 'GET', undefined, webHeaders);
  assert.equal(catalog.body.personal.length, 1);
  const originalBrand = catalog.body.personalBrands.find(({ name }) => name === input.brand);
  const collectedTemplate = catalog.body.templates.find(({ drinkName }) => drinkName === input.drinkName);
  assert.equal((await request('/api/brands/' + originalBrand.id, 'DELETE', undefined, webHeaders)).status, 409);
  const movedTemplate = await request('/api/templates/' + collectedTemplate.id, 'PUT', {
    ...collectedTemplate, brand: '另一家咖啡'
  }, webHeaders);
  assert.equal(movedTemplate.status, 200);
  assert.equal((await request('/api/brands/' + originalBrand.id, 'DELETE', undefined, webHeaders)).status, 204);
  assert.equal((await request('/api/templates/' + collectedTemplate.id, 'DELETE', undefined, webHeaders)).status, 204);
  catalog = await request('/api/catalog?person=b', 'GET', undefined, webHeaders);
  assert.ok(!catalog.body.personal.some(({ brand }) => brand === input.brand));
  assert.ok(catalog.body.recent.some(({ brand }) => brand === input.brand));
  const october = (await request('/api/month?month=2026-10', 'GET', undefined, webHeaders)).body.summary;
  const november = (await request('/api/month?month=2026-11', 'GET', undefined, webHeaders)).body.summary;
  assert.equal(october.priced, 1);
  assert.equal(november.priced, 0);
  db.prepare('UPDATE records SET deleted_at=? WHERE id=?').run(Date.now() - 31 * dayMillis, id);
  assert.throws(() => restoreRecord(db, id), /30 天/);
  const madeTemplate = await request('/api/templates', 'POST', {
    brand: '星巴克', drinkName: '试喝拿铁', category: '咖啡',
    variants: [{ cup: '大杯', volume: 450, caffeine: 60 }]
  }, webHeaders);
  assert.equal(madeTemplate.status, 201);
  const template = madeTemplate.body.template;
  assert.equal(template.variants[0].volume, 450);
  assert.equal((await request('/api/templates/' + template.id, 'DELETE', undefined, miniHeaders)).status, 404);
  const details = {
    ...input, brand: '星巴克', drinkName: '试喝拿铁', date: '2026-11-20', amount: '0',
    rating: 4, sweetness: '少糖', toppings: '珍珠、椰果', time: '16:20', place: '家',
    category: '咖啡', volume: 450, caffeine: 60, requestId: 'test-record-with-details-003'
  };
  const extended = await request('/api/records', 'POST', details, miniHeaders);
  assert.equal(extended.status, 201);
  assert.equal(extended.body.record.rating, 4);
  assert.equal((await request('/api/records', 'POST', { ...details, rating: 5 }, miniHeaders)).status, 409);
  const display = await request('/api/month?month=2026-11&person=b', 'GET', undefined, webHeaders);
  const matched = display.body.cells.find((cell) => cell.date === details.date);
  assert.equal(matched.marks[0].image, '/assets/brands/stamps/brand-12fa26bd12ff.png');
  assert.equal(matched.items[0].toppings, '珍珠、椰果');
  assert.equal((await fetch(base + matched.marks[0].image)).headers.get('content-type'), 'image/png');

  const photoPath = '/api/records/' + matched.items[0].id + '/photo';
  const photo = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+2Y5sAAAAASUVORK5CYII=';
  assert.equal((await request(photoPath, 'PUT', { version: 1, mime: 'image/png', data: photo }, webHeaders)).status, 204);
  assert.equal((await request(photoPath)).status, 401);
  assert.equal((await request(photoPath, 'GET', undefined, miniHeaders)).body.data, photo);
  assert.equal((await request(photoPath, 'DELETE', { version: 1 }, webHeaders)).status, 409);
  assert.equal((await request(photoPath, 'DELETE', { version: 2 }, webHeaders)).status, 204);

  const report = await request('/api/stats?start=2026-11-01&end=2026-11-30&person=b', 'GET', undefined, webHeaders);
  assert.equal(report.status, 200);
  assert.equal(report.body.cups, 2);
  assert.equal(report.body.priced, 1);
  assert.equal(report.body.amountCents, 0);
  assert.deepEqual(report.body.nutrition.caffeine, { amount: 60, known: 1 });
  assert.deepEqual(report.body.nutrition.sugar, { amount: 0, known: 0 });
  assert.equal(report.body.hours[0].label, '16:00');
  assert.equal(report.body.places[0].label, '家');
  const found = await request('/api/history?start=2026-10-01&end=2026-11-30&person=b&q=' + encodeURIComponent('试喝'), 'GET', undefined, webHeaders);
  assert.deepEqual(found.body.records.map((record) => record.id), [matched.items[0].id]);
  assert.equal((await request('/api/history?start=2026-11-30&end=2026-11-01', 'GET', undefined, webHeaders)).status, 422);

  const water = { date: '2026-11-21', amount: 250, requestId: 'test-water-identifier-001' };
  const firstWater = await request('/api/water', 'POST', water, webHeaders);
  assert.equal(firstWater.body.total, 250);
  assert.equal((await request('/api/water', 'POST', water, webHeaders)).body.total, 250);
  assert.equal((await request('/api/water', 'POST', { ...water, amount: 500 }, webHeaders)).status, 409);
  assert.equal((await request('/api/water?date=' + water.date, 'GET', undefined, miniHeaders)).body.total, 0);
  assert.equal((await request('/api/water/' + firstWater.body.records[0].id, 'DELETE', undefined, miniHeaders)).status, 404);
  assert.equal((await request('/api/water/' + firstWater.body.records[0].id, 'DELETE', undefined, webHeaders)).status, 204);
  assert.equal((await request('/api/water', 'POST', water, webHeaders)).status, 409);
  assert.equal((await request('/api/water?date=' + water.date, 'GET', undefined, webHeaders)).body.total, 0);
  const prefs = await request('/api/preferences', 'PUT', { theme: 'night', weekStart: 0, waterGoal: 1800 }, webHeaders);
  assert.equal(prefs.body.waterGoal, 1800);
  const sunday = await request('/api/month?month=2026-11', 'GET', undefined, webHeaders);
  assert.equal(sunday.body.cells[0].date, '2026-11-01');
  assert.equal((await request('/api/session', 'GET', undefined, miniHeaders)).body.preferences.theme, 'paper');
  assert.equal((await request('/api/logout', 'POST', undefined, miniHeaders)).status, 204);
  assert.equal((await request('/api/session', 'GET', undefined, miniHeaders)).status, 401);
  assert.equal(today(new Date('2026-11-30T16:00:01Z')), '2026-12-01');
});
