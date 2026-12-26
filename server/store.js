import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash, randomBytes, randomInt, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { brands, brandDisplay, brandInitial, builtInProducts } from './catalog.js';

const { tasteFields, tagGroups, tagGroupOrder, iconNames, stickerSizes, matchesNutritionRecipe, nutritionFields, recipeFields, lunarLabel } = createRequire(import.meta.url)('../miniprogram/lib/mica-kit');
const { modes, validThemeValue } = createRequire(import.meta.url)('../miniprogram/lib/appearance');
const productNutrition = new Map(builtInProducts.flatMap(({ brand, drinkName, nutrition = [] }) =>
  nutrition.map((reference) => [reference.id, { brand, drinkName, reference }])));

export const slots = ['a', 'b'];
export const dayMillis = 86_400_000;
export const sessionSeconds = 30 * 86_400;
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' });
export const today = (date = new Date()) => localDate.format(date);
export const monthPattern = /^(20\d{2}|2100)-(0[1-9]|1[0-2])$/;
const digest = (value) => createHash('sha256').update(value).digest('hex');
const key = (value) => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const dummy = '00000000000000000000000000000000:' + '0'.repeat(128);

export class Fault extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function openStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  // Use the same Unicode and whitespace rules as saved names, including for notes and places.
  db.function('history_key', { deterministic: true, directOnly: true }, key);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY CHECK (id IN ('a','b')),
      username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password TEXT NOT NULL,
      openid TEXT UNIQUE
    ) STRICT;
    CREATE TABLE IF NOT EXISTS wechat_binding (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      member_id TEXT NOT NULL REFERENCES members(id),
      salt TEXT NOT NULL, code_hash BLOB NOT NULL,
      expires_at INTEGER NOT NULL, attempts_left INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES members(id),
      channel TEXT NOT NULL CHECK (channel IN ('web','mini')), expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS personal_drinks (
      drinker TEXT NOT NULL REFERENCES members(id), brand_key TEXT NOT NULL, name_key TEXT NOT NULL,
      brand TEXT NOT NULL, drink_name TEXT NOT NULL,
      PRIMARY KEY (drinker, brand_key, name_key)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY, drinker TEXT NOT NULL REFERENCES members(id),
      recorder TEXT NOT NULL REFERENCES members(id), drink_date TEXT NOT NULL,
      drink_name TEXT NOT NULL, brand TEXT NOT NULL, brand_key TEXT NOT NULL,
      name_key TEXT NOT NULL, cup TEXT NOT NULL, amount_cents INTEGER, notes TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, deleted_at INTEGER,
      request_id TEXT NOT NULL, request_fingerprint TEXT, UNIQUE (recorder, request_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id),
      brand TEXT NOT NULL, drink_name TEXT NOT NULL, brand_key TEXT NOT NULL,
      name_key TEXT NOT NULL, variants TEXT NOT NULL, category TEXT NOT NULL,
      UNIQUE(owner,brand_key,name_key)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS drink_pictures (
      id TEXT PRIMARY KEY, mime TEXT NOT NULL, image BLOB NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS saved_brands (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id),
      name TEXT NOT NULL, brand_key TEXT NOT NULL, UNIQUE(owner,brand_key)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS water (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id),
      date TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>0),
      created_at INTEGER NOT NULL, deleted_at INTEGER
    ) STRICT;
    CREATE TABLE IF NOT EXISTS photos (
      record_id TEXT PRIMARY KEY REFERENCES records(id), mime TEXT NOT NULL, image BLOB NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS stickers (
      record_id TEXT PRIMARY KEY REFERENCES photos(record_id) ON DELETE CASCADE, image BLOB NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS vessels (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id), name TEXT NOT NULL,
      unit TEXT NOT NULL, notes TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS reminder_jobs (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id), date TEXT NOT NULL,
      clock TEXT NOT NULL, due INTEGER NOT NULL, status TEXT NOT NULL,
      result TEXT NOT NULL DEFAULT '', UNIQUE (owner, date)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS water_days ON water(owner,date);
    CREATE TABLE IF NOT EXISTS preferences (
      owner TEXT PRIMARY KEY REFERENCES members(id), theme TEXT NOT NULL,
      week_start INTEGER NOT NULL, water_goal INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS theme_backgrounds (
      owner TEXT NOT NULL REFERENCES members(id), mode TEXT NOT NULL CHECK (mode IN ('paper','night')),
      version TEXT NOT NULL, mime TEXT NOT NULL, image BLOB NOT NULL, PRIMARY KEY(owner,mode)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS calendar_records ON records(drink_date, drinker) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS history_records ON records(drink_date, created_at) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS recent_records ON records(drinker, created_at) WHERE deleted_at IS NULL;
    CREATE TABLE IF NOT EXISTS history_revision (
      id INTEGER PRIMARY KEY CHECK (id=1), revision INTEGER NOT NULL
    ) STRICT;
    INSERT OR IGNORE INTO history_revision VALUES (1,0);
    CREATE TRIGGER IF NOT EXISTS history_insert AFTER INSERT ON records
      BEGIN UPDATE history_revision SET revision=revision+1; END;
    CREATE TRIGGER IF NOT EXISTS history_update AFTER UPDATE ON records
      BEGIN UPDATE history_revision SET revision=revision+1; END;
    CREATE TRIGGER IF NOT EXISTS history_delete AFTER DELETE ON records
      BEGIN UPDATE history_revision SET revision=revision+1; END;
  `);
  transaction(db, () => {
    const columns = new Set(db.prepare('PRAGMA table_info(records)').all().map(({ name }) => name));
    if (!columns.has('request_fingerprint')) db.exec('ALTER TABLE records ADD COLUMN request_fingerprint TEXT');
    if (!columns.has('details')) db.exec("ALTER TABLE records ADD COLUMN details TEXT NOT NULL DEFAULT '{}'");
    if (!db.prepare('PRAGMA table_info(preferences)').all().some(({ name }) => name === 'options')) {
      db.exec("ALTER TABLE preferences ADD COLUMN options TEXT NOT NULL DEFAULT '{}'");
    }
    const templates = new Set(db.prepare('PRAGMA table_info(templates)').all().map(({ name }) => name));
    if (!templates.has('appearance')) db.exec("ALTER TABLE templates ADD COLUMN appearance TEXT NOT NULL DEFAULT ''");
    if (!templates.has('picture_id')) db.exec("ALTER TABLE templates ADD COLUMN picture_id TEXT REFERENCES drink_pictures(id)");
    if (!templates.has('favorite')) db.exec('ALTER TABLE templates ADD COLUMN favorite INTEGER');
    if (!db.prepare('PRAGMA table_info(water)').all().some(({ name }) => name === 'deleted_at')) {
      db.exec('ALTER TABLE water ADD COLUMN deleted_at INTEGER');
    }
  });
  return db;
}

function transaction(db, run) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = run();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function setMember(db, id, { username, name, password, openid }) {
  if (!slots.includes(id)) throw new Error('账号槽位必须为 a 或 b。');
  let hashedPassword;
  if (password !== undefined) {
    if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
      throw new Error('密码长度须为 12 至 128 字符。');
    }
    const salt = randomBytes(16).toString('hex');
    hashedPassword = salt + ':' + scryptSync(password, salt, 64).toString('hex');
  }
  if (openid !== undefined && (typeof openid !== 'string' || !/^[\w-]{10,128}$/.test(openid))) {
    throw new Error('微信身份标识无效。');
  }
  transaction(db, () => {
    const previous = db.prepare('SELECT * FROM members WHERE id = ?').get(id);
    const usernameValue = username?.trim().toLowerCase() ?? previous?.username;
    const nameValue = name?.trim() ?? previous?.name;
    if (!usernameValue || !/^[a-z0-9_.@+-]{2,64}$/.test(usernameValue) || !nameValue || nameValue.length > 16) {
      throw new Error('请设置有效登录名及 1 至 16 字的显示昵称。');
    }
    const passwordValue = hashedPassword ?? previous?.password;
    if (!passwordValue) throw new Error('首次设置账号时需要密码。');
    db.prepare(`
      INSERT INTO members (id,username,name,password,openid) VALUES (?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET username=excluded.username,name=excluded.name,
      password=excluded.password,openid=excluded.openid
    `).run(id, usernameValue, nameValue, passwordValue, openid ?? previous?.openid ?? null);
    if (previous && (password !== undefined || openid !== undefined || usernameValue !== previous.username)) {
      db.prepare('DELETE FROM sessions WHERE member_id = ?').run(id);
    }
  });
}

export function publicMember(row) {
  return { id: row.id, name: row.name };
}

export function listMembers(db) {
  return db.prepare('SELECT id,name FROM members ORDER BY id').all().map(publicMember);
}

export function passwordLogin(db, username, password) {
  if (typeof username !== 'string' || username.length > 64 || typeof password !== 'string' || password.length > 128) {
    return null;
  }
  const member = db.prepare('SELECT * FROM members WHERE username = ?').get(username.trim().toLowerCase());
  const [salt, hash] = (member?.password ?? dummy).split(':');
  const valid = timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
  return valid && member ? publicMember(member) : null;
}

export function miniLogin(db, openid) {
  const member = db.prepare('SELECT id,name FROM members WHERE openid = ?').get(openid);
  return member ? publicMember(member) : null;
}

const bindingLifetime = 15 * 60_000;
const bindingAttempts = 5;

function activeBinding(db, now) {
  return db.prepare(`
    SELECT b.* FROM wechat_binding b JOIN members m ON m.id = b.member_id
    WHERE b.id = 1 AND b.expires_at > ? AND m.openid IS NULL
  `).get(now);
}

export function issueWechatBinding(db, id, now = Date.now()) {
  return transaction(db, () => {
    const member = db.prepare('SELECT id,name,openid FROM members WHERE id = ?').get(id);
    if (!member || member.openid) throw new Error('只能给尚未绑定的固定成员开通绑定码。');
    if (db.prepare('SELECT count(*) AS count FROM members').get().count !== slots.length) {
      throw new Error('请先配置两个固定成员。');
    }
    if (activeBinding(db, now)) throw new Error('当前已有绑定码，请先完成绑定或关闭旧码。');
    const pin = String(randomInt(1000, 10_000));
    const salt = randomBytes(16).toString('hex');
    const expiresAt = now + bindingLifetime;
    db.exec('DELETE FROM wechat_binding');
    db.prepare('INSERT INTO wechat_binding VALUES (1, ?, ?, ?, ?, ?)').run(
      id, salt, scryptSync(pin, salt, 32), expiresAt, bindingAttempts
    );
    return { pin, expiresAt, name: member.name };
  });
}

export function closeWechatBinding(db) {
  db.exec('DELETE FROM wechat_binding');
}

export function claimWechatBinding(db, openid, pin, now = Date.now()) {
  if (typeof openid !== 'string' || !/^[\w-]{10,128}$/.test(openid)) return { state: 'closed' };
  return transaction(db, () => {
    const linked = miniLogin(db, openid);
    if (linked) return { member: linked };
    const binding = activeBinding(db, now);
    if (!binding) {
      closeWechatBinding(db);
      return { state: 'closed' };
    }
    if (pin === undefined) return { state: 'required' };
    if (typeof pin !== 'string' || !/^\d{4}$/.test(pin)) return { state: 'invalid' };
    if (!timingSafeEqual(scryptSync(pin, binding.salt, 32), binding.code_hash)) {
      if (binding.attempts_left === 1) {
        closeWechatBinding(db);
        return { state: 'exhausted' };
      }
      db.prepare('UPDATE wechat_binding SET attempts_left = attempts_left - 1 WHERE id = 1').run();
      return { state: 'invalid' };
    }
    db.prepare('UPDATE members SET openid = ? WHERE id = ?').run(openid, binding.member_id);
    closeWechatBinding(db);
    return { member: miniLogin(db, openid) };
  });
}

export function startSession(db, member, channel) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?,?,?,?)').run(digest(token), member.id, channel, Date.now() + sessionSeconds * 1000);
  return token;
}

export function readSession(db, token, channel) {
  if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return null;
  const row = db.prepare(`
    SELECT m.id,m.name FROM sessions s JOIN members m ON m.id=s.member_id
    WHERE s.token_hash=? AND s.channel=? AND s.expires_at>?
  `).get(digest(token), channel, Date.now());
  return row ? publicMember(row) : null;
}

export function endSession(db, token) {
  db.prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(token));
}

function validateDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !monthPattern.test(value.slice(0, 7))) {
    throw new Fault(422, '请选择有效的饮用日期。');
  }
  const parsed = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(+parsed) || !parsed.toISOString().startsWith(value + 'T')) {
    throw new Fault(422, '请选择有效的饮用日期。');
  }
  return value;
}

function field(body, name, max, label, required = false) {
  const raw = body[name] ?? '';
  if (typeof raw !== 'string' || raw.length > max || (required && !raw.trim())) {
    throw new Fault(422, `请填写有效的${label}，最多 ${max} 个字符。`);
  }
  return raw.trim();
}

function validateAmount(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{1,6}(\.\d{1,2})?$/.test(value.trim())) {
    throw new Fault(422, '金额请输入非负数字，最多两位小数。');
  }
  const [whole, fraction = ''] = value.trim().split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

function optionalNumber(value, limit, label, integer = false) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d{1,6}(\.\d{1,2})?$/.test(value))) {
    throw new Fault(422, '请填写有效的' + label + '。');
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > limit || (integer && !Number.isInteger(number))) {
    throw new Fault(422, '请填写有效的' + label + '。');
  }
  return number;
}

function measures(body) {
  return {
    volume: optionalNumber(body.volume, 5000, '容量', true),
    sugar: optionalNumber(body.sugar, 1000, '糖量'),
    energy: optionalNumber(body.energy, 3000, '热量'),
    caffeine: optionalNumber(body.caffeine, 1000, '咖啡因量')
  };
}

export const currencies = ['CNY', 'HKD', 'TWD', 'JPY', 'USD', 'EUR', 'GBP', 'SGD', 'MYR', 'KRW', 'AUD', 'CAD', 'THB'];
export const drinkIcons = Object.keys(iconNames);

function appearanceOf(value) {
  if (value === undefined || value === null || value === '') return '';
  if (!drinkIcons.includes(value)) throw new Fault(422, '请选择有效的饮品图标。');
  return value;
}

function recordDetails(body) {
  const time = field(body, 'time', 5, '饮用时间');
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Fault(422, '请选择有效的饮用时间。');
  const rating = optionalNumber(body.rating, 5, '评分', true);
  const currency = field(body, 'currency', 3, '币种');
  if (currency && !currencies.includes(currency)) throw new Fault(422, '请选择有效的币种。');
  const icon = appearanceOf(body.icon);
  const details = {
    currency: currency === 'CNY' ? '' : currency, icon, time, rating: rating === 0 ? null : rating, category: field(body, 'category', 24, '类型'),
    sweetness: field(body, 'sweetness', 32, '甜度'), temperature: field(body, 'temperature', 32, '温度'),
    toppings: field(body, 'toppings', 100, '小料'), place: field(body, 'place', 80, '地点'),
    ...measures(body)
  };
  return Object.fromEntries(Object.entries(details).filter(([, value]) => value !== '' && value !== null));
}

function validateRecord(db, body) {
  if (!slots.includes(body.drinkerId) || !db.prepare('SELECT 1 FROM members WHERE id=?').get(body.drinkerId)) {
    throw new Fault(422, '请选择已绑定的饮用者。');
  }
  const brand = field(body, 'brand', 40, '品牌');
  const drinkName = field(body, 'drinkName', 60, '饮品名称', true);
  const cup = field(body, 'cup', 24, '杯型');
  const details = recordDetails(body);
  if (typeof body.pictureId === 'string' && /^[0-9a-f-]{36}$/.test(body.pictureId) &&
      db.prepare(`SELECT id FROM drink_pictures WHERE id=? AND
        (EXISTS(SELECT 1 FROM templates WHERE picture_id=? AND owner=? AND brand_key=? AND name_key=?) OR
         EXISTS(SELECT 1 FROM records WHERE json_extract(details,'$.pictureId')=? AND brand_key=? AND name_key=?))`)
        .get(body.pictureId, body.pictureId, body.drinkerId, key(brand), key(drinkName), body.pictureId, key(brand), key(drinkName))) {
    details.pictureId = body.pictureId;
  }
  const product = productNutrition.get(body.nutritionReference);
  if (product && key(product.brand) === key(brand) && key(product.drinkName) === key(drinkName) &&
      matchesNutritionRecipe({ ...details, cup }, product.reference) &&
      nutritionFields.every((field) => product.reference[field] === undefined || product.reference[field] === details[field])) {
    details.nutritionReference = product.reference.id;
  }
  return {
    drinker: body.drinkerId, date: validateDate(body.date), drinkName, brand,
    brandKey: key(brand), nameKey: key(drinkName),
    cup, amount: validateAmount(body.amount),
    notes: field(body, 'notes', 300, '备注'), details
  };
}

function recordOf(row, details = JSON.parse(row.details ?? '{}')) {
  return {
    id: row.id, drinkerId: row.drinker, recorderId: row.recorder,
    date: row.drink_date, drinkName: row.drink_name, brand: row.brand, cup: row.cup,
    amountCents: row.amount_cents, notes: row.notes, version: row.version,
    ...details, mark: brandDisplay(row.brand), hasPhoto: Boolean(row.has_photo), hasSticker: Boolean(row.has_sticker)
  };
}

const brandNames = new Map(brands.map(({ name }) => [key(name), name]));
const drinkKey = (brandKey, nameKey) => JSON.stringify([brandKey, nameKey]);
const stockNames = new Map(builtInProducts.map(({ brand, drinkName }) => [drinkKey(key(brand), key(drinkName)), drinkName]));

function collectDrink(db, value) {
  db.prepare('INSERT INTO personal_drinks VALUES (?,?,?,?,?) ON CONFLICT(drinker,brand_key,name_key) DO NOTHING')
    .run(value.drinker, value.brandKey, value.nameKey, value.brand, value.drinkName);
  if (value.brand && !brandNames.has(value.brandKey)) {
    db.prepare('INSERT OR IGNORE INTO saved_brands VALUES (?,?,?,?)').run(randomUUID(), value.drinker, value.brand, value.brandKey);
  }
  const stock = stockNames.has(drinkKey(value.brandKey, value.nameKey));
  const collected = !stock && !db.prepare('SELECT 1 FROM templates WHERE owner=? AND brand_key=? AND name_key=?')
    .get(value.drinker, value.brandKey, value.nameKey);
  if (collected) writeTemplate(db, value.drinker, {
    brand: value.brand, drinkName: value.drinkName, category: value.details.category, icon: value.details.icon,
    variants: value.cup ? [{ ...value.details, cup: value.cup }] : []
  });
  return collected;
}

function recordFingerprint({ drinker, date, drinkName, brand, cup, amount, notes, details = {}, photo }) {
  const snapshot = [drinker, date, drinkName, brand, cup, amount, notes];
  if (Object.keys(details).length) snapshot.push(details);
  if (photo) snapshot.push(photo.mime, digest(photo.image));
  return digest(JSON.stringify(snapshot));
}

export function createRecord(db, user, body) {
  if (typeof body.requestId !== 'string' || !/^[a-zA-Z0-9_-]{16,90}$/.test(body.requestId)) {
    throw new Fault(422, '缺少保存标识，请重新打开记录表单。');
  }
  return transaction(db, () => {
    const existing = db.prepare(`SELECT r.*, EXISTS(SELECT 1 FROM photos p WHERE p.record_id=r.id) AS has_photo,
      EXISTS(SELECT 1 FROM stickers s WHERE s.record_id=r.id) AS has_sticker
      FROM records r WHERE recorder=? AND request_id=?`).get(user.id, body.requestId);
    if (existing?.deleted_at != null) throw new Fault(409, '这条记录已被删除。', { record: null });
    const value = validateRecord(db, body);
    const photo = body.photo ? photoBytes(body.photo) : null;
    const fingerprint = recordFingerprint({ ...value, photo });
    if (existing) {
      const previous = existing.request_fingerprint ?? recordFingerprint({
        drinker: existing.drinker, date: existing.drink_date, drinkName: existing.drink_name,
        brand: existing.brand, cup: existing.cup, amount: existing.amount_cents, notes: existing.notes
      });
      if (previous !== fingerprint) {
        throw new Fault(409, '上一次提交已保存。可以载入已保存记录，也可以保留当前草稿。', { record: recordOf(existing) });
      }
      return { record: recordOf(existing), existing: true };
    }
    const row = db.prepare(`
      INSERT INTO records (
        id,drinker,recorder,drink_date,drink_name,brand,brand_key,name_key,cup,amount_cents,notes,created_at,request_id,request_fingerprint,details
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *
    `).get(randomUUID(), value.drinker, user.id, value.date, value.drinkName, value.brand,
      value.brandKey, value.nameKey, value.cup, value.amount, value.notes, Date.now(), body.requestId, fingerprint, JSON.stringify(value.details));
    const collected = collectDrink(db, value);
    if (photo) writePhotoBytes(db, row.id, photo);
    return { record: recordOf({ ...row, has_photo: Boolean(photo) }), existing: false, ...(collected ? { collected: true } : {}) };
  });
}

function recordRow(db, id) {
  return db.prepare(`SELECT r.*, EXISTS(SELECT 1 FROM photos p WHERE p.record_id=r.id) AS has_photo,
    EXISTS(SELECT 1 FROM stickers s WHERE s.record_id=r.id) AS has_sticker FROM records r WHERE id=?`).get(id);
}

export function getRecord(db, id) {
  const row = recordRow(db, id);
  if (!row || row.deleted_at) throw new Fault(404, '这杯饮品已找不到。');
  return recordOf(row);
}

function currentRecord(db, id, version) {
  if (!Number.isSafeInteger(version) || version < 1) throw new Fault(422, '缺少记录版本。');
  const row = recordRow(db, id);
  if (!row) throw new Fault(404, '没找到这杯饮品。');
  if (row.deleted_at) throw new Fault(409, '这杯饮品已被删除。', { record: null });
  if (row.version !== version) throw new Fault(409, '对方修改了这杯饮品，请先查看最新内容。', { record: recordOf(row) });
  return row;
}

export function changeRecord(db, id, body) {
  return transaction(db, () => {
    const previous = currentRecord(db, id, body.version);
    const oldDetails = JSON.parse(previous.details);
    const reference = productNutrition.get(oldDetails.nutritionReference)?.reference;
    const merged = { ...oldDetails, ...body };
    if (!Object.hasOwn(body, 'pictureId') &&
      (body.brand !== previous.brand || body.drinkName !== previous.drink_name)) delete merged.pictureId;
    const oldRecipe = { ...oldDetails, cup: previous.cup, brand: previous.brand, drinkName: previous.drink_name };
    if (reference && !Object.hasOwn(body, 'nutritionReference') && recipeFields.some((field) =>
      String(oldRecipe[field] ?? '') !== String(merged[field] ?? ''))) {
      delete merged.nutritionReference;
      for (const field of nutritionFields) {
        if (!Object.hasOwn(body, field) && reference[field] === oldDetails[field]) delete merged[field];
      }
    }
    const value = validateRecord(db, merged);
    const photo = body.photo ? photoBytes(body.photo) : null;
    const row = db.prepare(`
      UPDATE records SET drinker=?,drink_date=?,drink_name=?,brand=?,brand_key=?,name_key=?,cup=?,
        amount_cents=?,notes=?,details=?,version=version+1 WHERE id=? RETURNING *
    `).get(value.drinker, value.date, value.drinkName, value.brand, value.brandKey,
      value.nameKey, value.cup, value.amount, value.notes, JSON.stringify(value.details), id);
    if (previous.drinker !== value.drinker || previous.brand_key !== value.brandKey || previous.name_key !== value.nameKey) {
      collectDrink(db, value);
    }
    if (photo) writePhotoBytes(db, id, photo);
    if (oldDetails.pictureId && oldDetails.pictureId !== value.details.pictureId) removeUnusedPicture(db, oldDetails.pictureId);
    return recordOf({ ...row, has_photo: Boolean(photo) || previous.has_photo, has_sticker: !photo && previous.has_sticker });
  });
}

export function deleteRecord(db, id, version) {
  return transaction(db, () => {
    currentRecord(db, id, version);
    db.prepare('UPDATE records SET deleted_at=?,version=version+1 WHERE id=?').run(Date.now(), id);
  });
}

export function restoreRecord(db, id) {
  return transaction(db, () => {
    const result = db.prepare(`
      UPDATE records SET deleted_at=NULL,version=version+1 WHERE id=? AND deleted_at>=?
    `).run(id, Date.now() - 30 * dayMillis);
    if (!result.changes) throw new Error('找不到仍在 30 天恢复期内的已删记录。');
    return getRecord(db, id);
  });
}

const builtInCatalogBrands = brands.map((brand) => ({
  ...brand, mark: brandDisplay(brand.name), initial: brandInitial(brand.name)
}));
const compactBrands = builtInCatalogBrands.map(({ drinks, ...summary }) => summary);

// Only the bundled menu and marks are shared across member views.
export const mobileCatalogVersion = createHash('sha256')
  .update(JSON.stringify([builtInCatalogBrands, builtInProducts])).digest('hex').slice(0, 20);

export function getCatalog(db, drinker, viewer = drinker, compact = false, { counts: includeCounts = !compact } = {}) {
  const personal = db.prepare(`
    SELECT brand, drink_name AS drinkName FROM personal_drinks WHERE drinker=? ORDER BY brand,drink_name
  `).all(drinker);
  const counts = !includeCounts ? null : new Map(db.prepare(`
    SELECT brand_key, COUNT(*) AS cups FROM records
    WHERE drinker=? AND deleted_at IS NULL GROUP BY brand_key
  `).all(drinker).map((row) => [row.brand_key, row.cups]));
  const recent = [];
  const seen = new Set();
  for (const row of db.prepare(`
    SELECT brand,drink_name AS drinkName,cup,brand_key,name_key FROM records
    WHERE drinker=? AND deleted_at IS NULL ORDER BY created_at DESC,rowid DESC
  `).iterate(drinker)) {
    const id = drinkKey(row.brand_key, row.name_key);
    if (seen.has(id)) continue;
    seen.add(id);
    recent.push({ brand: row.brand, drinkName: row.drinkName, cup: row.cup });
    if (recent.length === 8) break;
  }
  const templates = listTemplates(db, drinker);
  if (viewer !== drinker && templates.some((template) => template.pictureId)) {
    const shared = new Set(db.prepare(`SELECT DISTINCT json_extract(details,'$.pictureId') AS pictureId
      FROM records WHERE deleted_at IS NULL AND json_extract(details,'$.pictureId') IS NOT NULL`).all().map((row) => row.pictureId));
    for (const template of templates) {
      if (template.pictureId && !shared.has(template.pictureId)) delete template.pictureId;
    }
  }
  const ownBrands = new Map();
  function addBrand(name, id) {
    const normalized = key(name);
    if (!brandNames.has(normalized) && !ownBrands.has(normalized)) {
      ownBrands.set(normalized, { ...(id && { id }), name, mark: brandDisplay(name), initial: brandInitial(name) });
    }
  }
  const displayName = normalized => brandNames.get(normalized) ?? ownBrands.get(normalized)?.name;
  for (const { id, name } of db.prepare('SELECT id,name FROM saved_brands WHERE owner=?').all(drinker)) addBrand(name, id);
  // Resolve spelling from the active shelf. Older records keep the user's original text.
  const templateNames = new Map();
  for (const entry of [...templates, ...personal]) {
    const brandKey = key(entry.brand);
    const id = drinkKey(brandKey, key(entry.drinkName));
    addBrand(entry.brand);
    entry.brand = displayName(brandKey);
    entry.drinkName = stockNames.get(id) ?? templateNames.get(id) ?? entry.drinkName;
    if (entry.id) {
      templateNames.set(id, entry.drinkName);
      if (entry.mark.title !== entry.brand) entry.mark = brandDisplay(entry.brand);
    }
  }
  for (const item of recent) {
    const brandKey = key(item.brand);
    const id = drinkKey(brandKey, key(item.drinkName));
    item.brand = displayName(brandKey) ?? item.brand;
    item.drinkName = stockNames.get(id) ?? templateNames.get(id) ?? item.drinkName;
  }
  const result = { products: builtInProducts, personal, recent, templates };
  const personalBrands = [...ownBrands.values()];
  if (!compact) {
    const withCount = item => ({ ...item, count: counts.get(key(item.name)) ?? 0 });
    return { ...result, brands: builtInCatalogBrands.map(withCount),
      personalBrands: personalBrands.map(item => withCount({ ...item, drinks: [] })) };
  }
  if (counts) {
    result.counts = Object.fromEntries([...counts].flatMap(([normalized, cups]) => {
      const name = normalized ? displayName(normalized) : '';
      return name === undefined ? [] : [[name, cups]];
    }));
  }
  return { ...result, brands: compactBrands, personalBrands, shelf: getPreferences(db, drinker).brandShelf };
}

function updateShelfBrand(db, owner, previous, next) {
  const row = db.prepare('SELECT options FROM preferences WHERE owner=?').get(owner);
  const shelf = row && JSON.parse(row.options).brandShelf;
  if (!shelf || ![...shelf.hidden, ...shelf.order].includes(previous)) return;
  const replace = (names) => names.flatMap((name) => name === previous ? (next === null ? [] : [next]) : [name]);
  db.prepare("UPDATE preferences SET options=json_set(options,'$.brandShelf',json(?)) WHERE owner=?")
    .run(JSON.stringify({ hidden: replace(shelf.hidden), order: replace(shelf.order) }), owner);
}

export function saveBrand(db, owner, body, id = null) {
  const name = field(body, 'name', 40, '品牌名称', true);
  return transaction(db, () => {
    const earlier = id ? db.prepare('SELECT name,brand_key FROM saved_brands WHERE id=? AND owner=?').get(id, owner) : null;
    if (id && !earlier) throw new Fault(404, '找不到自己的这个品牌。');
    const next = key(name);
    if (brandNames.has(next) || db.prepare(
      'SELECT 1 FROM saved_brands WHERE owner=? AND brand_key=? AND id<>?'
    ).get(owner, next, id ?? '')) throw new Fault(409, '已存在同名品牌。');
    if (!earlier) {
      return db.prepare('INSERT INTO saved_brands VALUES (?,?,?,?) RETURNING id,name').get(randomUUID(), owner, name, next);
    }
    if (next !== earlier.brand_key && (db.prepare('SELECT 1 FROM templates WHERE owner=? AND brand_key=?').get(owner, next) ||
      db.prepare('SELECT 1 FROM personal_drinks WHERE drinker=? AND brand_key=?').get(owner, next))) {
      throw new Fault(409, '饮品库已有这个品牌，请选择其他名称。');
    }
    db.prepare('UPDATE templates SET brand=?,brand_key=? WHERE owner=? AND brand_key=?').run(name, next, owner, earlier.brand_key);
    db.prepare('UPDATE personal_drinks SET brand=?,brand_key=? WHERE drinker=? AND brand_key=?').run(name, next, owner, earlier.brand_key);
    if (earlier.name !== name) updateShelfBrand(db, owner, earlier.name, name);
    return db.prepare('UPDATE saved_brands SET name=?,brand_key=? WHERE id=? AND owner=? RETURNING id,name').get(name, next, id, owner);
  });
}

export function deleteBrand(db, owner, id) {
  return transaction(db, () => {
    const brand = db.prepare('SELECT name,brand_key FROM saved_brands WHERE id=? AND owner=?').get(id, owner);
    if (!brand) throw new Fault(404, '找不到自己的这个品牌。');
    if (db.prepare('SELECT 1 FROM templates WHERE owner=? AND brand_key=?').get(owner, brand.brand_key)) {
      throw new Fault(409, '这个品牌仍有饮品。可在模板中更换品牌。');
    }
    db.prepare('DELETE FROM personal_drinks WHERE drinker=? AND brand_key=?').run(owner, brand.brand_key);
    db.prepare('DELETE FROM saved_brands WHERE id=? AND owner=?').run(id, owner);
    updateShelfBrand(db, owner, brand.name, null);
  });
}

function addCharge(total, item) {
  if (item.amountCents === null) return;
  const currency = item.currency || 'CNY';
  total.priced += 1;
  if (currency === 'CNY') total.amountCents += item.amountCents;
  else (total.foreign ??= {})[currency] = (total.foreign[currency] ?? 0) + item.amountCents;
  if (currency === 'CNY') total.cnyPrices = (total.cnyPrices ?? 0) + 1;
}

function finishCharge(total) {
  const { foreign, cnyPrices, ...summary } = total;
  if (!foreign) return summary;
  return { ...summary, totals: { ...(cnyPrices ? { CNY: total.amountCents } : {}), ...foreign } };
}

export function getMonth(db, month, person = 'all', weekStart = 1) {
  const now = today();
  if (!monthPattern.test(month)) throw new Fault(422, '请选择有效的月份。');
  if (person !== 'all' && !slots.includes(person)) throw new Fault(422, '请选择有效的人员筛选。');
  const prefix = month + '-';
  const allRecords = db.prepare(`
      SELECT r.*, EXISTS(SELECT 1 FROM photos p WHERE p.record_id=r.id) AS has_photo,
        EXISTS(SELECT 1 FROM stickers s WHERE s.record_id=r.id) AS has_sticker FROM records r WHERE drink_date >= ? AND drink_date <= ? AND deleted_at IS NULL
      ORDER BY drink_date, created_at DESC, rowid DESC
  `).all(prefix + '01', prefix + '31');
  const personTotals = Object.fromEntries(slots.map((id) => [id, { cups: 0, priced: 0, amountCents: 0 }]));
  const [year, number] = month.split('-').map(Number);
  const offset = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 7 - weekStart) % 7;
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const byDate = new Map();
  const tally = new Map();
  const aggregate = { cups: 0, priced: 0, amountCents: 0 };
  for (const row of allRecords) {
    const record = recordOf(row);
    const total = personTotals[row.drinker];
    total.cups++;
    addCharge(total, record);
    if (person !== 'all' && row.drinker !== person) continue;
    aggregate.cups++;
    const entries = byDate.get(row.drink_date) ?? [];
    entries.push(record);
    byDate.set(row.drink_date, entries);
    const id = drinkKey(row.brand_key, row.name_key);
    const previous = tally.get(id) ?? { count: 0, drinkName: row.drink_name, brand: row.brand };
    previous.count += 1;
    tally.set(id, previous);
    addCharge(aggregate, record);
  }
  const cells = Array.from({ length: Math.ceil((offset + length) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1;
    if (day < 1 || day > length) return { key: 'empty-' + index };
    const date = prefix + String(day).padStart(2, '0');
    const items = byDate.get(date) ?? [];
    const people = [...new Set(items.map((item) => item.drinkerId))].sort();
    const distinct = new Map(items.map((item) => [key(item.brand), item.mark]));
    return { key: date, date, day, lunar: lunarLabel(date), today: date === now, items, people, marks: [...distinct.values()].slice(0, 2) };
  });
  const favorite = [...tally.values()].sort((a, b) => b.count - a.count || a.drinkName.localeCompare(b.drinkName, 'zh-CN'))[0] ?? null;
  return { month, weekStart, today: now, cells,
    personTotals: Object.fromEntries(Object.entries(personTotals).map(([id, total]) => [id, finishCharge(total)])),
    summary: { ...finishCharge(aggregate), favorite } };
}

export function getAnnual(db, year, person, weekStart = 1) {
  if (!/^(20\d{2}|2100)$/.test(year ?? '')) throw new Fault(422, '请选择有效的年份。');
  if (person !== 'all' && !slots.includes(person)) throw new Fault(422, '请选择有效的人员筛选。');
  const months = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1, cups: 0, priced: 0, amountCents: 0,
    offset: (new Date(Date.UTC(Number(year), index, 1)).getUTCDay() + 7 - weekStart) % 7,
    counts: Array(new Date(Date.UTC(Number(year), index + 1, 0)).getUTCDate()).fill(0)
  }));
  const annual = { cups: 0, priced: 0, amountCents: 0 };
  const drinks = db.prepare(`SELECT drink_date AS date, amount_cents AS amountCents, json_extract(details,'$.currency') AS currency
    FROM records WHERE deleted_at IS NULL AND drink_date BETWEEN ? AND ? AND (?='all' OR drinker=?)
    ORDER BY drink_date,created_at,rowid`).iterate(year + '-01-01', year + '-12-31', person, person);
  for (const drink of drinks) {
    const month = months[Number(drink.date.slice(5, 7)) - 1];
    month.counts[Number(drink.date.slice(8, 10)) - 1]++;
    month.cups++;
    annual.cups++;
    addCharge(month, drink);
    addCharge(annual, drink);
  }
  const { cups, priced, amountCents, totals } = finishCharge(annual);
  return { year, cups, amountCents, priced, totals, months: months.map(finishCharge) };
}

export function importTemplate(db, owner, entry) {
  return transaction(db, () => {
    const row = db.prepare('SELECT * FROM templates WHERE owner=? AND brand_key=? AND name_key=?')
      .get(owner, key(entry.brand), key(entry.drinkName));
    if (row) return { template: templateOf(row), existing: true };
    const value = { ...entry, variants: entry.variants ?? [] };
    return { template: writeTemplate(db, owner, value), existing: false };
  });
}

function templateOf(row) {
  return {
    id: row.id, brand: row.brand, drinkName: row.drink_name, category: row.category, icon: row.appearance,
    ...(row.picture_id ? { pictureId: row.picture_id } : {}),
    variants: JSON.parse(row.variants), favorite: row.favorite, mark: brandDisplay(row.brand)
  };
}
export function listTemplates(db, owner) {
  return db.prepare('SELECT * FROM templates WHERE owner=? ORDER BY brand,drink_name').all(owner).map(templateOf);
}

export function saveTemplate(db, owner, body, id = null) {
  return transaction(db, () => writeTemplate(db, owner, body, id));
}

function writeTemplate(db, owner, body, id = null) {
  const brand = field(body, 'brand', 40, '品牌');
  const name = field(body, 'drinkName', 60, '饮品名称', true);
  const category = field(body, 'category', 24, '类型');
  if (!Array.isArray(body.variants) || body.variants.length > 12) throw new Fault(422, '最多可填写 12 种杯型。');
  const icon = appearanceOf(body.icon);
  const favorite = optionalNumber(body.favorite, 5, '模板喜好', true) || null;
  const variants = body.variants.map((item) => {
    if (!item || typeof item !== 'object') throw new Fault(422, '请填写有效的杯型资料。');
    return { cup: field(item, 'cup', 24, '杯型', true), ...measures(item) };
  });
  if (new Set(variants.map((item) => key(item.cup))).size !== variants.length) throw new Fault(422, '杯型不能重名。');
  if (db.prepare('SELECT id FROM templates WHERE owner=? AND brand_key=? AND name_key=? AND id<>?')
    .get(owner, key(brand), key(name), id ?? '')) throw new Fault(409, '这个饮品模板已存在。');
  const previous = id ? db.prepare('SELECT brand_key,name_key,picture_id FROM templates WHERE id=? AND owner=?').get(id, owner) : null;
  let pictureId = previous?.picture_id ?? null;
  if (body.picture === null) pictureId = null;
  else if (body.picture !== undefined) {
    if (!body.picture || typeof body.picture !== 'object' || typeof body.picture.data !== 'string' || body.picture.data.length > 160_000) {
      throw new Fault(422, '请使用不超过 120 KB 的模板商品图。');
    }
    const picture = photoBytes(body.picture);
    pictureId = randomUUID();
    db.prepare('INSERT INTO drink_pictures VALUES (?,?,?)').run(pictureId, picture.mime, picture.image);
  }
  const row = id ?
    db.prepare(`UPDATE templates SET brand=?,drink_name=?,brand_key=?,name_key=?,category=?,variants=?,appearance=?,favorite=?,picture_id=?
      WHERE id=? AND owner=? RETURNING *`).get(brand, name, key(brand), key(name), category, JSON.stringify(variants), icon, favorite, pictureId, id, owner) :
    db.prepare(`INSERT INTO templates (id,owner,brand,drink_name,brand_key,name_key,variants,category,appearance,favorite,picture_id)
      VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING *`).get(randomUUID(), owner, brand, name, key(brand), key(name), JSON.stringify(variants), category, icon, favorite, pictureId);
  if (!row) throw new Fault(404, '没有找到自己的这份模板。');
  if (previous && (previous.brand_key !== row.brand_key || previous.name_key !== row.name_key)) {
    db.prepare('DELETE FROM personal_drinks WHERE drinker=? AND brand_key=? AND name_key=?')
      .run(owner, previous.brand_key, previous.name_key);
  }
  if (previous?.picture_id && previous.picture_id !== pictureId) removeUnusedPicture(db, previous.picture_id);
  return templateOf(row);
}

export function getDrinkPicture(db, id, viewer) {
  const picture = db.prepare(`SELECT mime,image FROM drink_pictures WHERE id=? AND
    (EXISTS(SELECT 1 FROM templates WHERE picture_id=? AND owner=?) OR
     EXISTS(SELECT 1 FROM records WHERE deleted_at IS NULL AND json_extract(details,'$.pictureId')=?))`).get(id, id, viewer, id);
  if (!picture) throw new Fault(404, '没有找到这张商品图。');
  return picture;
}

function removeUnusedPicture(db, id) {
  db.prepare(`DELETE FROM drink_pictures WHERE id=?
    AND NOT EXISTS(SELECT 1 FROM templates WHERE picture_id=?)
    AND NOT EXISTS(SELECT 1 FROM records WHERE json_extract(details,'$.pictureId')=?)`).run(id, id, id);
}

export function deleteTemplate(db, owner, id) {
  return transaction(db, () => {
    const row = db.prepare('DELETE FROM templates WHERE owner=? AND id=? RETURNING brand_key,name_key,picture_id').get(owner, id);
    if (!row) throw new Fault(404, '没有找到自己的这份模板。');
    db.prepare('DELETE FROM personal_drinks WHERE drinker=? AND brand_key=? AND name_key=?').run(owner, row.brand_key, row.name_key);
    if (row.picture_id) removeUnusedPicture(db, row.picture_id);
  });
}

function rangeLength(start, end, person) {
  validateDate(start);
  validateDate(end);
  const dayCount = Math.round((new Date(end) - new Date(start)) / dayMillis) + 1;
  if (dayCount < 1 || dayCount > 366) throw new Fault(422, '请选择有效的日期范围，最长 366 天。');
  if (person !== 'all' && !slots.includes(person)) throw new Fault(422, '请选择有效的人员筛选。');
  return dayCount;
}

function analyticsRecords(db, start, end, person) {
  return db.prepare(`SELECT drinker,drink_date AS date,brand,drink_name AS drinkName,amount_cents AS amountCents,details
    FROM records WHERE deleted_at IS NULL AND drink_date BETWEEN ? AND ? AND (?='all' OR drinker=?)
    ORDER BY drink_date,created_at,rowid`).all(start, end, person, person)
    .map(({ drinker, date, brand, drinkName, amountCents, details }) =>
      ({ drinker, date, brand, drinkName, amountCents, ...JSON.parse(details) }));
}

function historyPosition(db, cursor, revision) {
  if (!cursor) return {};
  const tuple = /^v1\.(\d+)\.(\d{4}-\d{2}-\d{2})\.(\d+)\.(\d+)$/.exec(cursor);
  if (tuple) {
    const [, at, date, created, position] = tuple;
    if ([at, created, position].every((part) => Number.isSafeInteger(Number(part))) && Number(position) > 0) {
      validateDate(date);
      // A changed row may have crossed the page boundary in either direction.
      return Number(at) === revision ? { date, created: Number(created), position: Number(position) } : { reset: true };
    }
  } else {
    // A page already open during an upgrade may still carry a record ID.
    const previous = db.prepare('SELECT drink_date AS date,created_at AS created,rowid AS position FROM records WHERE id=?').get(cursor);
    if (previous) return previous;
  }
  throw new Fault(422, '无效的分页位置。');
}

export function getHistory(db, start, end, person, rawQuery, { cursor, paged, missing, total } = {}) {
  if (missing && !nutritionFields.includes(missing)) throw new Fault(422, '无效的营养指标。');
  const keyword = key(field({ rawQuery }, 'rawQuery', 80, '搜索词'));
  rangeLength(start, end, person);
  const revision = paged || cursor ? db.prepare('SELECT revision FROM history_revision WHERE id=1').get().revision : null;
  const after = historyPosition(db, cursor, revision);
  const conditions = ['deleted_at IS NULL', 'drink_date>=?', "(?='all' OR drinker=?)"];
  const params = [start, person, person];
  if (missing) {
    conditions.push('json_extract(details, ?) IS NULL');
    params.push('$.' + missing);
  }
  if (keyword) {
    conditions.push(`instr(history_key(concat_ws(' ', drink_name, brand, notes,
      json_extract(details, '$.place'), json_extract(details, '$.category'))), ?) > 0`);
    params.push(keyword);
  }
  function before(date, created, position) {
    const where = conditions.join(' AND ');
    // One upper bound lets SQLite seek to the cursor even within the same day.
    if (!date || date > end) return { where: where + ' AND drink_date<=?', args: [...params, end] };
    return { where: where + ' AND (drink_date,created_at,r.rowid)<(?,?,?)', args: [...params, date, created, position] };
  }
  const page = before(after.date, after.created, after.position);
  const rows = db.prepare(`SELECT r.*, r.rowid AS position, EXISTS(SELECT 1 FROM photos p WHERE p.record_id=r.id) AS has_photo,
    EXISTS(SELECT 1 FROM stickers s WHERE s.record_id=r.id) AS has_sticker FROM records r
    WHERE ${page.where} ORDER BY drink_date DESC,created_at DESC,r.rowid DESC
    ${paged ? 'LIMIT 41' : ''}`).iterate(...page.args);
  const records = [];
  const result = after.reset ? { records, reset: true } : { records };
  let last;
  for (const row of rows) {
    if (paged && records.length === 40) {
      result.next = ['v1', revision, last.drink_date, last.created_at, last.position].join('.');
      break;
    }
    records.push(recordOf(row));
    last = row;
  }
  if (total && (!cursor || after.reset)) {
    result.total = records.length;
    if (result.next) {
      // Plain totals fit the calendar index. With a filter, only inspect the unseen tail.
      const filtered = keyword || missing;
      const count = filtered ? before(last.drink_date, last.created_at, last.position) : page;
      const { n } = db.prepare(`SELECT COUNT(*) AS n FROM records r WHERE ${count.where}`).get(...count.args);
      result.total = filtered ? records.length + n : n;
    }
  }
  return result;
}

export function getStats(db, start, end, person, includeMembers = false) {
  const dayCount = rangeLength(start, end, person);
  const records = analyticsRecords(db, start, end, person);
  const members = includeMembers && person === 'all'
    ? Object.fromEntries(slots.map((id) => [id, { cups: 0, priced: 0, amountCents: 0, days: new Map() }])) : null;
  const marks = new Map();
  const byDay = new Map(), byBrand = new Map(), byKind = new Map(), ranking = new Map(), places = new Map();
  const byHour = new Map(), weekHours = new Map();
  function totalsForNutrition() {
    const totals = {};
    for (const name of nutritionFields) totals[name] = { amount: 0, known: 0 };
    return totals;
  }
  const nutrition = totalsForNutrition();
  function accumulate(group, label, item, id = label) {
    let entry = group.get(id);
    if (!entry) {
      entry = { label, cups: 0, amountCents: 0, priced: 0 };
      group.set(id, entry);
    }
    entry.cups++;
    addCharge(entry, item);
    return entry;
  }
  const aggregate = { cups: records.length, priced: 0, amountCents: 0 };
  for (const item of records) {
    addCharge(aggregate, item);
    if (members) {
      const member = members[item.drinker];
      member.cups++;
      addCharge(member, item);
      accumulate(member.days, item.date, item);
    }
    const day = accumulate(byDay, item.date, item);
    day.nutrition ??= totalsForNutrition();
    const brandKey = key(item.brand);
    const id = drinkKey(brandKey, key(item.drinkName));
    if (!marks.has(brandKey)) marks.set(brandKey, brandDisplay(brandNames.get(brandKey) ?? item.brand));
    const mark = marks.get(brandKey);
    const brand = brandKey ? mark.title : '';
    accumulate(byBrand, brand || '未填品牌', item, brandKey).mark = mark;
    accumulate(byKind, item.category || '未分类', item);
    const ranked = accumulate(ranking, '', item, id);
    if (ranked.cups === 1) {
      const drinkName = stockNames.get(id) ?? item.drinkName;
      Object.assign(ranked, { label: [brand, drinkName].filter(Boolean).join(' · '), brand, drinkName, mark });
    }
    if (item.place) accumulate(places, item.place, item);
    if (item.time) {
      const hour = Number(item.time.slice(0, 2));
      const weekday = (new Date(item.date).getUTCDay() + 6) % 7;
      const block = Math.floor(hour / 4);
      const key = weekday + ':' + block;
      accumulate(byHour, item.time.slice(0, 2) + ':00', item);
      const slot = weekHours.get(key) ?? { weekday, block, cups: 0 };
      slot.cups++;
      weekHours.set(key, slot);
    }
    for (const key of nutritionFields) {
      if (item[key] != null) {
        const total = nutrition[key];
        total.amount += item[key];
        total.known++;
        day.nutrition[key].amount += item[key];
        day.nutrition[key].known++;
      }
    }
  }
  const mixedCurrencies = Object.keys(finishCharge(aggregate).totals ?? {}).length > 1;
  const sort = (group, field) => [...group.values()].sort((a, b) => {
    const score = (row) => field !== 'amountCents' ? row[field] : mixedCurrencies ? row.cups :
      row.foreign ? Object.values(row.foreign)[0] : row.amountCents;
    return score(b) - score(a) || a.label.localeCompare(b.label, 'zh-CN');
  }).map(finishCharge);
  const avgInterval = records.length < 2 ? null :
    (new Date(records.at(-1).date) - new Date(records[0].date)) / dayMillis / (records.length - 1);
  return {
    ...(members && { scopes: Object.fromEntries(Object.entries(members).map(([id, member]) =>
      [id, { ...finishCharge(member), days: [...member.days.values()].map(finishCharge) }])) }),
    start, end, dayCount, ...finishCharge(aggregate), avgInterval, nutrition,
    days: [...byDay.values()].map(finishCharge), brands: sort(byBrand, 'amountCents'), types: sort(byKind, 'cups'),
    ranking: sort(ranking, 'cups'), places: sort(places, 'cups'),
    hours: [...byHour.values()].sort((a, b) => a.label.localeCompare(b.label)).map(finishCharge),
    weekHours: [...weekHours.values()], timed: [...byHour.values()].reduce((n, row) => n + row.cups, 0)
  };
}

export const defaultOptions = {
  language: 'zh-CN', recordStyle: 'modern', appearance: {},
  currency: 'CNY', accent: 'brick', calendarArt: 'brand', stickerSize: 100, stickerBase: 'brand', calendarTheme: 'auto', tileMotion: 'off', lunarCalendar: 'off', tileShape: 'soft', tileSize: 'normal',
  sweetnessTags: ['正常甜', '少糖', '半糖', '无糖'],
  temperatureTags: ['常温', '少冰', '去冰', '热'],
  toppingTags: ['珍珠', '椰果', '布丁', '奶盖'],
  noteTags: [],
  categoryTags: ['咖啡', '奶茶', '茶饮', '饮品', '水', '酒水'],
  hiddenTagGroups: [],
  brandShelf: { hidden: [], order: [] },
  tagGroupOrder: tagGroupOrder(),
  sugarGoal: null, energyGoal: null, caffeineGoal: null, halfLife: 5, reminderAt: ''
};
const defaultPreferences = { theme: 'paper', weekStart: 1, waterGoal: 1500 };
const tagFields = Object.keys(tagGroups);

export function getPreferences(db, owner) {
  const result = db.prepare('SELECT theme, week_start AS weekStart, water_goal AS waterGoal, options FROM preferences WHERE owner=?')
    .get(owner);
  const { options = '{}', ...main } = result ?? defaultPreferences;
  const backgrounds = Object.fromEntries(db.prepare('SELECT mode, version FROM theme_backgrounds WHERE owner=?').all(owner)
    .map(({ mode, version }) => [mode, version]));
  return { ...main, ...defaultOptions, ...JSON.parse(options), backgrounds };
}

export function getThemeBackground(db, owner, mode) {
  const result = db.prepare('SELECT mime,image FROM theme_backgrounds WHERE owner=? AND mode=?').get(owner, mode ?? '');
  if (!result) throw new Fault(404, '没有已保存的主题背景图。');
  return result;
}

function patchAppearance(db, owner, appearance, patch) {
  const { mode, section, changes, reset, background } = patch ?? {};
  if (!modes.includes(mode) || !['app', 'calendar'].includes(section) ||
      (reset !== undefined && typeof reset !== 'boolean') ||
      (changes !== undefined && (!changes || Object.getPrototypeOf(changes) !== Object.prototype)) ||
      (background !== undefined && section !== 'app') ||
      Object.entries(changes ?? {}).some(([key, value]) => !validThemeValue(section, key, value))) {
    throw new Fault(422, '请选择有效的主题设置。');
  }
  const modeAppearance = { ...appearance[mode] };
  const values = { ...(reset ? {} : modeAppearance[section]), ...changes };
  if (Object.keys(values).length) modeAppearance[section] = values;
  else delete modeAppearance[section];
  if (background === null || (section === 'app' && reset)) {
    db.prepare('DELETE FROM theme_backgrounds WHERE owner=? AND mode=?').run(owner, mode);
  }
  if (background != null) {
    if (typeof background?.data !== 'string' || background.data.length > 330_000) {
      throw new Fault(422, '主题背景图压缩后仍过大。');
    }
    const { image, mime } = photoBytes(background);
    db.prepare(`INSERT INTO theme_backgrounds (owner,mode,version,mime,image) VALUES (?,?,?,?,?)
      ON CONFLICT(owner,mode) DO UPDATE SET version=excluded.version,mime=excluded.mime,image=excluded.image`)
      .run(owner, mode, randomUUID(), mime, image);
  }
  if (Object.keys(modeAppearance).length) return { ...appearance, [mode]: modeAppearance };
  const next = { ...appearance };
  delete next[mode];
  return next;
}

export function savePreferences(db, owner, body) {
  return transaction(db, () => {
    const previous = getPreferences(db, owner);
    const { theme = previous.theme, weekStart = previous.weekStart, waterGoal = previous.waterGoal } = body;
    if (!['paper', 'night'].includes(theme) || ![0, 1].includes(weekStart) ||
        !Number.isInteger(waterGoal) || waterGoal < 50 || waterGoal > 10000) {
      throw new Fault(422, '请选择有效的主题、周起始日和喝水目标（50–10000 ml）。');
    }
    const options = Object.fromEntries(Object.keys(defaultOptions).map((name) => [
      name, name !== 'appearance' && Object.hasOwn(body, name) ? body[name] : previous[name]
    ]));
    if (!['auto', 'zh-CN', 'zh-TW', 'en'].includes(options.language) || !['modern', 'classic'].includes(options.recordStyle)) {
      throw new Fault(422, '请选择有效的语言和录入样式。');
    }
    if (body.appearancePatch !== undefined) options.appearance = patchAppearance(db, owner, previous.appearance, body.appearancePatch);
    if (body.stickerEnabled !== undefined) {
      if (typeof body.stickerEnabled !== 'boolean') throw new Fault(422, '请选择有效的贴纸显示状态。');
      options.stickerBase = previous.stickerBase;
      options.calendarArt = previous.calendarArt;
      if (body.stickerEnabled && previous.calendarArt !== 'sticker') {
        options.stickerBase = previous.calendarArt;
        options.calendarArt = 'sticker';
      }
      if (!body.stickerEnabled && previous.calendarArt === 'sticker') options.calendarArt = previous.stickerBase;
    }
    if (!currencies.includes(options.currency) || !['brick', 'forest', 'plum'].includes(options.accent) ||
        !['brand', 'photo', 'photoOnly', 'sticker', 'count'].includes(options.calendarArt) ||
        !['brand', 'photo', 'photoOnly', 'count'].includes(options.stickerBase) || !stickerSizes.includes(options.stickerSize) ||
        !['on', 'off'].includes(options.lunarCalendar) || !['auto', 'paper', 'night'].includes(options.calendarTheme) || !['on', 'off'].includes(options.tileMotion) ||
        !['soft', 'square', 'round'].includes(options.tileShape) || !['compact', 'normal', 'roomy'].includes(options.tileSize)) {
      throw new Fault(422, '请选择有效的币种或日历外观。');
    }
    if (body.addTaste !== undefined) {
      const { group, tag } = body.addTaste ?? {};
      if (!Object.values(tasteFields).some((item) => item.group === group) || typeof tag !== 'string' ||
          (group === 'toppingTags' && /[、，,]/.test(tag))) throw new Fault(422, '请选择有效的常用口味。');
      const value = field({ tag }, 'tag', 18, '常用口味', true);
      options[group] = [...new Set([...previous[group], value])];
    }
    for (const name of tagFields) {
      const tags = options[name];
      if (!Array.isArray(tags) || tags.length > 16) throw new Fault(422, '每组最多设置 16 个快捷项。');
      options[name] = [...new Set(tags.map((value) => field({ value }, 'value', 18, '快捷项', true)))];
    }
    options.categoryTags = [...new Set([...options.categoryTags, ...defaultOptions.categoryTags])];
    if (options.categoryTags.length > 16 || !Array.isArray(options.hiddenTagGroups) || !Array.isArray(options.tagGroupOrder) ||
        [...options.hiddenTagGroups, ...options.tagGroupOrder].some((group) => !tagFields.includes(group))) {
      throw new Fault(422, '快捷项设置无效。');
    }
    options.hiddenTagGroups = [...new Set(options.hiddenTagGroups)];
    options.tagGroupOrder = tagGroupOrder(options.tagGroupOrder);
    const { hidden, order } = options.brandShelf ?? {};
    if (![hidden, order].every((names) => Array.isArray(names) && names.length <= 1000 &&
        names.every((name) => typeof name === 'string' && name.length <= 40))) {
      throw new Fault(422, '品牌显示或排序设置无效。');
    }
    options.brandShelf = { hidden: [...new Set(hidden)], order: [...new Set(order)] };
    for (const [name, max] of [['sugarGoal', 1000], ['energyGoal', 10000], ['caffeineGoal', 1000], ['halfLife', 48]]) {
      options[name] = optionalNumber(options[name], max, name === 'halfLife' ? '半衰期' : '营养目标');
    }
    if (options.halfLife == null || options.halfLife < 0.5) throw new Fault(422, '半衰期请输入 0.5–48 小时。');
    if (typeof options.reminderAt !== 'string' || (options.reminderAt && !/^([01]\d|2[0-3]):[0-5]\d$/.test(options.reminderAt))) {
      throw new Fault(422, '请选择有效的提醒时间。');
    }
    db.prepare(`INSERT INTO preferences (owner,theme,week_start,water_goal,options) VALUES (?,?,?,?,?) ON CONFLICT(owner) DO UPDATE SET
      theme=excluded.theme,week_start=excluded.week_start,water_goal=excluded.water_goal,options=excluded.options`)
      .run(owner, theme, weekStart, waterGoal, JSON.stringify(options));
    return getPreferences(db, owner);
  });
}

export function getWellness(db, owner, now = new Date()) {
  const date = today(now);
  const prefs = getPreferences(db, owner);
  const since = today(new Date(+now - 21 * dayMillis));
  const start = since < '2000-01-01' ? '2000-01-01' : since;
  rangeLength(start, date, owner);
  const records = analyticsRecords(db, start, date, owner);
  const daily = records.filter((item) => item.date === date);
  const buildNutrition = (items) => Object.fromEntries(['sugar', 'energy', 'caffeine'].map((name) => {
    const known = items.filter((item) => item[name] != null);
    const goal = prefs[name + 'Goal'];
    const amount = known.reduce((n, item) => n + item[name], 0);
    return [name, { amount, known: known.length, missing: items.length - known.length, goal,
      percent: goal > 0 && known.length ? Math.round(amount / goal * 100) : null }];
  }));
  const trend = Array.from({ length: 7 }, (_, index) => {
    const day = today(new Date(+now - (6 - index) * dayMillis));
    const items = records.filter((item) => item.date === day);
    return { date: day, cups: items.length, nutrition: buildNutrition(items) };
  });
  const caffeineLog = records.filter((item) => item.caffeine != null && item.time)
    .map((item) => ({ ...item, timestamp: +new Date(item.date + 'T' + item.time + ':00+08:00') }))
    .filter((item) => item.timestamp <= +now);
  const unknown = daily.filter((item) => item.caffeine == null || (!item.time && item.caffeine !== 0)).length;
  return { date, cups: daily.length, nutrition: buildNutrition(daily), trend, halfLife: prefs.halfLife, unknown,
    points: [0, 3, 6, 9, 12].map((hours) => ({
      hours, amount: Math.round(10 * caffeineLog.reduce((sum, item) =>
        sum + item.caffeine * 2 ** (-((+now - item.timestamp) / 3_600_000 + hours) / prefs.halfLife), 0)) / 10
    })), modeled: caffeineLog.length };
}

export function listVessels(db, owner) {
  return db.prepare('SELECT id,name,unit,notes FROM vessels WHERE owner=? ORDER BY name,id').all(owner);
}

export function saveVessel(db, owner, body, id = null) {
  const name = field(body, 'name', 60, '名称', true);
  const unit = field(body, 'unit', 24, '容量或单位');
  const notes = field(body, 'notes', 300, '描述');
  const row = id ? db.prepare('UPDATE vessels SET name=?,unit=?,notes=? WHERE id=? AND owner=? RETURNING id,name,unit,notes')
    .get(name, unit, notes, id, owner) :
    db.prepare('INSERT INTO vessels VALUES (?,?,?,?,?) RETURNING id,name,unit,notes').get(randomUUID(), owner, name, unit, notes);
  if (!row) throw new Fault(404, '未找到这个杯具。');
  return row;
}

export function deleteVessel(db, owner, id) {
  if (!db.prepare('DELETE FROM vessels WHERE id=? AND owner=?').run(id, owner).changes) throw new Fault(404, '未找到这个杯具。');
}

export function getCalendarReminder(db, owner, date = today()) {
  const { reminderAt } = getPreferences(db, owner);
  if (!reminderAt) throw new Fault(422, '请先设定喝水提醒时间。');
  validateDate(date);
  const start = new Date(date + 'T' + reminderAt + ':00+08:00');
  const toStamp = (value) => value.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mica//Water Reminder//ZH', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:mica-water-' + owner + '-' + randomUUID() + '@mica.invalid', 'DTSTAMP:' + toStamp(new Date()),
    'DTSTART:' + toStamp(start), 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:喂喝奶茶吗喝水提醒', 'BEGIN:VALARM',
    'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:喂喝奶茶吗喝水提醒', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

export function getWater(db, owner, date) {
  validateDate(date);
  const records = db.prepare('SELECT id,amount,created_at AS time FROM water WHERE owner=? AND date=? AND deleted_at IS NULL ORDER BY created_at DESC,rowid DESC')
    .all(owner, date);
  return { date, goal: getPreferences(db, owner).waterGoal, total: records.reduce((n, item) => n + item.amount, 0), records };
}

export function saveWater(db, owner, body) {
  const date = validateDate(body.date);
  const amount = optionalNumber(body.amount, 5000, '饮水量', true);
  if (!amount || typeof body.requestId !== 'string' || !/^[\w-]{16,90}$/.test(body.requestId)) {
    throw new Fault(422, '请填写 1 至 5000 ml 的饮水量。');
  }
  const id = owner + ':' + body.requestId;
  return transaction(db, () => {
    const earlier = db.prepare('SELECT date,amount,deleted_at FROM water WHERE id=?').get(id);
    if (earlier?.deleted_at != null) throw new Fault(409, '这条喝水记录已撤销，请重新记一杯。');
    if (earlier && (earlier.date !== date || earlier.amount !== amount)) throw new Fault(409, '这次编号已用于另一杯水。');
    if (!earlier) db.prepare('INSERT INTO water (id,owner,date,amount,created_at) VALUES (?,?,?,?,?)').run(id, owner, date, amount, Date.now());
    return getWater(db, owner, date);
  });
}

export function removeWater(db, owner, id) {
  if (!db.prepare('UPDATE water SET deleted_at=? WHERE id=? AND owner=? AND deleted_at IS NULL').run(Date.now(), id, owner).changes) throw new Fault(404, '找不到这条喝水记录。');
}

export function getPhoto(db, id) {
  const photo = db.prepare(`SELECT p.mime,p.image FROM photos p JOIN records r ON r.id=p.record_id
    WHERE p.record_id=? AND r.deleted_at IS NULL`).get(id);
  if (!photo) throw new Fault(404, '这杯饮品没有可查看的照片。');
  return { mime: photo.mime, data: Buffer.from(photo.image).toString('base64') };
}

function photoBytes({ mime, data }) {
  const allowed = new Map([
    ['image/jpeg', [0xff, 0xd8, 0xff]], ['image/png', [137, 80, 78, 71, 13, 10, 26, 10]]
  ]);
  const magic = allowed.get(mime);
  if (!magic || typeof data !== 'string' || data.length > 1_400_000 || !/^[a-zA-Z0-9+/]+={0,2}$/.test(data)) {
    throw new Fault(422, '请选择不超过 1 MB 的 JPEG 或 PNG 照片。');
  }
  const image = Buffer.from(data, 'base64');
  if (!magic.every((byte, i) => image[i] === byte) || image.byteLength > 1_048_576) throw new Fault(422, '照片格式有误或超过 1 MB。');
  return { mime, image };
}

function writePhotoBytes(db, id, { mime, image }) {
  db.prepare('DELETE FROM stickers WHERE record_id=?').run(id);
  db.prepare(`INSERT INTO photos VALUES (?,?,?) ON CONFLICT(record_id) DO UPDATE SET
    mime=excluded.mime,image=excluded.image`).run(id, mime, image);
}

export function savePhoto(db, id, body) {
  const photo = photoBytes(body);
  return transaction(db, () => {
    currentRecord(db, id, body.version);
    writePhotoBytes(db, id, photo);
    db.prepare('UPDATE records SET version=version+1 WHERE id=?').run(id);
  });
}

export function deletePhoto(db, id, version) {
  return transaction(db, () => {
    currentRecord(db, id, version);
    if (db.prepare('DELETE FROM photos WHERE record_id=?').run(id).changes) {
      db.prepare('UPDATE records SET version=version+1 WHERE id=?').run(id);
    }
  });
}

export function getSticker(db, id) {
  const row = db.prepare(`SELECT s.image FROM stickers s JOIN records r ON r.id=s.record_id
    WHERE s.record_id=? AND r.deleted_at IS NULL`).get(id);
  if (!row) throw new Fault(404, '这杯饮品没有可查看的贴纸。');
  return { mime: 'image/png', data: Buffer.from(row.image).toString('base64') };
}

export function setSticker(db, id, body, remove = false) {
  return transaction(db, () => {
    currentRecord(db, id, body.version);
    if (remove) {
      if (!db.prepare('DELETE FROM stickers WHERE record_id=?').run(id).changes) return;
    } else {
      const data = body.data;
      if (typeof data !== 'string' || data.length > 240_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
        throw new Fault(422, '贴纸采用 PNG，最大 175 KB。');
      }
      const image = Buffer.from(data, 'base64');
      if (image.length < 33 || image.length > 175 * 1024 ||
          !image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
          image.toString('ascii', 12, 16) !== 'IHDR' ||
          [image.readUInt32BE(16), image.readUInt32BE(20)].some((size) => size < 1 || size > 512)) {
        throw new Fault(422, '贴纸采用 PNG，最大 175 KB。');
      }
      if (!db.prepare('SELECT 1 FROM photos WHERE record_id=?').get(id)) throw new Fault(422, '请先保存原照片。');
      db.prepare(`INSERT INTO stickers VALUES (?,?) ON CONFLICT(record_id) DO UPDATE SET image=excluded.image`).run(id, image);
    }
    db.prepare('UPDATE records SET version=version+1 WHERE id=?').run(id);
  });
}

export function listReminders(db, owner) {
  return db.prepare('SELECT id,date,clock,status,result FROM reminder_jobs WHERE owner=? ORDER BY date DESC LIMIT 14').all(owner);
}
export function queueReminder(db, owner, date, now = new Date(), expectedClock) {
  validateDate(date);
  return transaction(db, () => {
    const { reminderAt: clock } = getPreferences(db, owner);
    if (expectedClock !== undefined && expectedClock !== clock) {
      throw new Fault(409, '提醒时间已更改，请重新确认。', { code: 'REMINDER_CHANGED', reminderAt: clock });
    }
    if (!clock) throw new Fault(422, '请先保存喝水提醒时间。');
    const openid = db.prepare('SELECT openid FROM members WHERE id=?').get(owner)?.openid;
    if (!openid) throw new Fault(422, '微信身份尚未绑定。');
    const due = +new Date(date + 'T' + clock + ':00+08:00');
    if (due <= +now || due - +now > 7 * dayMillis) throw new Fault(422, '请选择未来 7 天内尚未到达的提醒时间。');
    const result = db.prepare(`INSERT INTO reminder_jobs (id,owner,date,clock,due,status) VALUES (?,?,?,?,?,'pending')
      ON CONFLICT(owner,date) DO UPDATE SET clock=excluded.clock,due=excluded.due,status='pending',result=''
      WHERE reminder_jobs.status IN ('pending','cancelled','failed','expired')
      RETURNING id,date,clock,status,result`).get(randomUUID(), owner, date, clock, due);
    if (!result) throw new Fault(409, '这个日期的提醒已发送或正在发送。');
    return result;
  });
}
export function cancelReminder(db, owner, id) {
  if (!db.prepare("UPDATE reminder_jobs SET status='cancelled' WHERE id=? AND owner=? AND status='pending'").run(id, owner).changes) {
    throw new Fault(409, '这条提醒当前无法取消。');
  }
}

export async function deliverReminders(db, send, now = Date.now()) {
  db.prepare("UPDATE reminder_jobs SET status='expired' WHERE status='pending' AND due<?").run(now - 90 * 60_000);
  db.prepare("UPDATE reminder_jobs SET status='uncertain' WHERE status='sending' AND due<?").run(now - 90 * 60_000);
  const ready = db.prepare(`SELECT j.id,j.date,j.clock,m.openid FROM reminder_jobs j JOIN members m ON m.id=j.owner
    WHERE j.status='pending' AND j.due<=? ORDER BY j.due LIMIT 20`).all(now);
  const counts = { sent: 0, failed: 0, uncertain: 0 };
  for (const item of ready) {
    if (!db.prepare("UPDATE reminder_jobs SET status='sending' WHERE id=? AND status='pending'").run(item.id).changes) continue;
    let status, code;
    try {
      const response = item.openid ? await send(item) : { ok: false, code: 'unbound' };
      status = response.ok ? 'sent' : 'failed';
      code = String(response.code).slice(0, 32);
    } catch {
      status = 'uncertain';
      code = 'transport';
    }
    db.prepare("UPDATE reminder_jobs SET status=?,result=? WHERE id=? AND status='sending'").run(status, code, item.id);
    counts[status]++;
  }
  return counts;
}
