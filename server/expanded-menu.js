// Brand menus and disclosed product archives checked in November 2026.
function menu(brand, source, items, details = {}) {
  return items.map(([id, drinkName, category, imageSource]) => ({
    id, brand, drinkName, category, source, ...details,
    ...(imageSource ? { imageSource, art: 'menu-' + id } : {})
  }));
}

export const expandedMenu = [
  ...menu("CoCo都可", "https://www.coco-tea.com.cn/detail/136.html", [
    ["coco-three-brothers", "奶茶三兄弟", "奶茶"],
    ["coco-passion-double", "鲜百香双响炮", "茶饮"],
    ["coco-coconut-mango", "生椰杨枝甘露", "茶饮"],
    ["coco-mango", "芒果阿达子", "茶饮"],
    ["coco-fruit-bucket", "水果吨吨桶", "茶饮"],
    ["coco-red-fruit", "红果小姐姐", "茶饮"],
    ["coco-jasmine", "清香茉莉", "茶饮"],
    ["coco-matcha", "抹茶大福", "茶饮"],
    ["coco-lemon-yashi", "手打柠檬鸭屎香", "茶饮"],
    ["coco-orange-americano", "香橙美式", "咖啡"],
    ["coco-bubble-latte", "黑糖珍珠拿铁", "咖啡"],
    ["coco-coconut-latte", "生椰拿铁咖啡", "咖啡"],
    ["coco-americano", "美式咖啡", "咖啡"]
  ]),
  ...menu("CoCo都可", "https://www.coco-tea.com.cn/detail/41.html", [
    ["coco-signature-milk", "CoCo奶茶", "奶茶"],
    ["coco-bubble-milk", "珍珠奶茶", "奶茶"]
  ]),
  ...menu("书亦烧仙草", "https://www.shuyisxc.com/home/product/index/id/34.html", [
    ["shuyi-signature", "书亦烧仙草", "奶茶"],
    ["shuyi-milk-jelly", "牛奶烧仙草", "奶茶"],
    ["shuyi-coconut-jelly", "生椰烧仙草", "奶茶"]
  ]),
  ...menu("书亦烧仙草", "https://www.shuyisxc.com/home/product/index/id/13.html", [
    ["shuyi-brown-sugar", "老红糖珍珠奶茶", "奶茶"],
    ["shuyi-taro-jasmine", "招牌芋圆奶绿", "奶茶"],
    ["shuyi-red-bean", "红豆夹心糯糯珠", "奶茶"]
  ]),
  ...menu("书亦烧仙草", "https://www.shuyisxc.com/home/product/index/id/40.html", [
    ["shuyi-bucket-watermelon-coconut", "一桶大西瓜椰椰", "茶饮"],
    ["shuyi-bucket-fruit", "一桶大水果茶", "茶饮"],
    ["shuyi-bucket-peach-berry", "一桶大蜜桃莓莓柠檬茶", "茶饮"],
    ["shuyi-bucket-guava", "一桶大粉梦芭乐柠檬茶", "茶饮"],
    ["shuyi-bucket-grape", "一桶大多肉葡萄", "茶饮"],
    ["shuyi-bucket-watermelon", "一桶大脆啵啵鲜榨西瓜", "茶饮"],
    ["shuyi-bucket-orange", "一桶大脆啵啵手捣鲜橙", "茶饮"],
    ["shuyi-bucket-green-grape", "一桶大脆啵啵手剥青提", "茶饮"],
    ["shuyi-bucket-full", "一桶大爆有料", "奶茶"],
    ["shuyi-bucket-thai-lemon", "一桶大暴打泰式柠檬茶", "茶饮"],
    ["shuyi-bucket-milk-jelly", "一桶大牛奶烧仙草", "奶茶"]
  ]),
  ...menu("书亦烧仙草", "https://www.shuyisxc.com/home/product/index/id/39.html", [
    ["shuyi-mango", "杨枝甘嚣", "茶饮"],
    ["shuyi-kumquat", "金桔柠檬水", "茶饮"],
    ["shuyi-watermelon-coconut", "多肉西瓜椰椰", "茶饮"],
    ["shuyi-grape-lemon", "多肉葡萄柠檬茶", "茶饮"],
    ["shuyi-watermelon", "脆啵啵鲜榨西瓜", "茶饮"],
    ["shuyi-orange", "脆啵啵手捣鲜橙", "茶饮"]
  ]),
  ...menu("书亦烧仙草", "https://www.shuyisxc.com/home/product/index/id/14.html", [
    ["shuyi-grape-jasmine", "葡萄茉莉奶绿", "奶茶"],
    ["shuyi-lime-milk", "海风青柠冰奶", "饮品"],
    ["shuyi-strawberry-jasmine", "草莓布丁奶绿", "奶茶"],
    ["shuyi-orchid-oolong", "幽兰乌龙", "奶茶"],
    ["shuyi-jasmine", "茉莉奶绿", "奶茶"],
    ["shuyi-mint", "薄荷奶绿", "奶茶"]
  ]),
  ...menu("甜啦啦", "https://www.tianlala.com/youliaonaicha/", [
    ["tll-jasmine-milk", "清风茉白鲜奶茶", "奶茶", "https://www.tianlala.com/static/upload/20250515/bcd3f26cab250ff07bce30ea89d4a99f.jpg"],
    ["tll-rock-tea-milk", "金乌桃胶大红袍", "奶茶", "https://www.tianlala.com/static/upload/20250515/a57032d60e74f6546adbea8425064486.jpg"],
    ["tll-brown-sugar", "黑糖珍珠奶茶", "奶茶", "https://www.tianlala.com/static/upload/20250515/ed026dfcb4d71968b882580f3d64babb.jpg"],
    ["tll-taro", "芋圆啵啵奶茶", "奶茶", "https://www.tianlala.com/static/upload/20250515/61e5d734f4902fd6d63168c1faea0f31.jpg"],
    ["tll-bucket-milk", "一桶全家福", "奶茶", "https://www.tianlala.com/static/upload/20250515/5a4181e55cded8f17f7eaf378dc7e031.jpg"]
  ]),
  ...menu("甜啦啦", "https://www.tianlala.com/xiarijingdian/", [
    ["tll-coconut-latte", "生椰拿铁", "咖啡", "https://www.tianlala.com/static/upload/20250515/616746f4e509c891b43abc13908b4dd5.jpg"],
    ["tll-coffee-float", "雪顶咖啡", "咖啡", "https://www.tianlala.com/static/upload/20250515/7bdd9240da2179cce9e8a3ab60710d93.jpg"],
    ["tll-americano", "美式咖啡", "咖啡", "https://www.tianlala.com/static/upload/20250515/cbefada6512f4c720924497d4b54ac80.jpg"],
    ["tll-peach-oolong", "桃荫乌龙", "茶饮", "https://www.tianlala.com/static/upload/20250515/315773385709b031acb74767174cc52c.jpg"],
    ["tll-black-tea", "九曲梅红", "茶饮", "https://www.tianlala.com/static/upload/20250515/0cf3d5b23c0cb2e2df717c778ebec099.jpg"],
    ["tll-orchid-tea", "花涧幽兰", "茶饮", "https://www.tianlala.com/static/upload/20250515/d0957394c674353ca9efd7afa0c4b808.jpg"]
  ]),
  ...menu("甜啦啦", "https://www.tianlala.com/bingxianguocha/", [
    ["tll-grape", "多肉葡萄", "茶饮", "https://www.tianlala.com/static/upload/20250515/1d23d8b2ecf1680804fae7cca6352e3d.jpg"],
    ["tll-peach", "水蜜桃晶球", "茶饮", "https://www.tianlala.com/static/upload/20250515/6243b14ace81155007959018cced44ac.jpg"],
    ["tll-passion-pineapple", "百香金菠萝", "茶饮", "https://www.tianlala.com/static/upload/20250515/213c99b1e24bf260fbb75709b67f7e75.jpg"],
    ["tll-lemon", "冰鲜柠檬水", "饮品", "https://www.tianlala.com/static/upload/20250515/8ac9e55ea665c56ec498e57a856dfb93.jpg"],
    ["tll-bayberry", "多肉杨梅", "茶饮", "https://www.tianlala.com/static/upload/20250515/b8cb39651077ee1f811ab70325b40c18.jpg"],
    ["tll-mango-shake", "芒果摇摇杯", "饮品", "https://www.tianlala.com/static/upload/20250515/391506a81d7ee27bd1fcd50dd24abed2.jpg"],
    ["tll-grape-shake", "葡萄摇摇杯", "饮品", "https://www.tianlala.com/static/upload/20250515/4837f4bb6d4cbae4e71dbc096ae239e0.jpg"],
    ["tll-grape-lemon", "葡萄爆柠", "茶饮", "https://www.tianlala.com/static/upload/20250515/4356aaab93da11d767f1c1445ec9a0c4.jpg"],
    ["tll-strawberry-shake", "草莓摇摇杯", "饮品", "https://www.tianlala.com/static/upload/20250515/1880d8546d34231965feea6a5346cc3b.jpg"],
    ["tll-fruit-bucket", "一桶水果茶", "茶饮", "https://www.tianlala.com/static/upload/20250515/b836b8e2b82da67c73764fd833ba31e3.jpg"],
    ["tll-mulberry-strawberry", "贵气桑葚草莓", "茶饮", "https://www.tianlala.com/static/upload/20250515/333e1680c44c3ad530cb53baa135ec3f.jpg"],
    ["tll-mulberry-bayberry", "贵气桑葚杨梅", "茶饮", "https://www.tianlala.com/static/upload/20250515/4a6bc75206caeca764979142125c5e54.jpg"]
  ]),
  ...menu("幸运咖", "https://www.xingyunka.com/mao/product/series", [
    ["lucky-americano", "经典美式", "咖啡", "https://www.xingyunka.com/profile/upload/2024/10/19/%E7%BB%8F%E5%85%B8%E7%BE%8E%E5%BC%8F_20241019113342A006.png"],
    ["lucky-latte", "经典拿铁", "咖啡", "https://www.xingyunka.com/profile/upload/2026/01/20/%E7%BB%8F%E5%85%B8%E6%8B%BF%E9%93%81-%E5%AE%98%E7%BD%91_20260120164344A002.png"],
    ["lucky-thick-milk-latte", "招牌厚乳拿铁", "咖啡", "https://www.xingyunka.com/profile/upload/2026/01/20/%E6%8B%9B%E7%89%8C%E5%8E%9A%E4%B9%B3-%E5%AE%98%E7%BD%91_20260120164410A004.png"],
    ["lucky-coconut-latte", "椰椰拿铁", "咖啡", "https://www.xingyunka.com/profile/upload/2024/11/28/%E6%A4%B0%E6%A4%B0%E6%8B%BF%E9%93%81%E7%BA%A2%E5%BA%95_20241128155712A021.png"],
    ["lucky-jasmine-latte", "茉莉拿铁", "咖啡", "https://www.xingyunka.com/profile/upload/2024/12/20/%E8%8C%89%E8%8E%89%E6%8B%BF%E9%93%81_20241220173612A018.png"],
    ["lucky-cheese-latte", "芝芝酪酪拿铁", "咖啡", "https://www.xingyunka.com/profile/upload/2024/12/20/%E8%8A%9D%E8%8A%9D%E9%85%AA%E9%85%AA%E6%8B%BF%E9%93%81_20241220173836A020.png"],
    ["lucky-iced-lemon", "手捣冰柠咖", "咖啡", "https://www.xingyunka.com/profile/upload/2024/03/29/%E7%BB%8F%E5%85%B8%E5%92%96%E5%95%A1%E7%B3%BB%E5%88%97%E6%89%8B%E6%8D%A3%E5%86%B0%E6%9F%A0%E5%92%96_20240329105513A016.png"],
    ["lucky-perfumed-lemon", "香水柠檬咖", "咖啡", "https://www.xingyunka.com/profile/upload/2024/12/20/%E9%A6%99%E6%B0%B4%E6%9F%A0%E6%AA%AC%E5%92%96_20241220182725A022.png"],
    ["lucky-berry", "多莓冰萃咖", "咖啡", "https://www.xingyunka.com/profile/upload/2024/12/20/%E5%A4%9A%E8%8E%93%E5%86%B0%E8%8C%B6%E5%92%96_20241220183139A024.png"],
    ["lucky-grape", "葡萄冰萃咖", "咖啡", "https://www.xingyunka.com/profile/upload/2024/12/20/%E8%91%A1%E8%90%84%E5%86%B0%E8%90%83%E5%92%96_20241220183654A026.png"],
    ["lucky-vanilla-lemon-tea", "香草冻柠茶", "茶饮", "https://www.xingyunka.com/profile/upload/2024/12/20/%E9%A6%99%E8%8D%89%E5%86%B0%E6%9F%A0%E5%92%96_20241220164628A012.png"],
    ["lucky-matcha-ice", "抹茶雪球幸运冰", "茶饮", "https://www.xingyunka.com/profile/upload/2024/12/20/%E6%8A%B9%E8%8C%B6%E9%9B%AA%E7%90%83%E5%86%B0%E6%B7%87%E6%B7%8B_20241220164227A010.png"],
    ["lucky-warm-milk", "晚安牛奶", "饮品", "https://www.xingyunka.com/profile/upload/2024/10/19/%E6%99%9A%E5%AE%89%E7%89%9B%E5%A5%B6%E7%83%AD_20241019113617A014.png"]
  ]),
  ...menu("幸运咖", "https://www.xingyunka.com/product", [
    ["lucky-guava-matcha", "芭乐抹茶椰", "茶饮", "https://www.xingyunka.com/profile/upload/2026/04/21/%E7%B2%89%E6%A4%B0%E8%8A%AD%E4%B9%90%E6%8A%B9%E8%8C%B6500ml_20260421164711A005.png"],
    ["lucky-guava-latte", "芭乐冰拿铁", "咖啡", "https://www.xingyunka.com/profile/upload/2026/04/21/%E5%A4%9A%E8%82%89%E8%8A%AD%E4%B9%90%E6%8B%BF%E9%93%81_20260421164720A006.png"],
    ["lucky-green-grape", "青提冰萃咖", "咖啡", "https://www.xingyunka.com/profile/upload/2025/05/15/%E9%9D%92%E6%8F%90%E5%86%B0%E8%90%83%E5%92%96_20250515105420A036.png"],
    ["lucky-guava-ice", "芭乐雪球幸运冰", "饮品", "https://www.xingyunka.com/profile/upload/2026/04/21/%E8%8A%AD%E4%B9%90%E9%9B%AA%E7%90%83%E5%B9%B8%E8%BF%90%E5%86%B0_20260421165700A011.png"],
    ["lucky-coconut-americano", "摇摇冰椰美式", "咖啡", "https://www.xingyunka.com/profile/upload/2026/04/21/%E6%91%87%E6%91%87%E5%86%B0%E6%A4%B0%E7%BE%8E%E5%BC%8F1_20260421165403A009.png"]
  ]),
  ...menu("幸运咖", "https://www.xingyunka.com/brand", [
    ["lucky-iced-latte", "招牌冰拿铁", "咖啡"]
  ], {archive: true}),
  ...menu("挪瓦咖啡", "https://www.nowwacafe.com/zh/coffee_product/#224", [
    ["nowwa-1", "吨吨桶金奖美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/prp0169f95b282559b_6a140477d4bb9.png"],
    ["nowwa-32", "吨吨桶柚c美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E6%9F%9A%E5%AD%90_6a1404cb3eced.png"],
    ["nowwa-33", "生椰拿铁控糖版", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260608/6a1404cb3eced_6a261e3f02fa5.png"]
  ]),
  ...menu("挪瓦咖啡", "https://www.nowwacafe.com/zh/coffee_product/#225", [
    ["nowwa-39", "吨吨桶电解质生椰美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E6%A4%B0%E5%AD%90_6a14091c28a08.png"],
    ["nowwa-38", "吨吨桶橙c美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E6%A9%99%E5%AD%90_6a1408e815636.png"],
    ["nowwa-7", "吨吨桶金奖拿铁", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E7%94%9F%E6%A4%B0%E6%8B%BF%E9%93%81_6a140889e6998.png"]
  ]),
  ...menu("挪瓦咖啡", "https://www.nowwacafe.com/zh/coffee_product/#226", [
    ["nowwa-42", "柠c美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E6%9F%A0c_6a1409e58d04d.png"],
    ["nowwa-41", "胡萝卜橙c美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E8%83%A1%E8%90%9D%E5%8D%9C_6a1409b30d241.png"],
    ["nowwa-40", "葡萄美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E8%91%A1%E8%90%84_6a14096eea70f.png"]
  ]),
  ...menu("挪瓦咖啡", "https://www.nowwacafe.com/zh/coffee_product/#227", [
    ["nowwa-48", "0脂拿铁", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/0natie_6a140c361224b.png"],
    ["nowwa-47", "澳白升级版", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/aobai_6a140bfaf1039.png"],
    ["nowwa-46", "超模芝士拿铁减脂版", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E8%B6%85%E6%A8%A1_6a140b6b76543.png"]
  ]),
  ...menu("挪瓦咖啡", "https://www.nowwacafe.com/zh/coffee_product/#228", [
    ["nowwa-51", "燃减美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E9%87%91%E5%A5%96%E7%BE%8E%E5%BC%8F_6a140ce530c52.png"],
    ["nowwa-50", "气泡金奖美式Pro", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E9%87%91%E5%A5%96%E7%BE%8E%E5%BC%8F_6a140ccf88e16.png"],
    ["nowwa-49", "金奖美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E9%87%91%E5%A5%96%E7%BE%8E%E5%BC%8F_6a140c9797847.png"]
  ]),
  ...menu("挪瓦咖啡", "https://www.nowwacafe.com/zh/coffee_product/#229", [
    ["nowwa-54", "轻轻茉莉轻乳茶控糖版", "奶茶", "https://www.nowwacafe.com/storage/uploads/20260525/moli_6a140eb3a703d.png"],
    ["nowwa-53", "0脂牛奶", "饮品", "https://www.nowwacafe.com/storage/uploads/20260525/niunai_6a140ea219d21.png"],
    ["nowwa-52", "伯牙茉莉轻乳茶", "奶茶", "https://www.nowwacafe.com/storage/uploads/20260525/moli_6a140e101248a.png"]
  ]),
  ...menu("挪瓦咖啡", "https://www.nowwacafe.com/zh/coffee_product/#230", [
    ["nowwa-61", "冰椰茉莉冰茶", "茶饮", "https://www.nowwacafe.com/storage/uploads/20260525/%E8%8C%89%E8%8E%89%E5%86%B0%E8%8C%B6_6a14118d486db.png"],
    ["nowwa-60", "电解质蓝椰充能水", "饮品", "https://www.nowwacafe.com/storage/uploads/20260525/%E7%94%B5%E8%A7%A3%E8%B4%A8%E6%B0%B4_6a14114345517.png"],
    ["nowwa-59", "冰爽柠檬水控糖版", "茶饮", "https://www.nowwacafe.com/storage/uploads/20260525/%E6%9F%A0%E6%AA%AC%E6%B0%B4_6a14109bcbb21.png"]
  ]),
  ...menu("挪瓦咖啡", "https://www.nowwacafe.com/zh/coffee_product/#231", [
    ["nowwa-66", "soe拿铁", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E8%8A%B1%E9%AD%81%E8%BD%BB%E4%B9%B3_6a1413a02adc7.png"],
    ["nowwa-65", "soe美式", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/soe%E7%BE%8E%E5%BC%8F_6a1413fa549ec.png"],
    ["nowwa-64", "花魁轻乳拿铁升级版", "咖啡", "https://www.nowwacafe.com/storage/uploads/20260525/%E8%8A%B1%E9%AD%81%E8%BD%BB%E4%B9%B3_6a1413b9f2fd4.png"]
  ]),
  ...menu("沪上阿姨", "https://www.hkexnews.hk/listedco/listconews/sehk/2025/0428/2025042800056_c.pdf#page=158", [
    ["hsay-mango", "杨枝甘露", "茶饮", "https://www.hkexnews.hk/listedco/listconews/sehk/2025/0428/2025042800056_c.pdf#page=158"],
    ["hsay-taro-milk", "厚芋泥波波奶茶", "奶茶", "https://www.hkexnews.hk/listedco/listconews/sehk/2025/0428/2025042800056_c.pdf#page=158"],
    ["hsay-peach-grapefruit", "桃桃蜜柚", "茶饮", "https://www.hkexnews.hk/listedco/listconews/sehk/2025/0428/2025042800056_c.pdf#page=158"],
    ["hsay-strawberry", "超嗲草莓大福", "茶饮", "https://www.hkexnews.hk/listedco/listconews/sehk/2025/0428/2025042800056_c.pdf#page=158"],
    ["hsay-jasmine", "浅浅清茉", "奶茶", "https://www.hkexnews.hk/listedco/listconews/sehk/2025/0428/2025042800056_c.pdf#page=158"],
    ["hsay-rose-grape", "仙仙玫瑰青提", "茶饮"],
    ["hsay-mung-bean", "绿豆牛乳冰", "饮品"],
    ["hsay-avocado", "牛油果巴旦木酸奶昔", "饮品"]
  ], {archive: true}),
  ...menu("LINLEE林里", "https://www.linlee.com.cn/list.php?tid=8", [
    ["linlee-yashi", "单丛鸭屎香手打柠檬茶", "茶饮"],
    ["linlee-signature", "招牌手打柠檬茶", "茶饮"],
    ["linlee-coconut", "海底椰手打柠檬茶", "茶饮"]
  ]),
  ...menu("益禾堂", "https://www.yihetang.com/product_list/1.html", [
    ["yi-mint-milk", "薄荷奶绿", "奶茶"],
    ["yi-mint-lemon", "薄荷柠檬水", "茶饮"],
    ["yi-roasted-milk", "益禾烤奶", "奶茶"],
    ["yi-jasmine-milk", "禾风奶绿", "奶茶"],
    ["yi-grass-jelly", "益杯烧仙草", "奶茶"],
    ["yi-bubble", "珍珠奶茶", "奶茶"],
    ["yi-orange", "爆打鲜橙", "茶饮"],
    ["yi-watermelon", "西瓜鲜果茶", "茶饮"],
    ["yi-lemon-grass", "柠檬小麦青汁", "茶饮"],
    ["yi-mango", "杨枝甘露", "茶饮"]
  ]),
  ...menu("星巴克", "https://www.starbucks.com.cn/menu/beverages/coffee-plus-ice-cream/", [
    ["sb-affogato", "阿馥奇朵", "咖啡", "https://www.starbucks.com.cn/images/products/affogato.jpg"]
  ], {standardCups: false}),
  ...menu("星巴克", "https://www.starbucks.com.cn/menu/beverages/coffee-plus-ice-cream/", [
    ["sb-cold-brew-malt", "麦芽雪冷萃", "咖啡", "https://www.starbucks.com.cn/images/products/cold-brew-malt.jpg"]
  ], {standardCups: false}),
  ...menu("星巴克", "https://www.starbucks.com.cn/menu/beverages/coffee-plus-ice-cream/", [
    ["sb-cold-brew-float", "冷萃浮乐朵", "咖啡", "https://www.starbucks.com.cn/images/products/cold-brew-float.jpg"]
  ], {standardCups: false}),
  ...menu("星巴克", "https://www.starbucks.com.cn/menu/beverages/coffee-plus-ice-cream/", [
    ["sb-nitro-cold-brew-float", "气致冷萃浮乐朵", "咖啡", "https://www.starbucks.com.cn/images/products/instore-nitro-cold-brew-float.jpg"]
  ], {standardCups: false}),
  ...menu("星巴克", "https://www.starbucks.com.cn/menu/beverages/cold-foam-cold-brew/", [
    ["sb-cold-foam-cold-brew", "绵云冷萃", "咖啡", "https://www.starbucks.com.cn/images/products/cold-foam-cold-brew.jpg"]
  ], {standardCups: false}),
  ...menu("星巴克", "https://www.starbucks.com.cn/menu/beverages/nitro-cold-brew/", [
    ["sb-nitro-cold-brew", "气致冷萃咖啡", "咖啡", "https://www.starbucks.com.cn/images/products/nitro-cold-brew.jpg"]
  ], {standardCups: false}),
  ...menu("星巴克", "https://www.starbucks.com.cn/menu/beverages/signature-chocolate-beverage/signature-chocolate-beverage/", [
    ["sb-signature-chocolate-beverage", "经典巧克力饮品", "饮品", "https://www.starbucks.com.cn/images/products/signature-chocolate-beverage.jpg"]
  ], {standardCups: false})
];
