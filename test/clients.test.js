import { createRequire } from 'node:module';
import { once } from 'node:events';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeServer } from '../server/http.js';
import { createRecord, issueWechatBinding, openStore, savePreferences, setMember, startSession, today } from '../server/store.js';

const require = createRequire(import.meta.url);
const imageFixture = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+2Y5sAAAAASUVORK5CYII=';

function mountMini(origin, openIdCode, { token, legacy = false } = {}) {
  const stored = new Map();
  if (token) stored.set('mica:session', token);
  const requests = [];
  let disconnected = false;
  let dropNextSave = false;
  let lostRecord;
  let photoSelections = 0;
  let catalogGate;
  let directoryGate;
  let commands;
  const platform = {
    request({ url, method, data, header, success, fail }) {
      if (disconnected) return queueMicrotask(fail);
      const address = new URL(url);
      const path = address.pathname;
      requests.push(path + address.search);
      if (legacy && path === '/api/session') address.search = '';
      if (legacy && path === '/api/wechat') delete data.include;
      const pause = path === '/api/catalog' ? catalogGate : path === '/api/directory' ? directoryGate : undefined;
      if (path === '/api/catalog') catalogGate = undefined;
      if (path === '/api/directory') directoryGate = undefined;
      fetch(address, { method, headers: header, body: data === undefined ? undefined : JSON.stringify(data) })
        .then(async (response) => {
          if (pause) await pause;
          const body = response.status === 204 ? null : await response.json();
          if (dropNextSave && method === 'POST' && new URL(url).pathname === '/api/records') {
            dropNextSave = false;
            lostRecord = body.record;
            return fail();
          }
          success({ statusCode: response.status, data: body });
        }).catch(fail);
    },
    login({ success }) { queueMicrotask(() => success({ code: openIdCode })); },
    chooseMedia({ success }) {
      photoSelections++;
      success({ tempFiles: [{ tempFilePath: 'wxfile://original.png' }] });
    },
    compressImage({ success }) { success({ tempFilePath: 'wxfile://compressed.png' }); },
    getFileSystemManager() { return { readFile({ success }) { success({ data: imageFixture }); } }; },
    getStorageSync(key) { return stored.get(key); },
    getStorageInfoSync() { return { keys: [...stored.keys()] }; },
    setStorageSync(key, value) { stored.set(key, structuredClone(value)); },
    removeStorageSync(key) { stored.delete(key); },
    showToast() {},
    stopPullDownRefresh() {}
  };
  globalThis.wx = platform;
  globalThis.Page = (value) => { commands = value; };
  const entry = require.resolve('../miniprogram/pages/journal/index.js');
  delete require.cache[entry];
  require(entry);
  const { createClient } = require('../miniprogram/lib/api.js');
  const client = createClient(platform, origin);
  globalThis.getApp = () => ({ client });
  const page = {
    ...commands,
    data: structuredClone(commands.data),
    setData(delta) {
      for (const [key, value] of Object.entries(structuredClone(delta))) {
        const match = /^(searchRows|detailRecords)\[(\d+)\]$/.exec(key);
        if (match) this.data[match[1]][match[2]] = value;
        else this.data[key] = value;
      }
    }
  };
  page.onLoad();
  return {
    page, stored, requests, switchWx: (code) => { openIdCode = code; }, setOffline: (value) => { disconnected = value; },
    loseSaveResponse: () => { dropNextSave = true; },
    holdCatalog: () => {
      let release;
      catalogGate = new Promise((resolve) => { release = resolve; });
      return release;
    },
    holdDirectory: () => {
      let release;
      directoryGate = new Promise((resolve) => { release = resolve; });
      return release;
    },
    lostRecord: () => lostRecord,
    photoSelections: () => photoSelections
  };
}

const tap = (dataset) => ({ currentTarget: { dataset } });
const change = (field, value) => ({ ...tap({ field }), detail: { value } });

test('mini renders the initial calendar in one authorized read and recovers old or expired sessions', async (t) => {
  const db = openStore(':memory:');
  setMember(db, 'a', { username: 'first', name: '小橘', password: 'fixture-a-123456', openid: 'startup_fixture_a' });
  setMember(db, 'b', { username: 'second', name: '团子', password: 'fixture-b-123456' });
  const todayRecord = createRecord(db, { id: 'a' }, {
    drinkerId: 'b', date: today(), drinkName: '启动测试茶', requestId: 'startup-cup-fixture'
  }).record;
  const server = makeServer({ db, origin: 'http://localhost', exchangeWx: async () => 'startup_fixture_a' })
    .listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    delete globalThis.wx;
    delete globalThis.Page;
    delete globalThis.getApp;
    await new Promise((done) => server.close(done));
    db.close();
  });
  const address = `http://127.0.0.1:${server.address().port}`;
  const token = startSession(db, { id: 'a' }, 'mini');
  const session = '/api/session?include=month';
  for (const [options, expected] of [
    [{ token }, [session]],
    [{}, ['/api/wechat']],
    [{ token: 'x'.repeat(43) }, [session, '/api/wechat']],
    [{ legacy: true }, ['/api/wechat', session, '/api/month?month=' + today().slice(0, 7) + '&person=all']],
    [{ token, legacy: true }, [session, '/api/month?month=' + today().slice(0, 7) + '&person=all']]
  ]) {
    const { page, requests } = mountMini(address, 'startup_fixture', options);
    await page.refresh();
    assert.deepEqual(requests, expected);
    assert.equal(page.data.user.id, 'a');
    assert.ok(page.data.hasMonth);
    assert.equal(page.data.entries[0].id, todayRecord.id);
    assert.equal(page.data.entries[0].drinkerId, 'b');
    assert.ok(page.data.cells.every((cell) => !Object.hasOwn(cell, 'items')));
    assert.equal(page.result.cells.find((cell) => cell.date === todayRecord.date).items[0].id, todayRecord.id);
  }
  const { page } = mountMini(address, 'startup_fixture', { token });
  await page.refresh();
  const stock = address + '/assets/drinks/matcha.png';
  const custom = 'wxfile://missing-private-image';
  page.setData({ drinkPictures: { private: custom } });
  page.drinkPictureRequests = new Map([['private', Promise.resolve(custom)]]);
  page.fallbackProductImage(tap({ request: custom, custom, source: stock, name: '抹茶拿铁' }));
  assert.deepEqual(page.data.artFallbacks, { [custom]: true });
  page.fallbackProductImage(tap({ request: stock, source: stock, name: '抹茶拿铁' }));
  assert.equal(page.data.artFallbacks[stock], '/assets/drinks/matcha.png');
  await page.onPullDownRefresh();
  assert.deepEqual(page.data.artFallbacks, {});
  assert.equal(page.data.drinkPictures.private, undefined);
  assert.equal(page.drinkPictureRequests.has('private'), false);
});

test('mini login offers the code only during an open binding window', async (t) => {
  const db = openStore(':memory:');
  setMember(db, 'a', { username: 'first', name: '小橘', password: 'fixture-a-123456' });
  setMember(db, 'b', { username: 'second', name: '团子', password: 'fixture-b-123456' });
  const server = makeServer({ db, origin: 'http://localhost', exchangeWx: async (code) => 'openid_' + code })
    .listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    delete globalThis.wx;
    delete globalThis.Page;
    delete globalThis.getApp;
    await new Promise((done) => server.close(done));
    db.close();
  });
  const { page, requests } = mountMini(`http://127.0.0.1:${server.address().port}`, 'synthetic_mumu_code');
  await page.refresh();
  assert.equal(page.data.panel, 'blocked');
  assert.equal(page.data.bindingRequired, false);
  const { pin } = issueWechatBinding(db, 'b');
  await page.retry();
  assert.equal(page.data.bindingRequired, true);
  const wrong = pin === '1000' ? '1001' : '1000';
  page.inputBindingCode({ detail: { value: wrong } });
  await page.retry();
  assert.equal(page.data.bindingRequired, true);
  assert.equal(page.data.bindingCode, '');
  assert.match(page.data.message, /绑定码不正确/);
  page.inputBindingCode({ detail: { value: pin } });
  await page.retry();
  assert.equal(page.data.panel, 'journal');
  assert.equal(page.data.user.name, '团子');
  assert.equal(requests.filter(path => path.startsWith('/api/session')).length, 0);
  assert.equal(page.data.bindingRequired, false);
  assert.equal(page.data.bindingCode, '');
});

test('mini restores a suspended editor, carries member filters between views, and refreshes the active view', async (t) => {
  const db = openStore(':memory:');
  setMember(db, 'a', { username: 'first', name: '小橘', password: 'fixture-a-123456', openid: 'mock_first_openid' });
  setMember(db, 'b', { username: 'second', name: '团子', password: 'fixture-b-123456', openid: 'mock_second_openid' });
  const date = today();
  const add = (drinkerId, drinkName, id) => createRecord(db, { id: 'a' }, {
    drinkerId, date, drinkName, requestId: 'native-audit-record-' + id
  }).record;
  const first = add('a', '待续写咖啡', 'first');
  const other = add('a', '待补营养茶', 'second');
  const partner = add('b', '搭档的果茶', 'partner');
  const server = makeServer({ db, origin: 'http://localhost', exchangeWx: async () => 'mock_first_openid' })
    .listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    delete globalThis.wx;
    delete globalThis.Page;
    delete globalThis.getApp;
    await new Promise((done) => server.close(done));
    db.close();
  });
  const { page } = mountMini(`http://127.0.0.1:${server.address().port}`, 'audit-fixture');
  await page.refresh();
  await page.openRecord(tap({ id: first.id }));
  page.changeField(change('notes', '保留这段草稿'));
  for (const action of ['cancel', 'save', 'delete']) {
    await page.openEntryStats();
    await page.openStatsDetail(tap({ key: 'period', missing: action === 'delete' ? 'energy' : 'sugar' }));
    await page.openStatsRecord(tap({ id: other.id }));
    assert.equal(page.edit.record.id, other.id);
    if (action === 'save') {
      page.changeField(change('sugar', '12'));
      await page.saveRecord();
    } else if (action === 'delete') await page.deleteRecord();
    else await page.closePanel();
    assert.equal(page.data.panel, 'stats-detail');
    await page.closePanel();
    await page.closePanel();
    assert.equal(page.edit.record.id, first.id);
    assert.equal(page.data.draft.notes, '保留这段草稿');
  }
  await page.saveRecord();
  assert.equal(page.data.entries.find((row) => row.id === first.id).notes, '保留这段草稿');

  await page.selectPerson(tap({ person: 'a' }));
  page.openSearch();
  await page.setSearchPerson(tap({ person: 'b' }));
  assert.ok(page.data.searchRows.some((row) => row.id === partner.id));
  page.searchField(change('searchQuery', '尚未提交的新关键词'));
  await page.onPullDownRefresh();
  assert.ok(page.data.searchRows.some((row) => row.id === partner.id));
  assert.equal(page.data.searchQuery, '尚未提交的新关键词');
  await page.jumpSearchDate(tap({ date }));
  assert.equal(page.data.person, 'b');
  assert.ok(page.data.entries.some((row) => row.id === partner.id));
  await page.openNavEntry();
  assert.equal(page.data.draft.drinkerId, 'b');
  assert.equal(page.data.fromLibrary, false);
  await page.closePanel();
  await page.openAlbum();
  page.setAlbumPerson(tap({ person: 'a' }));
  const otherMonth = page.data.month === '2026-02' ? '2026-01' : '2026-02';
  await page.changeAlbumMonth({ detail: { value: otherMonth } });
  assert.equal(page.data.albumPerson, 'a');
  await page.findAlbumDrink();
  assert.equal(page.data.month, otherMonth);
  assert.ok(page.data.day.startsWith(otherMonth));
  assert.equal(page.data.person, 'a');

  await page.switchRoot(tap({ tab: 'library' }));
  await page.selectLibraryPerson(tap({ person: 'b' }));
  await page.openNavEntry();
  assert.equal(page.data.draft.drinkerId, 'b');
  await page.closePanel();
  assert.equal(page.data.panel, 'library');
  assert.equal(page.data.libraryBrand, '');
  assert.ok(page.data.libraryRows.every((row) => !row.brand));
  page.filterLibraryBrand(tap({ all: true }));
  assert.equal(page.data.libraryRows.length, 30);
  assert.ok(page.data.libraryTotal > 500);
  page.showMoreLibrary();
  assert.equal(page.data.libraryRows.length, 60);
  page.searchLibrary({ detail: { value: '果茶' } });
  assert.ok(page.data.libraryRows.length <= 30);
  await page.switchRoot(tap({ tab: 'stats' }));
  await page.setStatsPeriod(tap({ period: 'month' }));
  page.setStatsMode(tap({ mode: 'nutrition' }));
  await page.switchRoot(tap({ tab: 'library' }));
  assert.equal(page.data.librarySearch, '果茶');
  assert.equal(page.data.libraryPerson, 'b');
  await page.switchRoot(tap({ tab: 'stats' }));
  assert.equal(page.data.statsPeriod, 'month');
  assert.equal(page.data.statsMode, 'nutrition');
  await page.switchRoot(tap({ tab: 'journal' }));

  await page.openWater();
  assert.equal(page.data.waterInfo.total, 0);
  await page.client.request('/water', 'POST', { date: page.data.waterDate, amount: 250, requestId: 'audit-parallel-water' });
  await page.onPullDownRefresh();
  assert.equal(page.data.waterInfo.total, 250);
});

