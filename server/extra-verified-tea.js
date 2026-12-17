const ningji = 'https://www.ningjitea.com/zh/drinks';
const ningjiImage = 'https://www.ningjitea.com/images/upload/2025/03/14/';
const lele = 'https://www.lelecha.com/';
const leleImage = lele + 'wp-content/uploads/2026/05/';
const chayan = 'https://www.bxxy.com/res/Home/2210/04f437b9d4559847820440664a46e4ea.pdf';
const chaBaidao = 'https://www.chabaidao.com/';
const seven = 'https://www.prnasia.com/story/416865-1.shtml';
const sevenLaunch = 'https://www.prnasia.com/story/442048-1.shtml';
const molly = 'https://cn.mollytea.com/product-categories-cn/';
const mollyImage = 'https://cn.mollytea.com/wp-content/uploads/2025/08/';

const ningjiSignatures = [
  ['yashi', '鸭屎香柠檬茶', 'fc541865-927c-4728-8b6a-5318cd55a988.png'],
  ['jasmine', '茉莉手打柠檬茶', '9a45af6a-728c-4a3f-a474-83deb9bdca19.png'],
  ['plum', '茉莉梅烦恼', 'eec0cf17-12b9-4b7b-b874-04da1a439147.png']
].map(([slug, drinkName, image]) => ({
  id: 'nj-' + slug, brand: '柠季', drinkName, category: '茶饮', source: ningji,
  imageSource: ningjiImage + image, art: 'menu-nj-' + slug
}));

const ningjiCollaborations = [
  ['yangmei-lemon', '多汁杨梅冰柠茶', '茶饮'],
  ['yangmei-probiotic', '益菌多多杨梅冰', '饮品'],
  ['thai-green', '泰绿柠檬茶', '茶饮'],
  ['strong-lemon', '特浓手打柠檬茶', '茶饮'],
  ['strawberry-lemon', '满杯草莓柠檬茶', '茶饮'],
  ['strawberry-milk', '满分草莓牛乳', '饮品'],
  ['classic-lemon', '传统手打柠檬茶', '茶饮'],
  ['grapefruit-sparkling', '冰感双柚气泡饮', '饮品'],
  ['jasmine-sparkling', '冰感茉莉气泡饮', '饮品'],
  ['watermelon-lemon', '爆汁西瓜柠檬茶', '茶饮'],
  ['lychee-watermelon', '荔枝西瓜乳酸菌', '饮品'],
  ['mint-jelly', '西瓜薄荷柠家冻', '饮品'],
  ['strawberry-didi', '草莓地地柠茶', '茶饮'],
  ['blueberry-milk-tea', '蓝莓子奶茶', '奶茶'],
  ['sweet-strawberry-milk', '香甜草莓牛乳', '饮品'],
  ['pistachio-matcha', '开心果抹茶牛乳', '奶茶'],
  ['pistachio-lemon', '开心果柠檬茶', '茶饮'],
  ['blood-orange', '爆汁红橙柠檬茶', '茶饮'],
  ['bitter-melon-tea', '苦瓜柠檬茶', '茶饮'],
  ['bitter-melon-drink', '苦瓜柠檬蔬', '饮品'],
  ['guava-lemon', '芭乐柠檬茶', '茶饮'],
  ['passion-plum', '百香青梅柠檬茶', '茶饮'],
  ['rabbit-grapefruit', '兔兔双柚柠檬茶', '茶饮'],
  ['mulberry-grape', '桑葚葡萄柠檬茶', '茶饮'],
  ['camellia-lemon', '山茶花手打柠檬', '茶饮'],
  ['camellia-berry', '山茶花籽莓果', '茶饮'],
  ['shining-peach-milk', '闪耀蜜桃奶茶', '奶茶'],
  ['shining-peach-lemon', '闪耀蜜桃柠檬茶', '茶饮']
].map(([slug, drinkName, category]) => ({
  id: 'nj-' + slug, brand: '柠季', drinkName, category, source: ningji, archive: true
}));

const leleSignatures = [
  ['strawberry-peach', '草莓桃子酪酪', '茶饮', '2026051803025956.jpg'],
  ['brown-sugar', '黑糖波霸脏脏茶', '奶茶', '2026051803030233.jpg'],
  ['caramel-vienna', '咸法酪焦糖维也纳', '奶茶', '2026051803030497.jpg']
].map(([slug, drinkName, category, image]) => ({
  id: 'lele-' + slug, brand: '乐乐茶', drinkName, category, source: lele,
  imageSource: leleImage + image, art: 'menu-lele-' + slug
}));

