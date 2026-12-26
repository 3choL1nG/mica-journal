import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { observedOnlineBrandNames, observedPickerBrandNames } from '../server/observed-reference-brands.js';
import { brands, brandDisplay, brandStamps } from '../server/catalog.js';
import { readSharedCatalog, searchSharedCatalog } from '../server/shared-catalog.js';
import { verifiedMenu } from '../server/verified-menu.js';
import { makeServer } from '../server/http.js';
import { makeSuggestion } from '../server/assist.js';
import { makeReminderSender } from '../server/wechat-reminders.js';
import {
  createRecord, changeRecord, getAnnual, getMonth, getStats, getWellness, openStore, setMember, savePreferences,
  getDrinkPicture, saveTemplate, deleteTemplate, getCatalog, getPreferences, getThemeBackground,
  savePhoto, setSticker, getSticker, queueReminder, cancelReminder, deliverReminders, getCalendarReminder
} from '../server/store.js';

const require = createRequire(import.meta.url);
const { clearBackdrop, totalMoney, drinkArtwork, productPictureLabel, statsDisplay, spendTrend,
  findNutrition, matchesNutritionRecipe, entryCalendar } = require('../miniprogram/lib/mica-kit');
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+2Y5sAAAAASUVORK5CYII=';
const account = { id: 'a' };
const date = '2026-11-22';
const fixture = { drinkerId: 'a', date, drinkName: '试喝咖啡', amount: '12.50', time: '10:00', caffeine: 100 };

function database(t) {
  const db = openStore(':memory:');
  t.after(() => db.close());
  setMember(db, 'a', { username: 'first', name: '甲', password: 'fixture-a-123456', openid: 'mock_first_openid' });
  setMember(db, 'b', { username: 'second', name: '乙', password: 'fixture-b-123456', openid: 'mock_second_openid' });
  return db;
}

test('multiple currencies, personal targets and stickers use the record snapshot', (t) => {
  const db = database(t);
  const one = createRecord(db, account, { ...fixture, requestId: 'currency-foreign-record-1', currency: 'USD', icon: 'coffee' }).record;
  createRecord(db, account, {
    ...fixture, requestId: 'currency-domestic-record-2', amount: '9.50', currency: 'CNY', time: '', caffeine: null
  });
  createRecord(db, account, {
    ...fixture, drinkerId: 'b', requestId: 'under-other-member-3', amount: '', sugar: 13
  });
  assert.deepEqual(getMonth(db, '2026-11').summary.totals, { CNY: 950, USD: 1250 });
  const annual = getAnnual(db, '2026', 'a');
  assert.equal(annual.cups, 2);
  assert.equal(annual.months[10].priced, 2);
  assert.equal(totalMoney(annual), '¥9.50 · USD 12.50');
  const spend = spendTrend(statsDisplay(getStats(db, date, date, 'a')), 'USD');
  assert.equal(spend.average, 'USD 12.50');
  assert.equal(spend.rows[0].value, 'USD 12.50');
  assert.equal(statsDisplay(getStats(db, '2026-11-16', date, 'a')).intervalLabel, '0 天');
  assert.equal(statsDisplay(getStats(db, '2026-11-16', date, 'b')).intervalLabel, '—');
  savePreferences(db, 'a', { sugarGoal: 35, halfLife: 5, currency: 'HKD', toppingTags: ['珍珠', '布丁'] });
  const estimate = getWellness(db, 'a', new Date(date + 'T15:00:00+08:00'));
  assert.equal(estimate.nutrition.sugar.goal, 35);
  assert.equal(estimate.nutrition.sugar.known, 0);
  assert.equal(estimate.nutrition.caffeine.amount, 100);
  assert.equal(estimate.unknown, 1);
  assert.equal(estimate.points[0].amount, 50);
  assert.equal(getWellness(db, 'b', new Date(date + 'T15:00:00+08:00')).nutrition.sugar.goal, null);

  savePhoto(db, one.id, { version: 1, mime: 'image/png', data: png });
  assert.throws(() => setSticker(db, one.id, { version: 1, data: png }), { status: 409 });
  setSticker(db, one.id, { version: 2, data: png });
  assert.equal(getSticker(db, one.id).data, png);
  const shown = getMonth(db, '2026-11').cells.find((cell) => cell.date === date).items.find(({ id }) => id === one.id);
  assert.equal(shown.hasSticker, true);
  assert.equal(shown.currency, 'USD');
  savePhoto(db, one.id, { version: 3, mime: 'image/png', data: png });
  assert.throws(() => getSticker(db, one.id), { status: 404 });
});

