import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { deliverReminders, openStore } from '../server/store.js';
import { makeReminderSender, reminderConfig } from '../server/wechat-reminders.js';

const reminder = reminderConfig(process.env);
if (!reminder) throw new Error('请先配置喂喝奶茶吗体验版的微信订阅模板。');
const path = resolve(process.env.MICA_DB || 'data/mica.sqlite');
if (!existsSync(path)) throw new Error('找不到喂喝奶茶吗数据库。');
const db = openStore(path);
try {
  // Report counts only. Recipient IDs, credentials and message payloads stay out of logs.
  console.log(JSON.stringify(await deliverReminders(db, makeReminderSender(reminder))));
} finally { db.close(); }
