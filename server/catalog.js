import { createHash } from 'node:crypto';
import { verifiedMenu, chageeNutrition } from './verified-menu.js';
import { mcdonaldsNutrition } from './mcdonalds-nutrition.js';
import { referenceBrands } from './reference-brand-additions.js';
import { publicBrands } from './additional-public-brands.js';
import { observedReferenceBrands, observedOnlineBrandNames, observedPickerBrandNames } from './observed-reference-brands.js';

const starterBrands = [
  { name: '瑞幸咖啡', drinks: ['生椰拿铁', '标准美式', '丝绒拿铁', '澳瑞白'] },
  { name: '星巴克', drinks: ['拿铁', '美式咖啡', '摩卡', '焦糖玛奇朵', '卡布奇诺', '摩卡星冰乐', '牛奶', '抹茶拿铁'] },
  { name: 'Manner', drinks: ['拿铁', '美式', '澳白', '桂花拿铁'] },
  { name: '库迪咖啡', drinks: ['美式', '拿铁', '生椰拿铁', '潘帕斯蓝生椰拿铁'] },
  { name: '喜茶', drinks: ['多肉葡萄', '芝芝莓莓', '纯绿妍茶后', '多肉芒芒'] },
  { name: '霸王茶姬', drinks: ['伯牙绝弦', '去云南', '青青糯山', '花田乌龙'] },
  { name: '奈雪的茶', drinks: ['霸气芝士草莓', '霸气芝士葡萄', '茉莉初雪'] },
  { name: '古茗', drinks: ['超A芝士葡萄', '大叔奶茶', '茉莉奶绿'] },
  { name: '茶百道', drinks: ['杨枝甘露', '豆乳玉麒麟', '茉莉奶绿', '招牌芋圆奶茶'] },
  { name: '蜜雪冰城', drinks: ['冰鲜柠檬水', '珍珠奶茶', '蜜桃四季春', '棒打鲜橙'] },
  { name: '一点点', drinks: ['六窨茉莉奶绿', '奶茶'] },
  { name: '春阳茶事', drinks: [] }
];

const brandMenus = new Map(starterBrands.map(({ name, drinks }) => [name, new Set(drinks)]));
for (const { brand, drinkName } of verifiedMenu) {
  if (!brandMenus.has(brand)) brandMenus.set(brand, new Set());
  brandMenus.get(brand).add(drinkName);
}
const brandKey = (name) => name.normalize('NFKC').trim().toLowerCase();
const metadata = new Map();
for (const item of [...observedReferenceBrands, ...referenceBrands, ...publicBrands]) {
  const name = item.name === 'COSTA咖世家' ? 'COSTA' : item.name;
  const key = brandKey(name);
  const prior = metadata.get(key);
  const aliases = [...new Set([...(prior?.aliases ?? []), ...(item.aliases ?? []), ...(name === item.name ? [] : [item.name])])];
  metadata.set(key, { ...prior, ...item, name, aliases });
}
const existingBrands = new Set([...brandMenus.keys()].map(brandKey));
for (const [key, { name }] of metadata) {
  if (!existingBrands.has(key)) brandMenus.set(name, new Set());
}
export const brandAliases = (name) => metadata.get(brandKey(name))?.aliases ?? [];
const pickerNames = new Set(observedPickerBrandNames.map(brandKey));
const onlineNames = new Set(observedOnlineBrandNames.map(brandKey));
const collectionHas = (collection, name, aliases) => [name, ...aliases].some((label) => collection.has(brandKey(label)));
export const isOnlineBrand = (name) => collectionHas(onlineNames, name, brandAliases(name));
export const brands = [...brandMenus].map(([name, drinks]) => {
  const aliases = brandAliases(name);
  const browseInPicker = drinks.size || collectionHas(pickerNames, name, aliases);
  return { name, drinks: [...drinks], ...(aliases.length ? { aliases } : {}), ...(browseInPicker ? {} : { entryPicker: false }) };
});