test('mini page records for the other member, and browser reads, edits and reloads the same item', async (t) => {
  const db = openStore(':memory:');
  setMember(db, 'a', { username: 'first', name: '小橘', password: 'fixture-a-123456', openid: 'mock_first_openid' });
  setMember(db, 'b', { username: 'second', name: '团子', password: 'fixture-b-123456', openid: 'mock_second_openid' });
  const codeMap = { synthetic_code_a: 'mock_first_openid', synthetic_code_b: 'mock_second_openid' };
  const server = makeServer({ db, origin: 'http://localhost', exchangeWx: async (code) => codeMap[code] ?? 'unbound_openid' });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  // The actual browser address is used for the CSRF origin check when testing Chromium.
  await new Promise((done) => server.close(done));
  const boundServer = makeServer({ db, origin, exchangeWx: async (code) => codeMap[code] ?? 'unbound_openid' });
  boundServer.listen(Number(new URL(origin).port), '127.0.0.1');
  await once(boundServer, 'listening');
  t.after(async () => {
    delete globalThis.wx;
    delete globalThis.Page;
    delete globalThis.getApp;
    await new Promise((done) => boundServer.close(done));
    db.close();
  });

  const { page, switchWx, setOffline, stored, loseSaveResponse, lostRecord, holdCatalog, holdDirectory, photoSelections } = mountMini(origin, 'synthetic_code_a');
  await page.refresh();
  assert.equal(page.data.user.name, '小橘');
  assert.equal(page.data.summary.cups, 0);

  await page.openWater();
  assert.equal(page.data.waterInfo.total, 0);
  page.waterField(tap({ field: 'waterAmount', value: 250 }));
  assert.equal(page.data.waterInfo.total, 0);
  await page.saveWater();
  assert.equal(page.data.waterInfo.total, 250);
  assert.equal(page.data.waterPercent, 17);
  assert.match(page.data.waterReceipt.id, /^a:/);
  await page.openReminders();
  page.reminderField(change('reminderAt', '15:35'));
  await page.saveReminderTime();
  assert.equal(page.data.preferences.reminderAt, '15:35');
  await page.closePanel();
  assert.equal(page.data.panel, 'water');
  assert.equal(page.data.waterReceipt.amount, 250);
  await page.undoWater();
  assert.equal(page.data.waterInfo.total, 0);
  assert.equal(page.data.waterFeedback, '已撤销 250 ml');
  await page.closePanel();

  page.openGuide();
  assert.equal(page.data.guideStep, 0);
  for (const delta of ['1', '1', '1']) await page.stepGuide(tap({ delta }));
  assert.equal(page.data.panel, 'edit');
  assert.equal(page.data.draft.drinkerId, 'a');
  assert.equal(stored.get('mica:guide:a'), 'seen');
  page.changeField(change('date', '2024-01-31'));
  page.changeField(change('time', '09:05'));
  await page.openEntryClock();
  await page.moveEntryClock(tap({ month: page.data.entryClockView.next }));
  assert.equal(page.data.entryClockView.label, '2024年2月');
  assert.ok(page.data.entryClockView.cells.find(({ date }) => date === '2024-02-29').lunar);
  page.selectEntryDate(tap({ date: '2024-02-29' }));
  page.setEntryClockTime(tap({}));
  await page.closePanel();
  assert.equal(page.data.draft.date, '2024-01-31');
  assert.equal(page.data.draft.time, '09:05');
  await page.openEntryClock();
  await page.moveEntryClock(tap({ month: page.data.entryClockView.next }));
  page.selectEntryDate(tap({ date: '2024-02-29' }));
  page.setEntryClockTime(tap({}));
  await page.adoptEntryClock();
  assert.equal(page.data.draft.date, '2024-02-29');
  assert.equal(page.data.draft.time, '');
  page.changeField(change('date', today()));
  await page.chooseDrinker(tap({ id: 'b' }));
  page.changeField(change('drinkName', '自调燕麦拿铁'));
  page.changeField(change('brand', '家里'));
  page.chooseCup(tap({ cup: '大杯' }));
  page.changeField(change('amount', '12.50'));
  page.changeField(change('notes', '一起喝'));
  page.applyTag(tap({ field: 'toppings', tag: '珍珠' }));
  page.openTaste(tap({ field: 'toppings' }));
  page.typeTaste(change('toppings', '桂花冻'));
  await page.applyTaste(tap({ save: true }));
  assert.equal(page.data.draft.toppings, '珍珠、桂花冻');
  assert.ok(page.data.preferences.toppingTags.includes('桂花冻'));
  setOffline(true);
  await page.saveRecord();
  assert.match(page.data.editorMessage, /网络连接中断/);
  assert.equal(stored.get('mica:draft:a:new').values.notes, '一起喝');
  await page.closePanel();
  await page.openToday();
  assert.equal(page.data.picking, 'brand');
  assert.equal(page.data.draft.drinkerId, 'a');
  assert.equal(page.data.resumableDraft.name, '自调燕麦拿铁');
  await page.resumeNewDraft();
  assert.equal(page.data.draft.drinkerId, 'b');
  assert.equal(page.data.draft.drinkName, '自调燕麦拿铁');
  setOffline(false);
  await page.saveRecord();
  assert.equal(page.data.summary.price, '¥12.50');
  const record = page.data.entries[0];
  assert.equal(record.drinker, '团子');
  assert.equal(record.recorder, '小橘记录');
  assert.equal(page.data.savedDrink.drinker, '团子');
  const savedTile = page.data.cells.find((cell) => cell.date === record.date);
  assert.deepEqual(savedTile.people, ['b']);
  assert.equal(savedTile.leadMark.title, record.brand);
  assert.match(savedTile.spoken, /团子/);
  await page.selectPerson(tap({ person: 'a' }));
  assert.equal(page.data.entries.length, 0);
  await page.selectPerson(tap({ person: 'b' }));
  assert.equal(page.data.entries[0].id, record.id);
  await page.selectPerson(tap({ person: 'all' }));
  assert.equal(stored.has('mica:draft:a:new'), false);
  assert.match(page.data.savedDrink.message, /已收录到「团子」的饮品库/);
  await page.openLibrary();
  page.searchLibrary(change('query', '自调燕麦拿铁'));
  assert.equal(page.data.libraryRows.length, 0);
  await page.selectLibraryPerson(tap({ person: 'b' }));
  assert.equal(page.data.libraryOwn, false);
  assert.equal(page.data.libraryRows[0].drinkName, '自调燕麦拿铁');
  page.openLibraryDetail(tap({ index: '0' }));
  await page.closePanel();
  assert.equal(page.data.libraryPerson, 'b');
  assert.equal(page.data.librarySearch, '自调燕麦拿铁');
  await page.closePanel();
  await page.openRecord(tap({ id: record.id }));
  page.changeField(change('amount', '18'));
  await page.openEntryStats();
  assert.equal(page.data.statsPerson, 'b');
  assert.equal(page.data.stats.start, record.date);
  assert.equal(page.data.stats.end, record.date);
  assert.deepEqual(page.data.statBars[0].parts.map((part) => part.id), ['b']);
  await page.openStatsDetail(tap({ key: 'period' }));
  assert.equal(page.data.panel, 'stats-detail');
  assert.equal(page.data.detailRecords[0].id, record.id);
  await page.closePanel();
  assert.equal(page.data.panel, 'stats');
  assert.equal(page.data.statsPerson, 'b');
  assert.equal(page.data.statCursor.key, record.date);
  await page.closePanel();
  assert.equal(page.data.panel, 'edit');
  assert.equal(page.data.draft.amount, '18');
  await page.closePanel();
  stored.delete('mica:draft:a:' + record.id);
  savePreferences(db, 'a', { calendarArt: 'count' });
  await page.refresh();
  assert.equal(page.data.preferences.calendarArt, 'count');
  savePreferences(db, 'a', { calendarArt: 'photoOnly' });
  await page.toggleTileStickers();
  page.previewStickerSize({ detail: { value: 70 } });
  assert.equal(page.data.stickerPreviewSize, 70);
  await page.setStickerSize({ detail: { value: 70 } });
  assert.equal(page.data.preferences.stickerSize, 70);
  await page.toggleTileStickers();
  assert.equal(page.data.preferences.calendarArt, 'photoOnly');
  savePreferences(db, 'a', { calendarArt: 'brand' });
  await page.refresh();

  const login = await fetch(origin + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'second', password: 'fixture-b-123456' })
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  async function removeWithWeb(item) {
    const deleted = await fetch(origin + '/api/records/' + item.id, {
      method: 'DELETE', headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: item.version })
    });
    assert.equal(deleted.status, 204);
  }
  const month = today().slice(0, 7);
  const current = await fetch(origin + '/api/month?month=' + month + '&person=b', { headers: { Cookie: cookie } });
  assert.equal((await current.json()).cells.find((cell) => cell.date === today()).items[0].id, record.id);
  for (const [language, message] of [['zh-CN', /饮品名称，最多 60 个字符/],
    ['zh-TW', /飲品名稱，最多 60 個字元/], ['en', /drink name.*60 characters/i]]) {
    const invalid = await fetch(origin + '/api/records', {
      method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json', 'Accept-Language': language },
      body: JSON.stringify({ drinkerId: 'b', date: today(), drinkName: 'x'.repeat(61), requestId: 'invalid-localized-record' })
    });
    assert.equal(invalid.status, 422);
    assert.match((await invalid.json()).message, message);
  }

  await page.openToday();
  page.pickBrand(tap({ brand: '春阳茶事' }));
  assert.equal(page.data.pickerItems.length, 0);
  page.pickBrand(tap({ brand: '瑞幸咖啡' }));
  page.pickDrink(tap({ index: page.data.pickerItems.findIndex((item) => item.drinkName === '生椰拿铁') }));
  page.chooseCup(tap({ cup: '大杯' }));
  page.applyNutritionReference();
  assert.equal(page.data.draft.energy, '179');
  assert.equal(page.data.draft.caffeine, '118.4');
  page.changeField(change('sugar', '5'));
  assert.equal(page.data.preview.reference.applied, true);
  page.chooseCup(tap({ cup: '小杯' }));
  assert.equal(page.data.draft.energy, '');
  assert.equal(page.data.draft.caffeine, '');
  assert.equal(page.data.draft.sugar, '5');
  page.chooseCup(tap({ cup: '大杯' }));
  page.applyNutritionReference();
  await page.saveRecord();
  const sourced = page.data.entries.find((item) => item.drinkName === '生椰拿铁');
  assert.match(sourced.nutritionReference, /^lk-coconut-/);
  await page.openStats();
  page.setStatsMode(tap({ mode: 'nutrition' }));
  page.setStatsMetric(tap({ metric: 'energy' }));
  assert.ok(page.data.periodNutrition.metrics.find((item) => item.key === 'energy').known >= 1);
  assert.equal(page.data.periodNutrition.peak, '179 kcal');
  await page.closePanel();
  page.openSearch();
  page.searchField(change('searchQuery', '生椰拿铁'));
  await page.loadSearch();
  const searchStart = page.data.searchStart;
  const searchEnd = page.data.searchEnd;
  await page.setSearchPerson(tap({ person: sourced.drinkerId === 'a' ? 'b' : 'a' }));
  assert.ok(!page.data.searchRows.some((item) => item.id === sourced.id));
  await page.setSearchPerson(tap({ person: sourced.drinkerId }));
  assert.equal(page.data.searchStart, searchStart);
  assert.equal(page.data.searchEnd, searchEnd);
  await page.openSearchRecord(tap({ id: sourced.id }));
  assert.equal(page.edit.record.id, sourced.id);
  await page.closePanel();
  assert.equal(page.data.panel, 'search');
  assert.equal(page.data.searchQuery, '生椰拿铁');
  assert.equal(page.data.searchRows[0].id, sourced.id);
  await page.closePanel();
  const fromWeb = await fetch(origin + '/api/month?month=' + month, { headers: { Cookie: cookie } });
  const crossEnd = (await fromWeb.json()).cells.flatMap((cell) => cell.items ?? []).find((item) => item.id === sourced.id);
  assert.equal(crossEnd.caffeine, 118.4);
  assert.equal(crossEnd.sugar, 5);
  await removeWithWeb(sourced);

  await page.openLibrary();
  page.filterLibraryBrand(tap({ all: true }));
  page.searchLibrary({ detail: { value: '春阳茶事' } });
  page.clearLibrarySearch();
  assert.equal(page.data.libraryBrand, null);
  page.filterLibraryBrand(tap({ brand: '春阳茶事' }));
  page.searchLibrary({ detail: { value: '喜茶' } });
  page.clearLibrarySearch();
  assert.equal(page.data.libraryBrand, '春阳茶事');
  await page.openDirectory(tap({ mode: 'browse' }));
  assert.equal(page.data.directoryQuery, '');
  await page.closePanel();
  let selectedAction;
  globalThis.wx.showActionSheet = (options) => { selectedAction = options; };
  page.showAddDrinkOptions();
  assert.equal(selectedAction.itemList.length, 2);
  await page.openDirectory();
  assert.equal(page.data.directoryQuery, '春阳茶事');
  assert.deepEqual([page.data.directoryMenu.name, page.data.directoryMenu.items.length], ['春阳茶事', 0]);
  await page.closePanel();
  assert.equal(page.data.libraryBrand, '春阳茶事');
  await page.closePanel();
  await page.openToday();
  await page.openDirectory();
  assert.equal(page.data.directoryQuery, '');
  const releaseDirectory = holdDirectory();
  page.directoryField({ detail: { value: '奈雪的茶' } });
  const outdated = page.readDirectory();
  assert.equal(page.data.directoryStage, 'loading');
  assert.deepEqual(page.data.directoryGroups, []);
  setOffline(true);
  page.directoryField({ detail: { value: '喜茶' } });
  await page.readDirectory();
  assert.equal(page.data.directoryStage, 'error');
  assert.deepEqual(page.data.directoryGroups, []);
  releaseDirectory();
  await outdated;
  assert.equal(page.data.directoryInfo, null);
  setOffline(false);
  await page.readDirectory();
  assert.equal(page.data.directoryBrand, '');
  await page.directoryShowBrand(tap({ brand: '喜茶' }));
  const guava = page.data.directoryMenu.items.find((item) => item.drinkName === '雪毫茉王芭乐');
  assert.equal(guava.art, '/assets/drinks/juice.png');
  await page.closePanel();
  assert.equal(page.data.directoryQuery, '喜茶');
  await page.closePanel();
  page.pickBrand(tap({ brand: '春阳茶事' }));
  await page.openDirectory();
  assert.equal(page.data.directoryQuery, '春阳茶事');
  page.newDirectoryDrink(tap({ brand: '春阳茶事' }));
  assert.equal(page.data.panel, 'edit');
  assert.equal(page.data.entryBack, 'drink');
  page.backEntry();
  page.searchDrink({ detail: { value: '   自填茶饮   ' } });
  page.manualEntry(tap({ mode: 'chosen' }));
  assert.equal(page.data.draft.drinkName, '自填茶饮');
  assert.equal(page.data.draft.brand, '春阳茶事');
  page.backEntry();
  assert.equal(page.data.drinkSearch, '   自填茶饮   ');
  await page.closePanel();
  stored.delete('mica:draft:a:new');
  await page.openLibrary();
  assert.ok(page.data.libraryBrands.length <= 24);
  page.openBrandManagement();
  page.searchManagedBrands({ detail: { value: '星巴克' } });
  assert.equal(page.data.managerRows[0].shown, true);
  page.changeBrandVisibility(tap({ brand: '星巴克' }));
  await page.saveBrandManagement();
  assert.equal(page.data.panel, 'library');
  assert.ok(!page.data.libraryBrands.some(({ name }) => name === '星巴克'));
  page.openBrandManagement();
  page.searchManagedBrands({ detail: { value: '星巴克' } });
  assert.equal(page.data.managerRows[0].shown, false);
  page.changeBrandVisibility(tap({ brand: '星巴克' }));
  await page.saveBrandManagement();
  page.editTemplate(tap({}));
  page.pickTemplateIcon(tap({ icon: 'coffee' }));
  assert.equal(page.data.template.icon, 'coffee');
  page.templateField(change('brand', '家里'));
  page.templateField(change('drinkName', '双规格试饮'));
  page.templateField(change('category', '咖啡'));
  page.rateTemplate(tap({ score: 4 }));
  assert.deepEqual(page.data.template.variants.map((item) => item.volume), [200, 250, 500, 600]);
  page.variantAction(tap({ index: 3 }));
  page.variantAction(tap({ index: 2 }));
  for (const [index, cup, volume] of [[0, '标准瓶', '500'], [1, '迷你瓶', '200']]) {
    page.templateField({ ...tap({ index, field: 'cup' }), detail: { value: cup } });
    page.templateField({ ...tap({ index, field: 'volume' }), detail: { value: volume } });
  }
  await page.saveTemplate();
  await page.closePanel();
  await page.openToday();
  page.pickBrand(tap({ brand: '家里' }));
  page.pickDrink(tap({ index: page.data.pickerItems.findIndex((item) => item.drinkName === '双规格试饮') }));
  assert.equal(page.data.draft.rating, 4);
  page.changeField(change('cup', '迷你瓶'));
  assert.equal(page.data.draft.volume, '200');
  page.changeField(change('cup', '标准瓶'));
  await page.saveRecord();
  const templateRecord = page.data.entries.find((entry) => entry.drinkName === '双规格试饮');
  assert.equal(templateRecord.volume, 500);
  assert.equal(templateRecord.rating, 4);
  const releaseCatalog = holdCatalog();
  const open = page.openRecord(tap({ id: templateRecord.id }));
  assert.equal(page.data.catalogLoading, true);
  page.changeField(change('cup', '迷你瓶'));
  assert.equal(page.data.draft.cup, '标准瓶');
  releaseCatalog();
  await open;
  page.changeField(change('cup', '迷你瓶'));
  assert.equal(page.data.draft.volume, '200');
  await page.closePanel();
  await page.openPhoto(tap({ id: templateRecord.id }));
  setOffline(true);
  const selectedBefore = photoSelections();
  await page.choosePhoto();
  assert.equal(page.data.retryPhoto, true);
  assert.equal(page.data.photoPreview, 'wxfile://compressed.png');
  setOffline(false);
  await page.retryPhotoUpload();
  assert.equal(photoSelections(), selectedBefore + 1);
  const withPhoto = page.data.entries.find((item) => item.id === templateRecord.id);
  assert.equal(withPhoto.hasPhoto, true);
  await page.selectPerson(tap({ person: 'b' }));
  await page.openAlbum();
  assert.equal(page.data.album.length, 0);
  page.setAlbumPerson(tap({ person: 'a' }));
  assert.equal(page.data.album[0].id, withPhoto.id);
  page.openPoster(tap({ id: withPhoto.id }));
  assert.equal(page.data.poster.drinkerId, 'a');
  assert.equal(page.data.posterBack, 'album');
  await page.closePanel();
  assert.equal(page.data.albumPerson, 'a');
  assert.equal(page.data.person, 'b');
  await page.closePanel();
  await page.selectPerson(tap({ person: 'all' }));
  await removeWithWeb(withPhoto);
  page.openAccount();
  page.pickLanguage({ detail: { value: 3 } });
  assert.equal(page.data.locale, 'zh-CN');
  assert.equal(page.data.accountWords['今日记录'], 'Today’s drinks');
  page.previewAccountSkin(tap({ value: 'plum' }));
  assert.equal(page.data.accountDraft.accent, 'plum');
  assert.equal(page.data.theme.skin, 'soft');
  await page.saveAccountDisplay();
  assert.equal(page.data.theme.skin, 'comic');
  page.previewAccountSkin(tap({ value: 'brick' }));
  page.previewAccountTheme(tap({ mode: 'night' }));
  assert.notEqual(page.data.preferences.theme, 'night');
  assert.match(page.data.accountStyle, /--mica-paper:#342e26/);
  await page.saveAccountDisplay();
  assert.equal(page.data.locale, 'en');
  assert.equal(page.data.preferences.theme, 'night');
  assert.equal(page.data.theme.skin, 'soft');
  assert.equal(page.data.words['账户设置'], 'Account settings');
  page.onPageScroll({ scrollTop: 240 });
  await page.openTheme(tap({ section: 'calendar', mode: 'paper' }));
  page.themeField({ ...tap({ name: 'height' }), detail: { value: 71 } });
  assert.match(page.data.themePreviewStyle, /--mica-cal-height:71px/);
  await page.saveTheme();
  assert.equal(page.data.preferences.appearance.paper.calendar.height, 71);
  assert.equal(page.accountTop, 240);
  assert.equal(page.data.accountFeedback, '已保存主题');
  await page.closePanel();
  await page.openToday();
  page.changeField(change('notes', '原样备注'));
  await page.chooseEntryStyle(tap({ value: 'classic' }));
  assert.equal(page.data.preferences.recordStyle, 'classic');
  assert.equal(page.data.showRecordMore, true);
  assert.equal(page.data.draft.notes, '原样备注');
  await page.chooseEntryStyle(tap({ value: 'modern' }));
  await page.closePanel();
  stored.delete('mica:draft:a:new');
  page.openAccount();
  page.pickLanguage({ detail: { value: 1 } });
  page.previewAccountTheme(tap({ mode: 'paper' }));
  await page.saveAccountDisplay();
  await page.closePanel();
  await page.refresh();
  await page.openToday();
  page.pickBrand(tap({ brand: '家里' }));
  page.pickDrink(tap({ index: page.data.pickerItems.findIndex((item) => item.drinkName === '双规格试饮') }));
  page.backEntry();
  assert.equal(page.data.picking, 'drink');
  page.backEntry();
  assert.equal(page.data.picking, 'brand');
  page.pickBrand(tap({ brand: '瑞幸咖啡' }));
  page.pickDrink(tap({ index: 0 }));
  assert.equal(page.data.draft.volume, '');
  assert.equal(page.data.draft.category, '咖啡');
  assert.equal(page.data.draft.rating, '');
  await page.closePanel();
  assert.equal(page.data.history.length, 1);
  stored.delete('mica:draft:a:new');
  page.openPersonalSettings();
  page.shiftTagGroup(tap({ group: 'temperatureTags', direction: -1 }));
  await page.savePersonalSettings();
  assert.deepEqual(page.data.preferences.tagGroupOrder.slice(0, 2), ['temperatureTags', 'sweetnessTags']);
  await page.closePanel();
  await page.openToday();
  assert.deepEqual(page.data.quickGroups.slice(0, 2).map((group) => group.label), ['温度', '甜度']);
  await page.closePanel();

  const browserTool = process.env.MICA_PLAYWRIGHT_PATH;
  if (browserTool) {
    const { chromium } = require(browserTool);
    const browser = await chromium.launch({ executablePath: process.env.MICA_CHROME_PATH, headless: true });
    t.after(() => browser.close());
    const desktop = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1440, height: 900 } });
    const browserErrors = [];
    desktop.on('pageerror', (error) => browserErrors.push(error.message));
    await desktop.goto(origin);
    await desktop.locator('#login-language').selectOption('en');
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'en');
    await desktop.getByLabel('Password', { exact: true }).waitFor();
    await desktop.locator('#login-language').selectOption('zh-CN');
    await desktop.getByLabel('账号').fill('second');
    const password = desktop.getByLabel('密码', { exact: true });
    await password.fill('incorrect-login-fixture');
    await desktop.locator('#login-submit').click();
    await desktop.getByText('账号或密码不正确。', { exact: true }).waitFor();
    assert.equal(await password.inputValue(), '');
    assert.equal(await desktop.getByLabel('账号').inputValue(), 'second');
    assert.equal(await password.getAttribute('aria-invalid'), 'true');
    await password.fill('fixture-b-123456');
    await desktop.getByRole('button', { name: '登录喂喝奶茶吗' }).click();
    await desktop.getByRole('heading', { name: '自调燕麦拿铁' }).waitFor();
    assert.match(await desktop.locator('#signin-receipt').innerText(), /登录成功.*团子/s);
    await desktop.locator('#first-use').waitFor();
    assert.match(await desktop.locator('#entries').innerText(), /团子.*小橘记录/s);
    await desktop.getByRole('button', { name: '小橘', exact: true }).click();
    await desktop.getByText('这一天还没有饮品').waitFor();
    await desktop.getByRole('button', { name: '团子', exact: true }).click();
    await desktop.getByRole('button', { name: '编辑自调燕麦拿铁' }).click();
    await desktop.getByLabel('金额（元）').fill('0');
    await desktop.locator('#save').click();
    await desktop.locator('#entries').getByText('赠饮 ¥0', { exact: true }).waitFor();

    await page.openRecord(tap({ id: record.id }));
    page.changeField(change('notes', '我也想修改'));
    await page.saveRecord();
    assert.match(page.data.editorMessage, /对方修改了/);
    await page.reloadRecord();
    assert.equal(page.data.draft.amount, '0.00');
    await page.closePanel();
    assert.equal(page.data.entries[0].amountLabel, '赠饮 ¥0');

    await desktop.locator('#add').click();
    await desktop.locator('#recent').getByText('自调燕麦拿铁', { exact: true }).click();
    assert.equal(await desktop.getByLabel('杯型', { exact: true }).inputValue(), '大杯');
    await desktop.locator('#record-form').getByLabel('备注', { exact: true }).fill('下次再试');
    const newEntry = origin + '/api/records';
    const offline = (route) => route.request().method() === 'POST' ? route.abort() : route.continue();
    await desktop.route(newEntry, offline);
    await desktop.locator('#save').click();
    await desktop.getByText('网络连接中断，请稍后重试。').waitFor();
    await desktop.getByRole('button', { name: '关闭表单' }).click();
    await desktop.locator('#add').click();
    assert.equal(await desktop.locator('#record-form').getByLabel('备注', { exact: true }).inputValue(), '下次再试');
    await desktop.unroute(newEntry, offline);
    await desktop.keyboard.press('Escape');
    await desktop.getByRole('button', { name: '账户设置', exact: true }).click();
    await desktop.getByRole('button', { name: '退出登录', exact: true }).click();
    await desktop.getByText('已退出登录', { exact: true }).waitFor();
    assert.equal(await desktop.getByLabel('账号').inputValue(), '');
    await desktop.getByLabel('账号').fill('first');
    await desktop.getByLabel('密码', { exact: true }).fill('fixture-a-123456');
    await desktop.getByRole('button', { name: '登录喂喝奶茶吗' }).click();
    await desktop.locator('#first-use-start').click();
    assert.equal(await desktop.locator('#record-form').getByLabel('备注', { exact: true }).inputValue(), '');
    await desktop.keyboard.press('Escape');
    await desktop.getByRole('button', { name: '账户设置', exact: true }).click();
    await desktop.getByRole('button', { name: '退出登录', exact: true }).click();
    await desktop.getByLabel('账号').fill('second');
    await desktop.getByLabel('密码', { exact: true }).fill('fixture-b-123456');
    await desktop.getByRole('button', { name: '登录喂喝奶茶吗' }).click();
    await desktop.locator('#add').click();
    assert.equal(await desktop.locator('#record-form').getByLabel('备注', { exact: true }).inputValue(), '下次再试');
    await desktop.locator('#save').click();
    await desktop.locator('#entries').getByText('下次再试').waitFor();
    await page.onPullDownRefresh();
    assert.equal(page.data.entries.length, 2);
    assert.equal(page.data.entries[0].notes, '下次再试');
    assert.equal(page.data.entries[0].amountLabel, '金额未填');
    await page.openToday();
    page.changeField(change('drinkName', '生椰拿铁'));
    page.changeField(change('brand', '瑞幸咖啡'));
    page.changeField(change('amount', '12.50'));
    await page.saveRecord();
    assert.equal(page.data.summary.cups, 3);
    assert.equal(page.data.summary.price, '¥12.50');
    assert.equal(page.data.summary.missing, 1);
    assert.deepEqual(page.data.summary.split.map(({ price }) => price), ['¥12.50', '¥0.00']);
    await desktop.getByLabel('更多操作').click();
    await desktop.locator('#refresh').click();
    await desktop.locator('#entries').getByRole('heading', { name: '生椰拿铁', exact: true }).waitFor();
    assert.match(await desktop.locator('#metrics').innerText(), /小橘 ¥12.50.*团子 ¥0.00/s);
    assert.match(await desktop.locator('#metrics').innerText(), /1 杯金额未填/);

    const mobile = await browser.newPage({ locale: 'zh-CN', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await mobile.context().addCookies([{ name: 'mica_session', value: cookie.split('=')[1], url: origin }]);
    await mobile.goto(origin);
    await mobile.locator('#entries').getByText('下次再试').waitFor();
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await mobile.locator('#add').click();
    await mobile.locator('#catalog-search').fill('甜啦啦');
    const newBrand = mobile.locator('[data-pick-brand="甜啦啦"]');
    await newBrand.locator('img[src$="/stamps/brand-524699f7e681.png"]').evaluate((image) => image.decode());
    await newBrand.click();
    const newDrink = mobile.locator('#catalog-picker').getByRole('button', { name: '清风茉白鲜奶茶', exact: true });
    await newDrink.locator('img[src$="/boba.png"]').evaluate((image) => image.decode());
    await mobile.locator('#catalog-picker [data-picker-directory]').click();
    await mobile.locator('#directory-form [name=q]').fill('清风茉白鲜奶茶');
    await mobile.locator('#directory-form button[type=submit]').click();
    const directoryDrink = mobile.locator('#directory-results .library-row').filter({ hasText: '清风茉白鲜奶茶' });
    await directoryDrink.locator('img[src$="/boba.png"]').evaluate((image) => image.decode());
    await mobile.locator('[data-close=directory-dialog]').click();
    await newDrink.click();
    await mobile.locator('#save').click();
    const newWebEntry = mobile.locator('#entries article').filter({ has: mobile.getByRole('heading', { name: '清风茉白鲜奶茶', exact: true }) });
    await newWebEntry.getByText('团子', { exact: true }).waitFor();
    await mobile.locator('#calendar [data-date="' + today() + '"] img[alt="甜啦啦"]').evaluate((image) => image.decode());
    await page.refresh();
    const webCatalogEntry = page.data.entries.find(({ drinkName }) => drinkName === '清风茉白鲜奶茶');
    assert.equal(webCatalogEntry.id, await newWebEntry.getAttribute('data-entry-id'));
    assert.equal(webCatalogEntry.drinkerId, 'b');
    assert.equal(webCatalogEntry.recorderId, 'b');
    await removeWithWeb(webCatalogEntry);
    await page.refresh();
    await mobile.reload();
    await mobile.locator('#entries').getByText('下次再试').waitFor();
    await desktop.locator('#add').focus();
    await desktop.keyboard.press('Enter');
    assert.equal(await desktop.locator('#editor').evaluate((dialog) => dialog.open), true);
    for (let i = 0; i < 18; i++) {
      await desktop.keyboard.press('Tab');
      const active = await desktop.evaluate(() => document.activeElement?.closest('#editor')?.id ?? document.activeElement?.tagName);
      assert.ok(['editor', 'BODY'].includes(active));
    }
    await desktop.keyboard.press('Escape');
    assert.equal(await desktop.locator('#editor').evaluate((dialog) => dialog.open), false);
    const captures = process.env.MICA_SCREENSHOTS;
    if (captures) {
      await desktop.screenshot({ path: join(captures, 'desktop.png'), fullPage: true });
      await mobile.screenshot({ path: join(captures, 'mobile.png') });
      await mobile.locator('#add').click();
      await mobile.locator('[data-pick-brand="瑞幸咖啡"]').waitFor();
      const count = await mobile.locator('.brand-groups [data-pick-brand]').count();
      const rail = mobile.locator('#catalog-picker [data-brand-index="R"]');
      await rail.tap();
      assert.equal(await rail.getAttribute('aria-pressed'), 'true');
      assert.equal(await mobile.locator('.brand-groups [data-pick-brand]').count(), count);
      await mobile.locator('.brand-groups').evaluate(async (groups) => {
        const box = groups.getBoundingClientRect();
        await Promise.all([...groups.querySelectorAll('img')].filter(img => {
          const rect = img.getBoundingClientRect();
          return rect.bottom > box.top && rect.top < box.bottom;
        }).map(img => img.decode()));
      });
      await mobile.screenshot({ path: join(captures, 'brands.png') });
      await mobile.locator('[data-pick-brand="瑞幸咖啡"]').click();
      const imageFits = await mobile.locator('.drink-option').first().evaluate(async (card) => {
        const image = card.querySelector('img');
        await image.decode();
        return image.getBoundingClientRect().bottom <= card.querySelector('strong').getBoundingClientRect().top;
      });
      assert.equal(imageFits, true);
      await mobile.locator('#entry-workspace').evaluate(async (workspace) => {
        await Promise.all(workspace.getAnimations().map(a => a.finished));
      });
      const last = await mobile.locator('.drink-option').nth(4).boundingBox();
      assert.ok(last.x + last.width <= mobile.viewportSize().width);
      await mobile.screenshot({ path: join(captures, 'drinks.png') });
      await mobile.getByRole('button', { name: '关闭表单', exact: true }).click();
    }
    await desktop.locator('#add').click();
    await desktop.getByRole('button', { name: '无品牌记录', exact: true }).click();
    await desktop.getByLabel('饮品名称').fill('网页冷萃');
    let interrupted;
    const loseResponse = async (route) => {
      const response = await route.fetch();
      interrupted = (await response.json()).record;
      await route.abort();
    };
    await desktop.route(newEntry, loseResponse);
    await desktop.locator('#save').click();
    await desktop.getByText('网络连接中断，请稍后重试。').waitFor();
    await desktop.unroute(newEntry, loseResponse);
    assert.ok(interrupted);
    await removeWithWeb(interrupted);
    await desktop.locator('#save').click();
    await desktop.getByRole('button', { name: '保留内容，重新记一杯' }).click();
    assert.equal(await desktop.getByLabel('饮品名称').inputValue(), '网页冷萃');
    await desktop.locator('#save').click();
    await desktop.locator('#entries').getByRole('heading', { name: '网页冷萃', exact: true }).waitFor();

    await desktop.locator('#show-stats').click();
    await desktop.locator('#stats-results').getByText('品牌支出与占比', { exact: true }).waitFor();
    assert.equal(await desktop.locator('#stats-results .stat-trend-row').count(), 7);
    await desktop.waitForFunction(() => [...document.querySelectorAll('#stats-results .u095-b i')]
      .some((bar) => bar.getBoundingClientRect().height > 32 &&
        [...bar.children].some((segment) => segment.getBoundingClientRect().height > 0)));
    const week = await desktop.locator('#stats-period-label').innerText();
    await desktop.getByRole('button', { name: '上一期' }).click();
    assert.notEqual(await desktop.locator('#stats-period-label').innerText(), week);
    await desktop.getByRole('button', { name: '下一期' }).click();
    assert.equal(await desktop.locator('#stats-period-label').innerText(), week);
    await desktop.locator('#stats-results [data-trend-mode="amount"]').click();
    await desktop.getByRole('heading', { name: '每日实付金额', exact: true }).waitFor();
    assert.match(await desktop.locator('#stats-results').innerText(), /本期平均每天/);
    assert.equal(await desktop.locator('#stats-results .scope-totals .owner-badge').count(), 2);
    await desktop.locator('#stats-people [data-person=b]').click();
    await desktop.locator('#stats-results .scope-totals').waitFor({ state: 'detached' });
    assert.equal(await desktop.locator('#stats-people [data-person=b]').getAttribute('aria-pressed'), 'true');
    const detailButton = desktop.locator('#stats-results [data-stat-range="period"]');
    await detailButton.click();
    await desktop.locator('#stats-detail .stats-record .owner-badge').first().waitFor();
    assert.equal(await desktop.locator('#stats-detail .owner-badge .a').count(), 0);
    await desktop.getByRole('button', { name: '返回统计', exact: true }).click();
    assert.equal(await detailButton.evaluate((button) => button === document.activeElement), true);
    assert.equal(await desktop.locator('#stats-people [data-person=b]').getAttribute('aria-pressed'), 'true');
    assert.equal(await desktop.locator('#stats-results [data-trend-mode="amount"]').getAttribute('aria-pressed'), 'true');
    await desktop.locator('#stats-people [data-person=all]').click();
    await desktop.locator('#stats-results .scope-totals').waitFor();
    await desktop.locator('#stats-results summary').filter({ hasText: '分类统计图' }).click();
    assert.ok(await desktop.locator('#stats-results .type-chart-row').first().isVisible());
    await desktop.locator('[data-stats-mode="nutrition"]').click();
    await desktop.locator('#stats-results [data-stats-metric="energy"]').click();
    assert.equal(await desktop.locator('#stats-people [data-person=all]').getAttribute('aria-pressed'), 'true');
    assert.match(await desktop.locator('#stats-results').innerText(), /杯未填/);
    await desktop.getByRole('button', { name: '关闭统计' }).click();

    const coldBrew = desktop.locator('#entries article').filter({ has: desktop.getByRole('heading', { name: '网页冷萃' }) });
    await coldBrew.getByRole('button', { name: '加照片' }).click();
    const photoBytes = await desktop.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 12;
      canvas.height = 12;
      const context = canvas.getContext('2d');
      context.fillStyle = '#a7422b';
      context.fillRect(0, 0, 12, 12);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await desktop.locator('#photo-file').setInputFiles({
      name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(photoBytes, 'base64')
    });
    let offlinePhoto = true;
    const photoFailures = (route) => {
      if (offlinePhoto && route.request().method() === 'PUT') {
        offlinePhoto = false;
        return route.abort('internetdisconnected');
      }
      return route.continue();
    };
    await desktop.route('**/api/records/*/photo', photoFailures);
    await desktop.locator('#photo-save').click();
    await desktop.getByRole('button', { name: '重试上传照片' }).click();
    await desktop.unroute('**/api/records/*/photo', photoFailures);
    await coldBrew.getByRole('button', { name: '照片', exact: true }).waitFor();
    await desktop.locator('#show-album').click();
    await desktop.locator('#album-grid img').evaluate((image) => image.decode());
    await desktop.locator('#album-people [data-person=a]').click();
    await desktop.locator('#album-grid').getByText('此成员本月还没有照片。').waitFor();
    await desktop.locator('#album-people [data-person=b]').click();
    const albumPoster = desktop.locator('#album-grid [data-album-poster]');
    await albumPoster.click();
    await desktop.locator('#poster-owner').getByText('团子饮用', { exact: true }).waitFor();
    assert.deepEqual(await desktop.locator('#share-canvas').evaluate((canvas) =>
      [...canvas.getContext('2d').getImageData(80, 205, 1, 1).data]), [56, 99, 83, 255]);
    await desktop.getByRole('button', { name: '关闭海报', exact: true }).click();
    await desktop.waitForFunction(() => document.activeElement?.matches('[data-album-poster]'));
    assert.equal(await desktop.locator('#album-people [data-person=b]').getAttribute('aria-pressed'), 'true');
    const albumPhoto = desktop.locator('#album-grid [data-album-record]');
    await albumPhoto.click();
    await desktop.locator('#photo-zoom').click();
    assert.equal(await desktop.locator('#photo-frame.is-zoom').isVisible(), true);
    await desktop.getByRole('button', { name: '关闭照片', exact: true }).click();
    assert.equal(await albumPhoto.evaluate((button) => button === document.activeElement), true);
    await desktop.getByRole('button', { name: '关闭图册' }).click();
    await coldBrew.getByRole('button', { name: '海报' }).click();
    const [download] = await Promise.all([desktop.waitForEvent('download'), desktop.locator('#download-poster').click()]);
    assert.match(download.suggestedFilename(), /喂喝奶茶吗-.*\.png$/);
    assert.equal(await download.failure(), null);
    await desktop.getByRole('button', { name: '关闭海报' }).click();

    await desktop.locator('#show-library').click();
    await desktop.locator('#library-brands [data-library-brand="春阳茶事"]').click();
    await desktop.locator('#new-template').click();
    await desktop.locator('#add-custom-template').click();
    assert.equal(await desktop.locator('#template-form input[name=brand]').inputValue(), '春阳茶事');
    await desktop.locator('#template-icons [data-template-icon="matcha"]').click();
    assert.equal(await desktop.locator('#template-form input[name=icon]').inputValue(), 'matcha');
    await desktop.locator('#cancel-template').click();
    await desktop.locator('#new-template').click();
    await desktop.locator('#add-drink-directory').click();
    assert.equal(await desktop.locator('#directory-form [name=q]').inputValue(), '春阳茶事');
    await desktop.getByText('品牌暂无在线饮品。').waitFor();
    assert.equal(await desktop.getByText('没有匹配的资料。').count(), 0);
    await desktop.getByRole('button', { name: '关闭品牌资料库', exact: true }).click();
    await desktop.locator('#open-directory').click();
    await desktop.locator('#directory-form input').fill('鲜萃轻轻茉莉');
    await desktop.getByRole('button', { name: '搜索资料', exact: true }).click();
    const entry = desktop.locator('#directory-results .library-row').filter({ hasText: '鲜萃轻轻茉莉' });
    await entry.getByRole('button', { name: '收录', exact: true }).click();
    await entry.getByRole('button', { name: '已收录', exact: true }).waitFor();
    let blockedOnce = false;
    const failDirectory = async (route) => {
      if (!blockedOnce && new URL(route.request().url()).searchParams.get('q') === '喜茶') {
        blockedOnce = true;
        return route.abort('internetdisconnected');
      }
      return route.continue();
    };
    await desktop.route('**/api/directory?*', failDirectory);
    await desktop.locator('#directory-form input').fill('喜茶');
    assert.equal(await desktop.locator('#directory-results .library-row').count(), 0);
    assert.equal(await desktop.locator('#directory-index button').count(), 0);
    await desktop.getByRole('button', { name: '搜索资料', exact: true }).click();
    await desktop.getByRole('button', { name: '重试', exact: true }).click();
    const newPhoto = desktop.locator('#directory-results .library-row').filter({ hasText: '雪毫茉王芭乐' }).locator('img[src$="/juice.png"]');
    await newPhoto.evaluate((image) => image.decode());
    await desktop.unroute('**/api/directory?*', failDirectory);
    await desktop.getByRole('button', { name: '关闭品牌资料库', exact: true }).click();
    await desktop.locator('#library-brands [data-library-all]').click();
    await desktop.locator('#library-content').getByText('鲜萃轻轻茉莉', { exact: true }).waitFor();
    await desktop.getByRole('button', { name: '关闭饮品库', exact: true }).click();

    await coldBrew.getByRole('button', { name: '照片', exact: true }).click();
    await desktop.locator('#open-sticker').click();
    await desktop.locator('#sticker-canvas').waitFor({ state: 'visible' });
    await desktop.locator('#sticker-corner').click();
    assert.equal(await desktop.locator('#sticker-canvas').evaluate((canvas) =>
      canvas.getContext('2d').getImageData(0, 0, 1, 1).data[3]), 0);
    await desktop.locator('#save-sticker').click();
    await desktop.locator('#photo-dialog').waitFor({ state: 'hidden' });
    await coldBrew.getByRole('button', { name: '照片', exact: true }).click();
    await desktop.locator('#sticker-preview').evaluate((image) => image.decode());
    await desktop.getByRole('button', { name: '关闭照片', exact: true }).click();

    await desktop.locator('#show-annual').click();
    await desktop.locator('#share-dialog').waitFor({ state: 'visible' });
    await desktop.locator('#share-style').selectOption('night');
    const [annual] = await Promise.all([desktop.waitForEvent('download'), desktop.locator('#download-poster').click()]);
    assert.equal(annual.suggestedFilename(), '喂喝奶茶吗-' + today().slice(0, 4) + '.png');
    assert.equal(await annual.failure(), null);
    await desktop.getByRole('button', { name: '关闭海报', exact: true }).click();
    await mobile.locator('#add').click();
    await mobile.getByRole('heading', { name: '选品牌', exact: true }).waitFor();
    await mobile.getByLabel('搜索品牌', { exact: true }).fill('瑞幸');
    await mobile.locator('[data-pick-brand="瑞幸咖啡"]').click();
    await mobile.getByRole('heading', { name: '选饮品', exact: true }).waitFor();
    await mobile.getByLabel('搜索饮品', { exact: true }).fill('澳瑞');
    await mobile.getByLabel('搜索饮品', { exact: true }).press('Enter');
    assert.equal(await mobile.locator('[data-pick-drink]').count(), 1);
    await mobile.getByRole('button', { name: '澳瑞白', exact: true }).click();
    await mobile.getByRole('heading', { name: '确认这杯', exact: true }).waitFor();
    await mobile.locator('#editor-back').click();
    assert.equal(await mobile.getByLabel('搜索饮品', { exact: true }).inputValue(), '澳瑞');
    await mobile.getByRole('button', { name: '澳瑞白', exact: true }).click();
    await mobile.getByRole('radio', { name: '小橘', exact: true }).check();
    assert.match(await mobile.locator('#entry-owner-context').innerText(), /小橘饮用/);
    assert.equal(await mobile.locator('#record-form [name=drinkName]').inputValue(), '澳瑞白');
    await mobile.getByRole('radio', { name: '团子', exact: true }).check();
    if (captures) await mobile.screenshot({ path: join(captures, 'entry.png') });
    await mobile.getByRole('button', { name: '4 分', exact: true }).click();
    const mobileDate = today().slice(0, 7) + '-02';
    await mobile.getByLabel('饮用日期', { exact: true }).fill(mobileDate);
    await mobile.locator('#save').click();
    const mobileEntry = mobile.locator('#date-' + mobileDate + ' article').filter({ hasText: '澳瑞白' });
    await mobileEntry.getByLabel('喜好评分 4 分').waitFor();
    assert.equal(await mobile.locator('[data-date="' + mobileDate + '"] img[alt="瑞幸咖啡"]').count(), 1);
    await mobile.locator('.u070-t:not(.back):not(.leave)').filter({ hasText: '澳瑞白' }).getByRole('button', { name: '查看当天' }).click();
    assert.equal(await mobile.locator('#calendar [aria-pressed="true"]').getAttribute('data-date'), mobileDate);
    assert.equal(await mobileEntry.locator('.entry-icon').evaluate((icon) => icon.decode().then(() => icon.naturalWidth)), 120);

    await mobile.locator('#people [data-person=b]').click();
    await mobile.locator('#day-week').getByText(/团子 ·/).waitFor();
    await mobile.locator('#date-' + mobileDate).getByRole('button', { name: '补记', exact: true }).click();
    await mobile.getByRole('radio', { name: '小橘', exact: true }).check();
    await mobile.getByRole('button', { name: '＋ 自填品牌', exact: true }).click();
    await mobile.getByLabel('自填品牌名称').fill('巷口茶铺');
    await mobile.getByRole('button', { name: '继续手填饮品' }).click();
    await mobile.getByLabel('饮品名称').fill('晚风乌龙');
    await mobile.locator('#collection-credit').getByText(/将收录到「小橘」的饮品库/).waitFor();
    await mobile.locator('#save').click();
    const handmade = mobile.locator('#date-' + mobileDate + ' article').filter({ hasText: '晚风乌龙' });
    await handmade.waitFor();
    assert.match(await handmade.locator('.owner-badge').innerText(), /小橘/);
    assert.equal(await mobile.locator('#people [data-person=all]').getAttribute('aria-pressed'), 'true');
    const sharedDay = mobile.locator('[data-date="' + mobileDate + '"]');
    assert.equal(await sharedDay.locator('.day-pair .dot.a').count(), 1);
    assert.equal(await sharedDay.locator('.day-pair .dot.b').count(), 1);
    assert.match(await sharedDay.getAttribute('aria-label'), /小橘.*团子/);
    if (captures) {
      await mobile.locator('#date-' + mobileDate).evaluate((section) => section.scrollIntoView({ block: 'start' }));
      await mobile.screenshot({ path: join(captures, 'history.png') });
    }
    assert.match(await handmade.innerText(), /巷口茶铺.*团子记录|团子记录.*巷口茶铺/s);
    await mobile.locator('#add').click();
    await mobile.getByRole('radio', { name: '小橘', exact: true }).check();
    await mobile.locator('#recent').getByText('晚风乌龙', { exact: true }).waitFor();
    await mobile.getByRole('button', { name: '关闭表单', exact: true }).click();

    const backfillDate = today().slice(0, 7) + '-03';
    await mobile.locator('#calendar [data-date="' + backfillDate + '"]').click();
    const backfill = mobile.locator('#date-' + backfillDate).getByRole('button', { name: '补记', exact: true });
    await backfill.click();
    await mobile.getByRole('button', { name: '无品牌记录', exact: true }).click();
    assert.equal(await mobile.getByLabel('饮用日期', { exact: true }).inputValue(), backfillDate);
    assert.equal(await mobile.locator('#draft-reminder').isVisible(), false);
    const notes = mobile.locator('#record-details').getByLabel('备注', { exact: true });
    await notes.fill('只有备注的草稿');
    await mobile.getByRole('button', { name: '关闭表单', exact: true }).click();
    await mobile.locator('#people [data-person=b]').click();
    await mobile.locator('#day-week').getByText(/团子 ·/).waitFor();
    await mobile.locator('#date-' + mobileDate).getByRole('button', { name: '补记', exact: true }).click();
    await mobile.getByText('已恢复上次未保存的这杯', { exact: true }).waitFor();
    assert.equal(await mobile.getByLabel('饮用日期', { exact: true }).inputValue(), backfillDate);
    await mobile.getByRole('button', { name: '重新记一杯', exact: true }).click();
    await mobile.getByLabel('搜索品牌', { exact: true }).fill('茶百道');
    const teaBrand = mobile.locator('[data-pick-brand="茶百道"]');
    assert.equal(await teaBrand.locator('img').evaluate((icon) => icon.decode().then(() => icon.naturalWidth)), 192);
    await teaBrand.click();
    const product = mobile.getByRole('button', { name: '豆乳玉麒麟', exact: true });
    assert.equal(await product.locator('.drink-option-image').getAttribute('src'), '/assets/drinks/boba.png');
    assert.equal(await product.locator('.drink-option-image').evaluate((icon) => icon.decode().then(() => icon.naturalWidth)), 120);
    await product.click();
    await mobile.goBack();
    await mobile.locator('#editor[data-stage=drink]').waitFor();
    await product.click();
    assert.equal(await mobile.getByLabel('饮用日期', { exact: true }).inputValue(), mobileDate);
    assert.equal(await notes.inputValue(), '');
    await mobile.locator('#entry-photo-file').setInputFiles({ name: 'first-photo.png', mimeType: 'image/png', buffer: Buffer.from(photoBytes, 'base64') });
    await mobile.locator('#entry-photo-preview').waitFor();
    await mobile.locator('#entry-photo-preview').evaluate((image) => image.decode());
    await mobile.locator('#save').click();
    await mobile.locator('#date-' + mobileDate + ' article').filter({ hasText: '豆乳玉麒麟' }).getByRole('button', { name: '照片', exact: true }).waitFor();
    assert.equal(await mobile.locator('[data-date="' + mobileDate + '"] img[alt="茶百道"]').count(), 1);
    await mobile.locator('#add').click({ delay: 630 });
    await mobile.getByRole('heading', { name: '喝水记录', exact: true }).waitFor();
    await mobile.locator('#water-owner .owner-badge').getByText('团子', { exact: true }).waitFor();
    await mobile.locator('#water-quick-options [data-water-quick="250"]').tap();
    assert.equal(await mobile.locator('#water-quick-options [data-water-quick="250"]').getAttribute('aria-pressed'), 'true');
    await mobile.locator('#save-water').tap();
    await mobile.getByText('17% · 还差 1250 ml', { exact: true }).waitFor();
    await mobile.getByText('已记 250 ml', { exact: true }).waitFor();
    await mobile.locator('#undo-water').tap();
    await mobile.getByText('已撤销 250 ml', { exact: true }).waitFor();
    await mobile.getByText('0% · 还差 1500 ml', { exact: true }).waitFor();
    await mobile.locator('#open-water-reminders').tap();
    await mobile.locator('#reminder-owner .owner-badge').getByText('团子', { exact: true }).waitFor();
    await mobile.getByText('未设置日常提醒', { exact: true }).last().waitFor();
    await mobile.locator('#reminder-form [name=reminderAt]').fill('16:20');
    await mobile.locator('#reminder-form button[type=submit]').tap();
    await mobile.locator('#reminder-active').getByText('每日 16:20 · 北京时间', { exact: true }).waitFor();
    await mobile.locator('#reminder-calendar').waitFor();
    assert.equal(page.data.preferences.reminderAt, '15:35');
    await mobile.locator('#turn-off-water-reminder').tap();
    await mobile.getByText('已关闭日常提醒。', { exact: true }).waitFor();
    await mobile.locator('#reminder-calendar').waitFor({ state: 'hidden' });
    await mobile.getByRole('button', { name: '返回喝水记录', exact: true }).tap();
    await mobile.locator('#water-manual summary').tap();
    assert.equal(await mobile.locator('#water-form [name="amount"]').inputValue(), '250');
    await mobile.locator('#water-quick-options [data-water-quick="250"]').click();
    assert.equal(await mobile.locator('#water-scale').inputValue(), '250');
    await mobile.getByRole('button', { name: '记一杯水', exact: true }).click();
    await mobile.getByText('17% · 还差 1250 ml', { exact: true }).waitFor();
    await mobile.getByRole('button', { name: '关闭喝水记录', exact: true }).click();

    await mobile.locator('#add').click();
    await mobile.locator('[data-pick-brand="瑞幸咖啡"]').click();
    const coconut = mobile.locator('#catalog-picker').getByRole('button', { name: '生椰拿铁', exact: true });
    assert.equal(await coconut.locator('img').first().getAttribute('src'), '/assets/drinks/iced.png');
    await coconut.click();
    await mobile.getByRole('button', { name: '大杯', exact: true }).click();
    await mobile.locator('#entry-recipe summary').click();
    await mobile.getByRole('button', { name: '按此配方填入' }).click();
    await mobile.getByText('已采用官网配方', { exact: true }).waitFor();
    assert.match(await mobile.locator('#entry-nutrition').innerText(), /179 kcal/);
    if (captures) await mobile.screenshot({ path: join(captures, 'nutrition-reference.png') });
    await mobile.getByRole('button', { name: '输入温度', exact: true }).click();
    await mobile.locator('#taste-value').fill('热');
    if (captures) await mobile.screenshot({ path: join(captures, 'quick-taste.png') });
    await mobile.locator('#apply-taste').click();
    assert.match(await mobile.locator('#entry-nutrition').innerText(), /热量\s+未知/);
    assert.equal(await mobile.getByRole('button', { name: '按此配方填入' }).count(), 0);
    await mobile.getByRole('button', { name: '关闭表单', exact: true }).click();

    await desktop.locator('#show-search').click();
    await desktop.locator('#search-form [name=q]').fill('网页冷萃');
    await desktop.locator('#search-form [type=submit]').click();
    const scopedHit = desktop.locator('#search-results [data-search-record]');
    await scopedHit.waitFor();
    const searchRecord = await desktop.request.get(origin + '/api/records/' + await scopedHit.getAttribute('data-search-record'));
    const { record: searchFixture } = await searchRecord.json();
    const another = searchFixture.drinkerId === 'a' ? 'b' : 'a';
    await desktop.locator('#search-people [data-person=' + another + ']').click();
    await desktop.locator('#search-results').getByText('没有匹配的记录。').waitFor();
    await desktop.locator('#search-people [data-person=' + searchFixture.drinkerId + ']').click();
    assert.equal(await desktop.locator('#search-form [name=q]').inputValue(), '网页冷萃');
    await desktop.locator('#search-results [data-search-record]').click();
    await desktop.getByRole('heading', { name: '编辑饮品', exact: true }).waitFor();
    await desktop.locator('#entry-stats').click();
    await desktop.locator('#stats-results .stat-cover').waitFor();
    assert.equal(await desktop.locator('#stats-form [name=start]').inputValue(), today());
    assert.equal(await desktop.locator('#stats-form [name=end]').inputValue(), today());
    await desktop.goBack();
    await desktop.locator('#stats-dialog').waitFor({ state: 'hidden' });
    assert.equal(await desktop.locator('#record-form [name=drinkName]').inputValue(), '网页冷萃');
    await desktop.getByRole('button', { name: '关闭表单', exact: true }).click();
    assert.equal(await desktop.locator('#search-form [name=q]').inputValue(), '网页冷萃');
    assert.equal(await desktop.locator('#search-results [data-search-record]').count(), 1);
    const searchHit = desktop.locator('#search-results [data-search-record]');
    await searchHit.click();
    await desktop.locator('#record-details').getByLabel('备注', { exact: true }).fill('编辑后回到搜索');
    await desktop.locator('#save').click();
    await desktop.locator('#search-feedback').getByText('已更新这杯饮品').waitFor();
    assert.equal(await searchHit.evaluate((button) => button === document.activeElement), true);
    await desktop.getByRole('button', { name: '关闭搜索', exact: true }).click();
    await desktop.locator('#show-library').click();
    await desktop.locator('#library-search').fill('瑰夏之梦');
    await desktop.locator('#library-content [data-library-detail]').waitFor();
    await desktop.locator('#nav-account').click();
    await desktop.goBack();
    await desktop.locator('#library-dialog').waitFor();
    assert.equal(await desktop.locator('#library-search').inputValue(), '瑰夏之梦');
    const productLink = desktop.locator('#library-content [data-library-detail]');
    await productLink.click();
    await desktop.locator('#library-detail-title').getByText('瑰夏之梦', { exact: true }).waitFor();
    await desktop.getByRole('button', { name: '返回饮品库', exact: true }).click();
    await desktop.waitForFunction(() => document.activeElement?.matches('[data-library-detail]'));
    assert.equal(await desktop.locator('#library-search').inputValue(), '瑰夏之梦');
    await desktop.locator('#library-content [data-library-record]').click();
    await desktop.getByRole('heading', { name: '确认这杯', exact: true }).waitFor();
    assert.equal(await desktop.locator('#record-form [name=drinkName]').inputValue(), '瑰夏之梦');
    await desktop.locator('#cup-chips [data-cup-choice="16oz"]').click();
    await desktop.locator('#entry-recipe summary').click();
    await desktop.locator('#entry-reference [data-apply-reference]').click();
    assert.match(await desktop.locator('#entry-nutrition').innerText(), /161 kcal/);
    await desktop.locator('#record-form button[type=submit]').click();
    await desktop.locator('#editor').waitFor({ state: 'hidden' });

    const small = await browser.newPage({ locale: 'zh-CN', viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true });
    await small.context().addCookies([{ name: 'mica_session', value: cookie.split('=')[1], url: origin }]);
    await small.addInitScript(() => {
      const DateTimeFormat = Intl.DateTimeFormat;
      Intl.DateTimeFormat = function (locale, options) {
        if (locale === 'zh-CN-u-ca-chinese') throw new RangeError('Fixture without Chinese calendar Intl support');
        return new DateTimeFormat(locale, options);
      };
    });
    await small.goto(origin);
    await small.locator('#calendar .day[data-date]').first().waitFor();
    assert.equal(await small.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await small.locator('#add').click();
    await small.getByRole('heading', { name: '选品牌', exact: true }).waitFor();
    assert.equal(await small.locator('#editor').evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth), true);
    if (captures) await small.screenshot({ path: join(captures, 'narrow.png') });
    await small.getByRole('button', { name: '无品牌记录', exact: true }).click();
    await small.locator('#record-form [name=date]').fill('2024-01-31');
    await small.locator('#record-form [name=notes]').fill('仍然保留的日期草稿');
    await small.locator('#open-entry-clock').click();
    await small.locator('#entry-clock-next').click();
    const leapDay = small.getByRole('button', { name: '2024年2月29日，农历二十', exact: true });
    await leapDay.click();
    await small.locator('#entry-clock-time').fill('07:30');
    const clockDialog = small.locator('#entry-clock');
    assert.equal(await clockDialog.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth), true);
    if (captures) await small.screenshot({ path: join(captures, 'entry-clock.png') });
    await small.keyboard.press('Escape');
    assert.equal(await small.locator('#record-form [name=date]').inputValue(), '2024-01-31');
    assert.equal(await small.locator('#record-form [name=notes]').inputValue(), '仍然保留的日期草稿');
    await small.locator('#open-entry-clock').click();
    await small.locator('#entry-clock-next').click();
    await small.locator('#entry-clock-days [data-clock-day="2024-02-29"]').click();
    await small.locator('#entry-clock-time').fill('07:30');
    await small.locator('#entry-clock-apply').click();
    assert.equal(await small.locator('#record-form [name=date]').inputValue(), '2024-02-29');
    assert.equal(await small.locator('#record-form [name=time]').inputValue(), '07:30');
    await small.close();

    await desktop.locator('#account').click();
    await desktop.locator('#settings-display > summary').click();
    await desktop.locator('#preferences-form details').filter({ hasText: '快捷标签与分类' }).locator('summary').click();
    await desktop.getByRole('button', { name: '上移小料' }).click();
    assert.deepEqual(await desktop.locator('#tag-group-order li strong').allTextContents(), ['甜度', '小料', '温度', '备注', '分类']);
    await desktop.getByRole('button', { name: '保存显示设置' }).click();
    await desktop.locator('#account-feedback').getByText('已保存显示设置', { exact: true }).waitFor();
    assert.equal(await desktop.locator('#account-dialog').isVisible(), true);
    await desktop.locator('#account-guide').click();
    await desktop.locator('#guide-next').click();
    await desktop.getByText('记下这杯的口味', { exact: true }).waitFor();
    assert.equal(await desktop.locator('#guide-progress-fill').evaluate((node) => node.style.getPropertyValue('--p')), '0.5');
    await desktop.locator('#guide-next').click();
    await desktop.getByRole('button', { name: '完成', exact: true }).click();
    await desktop.locator('#guide-dialog').waitFor({ state: 'hidden' });
    await desktop.locator('[data-close=account-dialog]').click();

    const shanghaiAfterMidnight = new Date(today() + 'T16:00:01Z');
    await desktop.clock.setFixedTime(shanghaiAfterMidnight);
    await desktop.locator('#add').click();
    await desktop.getByRole('button', { name: '无品牌记录', exact: true }).click();
    assert.equal(await desktop.getByLabel('饮用日期', { exact: true }).inputValue(), today(shanghaiAfterMidnight));
    await desktop.keyboard.press('Escape');
    await desktop.locator('#account').click();
    const openDisplay = async () => {
      if (!await desktop.locator('#settings-display').evaluate((node) => node.open)) await desktop.locator('#settings-display > summary').click();
    };
    await openDisplay();
    await desktop.locator('.skin-card-oil').click();
    assert.equal(await desktop.locator('#settings-sample').getAttribute('data-skin'), 'oil');
    assert.equal(await desktop.locator('html').getAttribute('data-skin'), 'soft');
    await desktop.locator('#preferences-form [name=language]').selectOption('en');
    await desktop.locator('#settings-sample[lang=en]').getByText('Today’s drinks', { exact: true }).waitFor();
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'zh-CN');
    await desktop.locator('#preferences-form [name=recordStyle]').selectOption('classic');
    await desktop.locator('#preferences-form [type=submit]').click();
    await desktop.locator('html[lang=en]').waitFor();
    assert.equal(await desktop.locator('html').getAttribute('data-skin'), 'oil');
    assert.match(await desktop.locator('#main-navigation').innerText(), /Drink library/);
    await desktop.locator('[data-close=account-dialog]').click();
    await desktop.locator('#add').click();
    await desktop.locator('#catalog-picker [data-pick-manual=unbranded]').click();
    const recordEditor = desktop.locator('#editor');
    assert.equal(await recordEditor.getAttribute('data-entry-style'), 'classic');
    assert.equal(await desktop.locator('#record-more').evaluate((node) => node.open), true);
    await desktop.locator('#record-form [name=notes]').fill('原样中文备注');
    await desktop.locator('#entry-style').selectOption('modern');
    await desktop.locator('#editor[data-entry-style=modern]').waitFor();
    assert.equal(await desktop.locator('#record-form [name=notes]').inputValue(), '原样中文备注');
    await desktop.keyboard.press('Escape');
    await desktop.locator('#account').click();
    await openDisplay();
    await desktop.locator('.skin-card-soft').click();
    await desktop.locator('#preferences-form [type=submit]').click();
    await desktop.locator('html[data-skin=soft]').waitFor();
    await desktop.locator('[data-appearance=calendar][data-mode=paper]').click();
    for (const [name, value] of [['height', '76'], ['radius', '4']]) {
      await desktop.locator('#appearance-controls [name=' + name + ']').evaluate((input, value) => {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, value);
    }
    assert.match(await desktop.locator('#appearance-preview').getAttribute('style'), /--mica-cal-height:\s*76px/);
    if (captures) await desktop.screenshot({ path: join(captures, 'theme-english.png') });
    await desktop.locator('#appearance-form [type=submit]').click();
    await desktop.locator('#appearance-dialog').waitFor({ state: 'hidden' });
    assert.equal(await desktop.locator('#calendar .day[data-date]').first().evaluate((node) => getComputedStyle(node).minHeight), '76px');
    await desktop.locator('[data-appearance=app][data-mode=paper]').click();
    await desktop.locator('#appearance-controls [name=ground]').evaluate((input) => {
      input.value = '#abcdef';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await desktop.locator('#appearance-file').setInputFiles({
      name: 'background.png', mimeType: 'image/png', buffer: Buffer.from(photoBytes, 'base64')
    });
    await desktop.locator('#appearance-preview img').evaluate((node) => node.decode());
    await desktop.locator('#appearance-form [type=submit]').click();
    await desktop.locator('#appearance-dialog').waitFor({ state: 'hidden' });
    const background = await desktop.locator('body').evaluate((node) => getComputedStyle(node).backgroundImage);
    assert.match(background, /\/api\/appearance\/background/);
    await desktop.locator('[data-appearance=calendar][data-mode=night]').click();
    const calendarPreview = desktop.locator('#appearance-preview .theme-preview-card');
    assert.equal(await calendarPreview.evaluate((node) => getComputedStyle(node).backgroundColor), 'rgb(40, 37, 31)');
    assert.equal(await calendarPreview.evaluate((node) => getComputedStyle(node).color), 'rgb(242, 229, 210)');
    await desktop.keyboard.press('Escape');
    await openDisplay();
    await desktop.locator('#preferences-form [name=language]').selectOption('zh-TW');
    await desktop.locator('#preferences-form [type=submit]').click();
    await desktop.locator('html[lang=zh-TW]').waitFor();
    assert.match(await desktop.locator('#main-navigation').innerText(), /飲品庫/);
    assert.deepEqual(browserErrors, []);
    t.diagnostic('Chromium verified the actual desktop and mobile web application.');
  }

  await page.openToday();
  page.changeField(change('drinkName', '小程序冷萃'));
  loseSaveResponse();
  await page.saveRecord();
  assert.match(page.data.editorMessage, /网络连接中断/);
  const priorRequest = stored.get('mica:draft:a:new').requestId;
  await removeWithWeb(lostRecord());
  await page.saveRecord();
  assert.equal(page.data.canRestart, true);
  page.restartDraft();
  assert.notEqual(stored.get('mica:draft:a:new').requestId, priorRequest);
  assert.equal(page.data.draft.drinkName, '小程序冷萃');
  await page.saveRecord();
  assert.ok(page.data.entries.some((entry) => entry.drinkName === '小程序冷萃'));

  await page.openToday();
  page.changeField(change('drinkName', '桂花乌龙'));
  loseSaveResponse();
  await page.saveRecord();
  const promoted = lostRecord();
  page.changeField(change('notes', '中断后修改'));
  await page.saveRecord();
  assert.equal(page.data.canReload, true);
  await page.openEntryStats();
  assert.equal(page.data.panel, 'edit');
  assert.equal(page.data.canReload, true);
  await page.reloadRecord();
  page.changeField(change('notes', '更新这条记录的草稿'));
  assert.equal(stored.has('mica:draft:a:new'), false);
  assert.equal(stored.get('mica:draft:a:' + promoted.id).values.notes, '更新这条记录的草稿');
  await page.closePanel();
  await page.openToday();
  assert.equal(page.data.draft.drinkName, '');
  await page.closePanel();

  page.openAccount();
  const releasePriorAccount = holdCatalog();
  const discarded = assert.rejects(page.client.request('/catalog'), (error) => error.stale === true);
  await page.logout();
  assert.equal(page.data.panel, 'signedout');
  assert.equal(page.data.preferences, null);
  assert.deepEqual(page.data.draft, {});
  switchWx('synthetic_code_b');
  await page.retry();
  assert.equal(page.data.user.id, 'b');
  assert.equal(page.data.loginReceipt, true);
  assert.equal(page.data.guideSeen, false);
  assert.equal(page.data.person, 'all');
  releasePriorAccount();
  await discarded;
  await page.openToday();
  assert.equal(page.data.draft.drinkerId, 'b');
  assert.equal(page.data.resumed, false);
  assert.equal(stored.get('mica:guide:a'), 'seen');

  const { page: second } = mountMini(origin, 'synthetic_code_b');
  await second.refresh();
  assert.equal(second.data.user.name, '团子');
  if (second.data.historyMore) second.onReachBottom();
  assert.ok(second.data.entries.some((entry) => entry.id === record.id));
  await second.openToday();
  await second.chooseDrinker(tap({ id: 'a' }));
  await second.closePanel();
  const backfillDate = today().slice(0, 7) + '-02';
  await second.openDay(tap({ date: backfillDate }));
  assert.equal(second.data.draft.date, backfillDate);
  assert.equal(second.data.draft.drinkerId, 'b');
  assert.equal(second.data.resumed, false);
  assert.equal(second.data.picking, 'brand');
  second.pickBrand(tap({ brand: '星巴克' }));
  assert.equal(second.data.picking, 'drink');
  assert.equal(second.data.pickedMark.image, '/assets/brands/stamps/brand-12fa26bd12ff.png');
  second.searchDrink({ detail: { value: '抹茶' } });
  assert.equal(second.data.pickerItems[0].art, '/assets/drinks/matcha.png');
  second.pickDrink(tap({ index: 0 }));
  assert.equal(second.data.picking, '');
  second.chooseRating(tap({ value: 4 }));
  assert.equal(second.data.draft.cup, '中杯');
  second.chooseCup(tap({ cup: '大杯' }));
  assert.equal(second.data.preview.measures.find(({ key }) => key === 'volume').value, '473 ml');
  await second.chooseEntryPhoto();
  await second.saveRecord();
  const tea = second.data.entries.find((entry) => entry.drinkName === '抹茶拿铁');
  assert.equal(tea.rating, 4);
  assert.equal(tea.artwork, '/assets/drinks/matcha.png');
  assert.equal(tea.hasPhoto, true);
  assert.equal(second.data.cells.find((cell) => cell.date === tea.date).marks.some((mark) => mark.title === '星巴克'), true);
  await second.openToday();
  second.pickBrand(tap({ brand: '茶百道' }));
  assert.equal(second.data.pickedMark.image, '/assets/brands/stamps/brand-a00a43bb5c22.png');
  assert.equal(second.data.pickerItems.find((item) => item.drinkName === '杨枝甘露').art, '/assets/drinks/juice.png');
  await second.closePanel();

  await second.openToday();
  await second.chooseDrinker(tap({ id: 'a' }));
  second.pickBrand(tap({ brand: '甜啦啦' }));
  assert.equal(second.data.pickedMark.image, '/assets/brands/stamps/brand-524699f7e681.png');
  assert.equal(second.data.pickedMark.remoteImage, true);
  const expandedDrink = '清风茉白鲜奶茶';
  const expandedArt = '/assets/drinks/boba.png';
  second.searchDrink({ detail: { value: '清风茉白' } });
  assert.deepEqual(second.data.pickerItems.map(({ drinkName, art }) => [drinkName, art]), [[expandedDrink, expandedArt]]);
  await second.openDirectory();
  assert.ok(second.data.directoryMenu.items.some(({ id, art }) => id === 'tll-jasmine-milk' && art === expandedArt));
  const photoResponse = await fetch(new URL(expandedArt, origin), { method: 'HEAD' });
  assert.equal(photoResponse.status, 200);
  assert.equal(photoResponse.headers.get('content-type'), 'image/png');
  await second.closePanel();
  second.pickDrink(tap({ index: 0 }));
  assert.equal(second.data.preview.art, expandedArt);
  await second.saveRecord();
  const expandedEntry = second.data.entries.find((entry) => entry.drinkName === expandedDrink);
  assert.equal(expandedEntry.artwork, expandedArt);
  assert.equal(expandedEntry.drinker, '小橘');
  assert.match(expandedEntry.recorder, /^团子(?:记录|記錄)$/);
  const expandedTile = second.data.cells.find((cell) => cell.date === expandedEntry.date);
  assert.equal(expandedTile.marks.find((mark) => mark.title === '甜啦啦').image, '/assets/brands/stamps/brand-524699f7e681.png');
  const expandedWebMonth = await fetch(origin + '/api/month?month=' + month + '&person=a', { headers: { Cookie: cookie } });
  const { cells: expandedWebCells } = await expandedWebMonth.json();
  const webEntry = expandedWebCells.find((cell) => cell.date === expandedEntry.date).items.find((item) => item.id === expandedEntry.id);
  assert.equal(webEntry.drinkerId, 'a');
  assert.equal(webEntry.recorderId, 'b');

  const { page: unbound } = mountMini(origin, 'synthetic_code_outside');
  await unbound.refresh();
  assert.equal(unbound.data.panel, 'blocked');
  assert.match(unbound.data.message, /没有绑定/);
});

