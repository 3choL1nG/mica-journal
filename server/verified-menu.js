import { gapMenu } from './menu-gap-1226.js';
import { extraMenu } from './menu-extra-1226.js';
import { regionalMenu } from './menu-1226.js';
import { decemberMenu } from './menu-1216.js';
import { menuAdditions } from './menu-additions.js';
import { teaMenuAdditions } from './tea-menu-additions.js';
import { officialMenuAdditions, additionalChageeRecipes } from './official-menu-additions.js';
import { seasonalMenu, recipes } from './seasonal-menu.js';
import { expandedMenu } from './expanded-menu.js';
import { extraVerifiedTea } from './extra-verified-tea.js';
import { extraVerifiedCoffee } from './extra-verified-coffee.js';
import { referenceMenu } from './reference-brand-additions.js';
import { publicMenu } from './additional-public-brands.js';

const expandedReferenceMenu = [...referenceMenu, ...publicMenu].map((item) => item.brand === 'COSTA咖世家' ?
  { ...item, brand: 'COSTA' } : item);

// 中国区品牌产品与历史菜单快照。配方数据只随明确的适用条件提供。
export const verifiedMenu = [
  {"id": "lk-coconut", "brand": "瑞幸咖啡", "drinkName": "生椰拿铁", "category": "咖啡", "source": "https://www.lkcoffee.com/products/lattes/coconut-latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/11/52155ea342784e5e92935467d921b24c.png", "art": "lk-coconut-official", "reference": {"cup": "大杯", "recipe": "冰/埃塞金烘/默认浓度/不另外加糖", "energy": 179, "caffeine": 118.4}},
  {"id": "lk-jasmine-latte", "brand": "瑞幸咖啡", "drinkName": "茉莉花香拿铁", "category": "咖啡", "source": "https://www.lkcoffee.com/products/lattes/jasmine-latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/06/08/0de4a497f3ba47fab6239bac36840385.png", "art": "lk-jasmine-latte-official", "reference": {"cup": "大杯", "recipe": "冰/埃塞金烘/默认浓度/不另外加糖/牛奶", "energy": 76, "caffeine": 236}},
  {"id": "lk-latte", "brand": "瑞幸咖啡", "drinkName": "拿铁", "category": "咖啡", "source": "https://www.lkcoffee.com/products/lattes/latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/06/08/81a3af83583a4752bf00a0e40df95e59.png", "art": "lk-latte-official", "reference": {"cup": "大杯", "recipe": "热/埃塞金烘/默认浓度/不另外加糖/牛奶", "energy": 268, "caffeine": 98.6}},
  {"id": "lk-butter", "brand": "瑞幸咖啡", "drinkName": "小黄油拿铁", "category": "咖啡", "source": "https://www.lkcoffee.com/products/lattes/butter-latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/11/f061918c5d4c4688b0b84f477f74fd21.png", "art": "lk-butter-official", "reference": {"cup": "大杯", "recipe": "冰/埃塞金烘/默认浓度/不另外加糖", "caffeine": 171.9}},
  {"id": "lk-light-coconut-jasmine", "brand": "瑞幸咖啡", "drinkName": "轻椰茉莉拿铁", "category": "咖啡", "source": "https://www.lkcoffee.com/products/lattes/light-coconut-jasmine-latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/11/0ddfaeeba9d94a1583dfb8fafcb1e28f.png", "art": "lk-light-coconut-jasmine-official", "reference": {"cup": "大杯", "recipe": "冰/意式拼配/默认浓度/不另外加糖", "energy": 120, "caffeine": 179.1}},
  {"id": "lk-velvet", "brand": "瑞幸咖啡", "drinkName": "丝绒拿铁", "category": "咖啡", "source": "https://www.lkcoffee.com/products/lattes/velvet-latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/06/08/26f156673e8f4eb6ab9fb2c0c6b68102.jpeg", "art": "lk-velvet-official", "reference": {"cup": "大杯", "recipe": "热/埃塞金烘/默认浓度/不另外加糖", "energy": 376}},
  {"id": "lk-thai-yuen-yeung", "brand": "瑞幸咖啡", "drinkName": "泰奶鸳鸯拿铁", "category": "咖啡", "source": "https://www.lkcoffee.com/products/lattes/thai-yuen-yeung-latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/08/17/7ecb19d3d2db4cf2baec8eb041689138.png", "art": "lk-thai-yuen-yeung-official", "reference": {"cup": "大杯", "recipe": "冰/不另外加糖", "caffeine": 143.1}},
  {"id": "lk-mini-cheese", "brand": "瑞幸咖啡", "drinkName": "小奶酪拿铁", "category": "咖啡", "source": "https://www.lkcoffee.com/products/lattes/mini-cheese-latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/09/07/6cd25d89b5cf40a69f38f93b2e58c776.png", "art": "lk-mini-cheese-official"},
  {"id": "lk-coconut-mango", "brand": "瑞幸咖啡", "drinkName": "生椰杨枝甘露", "category": "茶饮", "source": "https://www.lkcoffee.com/products/non-coffee/coconut-mango-pomelo-sago", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/06/11/18b64d3f2900454490805d02fa40e398.png", "art": "lk-coconut-mango-official", "reference": {"cup": "大杯", "recipe": "冰/不另外加糖/西柚粒", "energy": 176, "caffeine": 14.9}},
  {"id": "lk-classic-thai", "brand": "瑞幸咖啡", "drinkName": "经典泰奶", "category": "奶茶", "source": "https://www.lkcoffee.com/products/non-coffee/classic-thai-milk-tea", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/08/17/8796417fbf2241279bf56124441b50ca.png", "art": "lk-classic-thai-official", "reference": {"cup": "大杯", "recipe": "冰/不另外加糖", "caffeine": 137.3}},
  {"id": "lk-salted-cheese-thai", "brand": "瑞幸咖啡", "drinkName": "咸法酪泰奶", "category": "奶茶", "source": "https://www.lkcoffee.com/products/non-coffee/salted-cheese-thai-milk-tea", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/08/31/dedbf3234ca24cb9ba3c42dd17891d35.png", "art": "lk-salted-cheese-thai-official"},
  {"id": "lk-matcha-cheese", "brand": "瑞幸咖啡", "drinkName": "抹茶奶酪拿铁", "category": "茶饮", "source": "https://www.lkcoffee.com/products/non-coffee/matcha-cheese-latte", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/09/07/8939050e89864b0cad44065159ca49ab.png", "art": "lk-matcha-cheese-official"},
  {"id": "lk-americano", "brand": "瑞幸咖啡", "drinkName": "标准美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/05/26/2d5a0991ec494824bce275529e6082e2.png", "art": "lk-americano-official", "reference": {"cup": "大杯", "recipe": "冰/埃塞金烘/默认浓度/不另外加糖/无奶", "energy": 11, "caffeine": 164.3}},
  {"id": "lk-double-americano", "brand": "瑞幸咖啡", "drinkName": "加浓美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/double-americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/05/26/80e338ad3e6f49728043565ccb700416.png", "art": "lk-double-americano-official", "reference": {"cup": "大杯", "recipe": "冰/埃塞金烘/默认浓度/不另外加糖/无奶", "energy": 14, "caffeine": 198.9, "sugar": 0}},
  {"id": "lk-orange-c", "brand": "瑞幸咖啡", "drinkName": "橙C美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/orange-c-americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/11/8083ab7c6e9f4a2d8556abf6864d6c36.png", "art": "lk-orange-c-official", "reference": {"cup": "大杯", "recipe": "冰/埃塞金烘/默认浓度/不另外加糖/无气泡", "energy": 122, "caffeine": 158.4}},
  {"id": "lk-butter-americano", "brand": "瑞幸咖啡", "drinkName": "小黄油美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/butter-americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/11/3e15b9d9c55d468882b839a7684d6b28.png", "art": "lk-butter-americano-official", "reference": {"cup": "大杯", "recipe": "冰/埃塞金烘/默认浓度/不另外加糖", "energy": 173, "caffeine": 212}},
  {"id": "lk-apple-c", "brand": "瑞幸咖啡", "drinkName": "苹果C美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/apple-c-americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/11/53a095b960a04fd1b92bbe1ae45bd9ea.png", "art": "lk-apple-c-official", "reference": {"cup": "大杯", "recipe": "冰/意式拼配/不另外加糖/默认浓度", "energy": 131, "caffeine": 136.4}},
  {"id": "lk-pomelo-c", "brand": "瑞幸咖啡", "drinkName": "柚C美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/pomelo-c-americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/13/2ec3e5a946a4432e8fdf88ec07d8ac95.png", "art": "lk-pomelo-c-official", "reference": {"cup": "大杯", "recipe": "冰/埃塞金烘/默认浓度/不另外加糖/无气泡", "energy": 137, "caffeine": 184.1}},
  {"id": "lk-iced-dark-chocolate", "brand": "瑞幸咖啡", "drinkName": "全冰黑巧美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/iced-dark-chocolate-americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/07/12/4f760d6b14cd4ccfb6b4881e94211a00.png", "art": "lk-iced-dark-chocolate-official", "reference": {"cup": "16oz", "recipe": "全冰去水/不另外加糖/意式拼配/短萃浓缩", "energy": 132, "caffeine": 35.9}},
  {"id": "lk-lemon-c-sparkling", "brand": "瑞幸咖啡", "drinkName": "柠C气泡美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/lemon-c-sparkling-americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/11/cc620ca04fa3425f83a5a1f6d46b1b77.png", "art": "lk-lemon-c-sparkling-official", "reference": {"cup": "大杯", "recipe": "冰/不另外加糖/意式拼配/默认浓度", "energy": 83, "caffeine": 134}},
  {"id": "lk-fresh-cut-lemon-c", "brand": "瑞幸咖啡", "drinkName": "鲜切柠C美式", "category": "咖啡", "source": "https://www.lkcoffee.com/products/americanos/fresh-cut-lemon-c-americano", "imageSource": "https://img.luckincoffeecdn.com/luckymediaadmin/2026/11/13/b98a6caa54b74773bb955b583c01c5d5.png", "art": "lk-fresh-cut-lemon-c-official", "reference": {"cup": "超大杯", "recipe": "冰/微甜", "energy": 112, "caffeine": 116, "approximate": true}},
  {"id": "alittle-cocoa", "brand": "一点点", "drinkName": "可可芭蕾", "category": "奶茶", "source": "https://www.alittle-tea.com/ourdrinks/chewyseries/", "imageSource": "https://www.alittle-tea.com/upload/catalog_list_pic/cnL_catalog_26H20_sbbwwfmpnu.png", "art": "alittle-cocoa-official"},
  {"id": "alittle-four-season", "brand": "一点点", "drinkName": "四季奶青", "category": "奶茶", "source": "https://www.alittle-tea.com/ourdrinks/chewyseries/", "imageSource": "https://www.alittle-tea.com/upload/catalog_list_pic/cnL_catalog_26F26_ytkwtgwhnr.png", "art": "alittle-four-season-official"},
  {"id": "alittle-milk", "brand": "一点点", "drinkName": "奶茶", "category": "奶茶", "source": "https://www.alittle-tea.com/ourdrinks/chewyseries/", "imageSource": "https://www.alittle-tea.com/upload/catalog_list_pic/cnL_catalog_26F26_qtvtjqtebg.png", "art": "alittle-milk-official"},
  {"id": "alittle-jasmine", "brand": "一点点", "drinkName": "六窨茉莉奶绿", "category": "奶茶", "source": "https://www.alittle-tea.com/ourdrinks/chewyseries/", "imageSource": "https://www.alittle-tea.com/upload/catalog_list_pic/cnL_catalog_26F26_prg537mknu.png", "art": "alittle-jasmine-official"},
  {"id": "alittle-matcha", "brand": "一点点", "drinkName": "抹茶奶茶", "category": "奶茶", "source": "https://www.alittle-tea.com/ourdrinks/chewyseries/", "imageSource": "https://www.alittle-tea.com/upload/catalog_list_pic/cnL_catalog_26G10_9393ywjysd.png", "art": "alittle-matcha-official"},
  {"id": "alittle-mint", "brand": "一点点", "drinkName": "薄荷奶绿", "category": "奶茶", "source": "https://www.alittle-tea.com/ourdrinks/chewyseries/", "imageSource": "https://www.alittle-tea.com/upload/catalog_list_pic/cnL_catalog_26F26_8hmtstc9yd.png", "art": "alittle-mint-official"},
  {"id": "alittle-salt", "brand": "一点点", "drinkName": "藏青盐咸奶绿", "category": "奶茶", "source": "https://www.alittle-tea.com/ourdrinks/chewyseries/", "imageSource": "https://www.alittle-tea.com/upload/catalog_list_pic/cnL_catalog_26F26_yv8u5nv9k6.png", "art": "alittle-salt-official"},
  {"id": "alittle-ovaltine", "brand": "一点点", "drinkName": "阿华田", "category": "奶茶", "source": "https://www.alittle-tea.com/ourdrinks/chewyseries/", "imageSource": "https://www.alittle-tea.com/upload/catalog_list_pic/cnL_catalog_26F26_8r59n3cd8f.png", "art": "alittle-ovaltine-official"},
  {"id": "mx-lemon", "brand": "蜜雪冰城", "drinkName": "冰鲜柠檬水", "category": "饮品", "source": "https://www.mxbc.com/product_strength.html", "imageSource": "https://oss.mxbc.com/uploads/images/202509/4dd245e6775dafd188df1c40f1a071ed.jpg", "art": "mx-lemon-official"},
  {"id": "mx-strawberry-shake", "brand": "蜜雪冰城", "drinkName": "草莓摇摇奶昔", "category": "饮品", "source": "https://www.mxbc.com/product_strength.html", "imageSource": "https://oss.mxbc.com/uploads/images/202509/ab80419390f18a850c25a6db9de8fc5c.jpg", "art": "mx-strawberry-shake-official"},
  {"id": "mx-jasmine", "brand": "蜜雪冰城", "drinkName": "茉莉奶绿", "category": "奶茶", "source": "https://www.mxbc.com/product_strength.html", "imageSource": "https://oss.mxbc.com/uploads/images/202509/4ababb2e61ee4108f261e26acd12a176.jpg", "art": "mx-jasmine-official", "reference": {"cup": "", "recipe": "正常冰/不额外加糖", "energy": 107, "approximate": true}},
  {"id": "mx-coffee-float", "brand": "蜜雪冰城", "drinkName": "雪王雪顶咖啡", "category": "咖啡", "source": "https://www.mxbc.com/product_strength.html", "imageSource": "https://oss.mxbc.com/uploads/images/202509/c3f58df9fd24d6aaafe1a8ca59fa8ae9.jpg", "art": "mx-coffee-float-official"},
  ...menuAdditions,
  ...teaMenuAdditions,
  ...officialMenuAdditions,
  ...seasonalMenu,
  ...expandedMenu,
  ...extraVerifiedTea,
  ...extraVerifiedCoffee,
  ...expandedReferenceMenu,
  ...decemberMenu,
  ...extraMenu,
  ...regionalMenu,
  ...gapMenu
].map(({ art, imageSource, ...item }) => item);

// 中国区品牌营养计算器的已选配方快照，显示值为官方估算。
export const chageeNutrition = [
  ['chagee-boya-m', '伯牙绝弦', '中杯', '标准冰/不另外加糖/茶香款', 130, 103.9],
  ['chagee-boya-l', '伯牙绝弦', '大杯', '标准冰/不另外加糖/茶香款', 171, 117.2],
  ['chagee-nuo-m', '青青糯山', '中杯', '标准冰/不另外加糖', 106, 55.6],
  ['chagee-peach-l', '花田乌龙', '大杯', '标准冰/不另外加糖', 143, 89.2],
  ['chagee-nuo-l', '青青糯山', '大杯', '标准冰/不另外加糖', 137, 66.6],
  ['chagee-peach-l-standard', '花田乌龙', '大杯', '标准冰/标准糖', 254, 80.1],
  ['chagee-shancha-m', '寻香山茶', '中杯', '标准冰/不另外加糖', 93, 91.6],
  ['chagee-shancha-l', '寻香山茶', '大杯', '标准冰/不另外加糖', 102, 91.7],
  ['chagee-rock-m', '白雾红尘', '中杯', '标准冰/不另外加糖', 108, 74.7],
  ['chagee-rock-l', '白雾红尘', '大杯', '标准冰/不另外加糖', 162, 87.4],
  ['chagee-mulan-m', '万里木兰', '中杯', '标准冰/不另外加糖', 142, 149.5],
  ['chagee-mulan-l', '万里木兰', '大杯', '标准冰/不另外加糖', 180, 184.4],
  ['chagee-osmanthus-m', '桂馥兰香', '中杯', '少冰/不另外加糖/桂花乌龙', 90, 107],
  ['chagee-osmanthus-l', '桂馥兰香', '大杯', '标准冰/标准糖/桂花乌龙', 274, 108],
  ['chagee-tieguanyin-l', '青沫观音', '大杯', '标准冰/不另外加糖', 137, 124],
  ...additionalChageeRecipes,
  ...recipes
].map(([id, drinkName, cup, recipe, energy, caffeine]) => ({
  id, drinkName, cup, recipe, energy, caffeine, approximate: true, source: 'https://qmproductcomput.bwcj.com/'
}));
