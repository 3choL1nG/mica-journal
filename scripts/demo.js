import { makeServer } from '../server/http.js';
import { createRecord, openStore, setMember, today } from '../server/store.js';

const host = '127.0.0.1';
const port = Number(process.env.MICA_DEMO_PORT || 4127);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('MICA_DEMO_PORT 无效。');
const db = openStore(':memory:');
setMember(db, 'a', { username: 'demo-a', name: '小橘', password: 'mica-demo-a-1234' });
setMember(db, 'b', { username: 'demo-b', name: '团子', password: 'mica-demo-b-1234' });

const dateToday = today();
const month = dateToday.slice(0, 7);
const sample = [
  [1, 'a', '瑞幸咖啡', '生椰拿铁', '12.50', '大杯', '咖啡', 4],
  [3, 'b', '喜茶', '多肉葡萄', '16', '中杯', '茶饮', 5],
  [4, 'a', '星巴克', '抹茶拿铁', '27', '中杯', '茶饮', 4],
  [6, 'b', '蜜雪冰城', '冰鲜柠檬水', '7', '大杯', '饮品', 3],
  [8, 'a', 'Manner', '桂花拿铁', '18', '中杯', '咖啡', 4],
  [9, 'a', '瑞幸咖啡', '生椰拿铁', '11.90', '中杯', '咖啡', 4],
  [9, 'b', '瑞幸咖啡', '澳瑞白', '13.90', '中杯', '咖啡', 5],
  [11, 'b', '家里手冲', '手冲耶加雪菲', '0', '小杯', '咖啡', 4],
  [12, 'a', '霸王茶姬', '伯牙绝弦', '18', '中杯', '茶饮', 4],
  [13, 'b', '库迪咖啡', '潘帕斯蓝生椰拿铁', '9.90', '中杯', '咖啡', 3],
  [14, 'b', '星巴克', '红茶拿铁', '25', '中杯', '茶饮', 4],
  [15, 'a', '蜜雪冰城', '冰鲜柠檬水', '7', '大杯', '饮品', 3],
  [15, 'b', '喜茶', '多肉芒芒', '18', '大杯', '茶饮', 4],
  [15, 'a', 'Manner', '桂花拿铁', '18', '中杯', '咖啡', 5],
  [16, 'b', '茶百道', '豆乳玉麒麟', '17', '中杯', '茶饮', 4],
  [17, 'b', '瑞幸咖啡', '标准美式', '9.90', '中杯', '咖啡', 4],
  [18, 'b', '', '雨天热可可', '', '小杯', '饮品', 3],
  [19, 'a', 'Manner', '澳白', '18', '中杯', '咖啡', 4],
  [20, 'b', '奈雪的茶', '霸气芝士草莓', '22', '大杯', '茶饮', 4],
  [21, 'a', '瑞幸咖啡', '生椰拿铁', '12.50', '中杯', '咖啡', 5],
  [21, 'b', '星巴克', '抹茶拿铁', '27', '中杯', '茶饮', 4]
];
const todayNumber = Number(dateToday.slice(8, 10));
for (const [index, [day, drinkerId, brand, drinkName, amount, cup, category, rating]] of sample.entries()) {
  if (day >= todayNumber) continue;
  const date = month + '-' + String(day).padStart(2, '0');
  const recorder = index % 3 === 0 ? 'a' : drinkerId;
  createRecord(db, { id: recorder }, { drinkerId, date, drinkName, brand, amount, cup, category, rating,
    notes: day === 9 ? '一起喝的' : '', requestId: 'mica-demo-sample-' + index });
}
createRecord(db, { id: 'a' }, { drinkerId: 'a', date: dateToday, drinkName: '生椰拿铁', brand: '瑞幸咖啡',
  amount: '12.50', cup: '中杯', category: '咖啡', rating: 5, requestId: 'mica-demo-today-a' });
createRecord(db, { id: 'a' }, { drinkerId: 'b', date: dateToday, drinkName: '抹茶拿铁', brand: '星巴克',
  amount: '27', cup: '中杯', category: '茶饮', rating: 4, requestId: 'mica-demo-today-b' });

const server = makeServer({ db, origin: `http://${host}:${port}` });
server.listen(port, host, () => {
  console.log(`喂喝奶茶吗本地演示 http://${host}:${port}`);
  console.log('演示账号 demo-a / mica-demo-a-1234 或 demo-b / mica-demo-b-1234。');
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close(() => db.close()));