async function auditMini(t, reminder) {
  const db = openStore(':memory:');
  for (const id of ['a', 'b']) setMember(db, id, {
    username: 'fixture-' + id, password: 'fixture-test-1216', name: id === 'a' ? '小橘' : '团子', openid: 'openid_demo_' + id
  });
  const server = makeServer({ db, reminder, origin: 'http://localhost', exchangeWx: async (code) => 'openid_' + code });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const mini = mountMini('http://127.0.0.1:' + server.address().port, 'demo_a');
  t.after(() => { mini.page.onUnload(); server.close(); db.close(); });
  await mini.page.refresh();
  return { db, ...mini };
}

test('mini never retries a write as a different member after a session expires', async (t) => {
  const { db, page, switchWx } = await auditMini(t);
  await page.openWater();
  db.exec('UPDATE sessions SET expires_at=0');
  await page.writeWater(200);
  assert.equal(page.data.waterInfo.total, 200);
  switchWx('demo_b');
  db.exec('UPDATE sessions SET expires_at=0');
  const changed = new Promise((resolve) => {
    const refresh = page.refresh.bind(page);
    page.refresh = () => refresh().then(resolve);
  });
  await page.writeWater(250);
  await changed;
  assert.equal(page.data.user.id, 'b');
  assert.equal(page.data.waterInfo, null);
  assert.equal(page.data.waterFeedback, '');
  assert.deepEqual(db.prepare('SELECT owner, amount FROM water').all().map(({ owner, amount }) => [owner, amount]), [['a', 200]]);
});

