import { createHash } from 'node:crypto';

// The same menu identifier must survive reordering and later additions.
function menu(brand, source, groups, archive = false) {
  return Object.entries(groups).flatMap(([category, names]) => names.map((drinkName) => ({
    id: 'cn-' + createHash('sha256').update(JSON.stringify([brand, drinkName])).digest('hex').slice(0, 16),
    brand, drinkName, category, source, ...(archive ? { archive: true } : {})
  })));
}

export const decemberMenu = [
  ...menu('麦咖啡', 'https://www.mcdonalds.com.cn/product/Matcha-Affogato', { 饮品: ['抹茶阿芙佳朵'] }),
  ...menu('麦咖啡', 'https://www.mcdonalds.com.cn/product/Affogato', { 咖啡: ['咖啡阿芙佳朵'] }),
  ...menu('麦当劳', 'https://www.mcdonalds.com.cn/product/mcdonalds/beverage', {
    饮品: ['可口可乐', '无糖可口可乐', '雪碧', '怡泉+C', '阳光橙麦炫酷', '美汁源黄金橙橙', '100%苹果汁', '优品豆浆', '纯牛奶（盒装）'],
    茶饮: ['阳光柠檬红茶', '锡兰红茶'], 水: ['纯悦']
  }),
  ...menu('农夫山泉', 'https://www.nongfuspring.com/goods/detail-all.html?id=6', { 水: ['饮用天然水'] }),
  ...menu('可口可乐', 'https://www.coca-cola.com/cn/zh/brands/coca-cola', {
    饮品: ['可口可乐', '可口可乐无糖', '可口可乐纤维+', '香草味可口可乐', '蜜桃味可口可乐']
  }),
  ...menu('酷儿', 'https://www.coca-cola.com/cn/zh/brands/minute-maid/brand-minute-maid-qoo', {
    饮品: ['橙汁饮料', '苹果汁饮料', '葡萄汁饮料', '蜜桃汁饮料']
  }),
  ...menu('爷爷不泡茶', 'https://www.yeyebpc.com/products/series/', {
    奶茶: ['空山栀子', '咸宁桂花', '红苹果', '武汉茉莉', '水蜜桃', '白兰玉露', '兰香青柠', '奇香青柠', '栀子龙眼椰', '美十三草莓奶冻', '桃桃双皮奶'],
    茶饮: ['奇香桃桃', '西西里柠檬柚', '西班牙红葡萄冰茶', '西瓜冰茶', '鲜·玫瑰荔枝', '爆打十五次·奇兰柠檬茶', '初恋玫瑰青提'],
    饮品: ['鲜台芒·嚼酸奶', '草莓桃·嚼酸奶', '美十三草莓牛奶冰', '荔枝冰酿', '奶油米酒', '杨梅冰酿', '乌日莫鲜奶酪葡萄', '鲜·荔枝冰奶', '西瓜马蹄椰']
  }),
  ...menu('英歌魂', 'https://www.yinggehun.com.cn/index', { 茶饮: ['普宁油柑王'], 奶茶: ['白桃沁雪', '凝霜丛韵'] }),
  ...menu('茉酸奶', 'https://www.more-yogurt.com/index/products', {
    饮品: ['原创牛油果酸奶奶昔', '巴旦木牛油果酸奶奶昔', 'MORE酸奶奶昔', '黑加仑葡萄干酸奶奶昔', '芒果酸奶奶昔', '奥利奥酸奶奶昔', '火龙果酸奶奶昔', '抹茶糍粑酸奶奶昔', '海红山楂酸奶奶昔']
  }),
  ...menu('快乐番薯', 'https://klfspp.com/product.html', {
    奶茶: ['招牌薯圆奶茶', '烧仙草奶茶', '超多料奶茶吨吨桶', '超长杯三拼奶茶'],
    茶饮: ['超长杯鸭屎香柠檬茶', '超长杯泰红柠檬茶', '百香果双响炮', '多肉玫珑蜜瓜', '霸王桶香柠粉芭乐'],
    饮品: ['超长杯冰鲜柠檬水', '杨枝甘露', '草莓布蕾奶冻']
  }),
  ...menu('吾饮良品', 'https://www.idrink.com.cn/', {
    饮品: ['草莓玛奇朵', '阿华田酷脆奶', '杨枝甘露'], 茶饮: ['桃桃乌龙', '有颗柠檬']
  }),
  ...menu('放哈', 'https://gs.people.com.cn/n2/2026/1028/c183283-41734776.html', { 奶茶: ['甜醅子奶茶'] }, true),

  ...menu('挞柠', 'https://www.taning.net/products.html', {
    茶饮: ['苹果杏桃鲜果茶', '苹果香橙奇兰茶', '青提羽衣甘蓝果蔬茶', '青提油柑茉莉柠檬茶', '青提油柑柠檬茶', '青提话梅柠檬茶', '芭乐油柑茶', '多汁葡萄柠檬茶', '鸭屎香柠檬茶'],
    饮品: ['牛油果羽衣甘蓝', '牛油果芒果羽衣甘蓝', '牛油果芒果', '碧根牛油果', '榴莲芒果椰', '青提牛油果', '多汁葡萄牛乳', '羽衣甘蓝牛油果']
  }),
  ...menu('果呀呀', 'https://www.guoyaya.cn/menu', {
    饮品: ['牛油果大战椰子', '芒果雪乐', '牛油果绿巨仁', '榴芒雪乐', '糯叽叽的糯米榴仔很芒', '芭乐自投萝网'],
    茶饮: ['满怀热橙'], 奶茶: ['牛油果预言家·奶茶']
  }),
  ...menu('兵立王', 'https://www.bingzhiwang.com/baike.html', {
    奶茶: ['成都茉莉', '锦城栀子', '一杯中国红', '奶绿薄荷兵', '超厚芋泥班长', '杨枝甘露班长', '黑金珍珠虎班长', '草莓芋圆麻薯', '黑金珍珠麻薯', '草莓杨枝甘露'],
    茶饮: ['超级蓝莓车厘子', '大口开运鲜草莓', '满杯维C橙', '鲜金桔柠檬']
  }),
  ...menu('KOI', 'https://www.koithe.cn/', { 奶茶: ['黄金珍奶'] }),
  ...menu('雅克雅思', 'https://www.ykys-tea.net/', { 奶茶: ['龙珠奶茶', '四季春奶茶'] }),
  ...menu('茉沏', 'https://www.moqi-tea.com/', { 茶饮: ['山茶花碧螺春'] }, true),

  ...menu('眷茶', 'https://henan.people.com.cn/n2/2026/0902/c351638-41684115.html', { 茶饮: ['手打荆芥柠檬茶'] }, true),
  ...menu('永民手作', 'https://ent.cnr.cn/canyin/zixun/20240902/t20240902_526883755.shtml', {
    奶茶: ['招牌黑糖珍珠奶茶', '黑糖珍珠奶绿']
  }, true),
  ...menu('爷爷自在茶', 'https://ent.cnr.cn/canyin/zixun/20220703/t20220703_525894857.shtml', { 茶饮: ['爆汁三柠柚柑茶'] }, true),
  ...menu('邮局咖啡', 'https://bj.people.com.cn/n2/2022/0725/c82840-40052031.html', {
    咖啡: ['经典美式', '原味拿铁', '卡布奇诺', '浮云白']
  }, true),
  ...menu('百分茶', 'https://ent.cnr.cn/canyin/zixun/20230825/t20230825_526395544.shtml', { 奶茶: ['竹生枝味'] }, true),

  // Public menu snapshots are archival. Never reuse estimated prices or nutrient values.
  ...menu('卡旺卡', 'https://www.nckfhsm.com/brands/ka-wang-ka/menu/available/tea', {
    奶茶: ['黑全套奶茶'], 饮品: ['芒果爽', '杨枝甘露', '手捣猕猴桃']
  }, true),
  ...menu('阿嬷手作', 'https://www.nckfhsm.com/brands/a-ma-shou-zuo/menu/available/tea', {
    饮品: ['黑糖珍珠·牛乳2.0', '一颗土芭乐', '草莓与芭乐2.0', '打·米麻薯']
  }, true),
  ...menu('混果汁', 'https://www.nckfhsm.com/brands/hun-guo-zhi/menu/available/tea', {
    饮品: ['生酪牛油果草莓', '轻体小绿瓶', '每日维C阳光橙']
  }, true),
  ...menu('萃茶师', 'https://www.nckfhsm.com/brands/cui-cha-shi/menu/available/tea', {
    奶茶: ['经典黑糖珍珠奶茶', '芋泥啵啵大红袍'], 茶饮: ['招牌水果茶', '茉莉纯茶']
  }, true),
  ...menu('茶话弄', 'https://www.nckfhsm.com/brands/cha-hua-nong/menu/available/tea', {
    奶茶: ['桂花引', '梅占摇红', '芊芊绿雪', '南山烟雨']
  }, true),
  ...menu('楼下酸奶', 'https://www.nckfhsm.com/brands/lou-xia-suan-nai/menu/available/tea', {
    饮品: ['黄金奶皮子酸奶', '春山雪·牛油果大米酸奶雪沙沙', '可可浓·厚奶皮子伯爵可可']
  }, true),
  ...menu('新时沏', 'https://www.nckfhsm.com/brands/xin-shi-qi/menu/available/tea', {
    奶茶: ['米麻薯芋圆奶茶'], 茶饮: ['霸气芝士葡萄'], 饮品: ['杨枝甘露', '桂圆红枣牛乳']
  }, true),
  ...menu('柚见鲜茶', 'https://www.nckfhsm.com/brands/you-jian-xian-cha/menu/available?page=1', {
    奶茶: ['黑糖珍珠奶茶'], 茶饮: ['霸气芝士葡萄', '超大杯柠檬霸王桶'], 饮品: ['冰鲜柠檬水']
  }, true),
  ...menu('雾鲜', 'https://www.nckfhsm.com/brands/wu-xian/menu/available/tea', {
    奶茶: ['麻薯芋泥奶茶', '黑糖豆腐奶茶', '珍珠奶茶', '绢豆腐奶茶']
  }, true),
  ...menu('肯德基', 'https://www.nckfhsm.com/brands/ken-de-ji-kfc/menu/available/tea', {
    奶茶: ['浓浓珍珠奶茶BBN(不含咖啡)'], 饮品: ['特浓生巧风味乳饮品', '超大杯爆汁苹果饮', '超大杯爆汁三柠饮']
  }, true),
  ...menu('代数学家', 'https://www.nckfhsm.com/brands/dai-shu-xue-jia/menu/available/tea', {
    饮品: ['全熟榛子可可牛乳', '北法可可牛乳', 'HPP青苹果气泡水', '乌珀黑芝麻牛乳']
  }, true),
  ...menu('700cc', 'https://www.nckfhsm.com/brands/700cc/menu/available/coffee', {
    咖啡: ['东北南果梨·特调美式', '人参蜂蜜拿铁', '人参蜂蜜美式']
  }, true),
  ...menu('去茶山', 'https://www.nckfhsm.com/brands/qu-cha-shan/menu/available', {
    咖啡: ['贵州刺梨美式咖啡'], 奶茶: ['爆爆珠贵州铜仁抹茶奶茶', '干酪云南普洱奶茶'], 茶饮: ['贵阳山果艳红桃茶']
  }, true),
  ...menu('茶山派', 'https://www.nckfhsm.com/brands/cha-shan-pai/menu/available/tea', {
    茶饮: ['蜜桃铁观音', '空野新竹', '武夷三诀'], 奶茶: ['芋泥黑波锡兰拿铁']
  }, true),
  ...menu('麦记牛奶公司', 'https://www.nckfhsm.com/brands/mai-ji-niu-nai/menu/available/tea', {
    饮品: ['麦麦大满贯', '木薯大满贯', '木瓜椰汁西米露']
  }, true),
  ...menu('洪都大拇指', 'https://www.nckfhsm.com/brands/hong-dou-da-mu-zhi-nai-cha-chang/menu/available/tea', {
    奶茶: ['清纯幽兰', '雪顶踏雪', '雪顶幽兰'], 饮品: ['西瓜椰椰']
  }, true),
  ...menu('就是柠', 'https://www.nckfhsm.com/brands/jiu-shi-ning/menu/available/tea', {
    茶饮: ['泰式凉凉手打柠檬茶', '鸭屎香手打柠檬茶'], 饮品: ['香蕉柠檬奶', '海盐柠檬奶']
  }, true),
  ...menu('王柠柠檬茶', 'https://www.nckfhsm.com/brands/wang-ning/menu/available?page=4', {
    茶饮: ['大桶鸭屎香金柠茶', '大桶粉芭卡曼鲜柠茶', '大桶绯红鲜柠茶'], 奶茶: ['山茶花轻乳茶']
  }, true),
  ...menu('诺杯', 'https://www.nckfhsm.com/brands/nuo-bei-mo-li-xian-nai-cha/menu/available', {
    奶茶: ['招牌茉莉冰奶', '超长长长珍珠奶茶', '超长长长长奶茶']
  }, true),
  ...menu('李山山茶事', 'https://www.nckfhsm.com/brands/li-shan-shan-cha-shi/menu/available/tea', {
    奶茶: ['酥糖珍珠普洱', '焦糖珍珠普洱'], 茶饮: ['白桃拂晓', '春山雪']
  }, true),
  ...menu('山山不夜', 'https://www.nckfhsm.com/brands/shan-shan-bu-ye/menu/available/tea', {
    奶茶: ['黑芝麻牛乳茶·打麻薯', '厚芋泥麻薯牛乳茶'], 茶饮: ['桂花烟雨龙井', '桂花九曲红梅']
  }, true),
  ...menu('唐沫茶兮', 'https://www.nckfhsm.com/brands/tang-mo-cha-xi/menu/available/tea', {
    奶茶: ['青味', '木梨馥', '沫绿生香', '幽幽乌龙']
  }, true),
  ...menu('察理王子', 'https://www.nckfhsm.com/brands/cha-li-wang-zi/menu/available?page=2', {
    茶饮: ['手捣芒果百香', '茉香绿茶', '锡兰红茶', '四季春茶']
  }, true),
  ...menu('茶理宜世', 'https://www.nckfhsm.com/brands/cha-li-yi-shi/menu/available/coffee', {
    咖啡: ['400次熔岩黑珍珠鸳鸯', '400次熔岩鸳鸯']
  }, true),
  ...menu('脸红秦田田', 'https://www.nckfhsm.com/brands/lian-hong-qin-tian-tian/menu/available/tea', {
    茶饮: ['山栀青茶'], 饮品: ['青绿猕猴桃', '凉田乳酸角']
  }, true),
  ...menu('红茶公司', 'https://www.nckfhsm.com/brands/charlietown-hong-cha-gong-si/menu/available/tea', {
    奶茶: ['手煮·高地乌瓦牛乳茶', '手煮·正山小种牛乳茶'], 饮品: ['奶昔·焦糖流沙黑乌龙']
  }, true),
  ...menu('悸动烧仙草', 'https://www.nckfhsm.com/brands/teadong-ji-dong/menu/available', {
    奶茶: ['仙草珍珠奶茶', '悸动烧仙草'], 饮品: ['杨枝甘露(Plus)', '燕窝仙草鲜乳羹']
  }, true),
  ...menu('乐活事', 'https://www.nckfhsm.com/brands/le-huo-shi-shou-zuo-xian-guo-cha/menu/available', {
    奶茶: ['太后黑丸鲜奶茶'], 饮品: ['手榨橙汁'], 茶饮: ['招牌橙香绿', '黄皮梨子冰茶']
  }, true),
  ...menu('Blueglass', 'https://www.nckfhsm.com/brands/blueglass-a-qiu-la-ga-suan-nai-dian/menu/available/tea', {
    饮品: ['原味益生菌含酸奶饮']
  }, true),
  ...menu('Seesaw', 'https://www.nckfhsm.com/brands/seesaw-coffee/menu/available?page=5', {
    咖啡: ['大橘元气美式', '红酒气泡美式', '橙香黑巧摩卡'], 奶茶: ['春日雪松轻乳茶']
  }, true),
  ...menu('JPG coffee', 'https://www.nckfhsm.com/brands/jpg-coffee/menu/available/coffee', {
    咖啡: ['碰碰车', '笨嗱嗱', '富士', '椰子朱古力']
  }, true),
  ...menu('贝瑞咖啡', 'https://www.nckfhsm.com/brands/bei-rui-ka-fei/menu/available', {
    咖啡: ['三重柠C美式', '三重柠C气泡美式', '海盐焦糖美式'], 茶饮: ['三重柠C冰冰茶']
  }, true),
  ...menu('拉瓦萨', 'https://www.nckfhsm.com/brands/lavazza/menu/available', {
    咖啡: ['水牛乳清甜拿铁', 'KAFA·传家宝美式', '山楂气泡美式', '水牛乳Dirty']
  }, true),
  ...menu('比星咖啡', 'https://www.nckfhsm.com/brands/bestar-bi-xing-ka-fei/menu/available?page=4', {
    咖啡: ['墨西哥牛油果拿铁', '粉岩玫瑰拿铁', '铂金美式', '铂金澳白']
  }, true),
  ...menu('一只酸奶牛', 'https://www.nckfhsm.com/brands/yi-zhi-suan-nai-niu', {
    饮品: ['原味酸奶紫米露', '原味白糯米酸奶']
  }, true),
  ...menu('本来不该有', 'https://www.nckfhsm.com/brands/ben-lai-bu-gai-you-xatmcoffee', {
    咖啡: ['本来：榴恋', '本来：油泥']
  }, true),
  ...menu('酸奶罐罐', 'https://www.nckfhsm.com/brands/suan-nai-guan-guan/coupons', {
    饮品: ['山楂莓莓酸奶昔']
  }, true),
  ...menu('茶瀑布', 'https://www.nckfhsm.com/brands/cha-pu-bu/menu/available/tea', {
    奶茶: ['青提茉莉冰奶'], 饮品: ['绿豆牛乳冰奶', '荔枝冰奶', '冰蓝海盐冰奶']
  }, true),
  ...menu('斯味洛', 'https://www.nckfhsm.com/brands/si-wei-luo-xian-nai-cha/menu/available/tea', {
    奶茶: ['芋泥鲜奶茶', '大红袍鲜奶茶', '锡兰红鲜奶茶'], 饮品: ['珍珠鲜牛乳']
  }, true),
  ...menu('丘大叔', 'https://www.nckfhsm.com/brands/qiu-da-shu-ning-meng-cha/new-products', {
    茶饮: ['鲜苦瓜柠檬茶', '茉莉柠香云顶茶', '白兰柠香云顶茶'], 奶茶: ['鲜苦瓜奶茶']
  }, true),
  ...menu('兰熊鲜奶', 'https://www.nckfhsm.com/brands/lan-xiong-xian-nai/new-products/tea', {
    饮品: ['满杯鲜草莓牛乳', '鲜草莓蛋糕牛乳', '60颗蓝莓桑葚牛乳', '京城奶皮子牛乳']
  }, true),
  ...menu('摇美味', 'https://www.nckfhsm.com/brands/yao-mei-wei/menu/available', {
    茶饮: ['招牌柠檬红茶', '手捣草莓柠檬茶', '芝士山楂茉莉'], 奶茶: ['黑糖熔岩珍奶']
  }, true),
  ...menu('茶亭序', 'https://www.nckfhsm.com/brands/cha-ting-xu/menu/available?page=5', {
    茶饮: ['柠香芭乐', '芝芝芭乐', '白兰青柠', '东方美人·玫瑰']
  }, true),
  ...menu('茶南子', 'https://www.nckfhsm.com/brands/cha-nan-zi/menu/available', {
    茶饮: ['空山芭乐吨吨杯', '酸角香柠吨吨杯', '塞上红杏香柠茶']
  }, true),
  ...menu('鲜果时间', 'https://www.nckfhsm.com/brands/xian-guo-shi-jian/coupons', {
    饮品: ['羽衣青芒苹果', '鲜草莓果奶', '台芒百香凤梨', '鲜芒果果奶']
  }, true),
  ...menu('柠檬向右', 'https://www.nckfhsm.com/brands/ning-meng-xiang-you/new-products', {
    奶茶: ['智利红葡萄奶茶', '心想事橙轻乳茶', '黑曜骑士啵啵奶茶'], 茶饮: ['心想事橙柠檬茶']
  }, true),
];
