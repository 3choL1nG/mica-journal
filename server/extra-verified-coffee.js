const coffee = '咖啡';
const tea = '茶饮';
const milkTea = '奶茶';
const other = '饮品';

const timsFiling = 'https://ir.timschina.com/static-files/cb54f5dc-4793-4c5f-9ade-c8cf6aa6c995#page=57';
const timsSummer = 'https://ir.timschina.com/static-files/7f4fdf4e-9ad6-46ab-bb5a-b0acd36fdf1d';
const timsOatly = 'https://ir.timschina.com/news-releases/news-release-details/tims-china-announces-partnership-oatly-rtd-oatmilk-latte';
const timsGallery = 'https://www.timschina.com/img/chanpin/%E4%BA%A7%E5%93%81';

const mstand = 'https://www.mstand.cn/productinfo/';
const mstandList = 'https://mstand.cn/ProductInfoCategory?categoryId=575736';
const mstandMatcha = 'https://www.sina.cn/news/detail/5300351349294501.html';
const mstandMatchaImage = 'https://wx3.sinaimg.cn/middle/006VpOcagy1idavrd3u27j33uw557qv6.jpg';
const mstandPlum = 'https://www.sina.cn/news/detail/4906290009081753.html';
const manner = 'https://www.wearemanner.com/';
const mannerCdn = 'https://cdn.wearemanner.com/themes/sh.manner/public/assets/images/all/';
const mannerMorandi = 'https://www.sina.cn/news/detail/5325030003317962.html';
const peetsClassic = 'https://www.sina.cn/news/detail/5359748985128623.html';
const peetsWinter = 'https://www.sina.cn/news/detail/5361817615863776.html';
const peetsWinterImage = 'https://wx1.sinaimg.cn/middle/006Ws80kgy1iiqdox5nkaj31401hchdv.jpg';
const peetsVoyage = 'https://www.sina.cn/news/detail/5352504342610373.html';
const peetsMatcha = 'https://www.sina.cn/news/detail/5352432991470442.html';

function menu(brand, rows) {
  return rows.map(([id, drinkName, category, source, attributes = {}]) => ({
    id, brand, drinkName, category, source, ...attributes
  }));
}

// 菜单图为中国运营方 2025 年报第 50 正文页。热量只对应中杯 12oz 原配方。
const timsNutrition = [
  ['brewed', '鲜萃黑咖', coffee, 26],
  ['americano', '美式', coffee, 11, '4'],
  ['dark-chocolate-americano', '黑巧风味美式', coffee, 91],
  ['hawthorn-americano', '山楂美式', coffee, 99],
  ['citrus-americano', '柑橘美式', coffee, 119],
  ['cold-brew', '冷萃冰咖啡', coffee, 12],
  ['coconut-cold-brew', '生椰冷萃', coffee, 184],
  ['latte', '拿铁', coffee, 163, '5'],
  ['oat-latte', '燕麦拿铁', coffee, 131],
  ['coconut-latte', '生椰拿铁', coffee, 181],
  ['buffalo-latte', '水牛乳拿铁', coffee, 168],
  ['flat-white', '澳白', coffee, 164],
  ['oat-flat-white', '燕麦澳白', coffee, 152],
  ['double-double-latte', '加倍浓醇拿铁', coffee, 179],
  ['spanish-latte', '不止拿铁', coffee, 311],
  ['black-tea', '鲜萃红茶', tea, 4],
  ['black-tea-latte', '鲜萃红茶拿铁', milkTea, 171],
  ['cocoa-latte', '可可拿铁', other, 169],
  ['matcha-latte', '抹茶拿铁', milkTea, 129],
  ['lemon-sparkling', '柠檬气泡饮', other, 132]
].map(([id, drinkName, category, energy, photo]) => {
  const icedOnly = ['cold-brew', 'coconut-cold-brew', 'lemon-sparkling'].includes(id);
  return ['tims-' + id, drinkName, category, timsFiling, {
    archive: true,
    variants: [{ cup: '中杯', volume: 355 }],
    reference: { cup: '中杯', volume: 355, recipe: (icedOnly ? '冰/' : '') + '中国区菜单 12oz 原配方', energy, approximate: true },
    ...(photo ? { imageSource: timsGallery + photo + '.png', art: 'menu-tims-' + id } : {})
  }];
});