const brandGroups = new Map([['瑞幸咖啡', 'R'], ['星巴克', 'X'], ['Manner', 'M'], ['库迪咖啡', 'K'], ['喜茶', 'X'],
  ['霸王茶姬', 'B'], ['奈雪的茶', 'N'], ['古茗', 'G'], ['茶百道', 'C'], ['蜜雪冰城', 'M'], ['一点点', 'Y'], ['春阳茶事', 'C'],
  ['书亦烧仙草', 'S'], ['甜啦啦', 'T'], ['幸运咖', 'X'], ['挪瓦咖啡', 'N'], ['沪上阿姨', 'H'], ['益禾堂', 'Y'],
  ['柠季', 'N'], ['茶颜悦色', 'C'], ['乐乐茶', 'L'], ['7分甜', 'Q'], ['茉莉奶白', 'M'], ['皮爷咖啡', 'P']]);
export const brandInitial = (name) => brandGroups.get(name) ?? metadata.get(brandKey(name))?.initial ?? (name.match(/^[A-Za-z]/)?.[0].toUpperCase() || '#');

const starbucksCups = [{ cup: '中杯', volume: 355 }, { cup: '大杯', volume: 473 }, { cup: '特大杯', volume: 591 }];
export const unbranded = [{ brand: '', drinkName: '矿泉水', category: '水' }, { brand: '', drinkName: '豆奶', category: '饮品' }];
const productKey = (brand, name) => [brand, name].map((part) => part.normalize('NFKC').trim().toLowerCase()).join('\0');
const officialProducts = new Map(verifiedMenu.map((item) => [productKey(item.brand, item.drinkName), item]));
export const officialProduct = (brand, drinkName) => officialProducts.get(productKey(brand, drinkName));

export const builtInProducts = [...unbranded, ...brands.flatMap(({ name: brand, drinks }) => drinks.map((drinkName) => {
  const official = officialProduct(brand, drinkName);
  const category = official?.category ?? (
    ['牛奶', '冰鲜柠檬水'].includes(drinkName) ? '饮品' :
    /咖啡|Manner/.test(brand) || (brand === '星巴克' && drinkName !== '抹茶拿铁') ? '咖啡' :
    /奶茶|奶绿|豆乳/.test(drinkName) || brand === '霸王茶姬' ? '奶茶' : '茶饮'
  );
  const references = official?.reference ? [{ id: official.id, source: official.source, ...official.reference }] :
    brand === '霸王茶姬' ? chageeNutrition.filter((row) => row.drinkName === drinkName) : [];
  const servings = official?.servings ?? (official && mcdonaldsNutrition(official));
  const nutrition = servings ?? references.map(({ id, ...reference }) => ({ ...reference, id: id + '-20261122' }));
  const variants = official?.variants ?? servings?.map(({ cup }) => ({ cup })) ??
    (brand === '星巴克' && official?.standardCups !== false && !['牛奶', '浓缩咖啡'].includes(drinkName) && !drinkName.endsWith('星冰乐') ? starbucksCups :
      brand === '霸王茶姬' && drinkName === '伯牙绝弦' ? [{ cup: '中杯' }, { cup: '大杯', volume: 450 }] : []);
  return { brand, drinkName, category,
    ...(nutrition.length ? { nutrition } : {}),
    ...(variants.length ? { variants } : {})
  };
}))];

const brandByAlias = new Map(brands.flatMap(({ name, aliases = [] }) => aliases.map((alias) => [brandKey(alias), brandKey(name)])));
const stampFile = (name) => 'stamps/brand-' + createHash('sha256').update(name).digest('hex').slice(0, 12) + '.png';
export const brandStamps = brands.map(({ name }) => [name, stampFile(name)]);
const stampByBrand = new Map(brandStamps.map(([name, file]) => [brandKey(name), file]));
export const brandFiles = [...stampByBrand.values()];

export function brandDisplay(name) {
  const key = brandKey(name);
  const stamp = stampByBrand.get(key) ?? stampByBrand.get(brandByAlias.get(key));
  return {
    title: name || '未填品牌', tone: 'plain', label: name ? Array.from(name).slice(0, 2).join('') : '未填',
    image: stamp ? '/assets/brands/' + stamp : '', miniImage: '',
    ...(stamp ? { remoteImage: true, generated: true } : {})
  };
}