test('annual posters preserve member, daily and currency totals across a leap year', (t) => {
  const db = database(t);
  const rows = [
    ['2024-02-29', 'a', 'USD', '1.25'],
    ['2024-02-29', 'a', 'USD', '2.25'],
    ['2024-02-29', 'b', 'CNY', '0'],
    ['2024-02-29', 'a', 'EUR', ''],
    ['2024-03-01', 'a', 'HKD', '3.50'],
    ['2023-12-31', 'a', 'CNY', '9.99']
  ];
  rows.forEach(([date, drinkerId, currency, amount], index) => {
    createRecord(db, account, { ...fixture, date, drinkerId, currency, amount, requestId: 'annual-totals-test-' + index });
  });
  const year = getAnnual(db, '2024', 'all', 0);
  assert.deepEqual(year.totals, { CNY: 0, USD: 350, HKD: 350 });
  assert.equal(year.cups, 5);
  assert.equal(year.priced, 4);
  const february = year.months[1];
  assert.equal(february.offset, 4);
  assert.equal(february.counts.length, 29);
  assert.equal(february.counts[28], 4);
  assert.deepEqual(february.totals, { CNY: 0, USD: 350 });
  assert.equal(february.priced, 3);
  assert.deepEqual(getAnnual(db, '2024', 'a').totals, { USD: 350, HKD: 350 });
  assert.equal(getAnnual(db, '2024', 'b').cups, 1);
});

test('the sticker tool removes only the selected connected backdrop', () => {
  const white = [240, 240, 240, 255], tea = [75, 90, 60, 255];
  const image = Uint8ClampedArray.from([
    ...white, ...tea, ...white,
    ...white, ...tea, ...white,
    ...white, ...tea, ...white
  ]);
  assert.equal(clearBackdrop(image, 3, 3, 25, 0, 0), 3);
  assert.deepEqual([...image].filter((_, i) => i % 4 === 3), [0, 255, 255, 0, 255, 255, 0, 255, 255]);
});

test('theme overrides merge per mode and background images are private to each member', (t) => {
  const db = database(t);
  assert.equal(getPreferences(db, 'a').recordStyle, 'modern');
  const paper = { mode: 'paper', section: 'calendar', changes: { radius: 4 } };
  savePreferences(db, 'a', { language: 'zh-TW', recordStyle: 'classic', appearancePatch: paper });
  const merged = savePreferences(db, 'a', { appearancePatch: { ...paper, changes: { height: 76 } } });
  assert.deepEqual(merged.appearance.paper.calendar, { radius: 4, height: 76 });
  assert.equal(merged.language, 'zh-TW');
  assert.equal(merged.recordStyle, 'classic');
  const photo = { mode: 'night', section: 'app', changes: { ink: '#bbcafe' }, background: { mime: 'image/png', data: png } };
  const saved = savePreferences(db, 'a', { appearancePatch: photo });
  assert.ok(saved.backgrounds.night);
  assert.equal(Buffer.from(getThemeBackground(db, 'a', 'night').image).toString('base64'), png);
  assert.throws(() => getThemeBackground(db, 'b', 'night'), { status: 404 });
  assert.deepEqual(getPreferences(db, 'b').appearance, {});
  assert.throws(() => savePreferences(db, 'a', { appearancePatch: { ...paper, changes: { height: 90 } } }), { status: 422 });
  assert.throws(() => savePreferences(db, 'a', { appearancePatch: { ...photo, changes: { ink: 'red;opacity:0' } } }), { status: 422 });
  assert.throws(() => savePreferences(db, 'a', { language: 'bad' }), { status: 422 });
  const reset = savePreferences(db, 'a', { appearancePatch: { mode: 'night', section: 'app', reset: true } });
  assert.equal(reset.appearance.night, undefined);
  assert.equal(reset.backgrounds.night, undefined);
  assert.equal(reset.appearance.paper.calendar.radius, 4);
});

