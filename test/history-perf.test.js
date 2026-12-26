import assert from 'node:assert/strict';
import test from 'node:test';
import { getHistory, getStats, openStore } from '../server/store.js';

const start = '2026-01-01', end = '2026-12-31';
function year(t) {
  const db = openStore(':memory:');
  t.after(() => db.close());
  // All three drinks on a day share their timestamp, including at page boundaries.
  db.exec(`
    INSERT INTO members VALUES ('a','a','a','',NULL),('b','b','b','',NULL);
    WITH RECURSIVE days(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM days WHERE i<364)
    INSERT INTO records(id,drinker,recorder,drink_date,drink_name,brand,brand_key,name_key,
      cup,amount_cents,notes,created_at,request_id,details)
    SELECT i||n,who,'a',date('2026-01-01','+'||i||' days'),'拿铁','ＡＢＣ','abc','拿铁',
      '中杯',100,'',i,i||n,
      CASE WHEN n=1 THEN '{"sugar":0,"category":"咖啡"}' ELSE '{"place":"东  区","category":"咖啡"}' END
    FROM days CROSS JOIN (SELECT 1 n,'a' who UNION ALL SELECT 2,'b' UNION ALL SELECT 3,'a');
    INSERT INTO photos VALUES ('3643','image/png',zeroblob(8));
    INSERT INTO stickers VALUES ('3643',zeroblob(8));
  `);
  return db;
}

test('year totals read only the current page of record bodies and media flags', t => {
  const db = year(t);
  let detailsReads = 0, mediaReads = 0;
  db.function('body_read', value => { detailsReads++; return value; });
  db.function('media_read', value => { mediaReads++; return value; });
  // Observe work in SQLite without wall-clock limits or reliance on a particular query plan.
  db.exec(`CREATE TEMP VIEW records AS SELECT rowid, body_read(details) AS details,
    media_read(id) AS id, * FROM main.records`);
  for (const [person, expected] of [['all', 1095], ['a', 730], ['b', 365]]) {
    detailsReads = mediaReads = 0;
    const page = getHistory(db, start, end, person, '', { paged: true, total: true });
    assert.equal(page.total, expected);
    assert.equal(page.records.length, 40);
    assert.equal(page.records[0].hasPhoto, person !== 'b');
    assert.equal(page.records[0].hasSticker, person !== 'b');
    assert.ok(detailsReads >= 40 && detailsReads <= 41, String(detailsReads));
    assert.ok(mediaReads >= 40 && mediaReads <= 41 * 3, String(mediaReads));
  }
});

test('a retained cursor respects a narrower range and the exact 40-row boundary', t => {
  const db = year(t);
  const page = (endDate, cursor) => getHistory(db, start, endDate, 'b', '', { total: true, paged: true, cursor });
  const forty = page('2026-02-09');
  assert.equal(forty.total, 40);
  assert.equal(forty.next, undefined);
  const head = page('2026-02-10');
  assert.equal(head.total, 41);
  assert.deepEqual(page('2026-02-10', head.next).records.map(r => r.id), ['02']);
  const later = page(end);
  assert.deepEqual(page('2026-02-09', later.next).records, forty.records);
});

test('filtered history totals, cursors and stats agree across tied dates, deletions and edits', t => {
  const db = year(t);
  const read = cursor => getHistory(db, start, end, 'a', 'abc 东 区 咖啡', {
    cursor, missing: 'sugar', paged: true, total: true
  });
  const first = read();
  assert.equal(first.total, 365);
  assert.deepEqual(read(first.records.at(-1).id), read(first.next));
  const ids = first.records.map(r => r.id);
  for (let cursor = first.next; cursor;) {
    const page = read(cursor);
    assert.equal(page.total, undefined);
    ids.push(...page.records.map(r => r.id));
    cursor = page.next;
  }
  assert.deepEqual(ids, Array.from({ length: 365 }, (_, i) => (364 - i) + '3'));
  db.exec(`UPDATE records SET deleted_at=1 WHERE id='3643';
    UPDATE records SET details='{"sugar":0}' WHERE id='13'`);
  const refreshed = read(first.next);
  assert.equal(refreshed.reset, true);
  assert.equal(refreshed.total, 363);
  assert.equal(getHistory(db, start, end, 'all', '不存在', { paged: true, total: true }).total, 0);
  const stats = getStats(db, start, end, 'all', true);
  assert.equal(stats.cups, 1094);
  assert.equal(stats.amountCents, 109400);
  assert.deepEqual(stats.nutrition.sugar, { amount: 0, known: 366 });
  assert.equal(stats.scopes.a.cups, 729);
  assert.equal(stats.scopes.b.cups, 365);
  assert.equal(stats.days.length, 365);
  assert.equal(stats.avgInterval, 364 / 1093);
});
