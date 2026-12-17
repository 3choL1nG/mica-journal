import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { makeServer } from '../server/http.js';
import { closeWechatBinding, issueWechatBinding, openStore, setMember, today } from '../server/store.js';

test('short WeChat codes link only the selected existing member and are exhausted, expired, or consumed atomically', async (t) => {
  const db = openStore(':memory:');
  setMember(db, 'a', { name: '小橘', username: 'first', password: 'binding-fixture-first' });
  setMember(db, 'b', { name: '团子', username: 'second', password: 'binding-fixture-second' });
  const server = makeServer({
    db, origin: 'http://127.0.0.1',
    exchangeWx: async (code) => 'test_openid_' + code
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); db.close(); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const login = async (code, bindingCode) => {
    const response = await fetch(origin + '/api/wechat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, bindingCode })
    });
    return { status: response.status, ...(await response.json()) };
  };
  const blocked = (response) => {
    assert.equal(response.status, 403);
    assert.equal(response.bindingRequired, undefined);
    assert.equal(response.token, undefined);
  };

  blocked(await login('outside', '1234'));
  const expired = issueWechatBinding(db, 'b', Date.now() - 16 * 60_000);
  blocked(await login('mumu', expired.pin));
  const first = issueWechatBinding(db, 'b');
  assert.equal(first.name, '团子');
  assert.match(first.pin, /^\d{4}$/);
  assert.throws(() => issueWechatBinding(db, 'a'), /已有绑定码/);
  const prompt = await login('mumu');
  assert.equal(prompt.bindingRequired, true);
  assert.equal(prompt.token, undefined);
  const wrong = first.pin === '0000' ? '0001' : '0000';
  for (let count = 0; count < 4; count += 1) {
    assert.equal((await login('outside', wrong)).bindingRequired, true);
  }
  blocked(await login('outside', wrong));
  blocked(await login('mumu', first.pin));

  const forMumu = issueWechatBinding(db, 'b');
  const competitors = await Promise.all([login('mumu', forMumu.pin), login('other-mumu', forMumu.pin)]);
  assert.deepEqual(competitors.map((result) => result.status).sort(), [200, 403]);
  const linked = competitors.find((result) => result.status === 200);
  const linkedWx = competitors[0] === linked ? 'mumu' : 'other-mumu';
  assert.deepEqual(linked.user, { id: 'b', name: '团子' });
  assert.equal((await login(linkedWx)).user.name, '团子');
  blocked(await login('outside', forMumu.pin));

  issueWechatBinding(db, 'a');
  closeWechatBinding(db);
  blocked(await login('xiaomi'));
  const second = issueWechatBinding(db, 'a');
  assert.equal((await login(linkedWx, second.pin)).user.id, 'b');
  assert.deepEqual((await login('xiaomi', second.pin)).user, { id: 'a', name: '小橘' });
  blocked(await login('outside', second.pin));
  assert.throws(() => issueWechatBinding(db, 'a'), /尚未绑定/);

  const cookies = await fetch(origin + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'second', password: 'binding-fixture-second' })
  });
  assert.equal(cookies.status, 200);
  const session = await fetch(origin + '/api/month?month=' + today().slice(0, 7), {
    headers: { Authorization: 'Bearer ' + linked.token }
  });
  assert.equal(session.status, 200);
  assert.equal(db.prepare('SELECT count(*) AS total FROM members').get().total, 2);
});
