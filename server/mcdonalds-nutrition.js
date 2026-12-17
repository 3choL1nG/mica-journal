// 麦当劳中国各产品页的单份能量（kJ）。保留原始单位与对应规格，不能从碳水化合物反推糖量。
const servings = {
  s: '小杯', m: '中杯', l: '大杯', cup: '一杯', box: '1盒', standard: '标准份'
};
const menu = {
  麦咖啡: {
    冰奶铁: ['Iced-Nai-Tie', { s: 358, m: 618, l: 678 }],
    热奶铁: ['Hot-Nai-Tie', { s: 559, m: 779, l: 1040 }],
    冰燕麦奶铁: ['Iced-Oatly-Nai-Tie', { s: 322, m: 554, l: 608 }],
    热燕麦奶铁: ['Hot-Oatly-Nai-Tie', { s: 500, m: 697, l: 929 }],
    冰美式: ['Iced-Americano', { s: 41, m: 54, l: 60 }],
    热美式: ['Hot-Americano', { s: 41, m: 54, l: 60 }],
    冰焦糖玛奇朵: ['Iced-Caramel-Macchiato-2', { m: 618 }],
    热焦糖玛奇朵: ['Hot-Caramel-Macchiato-2', { m: 698 }],
    卡布奇诺: ['Cappuccino', { m: 698, l: 932 }],
    冰浓浓燕麦黑巧: ['Iced-OATLY-Chocolate', { m: 500, l: 547 }],
    热浓浓燕麦黑巧: ['Hot-OATLY-Chocolate', { m: 655, l: 893 }],
    冰浓浓抹茶牛奶: ['Iced-Matcha-Milk', { m: 821, l: 1004 }],
    热浓浓抹茶牛奶: ['Hot-Matcha-Milk', { m: 996, l: 1393 }],
    冰燕麦奶: ['Iced-Oatly-Milk', { s: 547, m: 833, l: 1000 }],
    热燕麦奶: ['Hot-Oatly-Milk-3', { s: 547, m: 655, l: 893 }],
    冰浓浓黑巧: ['iced-Dark-Chocolate', { m: 563, l: 617 }],
    热浓浓黑巧: ['Hot-Dark-Chocolate', { m: 738, l: 1006 }],
    冰牛奶: ['Iced-Milk', { s: 617, m: 939, l: 1127 }],
    热牛奶: ['Hot-Milk-3', { s: 617, m: 738, l: 1006 }],
    浓浓抹茶雪冰: ['Matcha-Frappe', { m: 1208, l: 1418 }],
    浓浓黑巧雪冰: ['Dark-Chocolate-Frappe', { m: 1501, l: 1857 }],
    抹茶阿芙佳朵: ['Matcha-Affogato', { cup: 613 }],
    咖啡阿芙佳朵: ['Affogato', { cup: 583 }]
  },
  麦当劳: {
    可口可乐: ['Coca-Cola', { s: 446, m: 616, l: 936 }],
    无糖可口可乐: ['Coca-Cola-Zero', { s: 0, m: 0, l: 0 }],
    阳光柠檬红茶: ['Fuze-Tea', { s: 354, m: 488, l: 743 }],
    雪碧: ['Sprite', { s: 319, m: 440, l: 669 }],
    '怡泉+C': ['%E6%80%A1%E6%B3%89C', { m: 461, l: 701 }],
    阳光橙麦炫酷: ['Drink-16', { standard: 955 }],
    美汁源黄金橙橙: ['Minute-Maid-Sunshine-Orange-Juice-2', { m: 691 }],
    '100%苹果汁': ['Minute-Maid-100-Apple-Juice', { box: 368 }],
    优品豆浆: ['Soybean-Milk', { s: 633, l: 844 }],
    '纯牛奶（盒装）': ['Drink-11', { standard: 541 }],
    锡兰红茶: ['Hot-Tea', { standard: 8 }],
    纯悦: ['Drinking-Water-2', { standard: 0 }]
  }
};

export function mcdonaldsNutrition({ brand, drinkName, id }) {
  const item = menu[brand]?.[drinkName];
  if (!Array.isArray(item)) return;
  const [path, energyKJ] = item;
  const source = 'https://www.mcdonalds.com.cn/product/' + path;
  const temperature = /^[冰热]/.test(drinkName) ? drinkName[0] + '/' : '';
  return Object.entries(energyKJ).map(([size, value]) => ({
    id: id + '-' + size + '-20261216', cup: servings[size], source,
    recipe: temperature + '中国区原配方', approximate: true, energy: Math.round(value / 4.184 * 10) / 10
  }));
}
