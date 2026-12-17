const mccafe = 'https://www.mcdonalds.com.cn/product/mccafe';
const kcoffee = 'https://ir.yumchina.com/system/files-encrypted/nasdaq_kms/assets/2024/11/04/2-59-33/YUMC_24Q3_PPT_final_CN.pdf';
const costa = 'https://www.coca-cola.com/cn/zh/brands/costa-coffee';
const orientalLeaf = 'https://www.nongfuspring.com/mobile/goods/detail-all.html?id=1&pid=2';
const teaPi = 'https://www.nongfuspring.com/mobile/goods/detail-all.html?id=1&pid=3';
const genki = 'https://www.yuanqisenlin.com/index.html?news=proc';
const suntory = 'https://www.suntory.com/business/china/';

export const publicBrands = [
  { name: '麦咖啡', initial: 'M', aliases: ['McCafé', 'McCafe', '麦当劳麦咖啡'], source: mccafe },
  { name: '肯悦咖啡', initial: 'K', aliases: ['KCOFFEE', '肯德基咖啡'], source: kcoffee },
  { name: 'COSTA咖世家', initial: 'C', aliases: ['COSTA', '咖世家', 'Costa Coffee'], source: costa },
  { name: '东方树叶', initial: 'D', aliases: ['农夫山泉东方树叶'], source: orientalLeaf },
  { name: '茶π', initial: 'C', aliases: ['茶派', '农夫山泉茶π'], source: teaPi },
  { name: '元气森林', initial: 'Y', aliases: ['元気森林', 'Genki Forest'], source: genki },
  { name: '外星人', initial: 'W', aliases: ['元气森林外星人', 'Alienergy'], source: genki },
  { name: '好自在', initial: 'H', aliases: ['元气森林好自在'], source: genki },
  { name: '三得利', initial: 'S', aliases: ['Suntory'], source: suntory }
];

function products(brand, prefix, category, source, rows) {
  return rows.map(([key, drinkName]) => ({ id: prefix + '-' + key, brand, drinkName, category, source }));
}

export const publicMenu = [
  ...products('麦咖啡', 'mccafe', '咖啡', mccafe, [
    ['iced-milk-latte', '冰奶铁'], ['hot-milk-latte', '热奶铁'],
    ['iced-oat-latte', '冰燕麦奶铁'], ['hot-oat-latte', '热燕麦奶铁'],
    ['iced-americano', '冰美式'], ['hot-americano', '热美式'],
    ['iced-caramel-macchiato', '冰焦糖玛奇朵'], ['hot-caramel-macchiato', '热焦糖玛奇朵'],
    ['cappuccino', '卡布奇诺'], ['espresso', '浓缩咖啡'], ['brewed-coffee', '鲜萃咖啡']
  ]),
  ...products('麦咖啡', 'mccafe', '饮品', mccafe, [
    ['iced-oat-chocolate', '冰浓浓燕麦黑巧'], ['hot-oat-chocolate', '热浓浓燕麦黑巧'],
    ['iced-matcha-milk', '冰浓浓抹茶牛奶'], ['hot-matcha-milk', '热浓浓抹茶牛奶'],
    ['iced-oat-milk', '冰燕麦奶'], ['hot-oat-milk', '热燕麦奶'],
    ['iced-chocolate', '冰浓浓黑巧'], ['hot-chocolate', '热浓浓黑巧'],
    ['iced-milk', '冰牛奶'], ['hot-milk', '热牛奶'],
    ['matcha-frappe', '浓浓抹茶雪冰'], ['chocolate-frappe', '浓浓黑巧雪冰']
  ]),
  { id: 'kcoffee-original-chicken-latte', brand: '肯悦咖啡', drinkName: '吮指原味鸡风味拿铁',
    category: '咖啡', source: kcoffee, archive: true },
  ...products('COSTA咖世家', 'costa-rtd', '咖啡', costa, [
    ['latte', '醇正拿铁浓咖啡饮料'], ['americano', '纯萃美式浓咖啡饮料'],
    ['gold-latte', '金妃拿铁浓咖啡饮料'], ['mocha', '浓醇风味摩卡浓咖啡饮料'],
    ['coconut-latte', '生椰拿铁咖啡饮料'], ['oat-latte', '燕麦拿铁咖啡饮料'],
    ['oat-mocha', '燕麦摩卡咖啡饮料'], ['vanilla-cheese-latte', '丝绒拿铁香草芝士味浓咖啡饮料'],
    ['hazelnut-white-chocolate-latte', '丝绒拿铁榛果白巧味浓咖啡饮料']
  ]),
  ...products('COSTA咖世家', 'costa-rtd', '奶茶', costa, [
    ['peach-oolong', '白桃乌龙味轻乳茶奶茶饮料'], ['grape-jasmine', '葡萄茉莉味轻乳茶奶茶饮料'],
    ['coconut-oolong', '生椰乌龙味轻乳茶奶茶饮料']
  ]),
  ...products('东方树叶', 'oriental-leaf', '茶饮', orientalLeaf, [
    ['jasmine', '茉莉花茶'], ['green-mandarin-puer', '青柑普洱'], ['dark-oolong', '黑乌龙'],
    ['green-tea', '绿茶'], ['black-tea', '红茶'], ['oolong', '乌龙茶'],
    ['osmanthus-oolong', '桂花乌龙茶'], ['longjing', '龙井新茶']
  ]),
  ...products('茶π', 'tea-pi', '茶饮', teaPi, [
    ['peach-oolong', '蜜桃乌龙茶'], ['lemon-black-tea', '柠檬红茶'],
    ['green-grape-oolong', '青提乌龙茶'], ['jasmine-lemon', '茉莉花柠檬茶']
  ]),
  ...products('元气森林', 'genki-soda', '饮品', genki, [
    ['peach', '白桃味气泡水'], ['cola', '可乐味气泡水'], ['grape', '爆汁葡萄气泡水'],
    ['lime', '冰爆小青柠气泡水'], ['orange', '维C橙味气泡水']
  ]),
  ...products('元气森林', 'genki-iced-tea', '茶饮', genki, [
    ['lemon', '冰茶·冰爆柠檬'], ['peach-jasmine', '冰茶·白桃茉莉'],
    ['grapefruit', '冰茶·葡萄柚绿茶'], ['plum-jasmine', '冰茶·青梅茉莉']
  ]),
  ...products('外星人', 'alienergy', '饮品', genki, [
    ['lychee', '荔枝海盐口味电解质水'], ['lime', '青柠口味电解质水'], ['peach', '白桃口味电解质水'],
    ['grapefruit-low-sugar', '西柚口味电解质水（低糖版）'],
    ['lime-low-sugar', '青柠口味电解质水（低糖版）'], ['coconut-low-sugar', '椰子口味电解质水（低糖版）'],
    ['vitamin-c-lemon', '维C水·西西里柠檬'], ['vitamin-c-cherry', '维C水·车厘子蔓越莓'],
    ['vitamin-b-citrus', '维B水·柑橘口味'], ['vitamin-b-grape', '维B水·阳光青提口味']
  ]),
  ...products('好自在', 'haozizai', '饮品', genki, [
    ['red-bean', '红豆薏米水'], ['red-date', '红枣枸杞水'],
    ['mung-bean', '清爽绿豆水'], ['pear', '金银花雪梨水']
  ]),
  ...products('三得利', 'suntory', '茶饮', suntory, [['oolong', '乌龙茶']])
];