test('mini keeps the original draft when another cup is picked, cancelled and saved from library', async (t) => {
  const { page, stored, setOffline } = await auditMini(t);
  await page.openToday();
  page.enterManual('测试店', 'brand', '原草稿');
  const original = stored.get('mica:draft:a:new');
  await page.closePanel();
  await page.openLibrary();
  await page.recordLibraryItem(tap({ index: 0 }));
  assert.deepEqual(stored.get('mica:draft:a:new'), original);
  await page.closePanel();
  setOffline(true);
  await page.selectLibraryPerson(tap({ person: 'b' }));
  assert.equal(page.data.libraryState, 'error');
  setOffline(false);
  await page.retryLibrary();
  assert.equal(page.data.libraryState, 'ready');
  assert.equal(page.data.libraryPerson, 'b');
  await page.recordLibraryItem(tap({ index: 0 }));
  await page.saveRecord();
  assert.equal(page.data.panel, 'journal');
  assert.equal(stored.has('mica:draft:a:quick'), false);
  await page.openNavEntry();
  await page.resumeNewDraft();
  assert.equal(page.data.draft.drinkName, '原草稿');
  assert.equal(page.data.draft.drinkerId, 'a');
});

test('mini month switching, brand visibility, ordering, logo fallback and photo cache', async (t) => {
  const { page } = await auditMini(t);
  const move = page.moveMonth(tap({ delta: -1 }));
  page.openNavEntry();
  await move;
  assert.equal(page.data.panel, 'edit');
  assert.equal(page.data.draft.date, page.data.month + '-01');
  await page.closePanel();
  await page.openLibrary();
  page.openBrandManagement();
  page.changeBrandVisibility(tap({ brand: '喜茶' }));
  const order = page.brandManager.order;
  page.brandManager.order = ['星巴克', ...order.filter((name) => name !== '星巴克')];
  await page.saveBrandManagement();
  await page.openNavEntry();
  assert.equal(page.data.brandTiles[0].name, '星巴克');
  assert.ok(!page.data.brandTiles.some(({ name }) => name === '喜茶'));
  page.fallbackBrand(tap({ source: '/assets/brands/example.png' }));
  assert.ok(page.data.failedMarks['/assets/brands/example.png']);
  await page.closePanel();
  await page.closePanel();
  globalThis.wx.downloadFile = () => {};
  page.data.preferences.calendarArt = 'photo';
  const cells = Array.from({ length: 15 }, (_, id) => ({ items: [{ id, hasPhoto: true, version: 1 }] }));
  let calls = 0, count = 0, peak = 0;
  page.client.download = async () => {
    calls++;
    peak = Math.max(peak, ++count);
    await new Promise((resolve) => setImmediate(resolve));
    count--;
    return 'wxfile://fixture';
  };
  await page.loadTileMedia(cells);
  await page.loadTileMedia(cells);
  assert.equal(peak, 4);
  assert.equal(calls, 15);
  cells[1].items[0].version++;
  await page.loadTileMedia(cells);
  assert.equal(calls, 16);
});

