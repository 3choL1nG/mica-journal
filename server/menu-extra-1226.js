// 地区菜单与历史上新仅供补记。条目不承诺在售，繁体品名转为简体。
function snapshot(brand, source, prefix, groups) {
  return Object.entries(groups).flatMap(([category, names]) => Object.entries(names).map(([key, drinkName]) => ({
    id: `m26-${prefix}-${key}`, brand, drinkName, category, source, archive: true
  })));
}

export const extraMenu = [
  ...snapshot('鹿角巷', 'https://www.the-alley.tw/menu/sp_ver.html', 'alley', {
    饮品: { brown: '黑糖鹿丸鲜奶', brulee: '鹿丸噗哩' },
    茶饮: {
      muscat: '彼岸红茶', royal: '皇家九号红茶', jasmine: '小山绿', qing: '小文青', peach: '白桃乌龙',
      'snow-muscat': '雪绒彼岸红茶', 'snow-royal': '雪绒皇家九号红茶', 'snow-jasmine': '雪绒小山绿',
      'snow-qing': '雪绒小文青', 'snow-peach': '雪绒白桃乌龙'
    },
    奶茶: {
      'brown-tea': '浓粹鹿丸奶霸', latte: '浓粹鲜奶霸', 'muscat-latte': '彼岸鲜奶茶', 'royal-latte': '皇家九号鲜奶茶',
      'jasmine-latte': '小山绿鲜奶茶', 'qing-latte': '小文青鲜奶茶', trio: '三巷鲜奶霸', pearl: '珍珠鲜奶霸'
    }
  }),
  ...snapshot('先喝道', 'https://www.taotaotea.com.tw/pages/drinks', 'taotao', {
    茶饮: {
      fruit: '英式水果茶', spring: '四季春茶王', plum: '青梅四季春', peach: '英式蜜桃风味茶',
      grain: '轻焙谷麦茶', orange: '鲜橙翡翠', earl: '皇家伯爵茶'
    },
    奶茶: { rose: '英式玫瑰拿铁', foam: '朵朵海盐奶盖伯爵茶' }
  }),
  ...snapshot('桂桂茶', 'https://www.guiyuanpu.com/ProductDisplay/index.html?lcid=6', 'ggc', {
    茶饮: {
      lemon: '招牌冻柠茶', gold: '戏金冻柠茶', hot: '热柠茶', grape: '青提酒酿冻柠茶',
      grapefruit: '粒粒红柚冻柠茶', bucket: '冻柠吨吨吨桶', kale: '羽衣甘蓝冻柠茶',
      rose: '青提玫瑰乌龙', citron: '佛手油柑冻柠茶', shaken: '暴打冻柠茶'
    },
    奶茶: { jasmine: '六分幽茉乳茶' },
    饮品: { amla: '香柠油柑刮刮水', pomelo: '轻椰杨枝甘露', ovo: '阿华田脆冰冰', 'grape-amla': '青提油柑刮刮水' }
  }),
  ...snapshot('鸳央咖啡', 'https://www.36kr.com/p/1873258212871047', 'yuanyang', {
    咖啡: { spicy: '辣妹子辣', rain: '空山新雨后' }
  }),
  ...snapshot('凑凑', 'https://www.visitbeijing.com.cn/article/47QmVqFmuus', 'coucou', {
    茶饮: { oolong: '冰冬瓜大红袍' },
    饮品: { lemon: '冰冬瓜柠檬' }
  }),
  ...snapshot('凑凑', 'https://finance.sina.cn/2023-12-10/detail-imzxprfw5313925.d.html', 'coucou', {
    奶茶: { pearl: '大红袍珍珠奶茶', puer: '白玉普洱奶茶' }
  }),
  ...snapshot('厝内小眷村', 'https://k.sina.cn/article_1974566902_75b17ff602700abqj.html', 'cuonei', {
    奶茶: { milk: '龙涎鲜奶茶', tofu: '涓豆腐奶茶', assam: '萨兰恋相思', matcha: '抹茶唤相思' },
    饮品: { lemon: '恋上海柠威' }
  }),
  ...snapshot('树夏', 'https://www.sina.cn/media/7144806571', 'shuxia', {
    奶茶: { jasmine: '茉莉飘雪', oolong: '松山空月·青乌龙' }
  }),
  ...snapshot('茶乙己', 'https://sh.sina.cn/news/2024-09-03/detail-incmwmth0076534.d.html', 'cyj', {
    茶饮: { oolong: '朱雀大红袍' }
  }),
  ...snapshot('放牛斑', 'https://fj.sina.cn/news/2023-12-28/detail-imzzpumx7731341.d.html', 'fnb', {
    饮品: { cheese: '能量莓莓酪', berry: '肤白小红莓', strawberry: '素颜莓莓饮' }
  }),
  ...snapshot('萃春疯', 'https://news.sina.cn/sx/2023-08-23/detail-imzierrz8656867.d.html', 'ccf', {
    茶饮: { gardenia: '春疯栀晓' }
  }),
  ...snapshot('大口九', 'https://gd.sina.cn/eat/2020-08-01/detail-iivhvpwx8663043.d.html', 'dkj', {
    奶茶: { buffalo: '真纯水牛奶茶' }
  }),
  ...snapshot('Gaga', 'https://www.sina.cn/news/detail/5328160842583803.html', 'gaga', {
    茶饮: { grape: '桂花龙井青提' }
  }),
  ...snapshot('T97 coffee', 'https://k.sina.cn/article_7317133861_1b4229a25001015hgc.html', 't97', {
    咖啡: {
      americano: '椰子浮云美式', coconut: '椰椰拿铁', durian: '椰椰榴莲拿铁',
      oat: '燕麦曲奇杯拿铁', grape: '葡萄啵啵气泡咖啡'
    }
  }),
  ...snapshot('裕莲茶楼', 'https://www.sina.cn/news/detail/5329278217749227.html', 'ylcl', {
    奶茶: { pineapple: '溏心凤梨酥茶拿铁' }
  }),
  ...snapshot('裕莲茶楼', 'https://www.sina.cn/news/detail/5295574887959791.html', 'ylcl', {
    茶饮: { apricot: '关老爷红杏·优格茉莉', berry: '花香蓝莓·优格乌龙', oolong: '蓝莓冰萃乌龙' },
    饮品: { pearl: '马六甲椰糖珍珠牛乳' }
  }),
  ...snapshot('野萃山', 'https://m.winshang.com/news689501.html', 'ycs', {
    饮品: {
      olive: '橄榄汁', durian: '猫山王榴莲汁', mangosteen: '山竹汁', mango: '芒果草莓卡士',
      avocado: '牛油果草莓卡士', grape: '巨峰葡萄', peach: '心动水蜜桃草莓'
    }
  }),
  ...snapshot('海底捞', 'https://www.sznews.com/news/content/2024-10/25/content_31295366.htm', 'hdl', {
    饮品: { passion: '沙棘百香果维C小炸弹', grapefruit: '三重柚香冰饮', peach: '在‘桃’公主酸奶' },
    茶饮: { coconut: '抹茶生椰', berry: '莓莓抹茶牛乳' }
  }),
  ...snapshot('丸摩堂', 'https://www.36kr.com/p/1816690938866817', 'mmt', {
    茶饮: { lemon: '星空柠檬茶' }
  }),
  ...snapshot('丸摩堂', 'https://www.sina.cn/media/6225177573', 'mmt', {
    奶茶: { pearl: '手作老红糖珍珠奶茶' },
    饮品: { taro: '超厚芋泥焦糖碎', orange: '2个VC橙' }
  }),
  ...snapshot('苏阁鲜果茶', 'https://www.sina.cn/media/2384725712', 'suge', {
    茶饮: {
      peach: '阳山水蜜桃果肉多', plum: '蜜桃李子果肉多', waxberry: '夏甜·东魁杨梅冰', loquat: '枇杷·柚花开',
      berry: '手剥葡萄莓果冰', grape: '手剥葡萄果肉多', lime: '睡个好觉靓桑葚', orange: '美梦橙真靓桑葚',
      cheese: '芝士草莓果肉多', strawberry: '缤纷草莓果肉多'
    }
  }),
  ...snapshot('馬伍旺', 'https://www.mwwylc.com/nd.jsp?id=17', 'mww', {
    奶茶: { orchid: '雪顶幽兰', jasmine: '雪顶茉莉', peach: '桃香乌龙', guanyin: '素颜观音', matcha: '抹茶观音' },
    茶饮: { coriander: '香菜柠檬茶', melon: '苦瓜柠檬茶' },
    饮品: {
      coconut: '柠檬生椰', chestnut: '马蹄椰子水', blue: '冰蓝生椰', rich: '特浓生椰',
      berry: '草莓啵啵', grape: '紫气葡萄', pomelo: '柚满星芒'
    }
  })
];
