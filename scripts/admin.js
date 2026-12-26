import { DatabaseSync, backup } from 'node:sqlite';
import { chmodSync, existsSync, mkdirSync, openSync, closeSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolve, dirname, join } from 'node:path';
import { openStore, setMember, restoreRecord, dayMillis, issueWechatBinding, closeWechatBinding } from '../server/store.js';
import { makeWeChatExchange } from '../server/http.js';

process.umask(0o077);
const dbPath = resolve(process.env.MICA_DB || 'data/mica.sqlite');
const [command, argument, extra] = process.argv.slice(2);

function verify(filename) {
  const source = new DatabaseSync(filename, { readOnly: true });
  try {
    if (source.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
        source.prepare('PRAGMA foreign_key_check').all().length) throw new Error('备份完整性检查失败。');
    const { active, total } = source.prepare(
      'SELECT count(*) FILTER (WHERE deleted_at IS NULL) AS active, count(*) AS total FROM records'
    ).get();
    const members = source.prepare('SELECT count(*) AS count FROM members').get().count;
    const catalog = source.prepare('SELECT count(*) AS count FROM personal_drinks').get().count;
    const sessions = source.prepare('SELECT count(*) AS count FROM sessions').get().count;
    return { active, total, members, catalog, sessions };
  } finally {
    source.close();
  }
}

try {
  if (command === 'restore-backup') {
    if (!argument || !extra) throw new Error('需要提供备份文件和新数据库路径。');
    const target = resolve(extra);
    if (target === dbPath || [target, target + '-wal', target + '-shm'].some(existsSync)) {
      throw new Error('请使用全新的独立数据库路径。');
    }
    const original = verify(resolve(argument));
    mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
    const source = new DatabaseSync(resolve(argument), { readOnly: true });
    let created = false;
    try {
      const handle = openSync(target, 'wx', 0o600);
      created = true;
      closeSync(handle);
      await backup(source, target);
      const restored = openStore(target);
      try {
        restored.exec('DELETE FROM sessions');
        closeWechatBinding(restored);
      } finally { restored.close(); }
      const recovered = verify(target);
      if (Object.keys(recovered).some((key) => recovered[key] !== (key === 'sessions' ? 0 : original[key]))) {
        throw new Error('恢复后的数据校验未通过。');
      }
      console.log(`已恢复到独立数据库，活动记录 ${recovered.active} 条。请先验证再切换服务配置。`);
    } catch (error) {
      if (created) for (const path of [target + '-wal', target + '-shm', target]) rmSync(path, { force: true });
      throw error;
    } finally {
      source.close();
    }
  } else {
    if (command !== 'member' && !existsSync(dbPath)) throw new Error('未找到喂喝奶茶吗数据库。');
    const db = openStore(dbPath);
    chmodSync(dbPath, 0o600);
    try {
      if (command === 'member') {
        const input = readFileSync(0, 'utf8');
        const values = JSON.parse(input);
        const exchange = makeWeChatExchange(process.env.MICA_WECHAT_APPID, process.env.MICA_WECHAT_SECRET);
        if (values.wechatCode !== undefined) {
          if (typeof values.wechatCode !== 'string' || !/^[\w-]{4,128}$/.test(values.wechatCode)) {
            throw new Error('微信登录凭证无效。');
          }
          if (!exchange) throw new Error('请先配置微信 AppID 和密钥。');
          values.openid = await exchange(values.wechatCode);
        }
        setMember(db, argument, values);
        console.log('已更新指定的固定账号。');
      } else if (command === 'wechat-bind') {
        console.log(JSON.stringify(issueWechatBinding(db, argument)));
      } else if (command === 'wechat-bind-close') {
        closeWechatBinding(db);
        console.log('微信绑定入口已关闭。');
      } else if (command === 'backup') {
        const directory = resolve(process.env.MICA_BACKUP_DIR || 'backups');
        mkdirSync(directory, { recursive: true, mode: 0o700 });
        const name = 'mica-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8) + '.sqlite';
        const finalFile = join(directory, name);
        const temporary = finalFile + '.part';
        try {
          await backup(db, temporary);
          chmodSync(temporary, 0o600);
          const { active } = verify(temporary);
          renameSync(temporary, finalFile);
          console.log(`备份通过校验，活动记录 ${active} 条。文件 ${name}`);
        } finally {
          if (existsSync(temporary)) rmSync(temporary);
        }
      } else if (command === 'retention-report') {
        const report = db.prepare(`
          SELECT COUNT(*) AS expiredRecords, COUNT(p.record_id) AS photos, COUNT(s.record_id) AS stickers,
            COALESCE(SUM(length(p.image)), 0) + COALESCE(SUM(length(s.image)), 0) AS mediaBytes
          FROM records r LEFT JOIN photos p ON r.id=p.record_id LEFT JOIN stickers s ON r.id=s.record_id
          WHERE r.deleted_at < ?
        `).get(Date.now() - 30 * dayMillis);
        console.log(JSON.stringify(report));
      } else if (command === 'deleted') {
        const rows = db.prepare(`
          SELECT id,drink_date AS date,drinker,deleted_at AS deletedAt FROM records
          WHERE deleted_at >= ? ORDER BY deleted_at DESC
        `).all(Date.now() - 30 * dayMillis);
        console.table(rows);
      } else if (command === 'restore-record') {
        restoreRecord(db, argument ?? '');
        console.log('已恢复该条记录。');
      } else {
        throw new Error('可用操作为 member、wechat-bind、wechat-bind-close、backup、retention-report、deleted、restore-record、restore-backup。');
      }
    } finally {
      db.close();
    }
  }
} catch (error) {
  console.error(command === 'member' && !(error.message?.startsWith('请') || error.message?.includes('微信'))
    ? '无法配置账号，请检查槽位、输入格式与字段。' : error.message);
  process.exitCode = 1;
}
