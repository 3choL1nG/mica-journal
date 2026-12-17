// Names transcribed from the supplied 82.755-second screen recording. Seconds identify
// the visible picker or directory, not a verified menu, storefront, or current listing.
const observations = [
  [3.40, { A: ['ARTEASG', '% Arabica', '啊一柠檬茶', '啊爆柠檬茶', '阿嬷手作', '阿水大杯茶'],
    B: ['B+ShakeTea', 'Berry Blanche', 'BlueBubble', 'Blueglass', '不眠海', '便利蜂', '八婆婆烧仙草', '兵立王', '冰雪时光', '半仙豆夫'] }],
  [4.72, { B: ['半山梨园', '宝林糖水铺', '宝珠奶酪', '宾果每日', '布维记', '必胜客', '本宫的茶', '本草小匠',
    '煲珠公', '百事可乐', '百分茶', '芭堤啦', '薄荷森林', '贝瑞咖啡', '避风塘'] }],
  [23.00, { C: ['COSTA咖世家', 'cococean', '凑凑', '初茶', '厝内小眷村', '吃茶三千', '察理王子', '巢南之', '成川治茶',
    '春熙谢茶', '春莱', '春雨颂茶局', '椿风', '茶为何物', '茶之都', '茶乙己', '茶也运也', '茶二',
    '茶亭序', '茶以知人', '茶大椰', '茶太良品', '茶家'] }],
  [23.70, { C: ['茶小二', '茶山派', '茶屿', '茶巢', '茶救星球', '茶汤会', '茶理王子'] }],
  [42.00, { C: ['茶理宜世'], K: ['肯德基'], M: ['麦咖啡'] }],
  [44.22, { P: ['朴仁良心果汁'], S: ['山山茶茶'], R: ['Rg 手作柠檬茶'], C: ['椿田熟成茶', '潮汕良心果汁'],
    L: ['拉瓦萨'], B: ['爆蔗'], Q: ['700cc'], G: ['甘杯', 'Gaga'], N: ['奶茶先生'], W: ['梧桐姥姥'],
    J: ['眷茶'], M: ['MixHouse咖啡'], T: ['泰柯茶园'] }],
  [45.02, { H: ['红茶公司'], M: ['玛雅柠茶', '麦记牛奶公司'], K: ['可斯克', '肯悦咖啡'],
    T: ['田子山手作茶'], L: ['栗其', '楼下酸奶', '蓝瓶咖啡', '澜记'], X: ['鲜芋仙'],
    C: ['茶芭蕾'], G: ['觀山序'], Y: ['一叶觅山'] }],
  [45.34, { G: ['果呀呀', '贡茶'], Z: ['正邦苏咔酸奶'], B: ['本来不该有'], P: ['PAIX COFFEE'],
    C: ['茶南子', '苍洱茶间', '茶茶巫', '茶瀑布', '萃春疯'], A: ['阿卡豆'], T: ['太犇牛'] }],
  [45.50, { C: ['茶旺喜', '茶物语', '陈多多', '茶满方庭'], W: ['王富贵', '雾与山茶'],
    Z: ['真茶屋'], L: ['李茶的茶'], Y: ['引悦茶'] }],
  [45.66, { L: ['乐活事', '荔其', '李山山茶事', '李若桃'], S: ['森林子', '三号椰', '酸奶罐罐'],
    W: ['雾鲜'], Z: ['早羽咖啡'], B: ['比星咖啡'], U: ['Uniboba'], T: ['菟竹集'],
    C: ['茶月山'], D: ['大胡子冰可可'], H: ['海底捞'], Y: ['摇美味'] }],
  [45.90, { T: ['挞柠', 'TINGZI'], G: ['倌茶'], Y: ['元气森林', '一树一叶'], S: ['山山不夜', '拾叁茶'], X: ['小金金手作', '闲吉'],
    L: ['老盐季'], K: ['KOKOYEAH', '口口椰'], P: ['烹茶倌'] }],
  [46.14, { D: ['淡马茶坊'], Y: ['永民手作', '野萃山'], X: ['喜柠', '鲜之醇', '小确幸的茶'], R: ['R&B TEA'],
    A: ['阿狗手打'], B: ['本就茶饮'], M: ['牧白手作'], Z: ['正负二度C'], Q: ['麒麟大口茶'],
    C: ['萃茶师', '茶满满'], T: ['T97 coffee'], S: ['鲨鱼菲特'] }]
];