test('queued reminders honor owner, trial channel, delivery status and deduplication', async (t) => {
  const db = database(t);
  savePreferences(db, 'a', { reminderAt: '15:30' });
  const now = new Date(date + 'T14:30:00+08:00');
  const job = queueReminder(db, 'a', date, now);
  assert.equal(queueReminder(db, 'a', date, now).id, job.id);
  assert.throws(() => cancelReminder(db, 'b', job.id), { status: 409 });
  assert.match(getCalendarReminder(db, 'a', date), /DTSTART:20261122T073000Z\r\nDURATION:PT5M\r\nRRULE:FREQ=DAILY/);
  const sent = [];
  const transport = makeReminderSender({
    templateId: 'fixture-template-id-only', appid: 'fixture-app', secret: 'fixture-secret', textField: 'thing1', timeField: 'time2'
  }, async (url, options) => {
    const payload = JSON.parse(options.body);
    if (String(url).includes('stable_token')) return Response.json({ access_token: 'fixture', expires_in: 7200 });
    sent.push(payload);
    return Response.json({ errcode: 0 });
  });
  const due = Date.parse(date + 'T15:30:01+08:00');
  const results = await Promise.all([deliverReminders(db, transport, due), deliverReminders(db, transport, due)]);
  assert.equal(results.reduce((n, item) => n + item.sent, 0), 1);
  assert.equal(sent[0].miniprogram_state, 'trial');
  assert.equal(sent[0].data.time2.value, date + ' 15:30');
  assert.throws(() => queueReminder(db, 'a', date, now), { status: 409 });
});