test('mini pages same-day records without gaps and shares one member breakdown request', async (t) => {
  const { db, page, requests } = await auditMini(t);
  const ids = [];
  for (let n = 0; n < 87; n++) {
    const record = createRecord(db, { id: 'a' }, { drinkerId: n % 2 ? 'b' : 'a', amount: '10', currency: n % 3 ? 'USD' : 'CNY',
      brand: ['瑞幸咖啡', '喜茶', '古茗'][n % 3], drinkName: '测试杯', date: today(), requestId: 'audit-paging-item-' + n }).record;
    ids.unshift(record.id);
  }
  await page.refresh();
  const cell = page.data.cells.find((item) => item.date === today());
  assert.equal(cell.count, 87);
  assert.equal(page.data.history.flatMap((group) => group.records).length, 6);
  assert.equal(page.data.history.find((group) => group.date === today()).total, 87);
  for (let i = 0; i < 6 && page.data.historyMore; i++) page.moreJournal();
  assert.equal(page.data.historyMore, false);
  assert.deepEqual(page.data.history.flatMap((group) => group.records.map((row) => row.id)), ids);
  assert.equal(cell.marks.length, 2);
  assert.deepEqual(cell.marks[0].owners, ['a', 'b']);
  assert.match(cell.spoken, /古茗/);
  page.openSearch();
  await page.loadSearch();
  assert.equal(page.data.searchRows.length, 40);
  await page.moreSearch();
  await page.moreSearch();
  assert.deepEqual(page.data.searchRows.map(({ id }) => id), ids);
  assert.equal(page.data.searchNext, '');
  await page.openStats();
  assert.equal(requests.filter((p) => p.startsWith('/api/stats?')).length, 1);
  for (const person of ['a', 'b']) {
    const report = await page.client.request('/stats?start=' + page.data.statsStart + '&end=' + page.data.statsEnd + '&person=' + person);
    assert.equal(page.statsScopes[person].cups, report.cups);
    assert.deepEqual(page.statsScopes[person].totals, report.totals);
  }
  await page.openStatsDetail(tap({ key: 'period' }));
  assert.equal(page.data.detailRecords.length, 40);
  await page.moreDetail();
  assert.deepEqual(page.data.detailRecords.map(({ id }) => id), ids.slice(0, 80));
});

