import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { builtInProducts } from '../server/catalog.js';
import { changeRecord, createRecord, getStats, openStore, setMember } from '../server/store.js';

const { findNutrition, matchesNutritionRecipe } = createRequire(import.meta.url)('../miniprogram/lib/mica-kit');

test('China McCafé and McDonald’s energy estimates retain serving, temperature and unknown nutrients', (t) => {
  const products = builtInProducts.filter(({ nutrition }) => nutrition?.[0].source.startsWith('https://www.mcdonalds.com.cn/product/'));
  const references = products.flatMap(({ nutrition }) => nutrition);
  assert.equal(products.length, 35);
  assert.equal(references.length, 74);
  assert.equal(new Set(references.map(({ id }) => id)).size, references.length);
  for (const { nutrition, variants } of products) {
    assert.deepEqual(variants, nutrition.map(({ cup }) => ({ cup })));
    for (const row of nutrition) {
      assert.ok(row.cup && row.approximate && Number.isFinite(row.energy));
      assert.equal(row.sugar, undefined);
      assert.equal(row.caffeine, undefined);
    }
  }
  const catalog = { products: builtInProducts };
  const latte = { brand: '麦咖啡', drinkName: '冰奶铁', cup: '中杯', temperature: '冰' };
  const medium = findNutrition(catalog, latte);
  assert.equal(medium.energy, 147.7);
  assert.ok(matchesNutritionRecipe(latte, medium));
  for (const change of [{ temperature: '热' }, { cup: '大杯' }, { sweetness: '半糖' }, { toppings: '珍珠' }]) {
    assert.equal(matchesNutritionRecipe({ ...latte, ...change }, medium), false);
  }
  assert.equal(findNutrition(catalog, { ...latte, drinkName: '鲜萃咖啡' }), undefined);
  const soy = { brand: '麦当劳', drinkName: '优品豆浆', cup: '中杯' };
  assert.equal(matchesNutritionRecipe(soy, findNutrition(catalog, soy)), false);

  const db = openStore(':memory:');
  t.after(() => db.close());
  const date = '2026-12-16';
  setMember(db, 'a', { username: 'first', name: '甲', password: 'fixture-a-123456' });
  const cola = { brand: '麦当劳', drinkName: '无糖可口可乐', cup: '大杯' };
  const { id, energy } = findNutrition(catalog, cola);
  assert.equal(energy, 0);
  const { record } = createRecord(db, { id: 'a' }, {
    ...cola, energy, nutritionReference: id, drinkerId: 'a', date, requestId: 'mcdonalds-verified-zero'
  });
  assert.equal(record.nutritionReference, id);
  assert.deepEqual(getStats(db, date, date, 'a').nutrition.energy, { amount: 0, known: 1 });
  const changed = changeRecord(db, record.id, { ...cola, drinkerId: 'a', date, version: record.version, cup: '小杯' });
  assert.equal(changed.nutritionReference, undefined);
  assert.equal(changed.energy, undefined);
});