const mannerGallery = [
  ['americano', '美式', coffee, 'espresso/Americano.jpg'],
  ['latte', '拿铁', coffee, 'espresso/Latte.jpg'],
  ['flat-white', '澳白', coffee, 'espresso/Flat White.jpg'],
  ['cappuccino', '卡布奇诺', coffee, 'espresso/Cappuccino.jpg'],
  ['cold-brew', '冷萃', coffee, 'ice/Cold Brew.jpg'],
  ['iced-chocolate', '冰巧克力', other, 'ice/Iced Cholat.jpg'],
  ['iced-latte', '冰拿铁', coffee, 'ice/Iced Latte.jpg'],
  ['iced-mocha', '冰摩卡', coffee, 'ice/Iced Mocha.jpg'],
  ['pour-ethiopia', '埃塞俄比亚手冲', coffee, 'pour/Ethiopia.jpg'],
  ['pour-honduras', '洪都拉斯手冲', coffee, 'pour/Honduras.jpg'],
  ['pour-mandheling', '曼特宁手冲', coffee, 'pour/Mandheling.jpg'],
  ['pour-yunnan', '云南手冲', coffee, "pour/Yun'nan.jpg"]
].map(([id, drinkName, category, file]) => ['manner-' + id, drinkName, category, manner, {
  imageSource: mannerCdn + file.replaceAll(' ', '%20'),
  art: 'menu-manner-' + id
}]);