test('editing ownership and a custom drink creates the same usable personal catalog as recording it', async () => {
  const { changeRecord, getCatalog } = await import('../server/store.js');
  const db = openStore(':memory:');
  try {
    for (const id of ['a', 'b']) setMember(db, id, { username: 'member-' + id, name: id, password: 'fixture-20261216' });
    const input = { drinkerId: 'a', date: today(), brand: '自填甲', drinkName: '特调甲', cup: '大杯', category: '咖啡', requestId: 'custom-entry-20261216' };
    const { record } = createRecord(db, { id: 'a' }, input);
    const edit = { ...input, drinkerId: 'b', brand: '自填乙', drinkName: '特调乙' };
    const saved = changeRecord(db, record.id, { ...edit, version: record.version });
    changeRecord(db, record.id, { ...edit, version: saved.version });
    const other = getCatalog(db, 'b', 'b', true);
    assert.ok(other.personalBrands[0].id);
    assert.equal(other.templates.length, 1);
    assert.equal(other.templates[0].variants[0].cup, '大杯');
    assert.equal(getCatalog(db, 'a').templates[0].brand, '自填甲');
  } finally { db.close(); }
});

test('mini rebuilds the selected brand menu for the new drinker on back', async (t) => {
  const { page, db } = await auditMini(t);
  for (const id of ['a', 'b']) createRecord(db, { id }, {
    requestId: 'member-menu-' + id + '-fixture', drinkerId: id, date: today(), brand: '共同店', drinkName: id + '的特调'
  });
  await page.openToday();
  page.pickBrand(tap({ brand: '共同店' }));
  page.searchDrink({ detail: { value: 'a的' } });
  page.pickDrink(tap({ index: 0 }));
  await page.chooseDrinker(tap({ id: 'b' }));
  page.backEntry();
  assert.equal(page.data.picking, 'drink');
  assert.equal(page.data.drinkSearch, '');
  assert.deepEqual(page.data.pickerItems.map((row) => row.drinkName), ['b的特调']);
  page.pickDrink(tap({ index: 0 }));
  assert.equal(page.data.draft.drinkerId, 'b');
  assert.equal(page.data.draft.drinkName, 'b的特调');
  page.changeField(change('brand', '新手填品牌'));
  await page.chooseDrinker(tap({ id: 'a' }));
  page.backEntry();
  assert.equal(page.data.picking, 'brand');
  assert.deepEqual(page.data.pickerItems, []);
});

