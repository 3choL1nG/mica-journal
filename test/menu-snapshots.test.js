import test from 'node:test';
import assert from 'node:assert/strict';
import { gapMenu } from '../server/menu-gap-1226.js';
import { regionalMenu } from '../server/menu-1226.js';
import { extraMenu } from '../server/menu-extra-1226.js';
import { decemberMenu } from '../server/menu-1216.js';
import { builtInProducts } from '../server/catalog.js';
import { readSharedCatalog, searchSharedCatalog } from '../server/shared-catalog.js';

test('menu additions preserve brand attribution, provenance and archival status in the mobile directory', async () => {
  const catalog = await readSharedCatalog();
  const { brands } = searchSharedCatalog(catalog, '', '', true, true);
  const directory = new Map(brands.flatMap(({ items }) => items.map((item) => [item.id, item])));
  const products = new Set();
  for (const { id, brand, drinkName, source, archive } of [...decemberMenu, ...regionalMenu, ...extraMenu, ...gapMenu]) {
    const key = JSON.stringify([brand, drinkName]).normalize('NFKC').toLowerCase();
    assert.ok(!products.has(key), key);
    products.add(key);
    const row = directory.get(id);
    assert.deepEqual([row.brand, row.drinkName, row.source, row.archive], [brand, drinkName, source, archive === true]);
    assert.equal(builtInProducts.filter((item) => item.brand === brand && item.drinkName === drinkName).length, 1, key);
    if (new URL(source).hostname === 'www.nckfhsm.com') assert.equal(row.archive, true);
  }
});