test('both clients can discover, import and reuse online entries without sending private data', async (t) => {
  const db = database(t);
  let suggestionRequest;
  const suggest = makeSuggestion('fixture-key', 'fixture-model', async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    suggestionRequest = JSON.parse(options.body);
    return Response.json({ output: [{ content: [{ type: 'output_text', text: '{"category":"茶饮","cups":["大杯","小杯"]}' }] }] });
  });
  const server = makeServer({ db, origin: 'http://localhost', exchangeWx: async () => 'mock_first_openid', suggest });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const root = 'http://127.0.0.1:' + server.address().port + '/api';
  async function send(path, method = 'GET', body, auth = {}) {
    return fetch(root + path, {
      method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...auth },
      body: body ? JSON.stringify(body) : undefined
    });
  }
  const { token } = await (await send('/wechat', 'POST', { code: 'fixture' })).json();
  const auth = { Authorization: 'Bearer ' + token };
  assert.equal((await send('/directory')).status, 401);
  const empty = await (await send('/directory?q=' + encodeURIComponent('春阳茶事'), 'GET', undefined, auth)).json();
  assert.equal(empty.brands[0].name, '春阳茶事');
  assert.deepEqual(empty.brands[0].items, []);
  const brandToken = (name) => name.normalize('NFKC').toLowerCase();
  const available = new Map(brands.flatMap(({ name, aliases = [] }) => [name, ...aliases].map((label) => [brandToken(label), name])));
  const catalog = await readSharedCatalog();
  const fullDirectory = await (await send('/directory?compact=1&scope=online', 'GET', undefined, auth)).json();
  const summaries = await (await send('/directory?view=brands&scope=online', 'GET', undefined, auth)).json();
  assert.deepEqual(summaries.brands.map(({ name, count }) => [name, count]),
    fullDirectory.brands.map(({ name, items }) => [name, items.length]));
  assert.ok(summaries.brands.every((brand) => !Object.hasOwn(brand, 'items')));
  assert.ok(JSON.stringify(summaries).length < JSON.stringify(fullDirectory).length / 2);
  const menu = await (await send('/directory?compact=1&brand=' + encodeURIComponent('喜茶'), 'GET', undefined, auth)).json();
  assert.deepEqual(menu.brands.map(({ name }) => name), ['喜茶']);
  assert.ok(menu.brands[0].items.length > 1);
  const mobile = await (await send('/catalog?view=mobile', 'GET', undefined, auth)).json();
  assert.deepEqual(mobile.shelf, { hidden: [], order: [] });
  assert.ok(mobile.brands.every((brand) => !Object.hasOwn(brand, 'drinks')));
  const savedBrand = (await (await send('/brands', 'POST', { name: '测试杯屋' }, auth)).json()).brand;
  assert.equal((await send('/preferences', 'PUT', { brandShelf: { hidden: [savedBrand.name], order: ['', savedBrand.name] } }, auth)).status, 200);
  assert.equal((await send('/brands/' + savedBrand.id, 'PUT', { name: '测试新杯屋' }, auth)).status, 200);
  const reordered = await (await send('/catalog?view=mobile', 'GET', undefined, auth)).json();
  assert.deepEqual(reordered.shelf, { hidden: ['测试新杯屋'], order: ['', '测试新杯屋'] });
  assert.equal((await send('/brands/' + savedBrand.id, 'DELETE', undefined, auth)).status, 204);
  const cleaned = await (await send('/catalog?view=mobile', 'GET', undefined, auth)).json();
  assert.deepEqual(cleaned.shelf, { hidden: [], order: [''] });
  assert.equal(observedOnlineBrandNames.length, 235);
  assert.equal(new Set(observedOnlineBrandNames).size, 234);
  assert.equal(observedPickerBrandNames.length, 374);
  assert.equal(new Set(observedPickerBrandNames).size, 374);
  for (const name of new Set([...observedOnlineBrandNames, ...observedPickerBrandNames])) {
    const canonical = available.get(brandToken(name));
    assert.ok(canonical, name);
    assert.ok(searchSharedCatalog(catalog, name, '', true).brands.some((brand) => brand.name === canonical), name);
  }
  const generated = new Set(brandStamps.map(([name]) => name));
  for (const { name } of brands) {
    const mark = brandDisplay(name);
    assert.ok(mark.image.startsWith('/assets/brands/'), name);
    assert.equal(mark.generated === true, generated.has(name), name);
    const bytes = readFileSync(new URL('../web' + mark.image, import.meta.url));
    if (mark.generated) {
      assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
      assert.equal(bytes.readUInt32BE(16), 192);
      assert.equal(bytes.readUInt32BE(20), 192);
    }
  }
  assert.equal(brandStamps.length, brands.length);
  assert.equal(brandDisplay('自填的饮品店').image, '');
  assert.equal(brandDisplay('自填的饮品店').label, '自填');
  const fallback = brandDisplay(brandStamps[0][0]);
  assert.equal(fallback.generated, true);
  const fallbackResponse = await fetch('http://127.0.0.1:' + server.address().port + fallback.image);
  assert.equal(fallbackResponse.status, 200);
  assert.match(fallbackResponse.headers.get('content-type'), /^image\/png/);
  assert.equal(brandDisplay('瑞幸').image, brandDisplay('瑞幸咖啡').image);
  const costa = await (await send('/directory?compact=1&q=Costa%20Coffee', 'GET', undefined, auth)).json();
  assert.equal(costa.entries, undefined);
  assert.equal(costa.brands[0].name, 'COSTA');
  assert.ok(costa.brands[0].items.length >= 12);
  const full = await (await send('/directory', 'GET', undefined, auth)).json();
  const compact = await (await send('/directory?compact=1', 'GET', undefined, auth)).json();
  assert.deepEqual(compact.brands, full.brands.map(({ items, ...group }) => ({
    ...group, items: items.map(({ mark, ...item }) => item)
  })));
  const online = await (await send('/directory?compact=1&scope=online', 'GET', undefined, auth)).json();
  assert.ok(online.brands.length < compact.brands.length);
  assert.ok(online.brands.some(({ name }) => name === '山山茶茶'));
  assert.ok(JSON.stringify(compact).length < JSON.stringify(full).length * 0.65);
  const arabica = full.brands.find(({ name }) => name === '% Arabica');
  assert.equal(arabica.mark.remoteImage, true);
  assert.equal((await fetch('http://127.0.0.1:' + server.address().port + arabica.mark.image)).status, 200);
  const archive = await (await send('/directory?q=' + encodeURIComponent('霸气橙子'), 'GET', undefined, auth)).json();
  assert.equal(archive.entries[0].archive, true);
  assert.match(archive.entries[0].source, /\.pdf#page=192$/);
  const query = encodeURIComponent('鲜萃轻轻茉莉');
  const data = await (await send('/directory?q=' + query, 'GET', undefined, auth)).json();
  assert.equal(data.entries[0].id, 'lk-jasmine');
  assert.equal((await send('/directory/import', 'POST', { id: 'lk-jasmine' }, auth)).status, 201);
  assert.equal((await send('/directory/import', 'POST', { id: 'lk-jasmine' }, auth)).status, 200);
  const { templates } = await (await send('/catalog', 'GET', undefined, auth)).json();
  assert.equal(templates.filter(({ drinkName }) => drinkName === '鲜萃轻轻茉莉').length, 1);
  const found = await (await send('/directory/suggest', 'POST', { brand: '瑞幸咖啡', drinkName: '鲜萃轻轻茉莉' }, auth)).json();
  assert.equal(found.suggestion.estimated, false);
  assert.equal(suggestionRequest, undefined);
  const ai = await (await send('/directory/suggest', 'POST', { brand: '自建茶铺', drinkName: '自建冷饮', notes: 'private' }, auth)).json();
  assert.deepEqual(ai.suggestion.variants, [{ cup: '大杯' }, { cup: '小杯' }]);
  assert.deepEqual(JSON.parse(suggestionRequest.input), { brand: '自建茶铺', drinkName: '自建冷饮' });
  assert.equal(suggestionRequest.store, false);
  const other = await send('/login', 'POST', { username: 'second', password: 'fixture-b-123456' });
  const cookie = { Cookie: other.headers.get('set-cookie').split(';')[0] };
  assert.equal((await (await send('/catalog', 'GET', undefined, cookie)).json()).templates.length, 0);
  const vessel = await (await send('/vessels', 'POST', { name: '私有水杯', unit: '400 ml' }, auth)).json();
  assert.equal((await (await send('/vessels', 'GET', undefined, cookie)).json()).vessels.length, 0);
  assert.equal((await send('/vessels/' + vessel.vessel.id, 'DELETE', undefined, cookie)).status, 404);
});