test('mini restores each edited library draft separately and ignores unedited previews', async (t) => {
  const { page, stored } = await auditMini(t);
  await page.openLibrary();
  const preview = async (index, note) => {
    page.openLibraryDetail(tap({ index }));
    await page.recordLibraryItem(tap({}));
    if (note) page.changeField(change('notes', note));
    await page.closePanel();
    await page.closePanel();
  };
  await preview(0, '保留第一杯');
  await preview(1);
  await preview(1, '保留第二杯');
  assert.equal(stored.get('mica:draft:a:quick').values.notes, '保留第一杯');
  await page.openNavEntry();
  assert.equal(page.data.quickDrafts.length, 2);
  await page.resumeNewDraft(tap(page.data.quickDrafts.find(({ slot }) => slot !== 'quick')));
  assert.equal(page.data.draft.notes, '保留第二杯');
  await page.saveRecord();
  await page.openNavEntry();
  assert.equal(page.data.quickDrafts.length, 1);
  await page.resumeNewDraft(tap(page.data.quickDrafts[0]));
  assert.equal(page.data.draft.notes, '保留第一杯');
  page.discardNewDraft();
  assert.equal([...stored.keys()].filter((key) => key.startsWith('mica:draft:a:quick')).length, 0);
});

test('mini freezes extended inputs, size and tags while saving', async (t) => {
  const { page, db, stored } = await auditMini(t);
  await page.openToday();
  page.enterManual('测试店', 'brand', '测试茶');
  page.toggleRecordMore();
  page.changeField(change('place', '保存前'));
  const before = structuredClone(page.data.draft);
  const pending = page.saveRecord();
  assert.equal(page.data.busy, true);
  page.changeField(change('place', '保存中'));
  page.chooseCup(tap({ cup: '大杯' }));
  page.applyTag(tap({ field: 'toppings', tag: '珍珠' }));
  assert.deepEqual(page.data.draft, before);
  await pending;
  assert.equal(stored.has('mica:draft:a:new'), false);
  assert.equal(JSON.parse(db.prepare('SELECT details FROM records').get().details).place, '保存前');
});

