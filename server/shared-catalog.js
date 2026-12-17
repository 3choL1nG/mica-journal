import { readFile } from 'node:fs/promises';
import { brands, brandAliases, brandDisplay, brandInitial, builtInProducts, isOnlineBrand } from './catalog.js';

import { verifiedMenu } from './verified-menu.js';

const latte = 'https://www.starbucks.com.cn/menu/beverages/espresso/caffe-latte/';
const coffeeDisclosure = 'https://investor.lkcoffee.com/static-files/0de49c0b-dd16-4052-82ed-a7fbcfeee48a';
const chagee = 'https://chagee.com.sg/zh-sg/product/fresh-milk-tea-series';
const chabaidao = 'https://www.chabaidao.com/';
const alittle = 'https://www.alittle-tea.com/ourdrinks/chewyseries/';
const searchKey = (value) => value.normalize('NFKC').trim().toLowerCase();
const productKey = (brand, drinkName) => JSON.stringify([searchKey(brand), searchKey(drinkName)]);
const variantsByProduct = new Map(builtInProducts.map(({ brand, drinkName, variants }) => [productKey(brand, drinkName), variants]));
const builtIn = {
  revision: '2026-12-16.1',
  entries: [...new Map([
    ['sb-latte', '星巴克', '拿铁', '咖啡', latte],
    ['sb-americano', '星巴克', '美式咖啡', '咖啡', 'https://www.starbucks.com.cn/menu/beverages/espresso/caffe-americano/'],
    ['sb-espresso', '星巴克', '浓缩咖啡', '咖啡', 'https://www.starbucks.com.cn/menu/beverages/espresso/espresso/'],
    ['sb-cappuccino', '星巴克', '卡布奇诺', '咖啡', 'https://www.starbucks.com.cn/menu/beverages/espresso/cappuccino/'],
    ['sb-macchiato', '星巴克', '焦糖玛奇朵', '咖啡', 'https://www.starbucks.com.cn/menu/beverages/espresso/caramel-macchiato/'],
    ['sb-mocha', '星巴克', '摩卡', '咖啡', 'https://www.starbucks.com.cn/menu/beverages/espresso/caffe-mocha/'],
    ['sb-frappe', '星巴克', '摩卡星冰乐', '咖啡', 'https://www.starbucks.com.cn/menu/beverages/frappuccino-blended-beverage/mocha-frappuccino/'],
    ['sb-matcha', '星巴克', '抹茶拿铁', '茶饮', 'https://www.starbucks.com.cn/menu/beverages/teavana/green-tea-latte/'],
    ['sb-tea-latte', '星巴克', '红茶拿铁', '茶饮', 'https://www.starbucks.com.cn/menu/beverages/teavana/black-tea-latte/'],
    ['lk-coconut', '瑞幸咖啡', '生椰拿铁', '咖啡', coffeeDisclosure],
    ['lk-coconut-jelly', '瑞幸咖啡', '冻冻生椰拿铁', '咖啡', coffeeDisclosure],
    ['lk-velvet', '瑞幸咖啡', '丝绒拿铁', '咖啡', 'https://investor.lkcoffee.com/static-files/133eec25-07a2-4ef9-8fa7-070e7449c4b4'],
    ['lk-jasmine', '瑞幸咖啡', '鲜萃轻轻茉莉', '茶饮', coffeeDisclosure],
    ['lk-longjing', '瑞幸咖啡', '鲜萃轻轻龙井', '茶饮', coffeeDisclosure],
    ['chagee-boya', '霸王茶姬', '伯牙绝弦', '奶茶', chagee],
    ['chagee-yunnan', '霸王茶姬', '去云南', '奶茶', chagee],
    ['chagee-nuo', '霸王茶姬', '青青糯山', '奶茶', chagee],
    ['chagee-peach', '霸王茶姬', '花田乌龙', '奶茶', 'https://investor.chagee.com/static-files/f72010ba-70f7-4b46-97d4-cdbc0cd52868'],
    ['cb-mango', '茶百道', '杨枝甘露', '茶饮', chabaidao],
    ['cb-soy', '茶百道', '豆乳玉麒麟', '奶茶', chabaidao],
    ['cb-grape', '茶百道', '青提茉莉', '茶饮', chabaidao],
    ['cb-watermelon', '茶百道', '西瓜啵啵', '茶饮', chabaidao],
    ['mx-lemon', '蜜雪冰城', '冰鲜柠檬水', '饮品', 'https://www.mxbc.com/#d1'],
    ['alittle-jasmine', '一点点', '六窨茉莉奶绿', '奶茶', alittle],
    ['alittle-milk', '一点点', '奶茶', '奶茶', alittle]
  ].map(([id, brand, drinkName, category, source]) => ({ id, brand, drinkName, category, source,
    variants: variantsByProduct.get(productKey(brand, drinkName)) ?? [] }))
    .concat(verifiedMenu.map(({ id, brand, drinkName, category, source, archive }) => ({ id, brand, drinkName, category, source, archive,
      variants: variantsByProduct.get(productKey(brand, drinkName)) ?? [] })))
    .map((item) => [item.id, item])).values()]
};

