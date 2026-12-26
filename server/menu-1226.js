// 台湾门店标示的整杯总糖（克）和热量（千卡），依次为大杯、中杯。缺项不折算。
const tea = [
  ['yogurt-green-tea', '优多绿茶', '茶饮', '正常冰', '少糖', 72, 330],
  ['yogurt-green-tea-with-aloe-jelly', '芦荟优多绿茶', '茶饮', '正常冰', '微糖', 88, 368],
  ['Probiotics-Green-Tea', '益生菌纤维绿茶', '茶饮', '正常冰', '少糖', 46, 245, 31, 175],
  ['Passion-fruit-yogurt-green-tea', '优多百香绿茶', '茶饮', '正常冰', '微糖', 91, 446],
  ['lemon-green-tea', '柠檬绿茶', '茶饮', '正常冰', '少糖', 47, 202, 31, 133],
  ['longan-tea', '桂圆茶', '茶饮', '温', '无糖', 65, 290, 49, 217],
  ['finest-green-tea', '特级绿茶', '茶饮', '正常冰', '少糖', 46, 205, 30, 135],
  ['plum-green-tea', '梅子绿茶', '茶饮', '正常冰', '少糖', 46, 202, 30, 133],
  ['Probiotics-Milk-Tea', '益生菌纤维奶茶', '奶茶', '正常冰', '少糖', 56, 694, 37, 471],
  ['Probiotics-Black-Tea', '益生菌纤维红茶', '茶饮', '正常冰', '少糖', 49, 251, 32, 179],
  ['lemon-plum-green-tea', '情人茶', '茶饮', '正常冰', '少糖', 45, 193, 30, 127],
  ['oolong-green-tea', '乌龙绿茶', '茶饮', '正常冰', '少糖', 51, 226, 34, 149],
  ['ceylon-black-tea', '锡兰红茶', '茶饮', '正常冰', '少糖', 48, 211, 32, 139],
  ['premium-oolong-tea', '极品菁茶', '茶饮', '正常冰', '少糖', 51, 226, 34, 149],
  ['taiwan-four-seasons-oolong-tea', '原乡四季', '茶饮', '正常冰', '半糖', 28, 128, 18, 84],
  ['finest-puer-tea', '特选普洱', '茶饮', '正常冰', '少糖', 46, 202, 30, 133],
  ['finest-mountain-tea', '严选高山茶', '茶饮', '正常冰', '少糖', 51, 226, 34, 149],
  ['Red-Bean-Milk-Tea', '相思红豆奶茶', '奶茶', '正常冰', '半糖', 58, 617, 43, 490],
  ['Brown-Sugar-Milk-Tea', '琥珀黑糖奶茶', '奶茶', '正常冰', '无糖', 63, 518, 43, 367],
  ['Green-Tea-Jelly-Milk-Tea', '茶冻奶绿', '奶茶', '正常冰', '少糖', 92, 665],
  ['pearl-milk-tea', '珍珠奶茶', '奶茶', '正常冰', '少糖', 50, 720, 33, 475],
  ['ceylon-black-milk-tea', '锡兰奶红', '奶茶', '正常冰', '少糖', 56, 654, 37, 431],
  ['oolong-milk-tea', '乌龙奶茶', '奶茶', '正常冰', '少糖', 58, 633, 38, 417],
  ['finest-green-milk-tea', '特级奶绿', '奶茶', '正常冰', '少糖', 54, 620, 36, 409],
  ['grass-jelly-milk-tea', '仙草冻奶茶', '奶茶', '正常冰', '少糖', 59, 469, 39, 309],
  ['coconut-jelly-milk-tea', '椰果奶茶', '奶茶', '正常冰', '少糖', 65, 538, 43, 354],
  ['pudding-milk-tea', '布丁奶茶', '奶茶', '正常冰', '少糖', 70, 613, 34, 355],
  ['coffee-jelly-milk-tea', '咖啡冻奶茶', '奶茶', '正常冰', '少糖', 92, 665, 49, 389],
  ['mini-pearl-milk-tea', '粉圆奶茶', '奶茶', '正常冰', '少糖', 59, 674, 39, 445],
  ['honey-milk-tea', '蜜香奶茶', '奶茶', '正常冰', '少蜜', 72, 737, 48, 486],
  ['sesame-milk-tea', '芝麻奶茶', '奶茶', '正常冰', '少糖', 58, 737],
  ['Red-Bean-with-Fresh-Milk', '相思红豆鲜奶茶', '奶茶', '正常冰', '半糖', 64, 485, 46, 377],
  ['fresh-milk-tea', '红茶拿铁', '奶茶', '正常冰', '少糖', 61, 375, 40, 247],
  ['pearl-tea-with-fresh-milk', '珍珠红茶拿铁', '奶茶', '正常冰', '少糖', 58, 636, 34, 401],
  ['winter-melon-tea-with-fresh-milk', '鲜奶冬瓜', '奶茶', '正常冰', '微糖', 56, 322],
  ['Orange-Green-Tea', '柳橙绿', '茶饮', '正常冰', '半糖', 93, 403],
  ['kumquat-lemon-juice', '金桔柠檬', '饮品', '正常冰', '少糖', 48, 211, 31, 139],
  ['lemon-black-tea', '柠檬红茶', '茶饮', '正常冰', '少糖', 49, 208, 32, 137],
  ['lemon-juice', '柠檬汁', '饮品', '正常冰', '少糖', 47, 205, 31, 135],
  ['kumquat-juice', '桔茶', '茶饮', '正常冰', '少糖', 49, 202, 32, 133],
  ['Passion-fruit-green-tea', '百香果绿茶', '茶饮', '正常冰', '少糖', 71, 399],
  ['winter-melon-tea', '冬瓜茶', '茶饮', '正常冰', '半糖', 59, 261],
  ['winter-melon-oolong-tea', '冬瓜菁茶', '茶饮', '正常冰', '半糖', 67, 291],
  ['lemon-winter-melon-tea', '冬瓜柠檬', '茶饮', '正常冰', '半糖', 61, 261],
  ['lemon-yogurt-drink', '优多柠檬', '饮品', '正常冰', '少糖', 73, 333],
  ['longan-fresh-milk-tea', '桂圆鲜奶茶', '奶茶', '温', '无糖', 65, 405, 49, 309]
].map(([slug, drinkName, category, temperature, sweetness, sugar, energy, mediumSugar, mediumEnergy]) => {
  const id = 'cs-' + slug.toLowerCase();
  const source = 'https://www.chingshin.tw/product/' + slug;
  const serving = (size, cup, sugar, energy) => ({
    id: id + '-' + size + '-20261226', source, cup, sugar, energy, exactRecipe: true,
    recipe: ['台湾门店', temperature, sweetness].join('/')
  });
  const servings = [serving('l', '大杯', sugar, energy)];
  if (mediumSugar != null) servings.push(serving('m', '中杯', mediumSugar, mediumEnergy));
  return { id, brand: '清心福全', drinkName, category, source, archive: true, servings };
});

