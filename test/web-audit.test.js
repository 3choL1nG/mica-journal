import { createRequire } from 'node:module';
import { once } from 'node:events';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeServer } from '../server/http.js';
import { createRecord, getWater, openStore, setMember, startSession, today } from '../server/store.js';

const browserTool = process.env.MICA_PLAYWRIGHT_PATH;
test('mobile web guards account and date, keeps deep reviews, and loads compact views', { skip: !browserTool }, async (t) => {
  const db = openStore(':memory:');
  t.after(() => db.close());
  setMember(db, 'a', { username: 'first', name: '小橘', password: 'fixture-a-123456' });
  setMember(db, 'b', { username: 'second', name: '团子', password: 'fixture-b-123456' });
  const date = today();
  const add = (index) => createRecord(db, { id: 'a' }, {
    requestId: 'web-audit-fixture-' + index, date, drinkerId: 'a', drinkName: '回顾饮品' + index
  });
  for (let i = 0; i < 45; i++) add(i);

  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((done) => server.close(done)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  server.on('request', makeServer({ db, origin }).listeners('request')[0]);
  const { chromium } = createRequire(import.meta.url)(browserTool);
  const browser = await chromium.launch({ executablePath: process.env.MICA_CHROME_PATH, headless: true });
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce'
  });
  const switchCookie = (id) => context.addCookies([{ url: origin, name: 'mica_session', value: startSession(db, { id }, 'web') }]);
  await switchCookie('a');
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const requests = [], errors = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/')) requests.push(url);
  });
  page.on('pageerror', (error) => errors.push(error.message));
  const calls = (path) => requests.filter((url) => url.pathname === '/api/' + path);
  await page.goto(origin);
  await page.waitForSelector('#calendar [data-date]');
  assert.equal(calls('session')[0].searchParams.get('include'), 'month');
  assert.equal(calls('month').length, 0);
  assert.ok(await page.locator('#add').evaluate((button) => {
    const rect = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
  }));

  const gate = Promise.withResolvers();
  await page.route('**/api/month?*', async (route) => {
    await gate.promise;
    await route.continue();
  }, { times: 1 });
  await page.tap('#previous');
  await page.tap('#add');
  assert.equal(await page.locator('#editor').isVisible(), false);
  gate.resolve();
  await page.waitForSelector('#editor[open] .brand-rail button');
  const [year, month] = date.split('-').map(Number);
  assert.equal(await page.inputValue('#record-form [name=date]'), new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10));
  assert.equal(calls('catalog')[0].searchParams.get('view'), 'compact');
  assert.ok(await page.locator('.brand-rail').evaluate((rail) => getComputedStyle(rail).touchAction.includes('pan-y')));
  const rail = page.locator('.brand-rail');
  const box = await rail.boundingBox();
  const client = await context.newCDPSession(page);
  const finger = (type, y) => client.send('Input.dispatchTouchEvent', {
    type, touchPoints: y == null ? [] : [{ x: box.x + box.width / 2, y: box.y + box.height * y }]
  });
  await finger('touchStart', .78);
  for (const y of [.67, .49, .28, .16]) await finger('touchMove', y);
  await finger('touchEnd');
  await page.waitForFunction(() => document.querySelector('.brand-rail').scrollTop > 15);
  await client.detach();
  await page.fill('#catalog-search', '瑞幸');
  await page.waitForFunction(() => {
    const label = document.querySelector('label[for=catalog-search]').getBoundingClientRect();
    const input = document.querySelector('#catalog-search').getBoundingClientRect();
    return label.bottom < input.top + input.height / 2;
  });
  await page.click('[data-pick-brand="瑞幸咖啡"]');
  await page.click('[data-pick-drink="0"]');
  await page.click('[aria-label="关闭表单"]');
  await page.tap('#add');
  await page.waitForSelector('#draft-choice[open]');
  await page.click('#resume-cup');
  await page.waitForSelector('#editor[open] #save');
  await page.click('[aria-label="关闭表单"]');
  assert.ok(calls('catalog').some((url) => url.searchParams.has('known')));
  await page.click('#current');
  await page.waitForSelector('#calendar [data-date="' + date + '"]');

  await page.click('#show-search');
  await page.fill('#search-form [name=q]', '回顾');
  await page.click('#search-form [type=submit]');
  await page.waitForSelector('#search-more');
  const hits = page.locator('[data-search-record]');
  assert.equal(await hits.count(), 40);
  assert.match(await page.textContent('#search-count'), /40 \/ 45/);
  await page.click('#search-more');
  await hits.nth(44).waitFor();
  await hits.last().click();
  await page.fill('#record-form [name=amount]', '15');
  await page.click('#save');
  await page.waitForSelector('#search-feedback');
  assert.equal(await hits.count(), 45);
  assert.equal(await page.inputValue('#search-form [name=q]'), '回顾');
  assert.ok(await page.locator('#search-dialog').evaluate((dialog) => dialog.scrollTop > 0));
  await page.click('[data-close=search-dialog]');

  await page.tap('#show-stats');
  const heading = page.locator('#stats-dialog .dialog-heading').first();
  await heading.waitFor();
  assert.ok(await heading.evaluate(el => !['transparent', 'rgba(0, 0, 0, 0)'].includes(getComputedStyle(el).backgroundColor)));
  await page.locator('[data-stat-range=period]').first().click();
  assert.equal(calls('stats').length, 1);
  assert.equal(calls('stats')[0].searchParams.get('include'), 'members');
  await page.waitForSelector('#stats-detail-more');
  const rows = page.locator('#stats-detail-rows .stats-record');
  assert.equal(await rows.count(), 40);
  assert.match(await page.textContent('#stats-detail-status'), /40 \/ 45/);
  add(45);
  await page.click('#stats-detail-more');
  await rows.first().getByText('回顾饮品45').waitFor();
  assert.match(await page.textContent('#stats-detail-status'), /40 \/ 46/);
  assert.equal(await rows.count(), 40);
  await page.click('#stats-detail-more');
  await rows.nth(45).waitFor();
  assert.equal(await rows.count(), 46);
  assert.ok(calls('history').every((url) => url.searchParams.get('page') === '1' && url.searchParams.get('reset') === '1'));
  await page.click('[data-close=stats-detail]');
  await page.click('#nav-calendar');

  await page.click('#add', { delay: 630 });
  await page.tap('[data-water-quick="250"]');
  await switchCookie('b');
  const write = page.waitForResponse((response) => response.url().endsWith('/api/water') && response.request().method() === 'POST');
  await page.tap('#save-water');
  const rejected = await write;
  assert.equal(rejected.request().headers()['x-mica-member'], 'a');
  assert.equal(rejected.status(), 409);
  await page.waitForSelector('#login:not([hidden])');
  assert.equal(getWater(db, 'a', date).total, 0);
  assert.equal(getWater(db, 'b', date).total, 0);
  const sibling = await context.newPage();
  sibling.setDefaultTimeout(6000);
  await sibling.goto(origin);
  await sibling.waitForSelector('#calendar [data-date]');
  assert.equal(await sibling.textContent('#account-name'), '团子');
  await page.fill('#login-form [name=username]', 'first');
  await page.fill('#login-password', 'fixture-a-123456');
  await page.click('#login-submit');
  await page.waitForSelector('#calendar [data-date]');
  assert.equal(await page.textContent('#account-name'), '小橘');
  await sibling.waitForSelector('#login:not([hidden])');
  await sibling.waitForSelector('#login-error');
  assert.deepEqual(errors, []);
});