const archivedChaBaidao = [
  [1, '超级杯水果茶', '茶饮', 'home/view/index/id/1.html'],
  [7, '手捣芋头绿茶', '奶茶', 'home/view/index/id/7.html'],
  [51, '生酪鲜草莓', '茶饮', 'view/51.html'],
  [52, '超级杯水果茶（芒果风味）', '茶饮', 'view/52.html'],
  [56, '桃子乌龙茶', '茶饮', 'view/56.html'],
  [58, '七窨茉莉鲜奶茶', '奶茶', 'home/view/index/id/58.html'],
  [69, '青喜葡萄冻冻', '茶饮', 'home/view/index/id/69.html']
].map(([number, drinkName, category, path]) => ({
  id: 'cb-official-' + number, brand: '茶百道', drinkName, category,
  source: chaBaidao + path, archive: true
}));

const mollyMenu = [
  ['jasmine-milk', '茉莉奶白', '奶茶', 'Premium-Jasmine-Milk-Tea-1.png'],
  ['osmanthus-longjing', '桂花龙井', '奶茶', 'Osmanthus-Milk-Tea-1.png'],
  ['champaca-milk', '白兰', '奶茶', 'White-Champaca-Milk-Tea-5.png'],
  ['gardenia-milk', '栀子奶白', '奶茶', 'Gardenia-Milk-Tea-4.png'],
  ['champaca-matcha', '抹茶白兰', '奶茶', 'White-Champaca-Matcha.webp'],
  ['jasmine-matcha', '抹茶针王', '奶茶', 'Premium-Jasmine-Matcha.webp'],
  ['jasmine-pistachio', '开心果茉莉椰', '奶茶', 'Pistachio-Jasmine-Coconut-1.webp'],
  ['champaca-pistachio', '开心果小兰花', '奶茶', 'Pistachio-White-Champaca-Coconut.webp'],
  ['snowy-dancong', '一口单丛', '奶茶', 'Snowy-DanCong-2.png'],
  ['snowy-gardenia', '一朵栀子花', '奶茶', 'Snowy-Gardenia-1.png'],
  ['snowy-jasmine', '一朵茉莉花', '奶茶', 'Snowy-Jasmine-4.png'],
  ['snowy-oolong', '一口老铁', '奶茶', 'Snowy-Peach-Oolong-4.png'],
  ['gardenia-iced', '栀子冰茶', '茶饮', 'Gardenia-Iced-Tea-4.webp'],
  ['jasmine-iced', '茉莉奶白冰茶', '茶饮', 'Premium-Jasmine-Iced-Tea-3.webp'],
  ['jasmine-mango', '茉莉杨枝甘露', '茶饮', 'Jasmine-Mango-Smoothie.webp']
].map(([slug, drinkName, category, image]) => ({
  id: 'molly-' + slug, brand: '茉莉奶白', drinkName, category, source: molly,
  imageSource: mollyImage + image, art: 'menu-molly-' + slug
}));

export const extraVerifiedTea = [
  ...ningjiSignatures,
  ...ningjiCollaborations,
  ...leleSignatures,
  ...archivedChaBaidao,
  ...mollyMenu,
  { id: 'chayan-orchid', brand: '茶颜悦色', drinkName: '幽兰拿铁', category: '奶茶', source: chayan },
  { id: 'chayan-oolong', brand: '茶颜悦色', drinkName: '声声乌龙', category: '奶茶', source: chayan },
  { id: 'chayan-cold-tea', brand: '茶颜悦色', drinkName: '少年游', category: '茶饮',
    source: 'https://www.wuhan.gov.cn/sy/whyw/202209/t20220927_2047994.shtml', archive: true },
  { id: 'seven-mango-pomelo', brand: '7分甜', drinkName: '杨枝甘露', category: '茶饮', source: seven,
    imageSource: 'https://mma.prnasia.com/media2/2199503/image_5029260_10186420.jpg?p=medium600',
    art: 'menu-seven-mango-pomelo' },
  { id: 'seven-strawberry-cherry', brand: '7分甜', drinkName: '姜饼人草莓车厘子甘露茶',
    category: '茶饮', source: sevenLaunch, archive: true }
];