const coffee = [
  ['c85-0', 'UBE云朵咖啡'],
  ['c85-1', 'UBE云朵蜜桃荔枝美式'],
  ['c85-2', '桑椹冰美式'],
  ['c85-3', '芭乐西西里咖啡'],
  ['c85-4', '葡萄冰美式'],
  ['c85-5', '荔枝冰美式'],
  ['c85-6', '椪柑冰美式'],
  ['c85-7', '蜜桃冰美式'],
  ['c85-8', '特浓招牌咖啡'],
  ['c85-9', '拿铁咖啡'],
  ['c85-10', '招牌咖啡'],
  ['c85-11', '美式咖啡'],
  ['c85-12', '就是海岩咖啡']
].map(([id, drinkName]) => ({
  id, brand: '85度C', drinkName, category: '咖啡', archive: true,
  source: 'https://www.85cafe.com/Product.php?datatid=9'
}));

const pacific = [
  ['white', '澳白', '咖啡'], ['oatly', '燕麦摩卡', '咖啡'], ['chillino', '草莓香蕉冰沙', '饮品'],
  ['puer', '普洱茶', '茶饮'], ['caramel', '焦糖拿铁', '咖啡'], ['double', '双重巧克力碎冰沙', '饮品'],
  ['matcha', '特级抹茶拿铁', '奶茶']
].map(([key, drinkName, category]) => ({
  id: 'pacific-' + key, brand: '太平洋咖啡', drinkName, category, archive: true,
  source: 'https://www.pacificcoffee.com/drink/index.html'
}));

export const regionalMenu = [...tea, ...coffee, ...pacific];