const aliases = {
  ARTEASG: ['ARTEVSG', '啊T'], '% Arabica': ['arabica', '％Arabica'], 阿嬷手作: ['阿嬤手作'],
  'Berry Blanche': ['BerryBlanche'], 'B+ShakeTea': ['B+ Shake Tea'], Blueglass: ['BlueGlass'],
  不眠海: ['Sober Hi'], 布维记: ['Buways Tea'], 必胜客: ['Pizza Hut'], 本宫的茶: ["Ben Gong’s Tea"],
  百事可乐: ['Pepsi'], 'COSTA咖世家': ['COSTA', 'Costa Coffee', '咖世家'], 吃茶三千: ['CHI CHA SAN CHEN'],
  茶二: ['茶二现萃茶'], 茶家: ['TPLUS'], 茶汤会: ['茶湯會', 'TP TEA'],
  肯德基: ['KFC'], 麦咖啡: ['McCafé', 'McCafe'], 拉瓦萨: ['Lavazza', '拉瓦萨咖啡'],
  甘杯: ['COMEBUY'], 茶亭序: ['TINGTEA'], 肯悦咖啡: ['KCOFFEE'], 鲜芋仙: ['Meet Fresh'],
  觀山序: ['观山序'], 蓝瓶咖啡: ['Blue Bottle Coffee', 'Blue Bottle'], 贡茶: ['貢茶', 'Gong cha'],
  苍洱茶间: ['仓洱茶间'], 元气森林: ['元氣森林'], 挞柠: ['TANING'], 'R&B TEA': ['R&B Tea']
};
const officialMarks = {
  "阿水大杯茶": ['ref-ashui.png', 'https://www.ashui1998.com/_nuxt/img/logo2.f5e5085.png'],
  "cococean": ['ref-cococean.png', 'https://www.cococean.com.cn/public/a22070-6ea061-6079d8.192.png'],
  "吃茶三千": ['ref-chicha.png', 'https://www.chichasanchen.com/images/touch-icon/apple-icon-152x152.png'],
  "初茶": ['ref-chucha.png', 'https://f.cdn-static.cn/88318_17124814059642.png'],
  "甘杯": ['ref-comebuy.png', 'https://www.comebuy2002.com.tw/images/touch-icon/apple-icon-152x152.png'],
  "茶汤会": ['ref-tptea.png', 'https://tp-tea.com/images/touch-icon/touch-icon-ipad-retina.png'],
  "挞柠": ['ref-taning.png', 'https://www.taning.net/assets/img/brand/logo.png'],
  "茶救星球": ['ref-chajiu.png', 'https://www.chajiuxingqiu.com/uploads/20260526/9d68565cbf507dbe5932db3f63c3e738.png'],
  "贡茶": ['ref-gongcha.png', 'https://a.storyblok.com/f/287879189776283/650x140/aa2c064c43/gong-cha-bubble-tea-logo-footer.png'],
  "R&B TEA": ['ref-rbtea.png', 'https://rbteausa.com/assets/logo-HEDwIbYN.png'],
  "元气森林": ['ref-yuanqi.png', 'https://www.yuanqisenlin.com/public/assets/brand/favicon-square.png?v=20260824-square-favicon'],
  "% Arabica": ['ref-arabica.png', 'https://arabica.my/wp-content/uploads/2025/10/cropped-favicon-192x192.png'],
};
export const referenceBrands = observations.flatMap(([second, groups]) =>
  Object.entries(groups).flatMap(([initial, names]) => names.map((name) =>
    ({ name, initial, aliases: aliases[name] ?? [], second,
      ...(officialMarks[name] ? { logo: officialMarks[name][0], logoSource: officialMarks[name][1] } : {}) }))));

