import { chmodSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { openStore, listMembers } from './store.js';
import { makeServer, makeWeChatExchange } from './http.js';
import { reminderConfig } from './wechat-reminders.js';
import { makeSuggestion } from './assist.js';

process.umask(0o077);
const host = process.env.MICA_HOST || '127.0.0.1';
const port = Number(process.env.MICA_PORT || 4127);
const origin = new URL(process.env.MICA_ORIGIN || `http://127.0.0.1:${port}`).origin;
const filename = resolve(process.env.MICA_DB || 'data/mica.sqlite');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('MICA_PORT 无效。');
if (!origin.startsWith('https:') && (!['127.0.0.1', 'localhost', '::1'].includes(host) || process.env.NODE_ENV === 'production')) {
  throw new Error('部署时请配置 HTTPS 的 MICA_ORIGIN。');
}
const db = openStore(filename);
if (statSync(filename).isFile()) chmodSync(filename, 0o600);
if (process.env.NODE_ENV === 'production' && listMembers(db).length !== 2) throw new Error('部署前请配置两个账号。');
const exchangeWx = makeWeChatExchange(process.env.MICA_WECHAT_APPID, process.env.MICA_WECHAT_SECRET);
const server = makeServer({
  db, origin, exchangeWx, catalogFile: process.env.MICA_CATALOG_FILE,
  reminder: reminderConfig(process.env),
  suggest: makeSuggestion(process.env.MICA_AI_API_KEY, process.env.MICA_AI_MODEL)
});
server.listen(port, host, () => console.log(`喂喝奶茶吗服务监听 ${host}:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => db.close()));
}
