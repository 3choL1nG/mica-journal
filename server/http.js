import { gzip, constants as zlib } from 'node:zlib';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { readSharedCatalog, searchSharedCatalog } from './shared-catalog.js';
import { brandFiles } from './catalog.js';
import { fileURLToPath } from 'node:url';
import {
  Fault, listMembers, passwordLogin, claimWechatBinding, startSession, readSession, endSession,
  sessionSeconds, today, getMonth, getCatalog, mobileCatalogVersion, getRecord, createRecord, changeRecord, deleteRecord, getStats, getHistory, listTemplates, saveTemplate, deleteTemplate, getDrinkPicture,
  getPreferences, savePreferences, getThemeBackground, getWater, saveWater, removeWater, getPhoto, savePhoto, deletePhoto,
  getWellness, getAnnual, listVessels, saveVessel, deleteVessel, getCalendarReminder, getSticker, setSticker,
  importTemplate, listReminders, queueReminder, cancelReminder, saveBrand, deleteBrand
} from './store.js';

const { artFiles, iconNames } = createRequire(import.meta.url)('../miniprogram/lib/mica-kit');
const { chooseLanguage, errorText } = createRequire(import.meta.url)('../miniprogram/lib/i18n');
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/mica-kit.js', ['../miniprogram/lib/mica-kit.js', 'text/javascript; charset=utf-8']],
  ['/appearance.js', ['../miniprogram/lib/appearance.js', 'text/javascript; charset=utf-8']],
  ['/appearance-ui.js', ['appearance-ui.js', 'text/javascript; charset=utf-8']],
  ['/locale-messages.js', ['../miniprogram/lib/locale-messages.js', 'text/javascript; charset=utf-8']],
  ['/i18n.js', ['../miniprogram/lib/i18n.js', 'text/javascript; charset=utf-8']],
  ['/localize.js', ['localize.js', 'text/javascript; charset=utf-8']],
  ['/extra.js', ['extra.js', 'text/javascript; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/assets/mica.png', ['assets/mica.png', 'image/png']]
]);
for (const file of brandFiles) {
  const path = 'assets/brands/' + file;
  assets.set('/' + path, [path, file.endsWith('.svg') ? 'image/svg+xml' : 'image/png']);
}
for (const kind of artFiles) {
  const path = '/assets/drinks/' + kind + '.png';
  assets.set(path, [Object.hasOwn(iconNames, kind) ? '../miniprogram' + path : path.slice(1), 'image/png']);
}
const webRoot = new URL('../web/', import.meta.url);

export function makeWeChatExchange(appid, secret) {
  if (!appid || !secret) return null;
  return async (code) => {
    try {
      const url = new URL('https://api.weixin.qq.com/sns/jscode2session');
      for (const [name, value] of Object.entries({ appid, secret, js_code: code, grant_type: 'authorization_code' })) {
        url.searchParams.set(name, value);
      }
      const response = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: 'error' });
      if (!response.ok) throw new Fault(502, '微信登录暂不可用，请稍后再试。');
      const data = await response.json();
      if (typeof data.openid !== 'string') throw new Fault(401, '微信登录凭证已失效，请重试。');
      return data.openid;
    } catch (error) {
      if (error instanceof Fault) throw error;
      throw new Fault(502, '微信登录暂不可用，请稍后再试。');
    }
  };
}

async function bodyOf(req, maximum = 8192) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) throw new Fault(415, '请求必须为 JSON。');
  if (Number(req.headers['content-length']) > maximum) throw new Fault(413, '提交内容太长。');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maximum) throw new Fault(413, '提交内容太长。');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error();
    return value;
  } catch {
    throw new Fault(400, '请求内容有误。');
  }
}

function tokenFor(req) {
  const bearer = /^Bearer ([\w-]{43})$/.exec(req.headers.authorization ?? '');
  if (bearer) return { token: bearer[1], channel: 'mini' };
  const cookie = (req.headers.cookie ?? '').split(/;\s*/).find((value) => value.startsWith('mica_session='));
  return { token: cookie?.slice('mica_session='.length), channel: 'web' };
}