test('mini reloads search and statistics after a shared record crosses the page boundary', async (t) => {
  const { page, db } = await auditMini(t);
  const { changeRecord } = await import('../server/store.js');
  const body = { date: '2026-12-04', drinkerId: 'a', drinkName: '边界饮品' };
  for (let i = 0; i < 45; i++) createRecord(db, { id: 'a' }, { ...body, requestId: 'rolling-boundary-fixture-' + i });
  const range = { start: '2026-12-01', end: '2026-12-10', person: 'all' };
  for (const [kind, panel, field, date] of [
    ['search', 'search', 'searchRows', '2026-12-03'], ['detail', 'stats-detail', 'detailRecords', '2026-12-05']
  ]) {
    page.setData({ panel });
    await page.readHistory(kind, range, false);
    const id = page.data[field][39].id;
    const { record } = await page.client.request('/records/' + id);
    changeRecord(db, id, { ...body, date, version: record.version });
    await page.readHistory(kind, range, true);
    assert.equal(page.data[field].length, 45);
    assert.equal(new Set(page.data[field].map((item) => item.id)).size, 45);
    assert.equal(page.data[field].find((row) => row.id === id).date, date);
    assert.equal(page.data[kind + 'Next'], '');
  }
});

test('mini ignores pending catalog reads after writes and anchors a newly created brand', async (t) => {
  const { page } = await auditMini(t);
  await page.openLibrary();
  const request = page.client.request.bind(page.client);
  const arrived = Promise.withResolvers(), release = Promise.withResolvers();
  let held = false;
  page.client.request = async (...args) => {
    const data = await request(...args);
    if (!held && args[0].startsWith('/catalog?')) {
      held = true;
      arrived.resolve();
      await release.promise;
    }
    return data;
  };
  const pending = page.refreshVisible();
  await arrived.promise;
  page.editLibraryBrand(tap({}));
  page.brandName(change('name', '最末自建店'));
  const load = page.loadLibrary.bind(page);
  page.loadLibrary = (...args) => {
    const result = load(...args);
    release.resolve();
    return result;
  };
  await Promise.all([pending, page.saveLibraryBrand()]);
  assert.equal(page.libraryIndex.brands.has('最末自建店'), true);
  assert.equal(page.data.libraryBrand, '最末自建店');
  assert.deepEqual(page.data.libraryBrands.filter((item) => item.selected).map((item) => item.name), ['最末自建店']);
  assert.equal(page.data.libraryBrandAnchor, 'shelf-brand-' + page.data.libraryBrands.findIndex((item) => item.selected));
});

test('mini verifies reminder time on refresh and detects a change during subscription', async (t) => {
  const { page, db } = await auditMini(t, { templateId: 'mock-only' });
  await page.openWater();
  await page.openReminders();
  page.reminderField(change('reminderAt', '10:00'));
  await page.saveReminderTime();
  savePreferences(db, 'a', { reminderAt: '15:30' });
  await page.refreshVisible();
  assert.equal(page.data.reminderAt, '15:30');
  wx.requestSubscribeMessage = ({ success }) => {
    savePreferences(db, 'a', { reminderAt: '16:00' });
    success({ 'mock-only': 'accept' });
  };
  page.reminderField(change('reminderDate', today(new Date(Date.now() + 86400000))));
  await page.subscribeReminder();
  assert.equal(page.data.reminderAt, '16:00');
  assert.equal(page.data.reminderJobs.length, 0);
  assert.match(page.data.message, /重新确认/);
  await page.subscribeReminder();
  assert.equal(page.data.reminderJobs[0].clock, '16:00');
  assert.match(page.data.message, /16:00/);
});

test('mini protects an unfinished water goal and drops rejected amounts while preserving uncertain retries', async (t) => {
  const { page, setOffline } = await auditMini(t);
  const pending = page.openWater();
  page.toggleWaterOptions(tap({ field: 'waterGoalOpen' }));
  page.waterField(change('waterGoal', '2200'));
  await pending;
  assert.equal(page.data.waterGoal, '2200');
  await page.refreshVisible();
  assert.equal(page.data.waterGoal, '2200');
  await page.updateWaterGoal();
  assert.equal(page.data.waterInfo.goal, 2200);
  page.waterField(change('waterAmount', '9999'));
  await page.saveWater();
  assert.match(page.data.message, /饮水量/);
  assert.equal(page.waterRequest, null);
  await page.closePanel();
  await page.openWater();
  assert.equal(page.data.waterAmount, 100);
  assert.equal(page.data.waterManualOpen, false);
  page.waterField(change('waterAmount', '190'));
  setOffline(true);
  await page.saveWater();
  const pendingId = page.waterRequest.requestId;
  setOffline(false);
  await page.closePanel();
  await page.openWater();
  assert.equal(page.data.waterAmount, 190);
  assert.equal(page.waterRequest.requestId, pendingId);
});

test('mini reuses public menu across members and remembers each brand separately', async (t) => {
  const { page, requests } = await auditMini(t);
  await page.openLibrary();
  page.filterLibraryBrand(tap({ brand: '瑞幸咖啡' }));
  await page.selectLibraryPerson(tap({ person: 'b' }));
  assert.equal(page.data.libraryBrand, '');
  assert.ok(page.libraryIndex.brands.has('瑞幸咖啡'));
  assert.ok(requests.some(path => path.startsWith('/api/catalog?person=b&view=mobile&known=')));
  page.filterLibraryBrand(tap({ brand: '喜茶' }));
  await page.selectLibraryPerson(tap({ person: 'a' }));
  assert.equal(page.data.libraryBrand, '瑞幸咖啡');
  await page.closePanel();
  await page.openLibrary();
  assert.equal(page.data.libraryBrand, '瑞幸咖啡');
  await page.selectLibraryPerson(tap({ person: 'b' }));
  assert.equal(page.data.libraryBrand, '喜茶');
  assert.equal(requests.filter(path => path.startsWith('/api/catalog?')).length, 2);
});

test('mini opens an older search date outside the first calendar batch and keeps every intervening date', async (t) => {
  const { db, page } = await auditMini(t);
  const month = today().slice(0, 7);
  for (let n = 1; n <= 22; n++) {
    createRecord(db, { id: 'a' }, { date: month + '-' + String(n).padStart(2, '0'), drinkerId: 'a',
      drinkName: '饮品' + n, requestId: 'journal-date-fixture-' + n });
  }
  await page.refresh();
  assert.equal(page.data.history.flatMap(row => row.records).length, 6);
  page.openSearch();
  await page.jumpSearchDate(tap({ date: month + '-02' }));
  assert.equal(page.data.entries[0].drinkName, '饮品2');
  assert.equal(page.data.history.flatMap(row => row.records).length, 22);
});

test('brand manager searches and moves a brand directly without changing other positions or duplicating entries', async (t) => {
  const { page } = await auditMini(t);
  await page.openLibrary();
  page.openBrandManagement();
  assert.equal(page.data.managerRows.length, 24);
  const order = page.brandManager.order.slice();
  const brand = order.at(-1);
  page.searchManagedBrands({ detail: { value: brand } });
  const original = { showActionSheet: wx.showActionSheet, showModal: wx.showModal };
  t.after(() => Object.assign(wx, original));
  wx.showActionSheet = ({ itemList, success }) => success({ tapIndex: itemList.indexOf('移动到指定位置') });
  wx.showModal = ({ success }) => success({ confirm: true, content: '2' });
  page.managedActions(tap({ brand }));
  order.splice(1, 0, order.pop());
  assert.deepEqual(page.brandManager.order, order);
  assert.equal(page.data.managerRows.find(row => row.name === brand).position, 2);
  await page.saveBrandManagement();
  assert.equal(page.data.libraryBrands[1].name, brand);
});