test('illustrations and nutrition retain exact recipe and source conditions', (t) => {
  const db = database(t);
  const catalog = getCatalog(db, 'a');
  assert.deepEqual(catalog.brands.find((brand) => brand.name === '春阳茶事').drinks, []);
  for (const name of ['星巴克', '一点点', '奈雪的茶']) {
    const { mark } = catalog.brands.find((brand) => brand.name === name);
    assert.equal(mark.generated, true);
    assert.equal(mark.remoteImage, true);
  }
  const ids = new Set();
  for (const row of verifiedMenu) {
    assert.ok(!ids.has(row.id), row.id);
    ids.add(row.id);
    assert.equal(new URL(row.source).protocol, 'https:');
    assert.equal(productPictureLabel(row), '示意图');
    assert.ok(existsSync(new URL('../miniprogram/assets/drinks/' + drinkArtwork(row) + '.png', import.meta.url)));
    assert.ok(catalog.products.some((product) => product.drinkName === row.drinkName && product.brand === row.brand));
  }
  const tims = { brand: 'Tims天好咖啡', drinkName: '拿铁', cup: '中杯', volume: '355' };
  const timsReference = findNutrition(catalog, tims);
  assert.equal(timsReference.energy, 163);
  assert.equal(timsReference.caffeine, undefined);
  assert.equal(matchesNutritionRecipe(tims, timsReference), true);
  assert.equal(matchesNutritionRecipe({ ...tims, volume: '473' }, timsReference), false);
  assert.equal(matchesNutritionRecipe({ ...tims, cup: '大杯' }, timsReference), false);
  const baseTea = { brand: '霸王茶姬', drinkName: '花田乌龙', cup: '大杯', temperature: '标准冰' };
  assert.equal(findNutrition(catalog, { ...baseTea, sweetness: '标准糖' }).energy, 254);
  assert.equal(findNutrition(catalog, { ...baseTea, sweetness: '不另外加糖' }).energy, 143);
  const autumn = { brand: '霸王茶姬', drinkName: '穗穗米乳', temperature: '标准冰' };
  assert.equal(findNutrition(catalog, { ...autumn, cup: '大杯', sweetness: '标准糖' }).caffeine, 66.7);
  assert.equal(findNutrition(catalog, { ...autumn, cup: '中杯', sweetness: '不另外加糖' }).energy, 136);
  const product = catalog.products.find((row) => row.drinkName === '生椰拿铁' && row.brand === '瑞幸咖啡');
  const { id, cup, energy, caffeine } = product.nutrition[0];
  const values = { ...fixture, brand: product.brand, drinkName: product.drinkName, cup, energy, caffeine, nutritionReference: id };
  const saved = createRecord(db, account, { ...values, requestId: 'source-recipes-exact-a' }).record;
  assert.equal(saved.nutritionReference, id);
  assert.equal(saved.sugar, undefined);
  const incompatible = createRecord(db, account, { ...values, temperature: '热', requestId: 'source-recipes-wrong-b' }).record;
  assert.equal(incompatible.nutritionReference, undefined);
  const { version, drinkerId, brand, drinkName } = saved;
  const edited = changeRecord(db, saved.id, { version, drinkerId, brand, drinkName, date, cup: '小杯', sugar: '6' });
  assert.equal(edited.caffeine, undefined);
  assert.equal(edited.energy, undefined);
  assert.equal(edited.sugar, 6);
  assert.equal(statsDisplay(getStats(db, date, date, 'a')).brands[0].sharePercent, 100);
  assert.equal(getMonth(db, '2026-02').cells.find((cell) => cell.date === '2026-02-17').lunar, '正月');
  assert.equal(savePreferences(db, 'a', { lunarCalendar: 'on' }).lunarCalendar, 'on');
  const settings = savePreferences(db, 'a', { tagGroupOrder: ['toppingTags', 'sweetnessTags', 'toppingTags'] });
  assert.deepEqual(settings.tagGroupOrder, ['toppingTags', 'sweetnessTags', 'temperatureTags', 'noteTags', 'categoryTags']);
  assert.equal(getPreferences(db, 'b').tagGroupOrder[0], 'sweetnessTags');
  assert.throws(() => savePreferences(db, 'a', { tagGroupOrder: ['amount'] }), { status: 422 });
  const february = entryCalendar('2024-02', '2024-02-29', 0);
  assert.equal(february.weekdays[0], '日');
  assert.equal(february.cells.findIndex((cell) => cell.date), 4);
  assert.equal(february.cells.find((cell) => cell.selected).date, '2024-02-29');
  assert.equal(entryCalendar('2000-01', '2000-01-01').previous, '');
  assert.equal(entryCalendar('2100-12', '2100-12-01').next, '');
});