export function makeServer({ db, origin, exchangeWx = null, catalogFile, reminder = null, suggest = null }) {
  const secure = new URL(origin).protocol === 'https:';
  const attempts = new Map();
  const cookie = (token, age) => `mica_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;
  function limited(req, path, username = '') {
    const now = Date.now();
    for (const [key, entry] of attempts) if (entry.until < now) attempts.delete(key);
    const keys = [path + ':' + req.socket.remoteAddress];
    if (username) keys.push(path + ':account:' + username.slice(0, 64).trim().toLowerCase());
    for (const key of keys) {
      if ((attempts.get(key)?.count ?? 0) >= (key.includes(':account:') ? 10 : 40)) {
        throw new Fault(429, '尝试次数过多，请 10 分钟后再试。');
      }
      const limit = attempts.get(key) ?? { count: 0, until: now + 600_000 };
      if (attempts.size >= 2048 && !attempts.has(key)) throw new Fault(429, '尝试次数过多，请稍后重试。');
      limit.count += 1;
      attempts.set(key, limit);
    }
    return () => { if (username) attempts.delete(keys[1]); };
  }
  function calendarFor(id, preferences, month, person) {
    const view = getMonth(db, month, person, preferences.weekStart);
    // Include both appearance and record/media changes when checking a resumed view.
    view.viewVersion = createHash('sha256').update(JSON.stringify([id, person, preferences, view])).digest('hex').slice(0, 24);
    return view;
  }

  function sessionFor(user, includeMonth) {
    const date = today();
    const preferences = getPreferences(db, user.id);
    const month = includeMonth ? calendarFor(user.id, preferences, date.slice(0, 7), 'all') : null;
    return { user, members: listMembers(db), today: date, preferences, ...(month && { month }) };
  }

  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' blob: data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    const sendBody = (status, bytes, compress) => {
      const finish = (body) => {
        if (res.destroyed) return;
        res.writeHead(status, { 'Content-Length': body.length });
        res.end(req.method === 'HEAD' ? undefined : body);
      };
      if (!compress || bytes.length < 2048) return finish(bytes);
      res.setHeader('Vary', 'Accept-Encoding');
      const accepts = (req.headers['accept-encoding'] || '').split(',').some((value) => {
        const [name, quality] = value.trim().toLowerCase().split(';');
        return name === 'gzip' && (!quality || Number(quality.trim().replace('q=', '')) > 0);
      });
      if (!accepts) return finish(bytes);
      gzip(bytes, { level: zlib.Z_BEST_SPEED }, (error, compressed) => {
        if (error || res.destroyed || compressed.length >= bytes.length) return finish(bytes);
        res.setHeader('Content-Encoding', 'gzip');
        finish(compressed);
      });
    };
    const reply = (status, payload, compress = req.method === 'GET') => {
      if (status === 204) return res.writeHead(status).end();
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return sendBody(status, Buffer.from(JSON.stringify(payload)), status === 200 && compress);
    };
    try {
      const { pathname, searchParams } = new URL(req.url, origin);
      const method = req.method;
      if (pathname === '/health' && method === 'GET') return reply(200, { ok: true });
      const asset = assets.get(pathname);
      if (asset && (method === 'GET' || method === 'HEAD')) {
        const bytes = await readFile(fileURLToPath(new URL(asset[0], webRoot)));
        const textAsset = asset[1].startsWith('text/');
        const etag = 'W/"' + createHash('sha256').update(bytes).digest('base64url') + '"';
        res.setHeader('Content-Type', asset[1]);
        res.setHeader('Cache-Control', textAsset ? 'public, no-cache' : 'public, max-age=86400');
        res.setHeader('ETag', etag);
        if (textAsset) res.setHeader('Vary', 'Accept-Encoding');
        if (req.headers['if-none-match']?.split(',').some(tag => tag.trim() === etag || tag.trim() === '*')) {
          res.writeHead(304);
          return res.end();
        }
        return sendBody(200, bytes, textAsset);
      }
      const credentials = tokenFor(req);
      if (pathname !== '/api/wechat' && credentials.channel === 'web' &&
          ['POST', 'PUT', 'DELETE'].includes(method) && req.headers.origin && req.headers.origin !== origin) {
        throw new Fault(403, '请求来源不受信任。');
      }
      if (pathname === '/api/login' && method === 'POST') {
        const body = await bodyOf(req);
        const resetLogin = limited(req, pathname, typeof body.username === 'string' ? body.username : '');
        const user = passwordLogin(db, body.username, body.password);
        if (!user) throw new Fault(401, '账号或密码不正确。');
        resetLogin();
        const token = startSession(db, user, 'web');
        res.setHeader('Set-Cookie', cookie(token, sessionSeconds));
        return reply(200, { user });
      }
      if (pathname === '/api/wechat' && method === 'POST') {
        if (!exchangeWx) throw new Fault(503, '微信登录尚未配置。');
        limited(req, pathname);
        const { code, bindingCode, include } = await bodyOf(req);
        if (typeof code !== 'string' || !/^[\w-]{4,128}$/.test(code)) throw new Fault(422, '没有收到微信登录凭证。');
        const { member: user, state } = claimWechatBinding(db, await exchangeWx(code), bindingCode);
        if (state === 'required') throw new Fault(403, '请输入四位绑定码。', { bindingRequired: true });
        if (state === 'invalid') throw new Fault(403, '绑定码不正确，请重试。', { bindingRequired: true });
        if (state === 'exhausted') throw new Fault(403, '绑定码尝试次数已用完，请联系管理员。');
        if (!user) throw new Fault(403, '这个微信号还没有绑定喂喝奶茶吗。');
        const session = include === 'month' ? sessionFor(user, true) : undefined;
        return reply(200, { token: startSession(db, user, 'mini'), user, session }, !!session);
      }
      if (!pathname.startsWith('/api/')) throw new Fault(404, '找不到该页面。');
      const { token, channel } = credentials;
      const user = readSession(db, token, channel);
      if (!user) throw new Fault(401, '请先登录喂喝奶茶吗。');
      const expectedMember = req.headers['x-mica-member'];
      if (expectedMember !== undefined && expectedMember !== user.id) {
        throw new Fault(409, '登录账号已切换，请确认当前账号后重试。', { code: 'MEMBER_CHANGED' });
      }
      if (pathname === '/api/logout' && method === 'POST') {
        endSession(db, token);
        if (channel === 'web') res.setHeader('Set-Cookie', cookie('', 0));
        return reply(204);
      }
      if (pathname === '/api/session' && method === 'GET') {
        return reply(200, sessionFor(user, searchParams.get('include') === 'month'));
      }
      if (pathname === '/api/month' && method === 'GET') {
        const preferences = getPreferences(db, user.id);
        const month = calendarFor(user.id, preferences, searchParams.get('month') ?? today().slice(0, 7), searchParams.get('person') ?? 'all');
        if (searchParams.get('known') === month.viewVersion) {
          return reply(200, { unchanged: true, viewVersion: month.viewVersion });
        }
        return reply(200, { ...month, preferences });
      }
      if (pathname === '/api/catalog' && method === 'GET') {
        const person = searchParams.get('person') ?? user.id;
        if (!listMembers(db).some((member) => member.id === person)) throw new Fault(422, '请选择有效的饮用者。');
        const view = searchParams.get('view');
        const compact = view === 'mobile' || view === 'compact';
        const catalog = getCatalog(db, person, user.id, compact, { counts: view !== 'mobile' });
        if (compact) {
          catalog.publicVersion = mobileCatalogVersion;
          if (searchParams.get('known') === mobileCatalogVersion) {
            delete catalog.brands;
            delete catalog.products;
          }
        }
        return reply(200, catalog);
      }
      if (pathname === '/api/wellness' && method === 'GET') return reply(200, getWellness(db, user.id));
      if (pathname === '/api/annual' && method === 'GET') {
        return reply(200, getAnnual(db, searchParams.get('year'), searchParams.get('person') ?? 'all', getPreferences(db, user.id).weekStart));
      }
      if (pathname === '/api/vessels' && method === 'GET') return reply(200, { vessels: listVessels(db, user.id) });
      if (pathname === '/api/vessels' && method === 'POST') return reply(201, { vessel: saveVessel(db, user.id, await bodyOf(req)) });
      const vesselPath = /^\/api\/vessels\/([a-f0-9-]{36})$/.exec(pathname);
      if (vesselPath && method === 'PUT') return reply(200, { vessel: saveVessel(db, user.id, await bodyOf(req), vesselPath[1]) });
      if (vesselPath && method === 'DELETE') {
        deleteVessel(db, user.id, vesselPath[1]);
        return reply(204);
      }
      if (pathname === '/api/directory' && method === 'GET') {
        const query = searchParams.get('q') ?? '', category = searchParams.get('category') ?? '';
        const brand = searchParams.get('brand');
        if (query.length > 80 || category.length > 24 || brand?.length > 40) throw new Fault(422, '搜索条件太长。');
        return reply(200, searchSharedCatalog(await readSharedCatalog(catalogFile), query, category,
          searchParams.get('compact') === '1', searchParams.get('scope') === 'online', {
            brand, summaries: searchParams.get('view') === 'brands'
          }));
      }
      if (pathname === '/api/directory/import' && method === 'POST') {
        const { id } = await bodyOf(req);
        const found = (await readSharedCatalog(catalogFile)).entries.find((entry) => entry.id === id);
        if (!found) throw new Fault(404, '该饮品已从在线资料库移除。');
        const result = importTemplate(db, user.id, found);
        return reply(result.existing ? 200 : 201, result);
      }
      if (pathname === '/api/directory/suggest' && method === 'POST') {
        const body = await bodyOf(req);
        const { brand = '', drinkName = '' } = body;
        if (typeof brand !== 'string' || brand.length > 40 || typeof drinkName !== 'string' || !drinkName.trim() ||
            drinkName.length > 60) throw new Fault(422, '请先填写饮品名称。');
        const catalog = await readSharedCatalog(catalogFile);
        const normalize = (value) => value.trim().normalize('NFKC').toLowerCase();
        const found = catalog.entries.find((entry) => normalize(entry.brand) === normalize(brand) &&
          normalize(entry.drinkName) === normalize(drinkName));
        if (found) return reply(200, { suggestion: { category: found.category, variants: found.variants ?? [],
          source: found.source, estimated: false } });
        if (suggest) return reply(200, { suggestion: await suggest({ brand, drinkName }) });
        return reply(200, { suggestion: null });
      }
      if (pathname === '/api/reminders' && method === 'GET') {
        return reply(200, { templateId: channel === 'mini' ? reminder?.templateId ?? '' : '',
          reminderAt: getPreferences(db, user.id).reminderAt, reminders: listReminders(db, user.id) });
      }
      if (pathname === '/api/reminders' && method === 'POST') {
        if (channel !== 'mini' || !reminder) throw new Fault(422, '当前环境未配置微信订阅提醒。');
        const { date, expectedClock } = await bodyOf(req);
        return reply(201, { reminder: queueReminder(db, user.id, date, new Date(), expectedClock) });
      }
      const reminderPath = /^\/api\/reminders\/([a-f0-9-]{36})$/.exec(pathname);
      if (reminderPath && method === 'DELETE') {
        cancelReminder(db, user.id, reminderPath[1]);
        return reply(204);
      }
      if (pathname === '/api/reminders/calendar.ics' && method === 'GET') {
        const calendar = getCalendarReminder(db, user.id, searchParams.get('date') ?? today());
        res.writeHead(200, { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="mica-water.ics"' });
        return res.end(calendar);
      }
      if (pathname === '/api/preferences' && method === 'PUT') return reply(200, savePreferences(db, user.id, await bodyOf(req, 32_768)));
      if (pathname === '/api/appearance' && method === 'PUT') {
        return reply(200, savePreferences(db, user.id, { appearancePatch: await bodyOf(req, 335_000) }));
      }
      if (pathname === '/api/appearance/background' && method === 'GET') {
        const { mime, image } = getThemeBackground(db, user.id, searchParams.get('mode'));
        res.writeHead(200, { 'Content-Type': mime, 'Content-Length': image.byteLength });
        return res.end(image);
      }
      if (pathname === '/api/water' && method === 'GET') return reply(200, getWater(db, user.id, searchParams.get('date') ?? today()));
      if (pathname === '/api/water' && method === 'POST') return reply(200, saveWater(db, user.id, await bodyOf(req)));
      const waterRoute = /^\/api\/water\/([ab]:[\w-]{16,90})$/.exec(pathname);
      if (waterRoute && method === 'DELETE') {
        removeWater(db, user.id, waterRoute[1]);
        return reply(204);
      }
      if (pathname === '/api/history' && method === 'GET') {
        const history = getHistory(db, searchParams.get('start'), searchParams.get('end'),
          searchParams.get('person') ?? 'all', searchParams.get('q') ?? '', {
            total: searchParams.get('total') === '1', cursor: searchParams.get('cursor'), paged: searchParams.get('page') === '1', missing: searchParams.get('missing')
          });
        if (history.reset && searchParams.get('reset') !== '1') {
          throw new Fault(409, '记录已更新，请刷新列表后继续。', { code: 'HISTORY_CHANGED' });
        }
        return reply(200, history);
      }
      if (pathname === '/api/stats' && method === 'GET') {
        return reply(200, getStats(db, searchParams.get('start'), searchParams.get('end'), searchParams.get('person') ?? 'all', searchParams.get('include') === 'members'));
      }
      const drinkPicture = /^\/api\/drink-pictures\/([0-9a-f-]{36})$/.exec(pathname);
      if (drinkPicture && method === 'GET') {
        const { mime, image } = getDrinkPicture(db, drinkPicture[1], user.id);
        res.writeHead(200, { 'Content-Type': mime, 'Content-Length': image.byteLength });
        return res.end(image);
      }
      if (pathname === '/api/templates' && method === 'GET') return reply(200, { templates: listTemplates(db, user.id) });
      if (pathname === '/api/templates' && method === 'POST') return reply(201, { template: saveTemplate(db, user.id, await bodyOf(req, 170_000)) });
      if (pathname === '/api/brands' && method === 'POST') return reply(201, { brand: saveBrand(db, user.id, await bodyOf(req)) });
      const ownBrand = /^\/api\/brands\/([0-9a-f-]{36})$/.exec(pathname);
      if (ownBrand && method === 'PUT') return reply(200, { brand: saveBrand(db, user.id, await bodyOf(req), ownBrand[1]) });
      if (ownBrand && method === 'DELETE') {
        deleteBrand(db, user.id, ownBrand[1]);
        return reply(204);
      }
      const templateRoute = /^\/api\/templates\/([0-9a-f-]{36})$/.exec(pathname);
      if (templateRoute && method === 'PUT') {
        return reply(200, { template: saveTemplate(db, user.id, await bodyOf(req, 170_000), templateRoute[1]) });
      }
      if (templateRoute && method === 'DELETE') {
        deleteTemplate(db, user.id, templateRoute[1]);
        return reply(204);
      }
      if (pathname === '/api/records' && method === 'POST') {
        const result = createRecord(db, user, await bodyOf(req, 1_410_000));
        return reply(result.existing ? 200 : 201, { record: result.record, collected: result.collected });
      }
      const stickerRoute = /^\/api\/records\/([0-9a-f-]{36})\/sticker$/.exec(pathname);
      if (stickerRoute && method === 'GET') {
        const sticker = getSticker(db, stickerRoute[1]);
        if (searchParams.get('image') === '1') {
          res.writeHead(200, { 'Content-Type': 'image/png' });
          return res.end(Buffer.from(sticker.data, 'base64'));
        }
        return reply(200, sticker);
      }
      if (stickerRoute && ['PUT', 'DELETE'].includes(method)) {
        setSticker(db, stickerRoute[1], await bodyOf(req, method === 'PUT' ? 240_040 : 8192), method === 'DELETE');
        return reply(204);
      }
      const photoRoute = /^\/api\/records\/([0-9a-f-]{36})\/photo$/.exec(pathname);
      if (photoRoute && method === 'GET') {
        const photo = getPhoto(db, photoRoute[1]);
        if (searchParams.get('image') === '1') {
          res.writeHead(200, { 'Content-Type': photo.mime });
          return res.end(Buffer.from(photo.data, 'base64'));
        }
        return reply(200, photo);
      }
      if (photoRoute && method === 'PUT') {
        savePhoto(db, photoRoute[1], await bodyOf(req, 1_410_000));
        return reply(204);
      }
      if (photoRoute && method === 'DELETE') {
        deletePhoto(db, photoRoute[1], (await bodyOf(req)).version);
        return reply(204);
      }
      const recordRoute = /^\/api\/records\/([0-9a-f-]{36})$/.exec(pathname);
      if (recordRoute && method === 'GET') return reply(200, { record: getRecord(db, recordRoute[1]) });
      if (recordRoute && method === 'PUT') {
        return reply(200, { record: changeRecord(db, recordRoute[1], await bodyOf(req, 1_410_000)) });
      }
      if (recordRoute && method === 'DELETE') {
        deleteRecord(db, recordRoute[1], (await bodyOf(req)).version);
        return reply(204);
      }
      throw new Fault(404, '找不到该操作。');
    } catch (error) {
      if (res.destroyed || res.headersSent) return;
      const language = chooseLanguage('auto', req.headers['accept-language']?.split(',')[0]);
      if (error instanceof Fault) return reply(error.status, { message: errorText(error.message, language), ...error.details });
      console.error('Mica server error:', error.code ?? error.name);
      return reply(500, { message: errorText('喂喝奶茶吗暂时无法处理这次请求，请稍后重试。', language) });
    }
  });
}