export async function readSharedCatalog(filename) {
  if (!filename) return builtIn;
  let file;
  try {
    const raw = await readFile(filename, 'utf8');
    if (raw.length > 750_000) throw new Error('catalog too large');
    file = JSON.parse(raw);
  } catch (error) { throw new Error('无法读取配置的品牌资料库。', { cause: error }); }
  if (typeof file?.revision !== 'string' || !file.revision.trim() || file.revision.length > 40 ||
      !Array.isArray(file.entries) || file.entries.length > 1500) throw new Error('品牌资料库结构无效。');
  const ids = new Set();
  for (const entry of file.entries) {
    const valid = (text, max) => typeof text === 'string' && !!text.trim() && text.length <= max;
    if (!entry || !valid(entry.id, 64) || !/^[a-z0-9-]+$/.test(entry.id) || ids.has(entry.id) ||
        !valid(entry.brand, 40) || !valid(entry.drinkName, 60) || !valid(entry.category, 24) ||
        !valid(entry.source, 350) || new URL(entry.source).protocol !== 'https:' ||
        (entry.variants !== undefined && (!Array.isArray(entry.variants) || entry.variants.length > 12))) {
      throw new Error('品牌资料库含无效资料。');
    }
    ids.add(entry.id);
  }
  return file;
}

const directoryIndexes = new WeakMap();
function indexDirectory(catalog) {
  const marks = new Map();
  const entries = catalog.entries.map(({ id, brand, drinkName, category, source, variants, archive }) => {
    if (!marks.has(brand)) marks.set(brand, brandDisplay(brand));
    const terms = [brand, ...brandAliases(brand)].map((name) => searchKey(name + ' ' + drinkName));
    const compactRow = { id, brand, drinkName, category, source, variants, archive: archive === true };
    return { row: { ...compactRow, mark: marks.get(brand) }, compactRow, terms };
  });
  const unlisted = brands.filter(({ name }) => !marks.has(name)).map(({ name }) => ({
    group: { name, mark: brandDisplay(name), initial: brandInitial(name), items: [] },
    terms: [name, ...brandAliases(name)].map(searchKey), online: isOnlineBrand(name)
  }));
  return { entries, unlisted, categories: [...new Set(catalog.entries.map((item) => item.category))].sort() };
}

export function searchSharedCatalog(catalog, query, category, compact = false, onlineOnly = false, { brand = null, summaries = false } = {}) {
  if (!directoryIndexes.has(catalog)) directoryIndexes.set(catalog, indexDirectory(catalog));
  const { entries: indexed, unlisted, categories } = directoryIndexes.get(catalog);
  const needle = searchKey(query);
  const entries = compact || summaries ? null : [];
  const groups = new Map();
  for (const { row, compactRow, terms } of indexed) {
    if ((brand !== null && row.brand !== brand) || (category && row.category !== category) ||
        (needle && !terms.some((term) => term.includes(needle)))) continue;
    let group = groups.get(row.brand);
    if (!group) {
      group = { name: row.brand, mark: row.mark, initial: brandInitial(row.brand), ...(summaries ? { count: 0 } : { items: [] }) };
      groups.set(row.brand, group);
    }
    if (summaries) group.count++;
    else group.items.push(compact ? compactRow : row);
    entries?.push(row);
  }
  if (!category) {
    for (const { group, terms, online } of unlisted) {
      if (brand !== null && group.name !== brand || onlineOnly && !needle && !online && brand === null) continue;
      if (!needle || terms.some((term) => term.includes(needle))) {
        const { items, ...summary } = group;
        groups.set(group.name, summaries ? { ...summary, count: 0 } : group);
      }
    }
  }
  return { revision: catalog.revision, categories, ...(entries ? { entries } : {}), brands: [...groups.values()] };
}