export const extraVerifiedCoffee = [
  ...menu('Tims天好咖啡', [
    ...timsNutrition,
    ['tims-plum-flower-latte', '梅子花绿茶拿铁', milkTea, timsSummer, { archive: true }],
    ['tims-sakura-oolong-latte', '樱花乌龙茶拿铁', milkTea, timsSummer, { archive: true }],
    ['tims-buffalo-oriental-beauty', '水牛乳茶拿铁·东方美人', milkTea, timsSummer, { archive: true }],
    ['tims-pear-americano', '香梨美式', coffee, timsSummer, { archive: true }],
    ['tims-oatly-osmanthus', '桂花燕麦拿铁（瓶装）', coffee, timsOatly, { archive: true }],
    ['tims-oatly-black-tea', '红茶燕麦拿铁（瓶装）', tea, timsOatly, { archive: true }]
  ]),
  ...menu('Manner', [
    ...mannerGallery,
    ['manner-guava-jasmine', '芭乐茉莉气泡美式', coffee, mannerMorandi, { archive: true }],
    ['manner-yunnan-black-tea-latte', '滇红茶拿铁', milkTea, mannerMorandi, { archive: true }],
    ['manner-preserved-plum', '话梅风味冰美式', coffee, 'https://www.sina.cn/news/detail/5190762350248049.html', { archive: true }],
    ['manner-roasted-nut', '烤坚果拿铁', coffee, 'https://www.sina.cn/news/detail/5221988999894124.html', { archive: true }],
    ['manner-osmanthus-rice', '酒酿桂花拿铁', coffee, 'https://weibo.com/2/detail/5337942210907005', { archive: true }]
  ]),
  ...menu('M Stand', [
    ['mstand-latte', '拿铁', coffee, mstand + '747063.html'],
    ['mstand-flat-white', '澳白', coffee, mstand + '747063.html'],
    ['mstand-oat-latte', '燕麦拿铁', coffee, mstand + '747727.html'],
    ['mstand-cappuccino', '卡布奇诺', coffee, mstand + '747727.html'],
    ['mstand-cold-brew', '冷萃', coffee, mstand + '747721.html'],
    ['mstand-salty-cheese', '海盐芝士黑咖', coffee, mstand + '747738.html'],
    ['mstand-toffee-cheese', '太妃芝士奶咖', coffee, mstand + '747738.html'],
    ['mstand-roasted-nut', '香烤坚果拿铁', coffee, mstand + '747735.html'],
    ['mstand-coconut-latte', '浓郁椰香拿铁', coffee, mstand + '747732.html'],
    ['mstand-fresh-coconut', '鲜椰冰咖', coffee, mstand + '756215.html'],
    ['mstand-coconut-dirty', '生椰Dirty', coffee, mstand + '756214.html'],
    ['mstand-lime-soda', '青柠气泡特饮', other, mstandList],
    ['mstand-peach-black-tea', '水蜜桃冰红茶', tea, mstandList],
    ['mstand-brown-sugar-oat', '黑糖燕麦奶', other, mstandList],
    ['mstand-oat-cookie-latte', '燕麦曲奇拿铁', coffee, mstand + '747751.html'],
    ['mstand-cement-cookie-latte', '水泥曲奇拿铁', coffee, mstand + '747751.html'],
    ['mstand-orange-americano', '冰摇香橙美式', coffee, mstandList],
    ['mstand-grapefruit-sparkling', '西柚气泡冰咖', coffee, mstand + '747742.html'],
    ['mstand-matcha-cheesecake-latte', '抹茶半熟芝士拿铁', milkTea, mstandMatcha, { archive: true, imageSource: mstandMatchaImage, art: 'menu-mstand-matcha-cheesecake-latte' }],
    ['mstand-matcha-latte', '抹茶拿铁', milkTea, mstandMatcha, { imageSource: mstandMatchaImage, art: 'menu-mstand-matcha-latte' }],
    ['mstand-cream-plum-latte', '奶油话梅拿铁', coffee, mstandPlum, { archive: true }],
    ['mstand-plum-sparkling-americano', '话梅气泡美式', coffee, mstandPlum, { archive: true }],
    ['mstand-cream-plum', '奶油话梅特饮', other, mstandPlum, { archive: true }]
  ]),
  ...menu('皮爷咖啡', [
    ['peets-latte', '拿铁', coffee, peetsClassic],
    ['peets-flat-white', '澳白', coffee, peetsClassic],
    ['peets-cappuccino', '卡布奇诺', coffee, peetsClassic],
    ['peets-matcha-latte', '抹茶拿铁', milkTea, peetsMatcha],
    ['peets-toffee-hazelnut-latte', '太妃烤榛果风味拿铁', coffee, peetsWinter, { imageSource: peetsWinterImage, art: 'menu-peets-toffee-hazelnut-latte' }],
    ['peets-earl-grey-latte', '法式伯爵风味拿铁', coffee, peetsWinter, { imageSource: peetsWinterImage, art: 'menu-peets-earl-grey-latte' }],
    ['peets-red-apple-americano', '意式红心苹果美式', coffee, peetsWinter, { imageSource: peetsWinterImage, art: 'menu-peets-red-apple-americano' }],
    ['peets-blue-cold-brew', '深蓝冰海冷萃', coffee, peetsVoyage, { archive: true }],
    ['peets-blue-coconut', '蔚蓝海风沁椰', other, peetsVoyage, { archive: true }],
    ['peets-pistachio-island-latte', '翡翠浮屿拿铁', coffee, peetsVoyage, { archive: true }],
    ['peets-golden-voyage-latte', '炽金航线拿铁', coffee, peetsVoyage, { archive: true }],
    ['peets-salted-cheese-matcha', '咸法酪千目抹茶拿铁', milkTea, peetsMatcha, { archive: true }],
    ['peets-matcha-frappe', '抹茶爽冰乐', tea, peetsMatcha, { archive: true }]
  ])
];
