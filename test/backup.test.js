import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRecord, deleteRecord, getCatalog, getMonth, miniLogin, openStore, passwordLogin, readSession, setMember, startSession } from '../server/store.js';

test('operator tools back up and restore both accounts, active/deleted history and catalog into an isolated file', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'mica-backup-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const dbFile = join(directory, 'primary.sqlite');
  const backupFolder = join(directory, 'snapshots');
  const db = openStore(dbFile);
  setMember(db, 'a', { name: '甲', username: 'first', password: 'test-password-22', openid: 'fixture_first_openid' });
  setMember(db, 'b', { name: '乙', username: 'second', password: 'test-password-33', openid: 'fixture_second_openid' });
  const actor = { id: 'a' };
  const content = { date: '2026-11-03', drinkerId: 'b', drinkName: '抹茶', amount: '12.50' };
  createRecord(db, actor, { ...content, requestId: 'backup-fixture-active' });
  const removed = createRecord(db, actor, {
    ...content, drinkName: '生椰拿铁', requestId: 'backup-fixture-deleted'
  }).record;
  deleteRecord(db, removed.id, removed.version);
  const token = startSession(db, actor, 'web');
  t.after(() => db.close());

  const cli = (args) => spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/admin.js', import.meta.url)), ...args], {
    encoding: 'utf8', env: { ...process.env, MICA_DB: dbFile, MICA_BACKUP_DIR: backupFolder }
  });
  const made = cli(['backup']);
  assert.equal(made.status, 0, made.stderr);
  const [name] = readdirSync(backupFolder);
  assert.match(name, /\.sqlite$/);
  const backup = join(backupFolder, name);
  assert.equal(statSync(backup).mode & 0o777, 0o600);
  const destination = join(directory, 'recovered.sqlite');
  const restored = cli(['restore-backup', backup, destination]);
  assert.equal(restored.status, 0, restored.stderr);
  const recovered = openStore(destination);
  try {
    assert.equal(passwordLogin(recovered, 'first', 'test-password-22').id, 'a');
    assert.equal(miniLogin(recovered, 'fixture_second_openid').id, 'b');
    assert.equal(readSession(recovered, token, 'web'), null);
    assert.equal(getMonth(recovered, '2026-11', 'b').summary.amountCents, 1250);
    assert.deepEqual(getCatalog(recovered, 'b').personal.map(({ drinkName }) => drinkName).sort(), ['抹茶', '生椰拿铁'].sort());
    assert.equal(recovered.prepare('SELECT version FROM records WHERE id=? AND deleted_at IS NOT NULL').get(removed.id).version, 2);
  } finally {
    recovered.close();
  }
  assert.equal(cli(['restore-backup', backup, dbFile]).status, 1);
  assert.equal(cli(['restore-backup', backup, destination]).status, 1);
  assert.equal(readSession(db, token, 'web').id, 'a');
  const before = cli(['retention-report']);
  assert.equal(before.status, 0, before.stderr);
  assert.equal(JSON.parse(before.stdout).expiredRecords, 0);
  db.prepare('UPDATE records SET deleted_at=? WHERE deleted_at IS NOT NULL').run(Date.now() - 31 * 86400000);
  const expired = cli(['retention-report']);
  assert.equal(expired.status, 0, expired.stderr);
  assert.deepEqual(JSON.parse(expired.stdout), { expiredRecords: 1, photos: 0, stickers: 0, mediaBytes: 0 });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM records').get().n, 2);
});