test('custom cup photos follow template access and remain on shared saved records', (t) => {
  const db = database(t);
  const template = saveTemplate(db, 'a', { brand: '家里', drinkName: '椰奶', icon: 'matcha', variants: [{ cup: '玻璃杯' }],
    picture: { mime: 'image/png', data: png } });
  assert.equal(drinkArtwork(template), 'matcha');
  assert.equal(getDrinkPicture(db, template.pictureId, 'a').mime, 'image/png');
  assert.throws(() => getDrinkPicture(db, template.pictureId, 'b'), { status: 404 });
  assert.equal(getCatalog(db, 'a', 'b').templates[0].pictureId, undefined);
  const record = createRecord(db, account, { ...fixture, requestId: 'custom-picture-linked-v1',
    brand: template.brand, drinkName: template.drinkName, pictureId: template.pictureId }).record;
  assert.equal(record.pictureId, template.pictureId);
  assert.equal(getDrinkPicture(db, template.pictureId, 'b').mime, 'image/png');
  deleteTemplate(db, 'a', template.id);
  assert.equal(Buffer.from(getDrinkPicture(db, record.pictureId, 'b').image).toString('base64'), png);
});

test('regional nutrition keeps exact cups, sugar, temperature and generic artwork together', () => {
  const tea = verifiedMenu.filter(({ brand }) => brand === '清心福全');
  const servings = tea.flatMap((item) => item.servings);
  assert.ok(tea.length >= 46 && servings.length >= 80);
  for (const item of tea) {
    assert.ok(item.archive && !item.imageSource && !item.art);
    assert.equal(productPictureLabel(item), '示意图');
    for (const ref of item.servings) {
      const [, temperature, sweetness] = ref.recipe.split('/');
      const record = { cup: ref.cup, temperature, sweetness };
      assert.equal(matchesNutritionRecipe(record, ref), true);
      for (const changes of [{ temperature: '' }, { sweetness: '' }, { volume: 300 }, { toppings: '珍珠' },
        { cup: '小杯' }, { temperature: sweetness, sweetness: temperature }]) {
        assert.equal(matchesNutritionRecipe({ ...record, ...changes }, ref), false);
      }
    }
  }
  const lemon = tea.find((item) => item.drinkName === '柠檬绿茶');
  assert.deepEqual(lemon.servings.map(({ cup, sugar, energy }) => [cup, sugar, energy]),
    [['大杯', 47, 202], ['中杯', 31, 133]]);
});