// Brand-published menu names. Region identifies the menu consulted; these are
// examples for journaling and do not assert availability at a mainland store.
const menus = [
  ['煲珠公', 'mr-bobo', '中国大陆', 'https://bzgteam.com/', [
    ['brown-sugar-pearl', '老红糖珍珠奶茶', '奶茶']]],
  ['本宫的茶', 'bengong', '日本大阪', 'https://www.bengongstea-osaka.app/', [
    ['brown-sugar-bubble', '黑糖珍珠奶茶', '奶茶'], ['mango-pomelo', '杨枝甘露', '饮品'],
    ['peach-lemon', '蜜桃柠檬茶', '茶饮']]],
  ['老盐季', 'laoyanji', '中国大陆', 'https://www.laoyanji.cn/', [
    ['salted-lemon', '老盐柠檬水', '饮品'], ['salted-mango', '老盐芒果水', '饮品'],
    ['salted-passion', '老盐百香果', '饮品'], ['fruit-bucket', '霸王桶水果茶', '茶饮']]],
  ['cococean', 'cococean', '中国大陆', 'https://www.cococean.com.cn/', [
    ['coconut-water', '新鲜椰子水', '饮品'], ['coconut-milk', '零负担椰奶', '饮品'],
    ['americano', '冰椰美式', '咖啡'], ['osmanthus', '桂花酿椰乳', '饮品']]],
  ['初茶', 'chucha', '中国大陆', 'https://www.chuchat.com/haiyanjiazu', [
    ['salt-tea', '海盐冰茶', '茶饮'], ['guava-pineapple', '海盐芭乐凤梨冰茶', '茶饮'],
    ['earl-cocoa', '海盐伯爵咸可可', '饮品']]],
  ['茶救星球', 'chajiu', '中国大陆', 'https://www.chajiuxingqiu.com/', [
    ['bitter-lemon', '苦瓜柠檬茶', '茶饮'], ['star-ice', '灭火星星杨桃冰茶', '茶饮'],
    ['peach-lemon', '水蜜桃柠檬茶', '茶饮']]],
  ['挞柠', 'taning', '中国大陆', 'https://www.taning.net/products.html', [
    ['lemon', '经典柠檬茶', '茶饮'], ['bitter-apple', '苦瓜苹果茶', '茶饮'],
    ['avocado-coconut', '牛油果椰椰', '饮品'], ['black-lemon', '祁门红茶柠檬茶', '茶饮']]],
  ['% Arabica', 'arabica', '马来西亚', 'https://arabica.my/menu/', [
    ['kyoto', '京都拿铁', '咖啡'], ['spanish', '西班牙拿铁', '咖啡'], ['americano', '美式咖啡', '咖啡']]],
  ['COSTA咖世家', 'costa', '英国', 'https://www.costa.co.uk/our-coffees', [
    ['flat-white', '馥芮白', '咖啡'], ['latte', '拿铁', '咖啡']]],
  ['阿水大杯茶', 'ashui', '中国大陆', 'https://www.ashui1998.com/product', [
    ['thai-fruit', '超级泰式鲜果茶', '茶饮'], ['thai-milk', '超级吨吨泰奶', '奶茶'],
    ['brulee', '超级布蕾大满贯', '奶茶'], ['mint', '超级薄荷奶绿', '奶茶']]],
  ['冰雪时光', 'bingxue', '中国大陆', 'https://www.jnbxsg.com/', [
    ['brown-sugar', '黑糖珍珠奶茶', '奶茶'], ['avocado-mango', '牛油果芒芒甘露', '饮品'],
    ['mango-coconut', '杨枝甘露椰椰', '饮品'], ['lemon', '冰鲜柠檬水', '饮品']]],
  ['吃茶三千', 'chicha', '中国台湾', 'https://www.chichasanchen.com/menu/', [
    ['bubble', '国王珍珠奶茶', '奶茶'], ['dong-ding', '冻顶乌龙鲜奶茶', '奶茶'],
    ['brown-sugar', '熔岩黑糖波霸鲜奶', '饮品'], ['osmanthus', '水仙桂花蜜', '茶饮']]],
  ['茶汤会', 'tptea', '中国台湾', 'https://tp-tea.com/menu/index.php?index_m1_id=23', [
    ['guanyin-pearl', '观音珍珠拿铁', '奶茶'], ['black-tea-pearl', '红茶珍珠拿铁', '奶茶']]],
  ['甘杯', 'comebuy', '中国台湾', 'https://www.comebuy2002.com.tw/products/', [
    ['double-q', '双Q奶茶', '奶茶'], ['passion', '百香摇果乐', '茶饮'], ['uwa', '乌瓦红茶拿铁', '奶茶'],
    ['peach', '白桃蜜乌龙', '茶饮']]],
  ['肯悦咖啡', 'kcoffee', '中国大陆', 'https://ir.yumchina.com/system/files-encrypted/nasdaq_kms/assets/2024/08/05/9-38-15/YUMC_24Q2_PPT%20vF.pdf', [
    ['orange-sparkling', '冰橙橙可慕苏', '咖啡']]],
  ['鲜芋仙', 'meetfresh', '美国', 'https://meetfresh.us/menu/', [
    ['milk-oolong', '鲜奶乌龙茶', '奶茶'], ['milk-black', '鲜奶红茶', '奶茶'], ['brown-sugar', '黑糖波霸鲜奶', '饮品']]],
  ['蓝瓶咖啡', 'bluebottle', '美国', 'https://bluebottlecoffee.com/us/eng/brew-guides/new-orleans-style-iced-coffee', [
    ['nola', '新奥尔良冰咖啡', '咖啡']]],
  ['贡茶', 'gongcha', '中国台湾', 'https://www.gong-cha.com/taiwan/zh-tw/our-products', [
    ['milk-foam-black', '奶盖红茶', '奶茶'], ['milk-foam-green', '奶盖绿茶', '奶茶'], ['ceylon', '锡兰红茶', '茶饮']]],
  ['百事可乐', 'pepsi', '美国', 'https://www.pepsi.com/products/pepsi-zero-sugar', [
    ['zero', '无糖百事可乐', '饮品']]],
  ['必胜客', 'pizzahut', '中国香港', 'https://corp.pizzahut.com.hk/en/hutrewards/pointsrewards/index', [
    ['pepsi', '百事可乐', '饮品'], ['seven-up', '七喜', '饮品']]],
  ['R&B TEA', 'rbtea', '美国', 'https://www.rbteausa.com/data/data.pdf', [
    ['jasmine', '茉莉奶绿', '奶茶'], ['oolong', '焙香乌龙奶茶', '奶茶'], ['brown-sugar', '黑糖珍珠鲜奶', '饮品']]]
];
export const referenceMenu = menus.flatMap(([brand, prefix, region, source, items]) =>
  items.map(([key, drinkName, category]) =>
    ({ id: 'ref-' + prefix + '-' + key, brand, drinkName, category, region, source, ...(prefix === 'kcoffee' ? { archive: true } : {}) })));
