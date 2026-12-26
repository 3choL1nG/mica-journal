(function () {
  const translation = typeof module === 'object' && module.exports ? require('./i18n') : null;
  const tr = (label) => (translation ?? globalThis.micaI18n)?.t(label) ?? label;
  const guideSteps = [
    { label: '选饮品', title: '两个人的一本手帐', detail: '点「记一杯」，选择自己或对方，再选品牌与饮品。手填的饮品保存后也会进入饮品库。' },
    { label: '确认这杯', title: '记下这杯的口味', detail: '杯型、甜度、喜好和金额都能单独记录。饮品有官网配方参考时，可以按你买到的配方填入营养数据。' },
    { label: '月历', title: '从月历找回每一杯', detail: '点有品牌标识的日期查看当天记录。想留念时，可以从记录里打开单杯海报。' }
  ];
  const tasteFields = {
    sweetness: { group: 'sweetnessTags', title: '甜度', max: 32 },
    temperature: { group: 'temperatureTags', title: '温度', max: 32 },
    toppings: { group: 'toppingTags', title: '小料', max: 18 }
  };

  function tasteValue(field, current, tag, toggle = false) {
    if (field !== 'toppings') return tag;
    const parts = new Set(current.split(/[、，,]/).map((part) => part.trim()).filter(Boolean));
    if (toggle && parts.has(tag)) parts.delete(tag);
    else parts.add(tag);
    return [...parts].join('、');
  }

  const iconSections = [
    { title: '咖啡', icons: [{ key: 'coffee', label: '热咖啡' }, { key: 'iced', label: '冰咖啡' }] },
    { title: '茶与奶饮', icons: [{ key: 'tea', label: '茶杯' }, { key: 'matcha', label: '抹茶' }, { key: 'boba', label: '珍珠奶茶' }] },
    { title: '果饮', icons: [{ key: 'juice', label: '鲜果饮' }, { key: 'berry', label: '莓果饮' }] },
    { title: '其他', icons: [{ key: 'bottle', label: '瓶装' }, { key: 'water', label: '水杯' }, { key: 'wine', label: '高脚杯' }] }
  ];
  const iconNames = Object.fromEntries(iconSections.flatMap(({ icons }) => icons.map(({ key, label }) => [key, label])));
  const tagGroups = {
    sweetnessTags: { field: 'sweetness', label: '甜度' }, temperatureTags: { field: 'temperature', label: '温度' },
    toppingTags: { field: 'toppings', label: '小料' }, noteTags: { field: 'notes', label: '备注' },
    categoryTags: { field: 'category', label: '分类' }
  };
  function tagGroupOrder(order = []) {
    return [...new Set([...order, ...Object.keys(tagGroups)])];
  }
  function moveTagGroup(order, group, offset) {
    const index = order.indexOf(group);
    const next = index + offset;
    if (index === -1 || next < 0 || next >= order.length) return order;
    const moved = [...order];
    moved.splice(index, 1);
    moved.splice(next, 0, group);
    return moved;
  }
  const artFiles = Object.keys(iconNames);

  function money(cents, currency = 'CNY') {
    return (currency === 'CNY' ? '¥' : currency + ' ') + (cents / 100).toFixed(2);
  }

  function totalMoney(total, divisor = 1) {
    if (!total.priced) return total.cups ? tr('未填金额') : '—';
    if (total.totals) return Object.entries(total.totals).map(([code, amount]) => money(amount / divisor, code)).join(' · ');
    return money(total.amountCents / divisor);
  }

  function recordPrice(record) {
    if (record.amountCents === null) return tr('金额未填');
    if (record.amountCents === 0) return tr('赠饮 ') + (record.currency ? record.currency + ' 0' : '¥0');
    return money(record.amountCents, record.currency);
  }

  function clearBackdrop(pixels, width, height, tolerance = 45, seedX = 0, seedY = 0) {
    const count = width * height;
    const visited = new Uint8Array(count);
    const queue = new Int32Array(count);
    const x = Math.min(width - 1, Math.max(0, Math.floor(seedX)));
    const y = Math.min(height - 1, Math.max(0, Math.floor(seedY)));
    const first = y * width + x;
    const r = pixels[first * 4], g = pixels[first * 4 + 1], b = pixels[first * 4 + 2];
    const distance = tolerance ** 2 * 3;
    let tail = 0;
    function reserve(index) {
      if (visited[index]) return;
      visited[index] = 1;
      const offset = index * 4;
      const delta = (pixels[offset] - r) ** 2 + (pixels[offset + 1] - g) ** 2 + (pixels[offset + 2] - b) ** 2;
      if (pixels[offset + 3] !== 0 && delta > distance) return;
      pixels[offset + 3] = 0;
      queue[tail++] = index;
    }
    reserve(first);
    for (let head = 0; head < tail; head++) {
      const index = queue[head], column = index % width;
      if (column > 0) reserve(index - 1);
      if (column + 1 < width) reserve(index + 1);
      if (index >= width) reserve(index - width);
      if (index + width < count) reserve(index + width);
    }
    return tail;
  }

  function chinaTime(now = Date.now()) {
    return new Date(now + 8 * 3_600_000).toISOString();
  }

  function drinkArtwork({ drinkName = '', brand = '', category = '', icon = '' } = {}) {
    if (Object.prototype.hasOwnProperty.call(iconNames, icon)) return icon;
    return referenceArtwork({ drinkName, brand, category });
  }

  function referenceArtwork({ drinkName = '', brand = '', category = '' } = {}) {
    if (/抹茶|matcha/i.test(drinkName)) return 'matcha';
    if (/多肉葡萄|莓|葡萄|桑葚|berry|grape/i.test(drinkName)) return 'berry';
    if (/杨枝甘露|芭乐|柠檬|橙|柚|芒|果汁|lemon|orange|citrus/i.test(drinkName)) return 'juice';
    if (/豆乳|奶茶|珍珠|牛乳茶|啵|boba|milk tea/i.test(drinkName)) return 'boba';
    if (/冷萃|生椰|丝绒|冰.*(美式|拿铁)|iced|cold brew/i.test(drinkName)) return 'iced';
    if (/矿泉水|白水|纯净水|water/i.test(drinkName) || category === '水') return 'water';
    if (/瓶|bottle/i.test(drinkName)) return 'bottle';
    if (/酒|wine|cocktail/i.test(drinkName) || category === '酒水') return 'wine';
    if (/咖啡|拿铁|美式|摩卡|卡布|馥芮|澳白|latte|coffee|espresso/i.test(drinkName + brand) ||
        /星巴克|manner/i.test(brand) || category === '咖啡') return 'coffee';
    return 'tea';
  }

  function productPictureLabel(value) {
    if (/^[0-9a-f-]{36}$/.test(value.pictureId ?? '')) return '';
    return '示意图';
  }

  function catalogEntries(catalog = {}) {
    const seeds = (catalog.brands ?? []).flatMap(({ name, drinks = [] }) => drinks.map((drinkName) => ({ brand: name, drinkName })));
    const index = new Map();
    for (const item of [...seeds, ...(catalog.products ?? []), ...(catalog.personal ?? []), ...(catalog.templates ?? [])]) {
      const key = JSON.stringify([item.brand.normalize('NFKC').toLowerCase(), item.drinkName.normalize('NFKC').toLowerCase()]);
      index.set(key, { ...index.get(key), ...item });
    }
    return [...index.values()];
  }

  function willCollectDrink(catalog, brand, drinkName) {
    const key = (value) => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
    const name = key(drinkName);
    if (!catalog || !name) return false;
    const target = key(brand);
    return ![...(catalog.products ?? []), ...(catalog.templates ?? [])].some((item) => key(item.brand) === target && key(item.drinkName) === name);
  }

  function hasDraftContent(draft) {
    const values = draft?.values;
    if (!values || typeof values !== 'object') return false;
    if (draft.photo?.data) return true;
    const fields = ['drinkName', 'brand', 'cup', 'amount', 'notes', 'time', 'rating', 'sweetness', 'temperature',
      'toppings', 'category', 'place', 'volume', 'sugar', 'energy', 'caffeine', 'icon'];
    return fields.some((key) => String(values[key] ?? '').trim() !== '') ||
      Boolean(draft.startedOn && values.date && values.date !== draft.startedOn) ||
      Boolean(draft.currencyStart && values.currency && values.currency !== draft.currencyStart);
  }

  const standardVariants = [
    { cup: '小杯', volume: 200 }, { cup: '中杯', volume: 250 }, { cup: '大杯', volume: 500 }, { cup: '特大杯', volume: 600 }
  ];

  const nutritionFields = ['sugar', 'energy', 'caffeine'];
  const recipeFields = ['brand', 'drinkName', 'cup', 'temperature', 'sweetness', 'toppings', 'volume'];
  const normalizeName = (value) => (value ?? '').trim().normalize('NFKC').toLowerCase();

  function findNutrition(catalog, record) {
    const references = catalog?.products?.find((item) =>
      item.nutrition && normalizeName(item.brand) === normalizeName(record.brand) &&
      normalizeName(item.drinkName) === normalizeName(record.drinkName))?.nutrition ?? [];
    return references.find((reference) => matchesNutritionRecipe(record, reference)) ??
      references.find(({ cup }) => record.cup === cup) ?? references[0];
  }

  function getNutritionById(catalog, id) {
    return catalog?.products?.flatMap((item) => item.nutrition ?? []).find((reference) => reference.id === id);
  }

  function matchesNutritionRecipe(record, reference) {
    const recipe = reference.recipe.split('/');
    const temperature = (record.temperature ?? '').trim().replace(/饮$/, '');
    if (reference.exactRecipe) {
      const [, requiredTemperature, requiredSweetness] = recipe;
      return record.cup === reference.cup && temperature === requiredTemperature &&
        record.sweetness?.trim() === requiredSweetness && !record.toppings?.trim() &&
        (reference.volume == null ? record.volume == null || record.volume === '' : Number(record.volume) === reference.volume);
    }
    return Boolean(reference.cup) && record.cup === reference.cup && (!temperature || recipe.includes(temperature)) &&
      (reference.volume == null || Number(record.volume) === reference.volume) &&
      (!record.sweetness?.trim() || recipe.includes(record.sweetness.trim())) &&
      (!record.toppings?.trim() || recipe.includes(record.toppings.trim()));
  }

  function detachNutrition(record, reference, field) {
    if (!record.nutritionReference || ![...recipeFields, ...nutritionFields].includes(field)) return;
    if (nutritionFields.includes(field) && reference &&
        (reference[field] == null || (record[field] !== '' && Number(record[field]) === reference[field]))) return;
    record.nutritionReference = '';
    for (const key of nutritionFields) {
      if (key !== field && reference?.[key] != null && record[key] !== '' && Number(record[key]) === reference[key]) record[key] = '';
    }
  }

  function mergeSuggestedVariants(existing, suggested, { estimated = false, isNew = false } = {}) {
    if (!suggested.length) return existing;
    const empty = (value) => value == null || value === '';
    const amountFields = ['volume', ...nutritionFields];
    const untouched = existing.length === standardVariants.length && existing.every((row, index) =>
      row.cup === standardVariants[index].cup && Number(row.volume) === standardVariants[index].volume &&
      nutritionFields.every((key) => empty(row[key])));
    if (isNew && !estimated && untouched) return suggested;
    const defaultsByCup = new Map(standardVariants.map((row) => [normalizeName(row.cup), row.volume]));
    const byCup = new Map(suggested.map((row) => [normalizeName(row.cup), row]));
    let updated = false;
    const result = existing.map((row) => {
      const cup = normalizeName(row.cup);
      const match = byCup.get(cup);
      if (!match) return row;
      byCup.delete(cup);
      const fill = amountFields.filter((field) => !empty(match[field]) && (empty(row[field]) ||
        (isNew && !estimated && field === 'volume' && Number(row[field]) === defaultsByCup.get(cup) && Number(row[field]) !== match[field])));
      updated ||= fill.length > 0;
      return { ...row, ...Object.fromEntries(fill.map((field) => [field, match[field]])) };
    });
    const additions = [...byCup.values()].slice(0, 12 - result.length);
    return updated || additions.length ? [...result, ...additions] : existing;
  }

  function nutritionSummary(reference) {
    return {
      recipe: [reference.cup || '官网未标杯型', ...reference.recipe.split('/')].map(tr).join(' / '),
      values: nutritionLabels(reference).filter(({ key }) => reference[key] != null)
        .map(({ label, value }) => label + ' ' + (reference.approximate ? tr('约 ') : '') + value).join(' · ')
    };
  }

  function nutritionLabels(record) {
    return [['volume', '容量', 'ml'], ['sugar', '糖', 'g'], ['energy', '热量', 'kcal'], ['caffeine', '咖啡因', 'mg']]
      .map(([key, label, unit]) => ({ key, label: tr(label), value: record[key] === '' || record[key] == null ? tr('未知') : record[key] + ' ' + unit }));
  }

  const stickerSizes = [55, 70, 85, 100];

  const defaultCups = ['小杯', '中杯', '大杯', '特大杯'];

  function cupOptions(variants = [], references = []) {
    const cups = variants.length ? variants.map(({ cup }) => cup) : defaultCups;
    return [...new Set([...cups, ...references.map(({ cup }) => cup).filter(Boolean)])];
  }

  function chooseVariant(variants, preferred) {
    return variants.find(({ cup }) => cup === preferred) ?? variants.find(({ cup }) => cup === '中杯') ?? variants[0];
  }

  function groupBrands(brands) {
    const byInitial = new Map();
    for (const brand of brands) {
      const initial = brand.initial || '#';
      if (!byInitial.has(initial)) byInitial.set(initial, []);
      byInitial.get(initial).push(brand);
    }
    return [...byInitial.keys()].sort((a, b) => a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)).map((initial, index) => ({
      initial, id: 'brand-group-' + index, brands: byInitial.get(initial)
    }));
  }

  let lunarFormatter;
  try {
    const formatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric', timeZone: 'UTC' });
    if (formatter.resolvedOptions().calendar === 'chinese') lunarFormatter = formatter;
  } catch { /* Older devices fall back to the labels returned by the journal API. */ }

  function lunarLabel(date) {
    if (!lunarFormatter || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return '';
    const parsed = new Date(date);
    if (!Number.isFinite(+parsed) || typeof lunarFormatter.formatToParts !== 'function') return '';
    const parts = lunarFormatter.formatToParts(parsed);
    const day = Number(parts.find((item) => item.type === 'day')?.value);
    const digits = '一二三四五六七八九十';
    if (day === 1) return parts.find((item) => item.type === 'month')?.value ?? '';
    if (day >= 2 && day <= 10) return '初' + digits[day - 1];
    if (day === 20) return '二十';
    if (day === 30) return '三十';
    if (day > 10 && day < 30) return (day < 20 ? '十' : '廿') + digits[day % 10 - 1];
    return '';
  }

  function entryCalendar(month, selected, weekStart = 1, known = []) {
    const [year, number] = month.split('-').map(Number);
    const monthOffset = (delta) => new Date(Date.UTC(year, number - 1 + delta, 1)).toISOString().slice(0, 7);
    const first = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() - weekStart + 7) % 7;
    const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
    const labels = new Map(known.filter((cell) => cell.date && cell.lunar).map(({ date, lunar }) => [date, lunar]));
    const cells = Array.from({ length: Math.ceil((days + first) / 7) * 7 }, (_, index) => {
      const day = index + 1 - first;
      if (day < 1 || day > days) return { key: 'empty-' + index };
      const date = month + '-' + String(day).padStart(2, '0');
      const lunar = labels.get(date) ?? lunarLabel(date);
      return { key: date, date, day, lunar, selected: date === selected,
        spoken: year + '年' + number + '月' + day + '日' + (lunar ? '，农历' + lunar : '') };
    });
    const names = ['日', '一', '二', '三', '四', '五', '六'];
    return { label: year + '年' + number + '月', previous: month > '2000-01' ? monthOffset(-1) : '',
      next: month < '2100-12' ? monthOffset(1) : '', cells, weekdays: [...names.slice(weekStart), ...names.slice(0, weekStart)] };
  }

  function paintPosterImage(draw, image, box) {
    const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
    const factor = Math.min(box.width / width, box.height / height);
    draw.drawImage(image, box.x + (box.width - width * factor) / 2, box.y + (box.height - height * factor) / 2,
      width * factor, height * factor);
  }

  function albumPhotos(report) {
    return report.cells.flatMap((cell) => (cell.items ?? []).filter((record) => record.hasPhoto)).reverse();
  }

  function paintOwnerStamp(draw, member, x, y, size, label = '', limit = 255) {
    if (!member) return;
    draw.save();
    draw.fillStyle = member.id === 'b' ? '#386353' : '#934a3a';
    draw.font = 'bold ' + Math.round(size * .55) + 'px sans-serif';
    const width = label ? Math.min(limit, size + draw.measureText(label).width + size * .36) : size;
    draw.beginPath();
    if (typeof draw.roundRect === 'function') draw.roundRect(x, y, width, size, member.id === 'b' ? size * .19 : size * .5);
    else draw.rect(x, y, width, size);
    draw.fill();
    draw.fillStyle = '#fffaf5';
    draw.textBaseline = 'middle';
    draw.textAlign = 'center';
    draw.fillText(member.stamp, x + size * .5, y + size * .52, size * .7);
    if (label) {
      draw.textAlign = 'left';
      draw.fillText(label, x + size * .98, y + size * .52, width - size * 1.12);
    }
    draw.restore();
  }

  const dayMillis = 86_400_000;
  const isoDay = (date) => date.toISOString().slice(0, 10);

  function periodRange(anchor, period, weekStart = 1, shift = 0) {
    const [year, month, day] = anchor.split('-').map(Number);
    if (period === 'year') return [(year + shift) + '-01-01', (year + shift) + '-12-31'];
    if (period === 'month') return [isoDay(new Date(Date.UTC(year, month - 1 + shift, 1))),
      isoDay(new Date(Date.UTC(year, month + shift, 0)))];
    const date = new Date(Date.UTC(year, month - 1, day));
    const offset = (date.getUTCDay() + 7 - weekStart) % 7;
    const start = +date + (shift * 7 - offset) * dayMillis;
    return [isoDay(new Date(start)), isoDay(new Date(start + 6 * dayMillis))];
  }

  function statsDisplay(stats) {
    const days = new Map(stats.days.map((row) => [row.label, row]));
    const trend = Array.from({ length: stats.dayCount }, (_, index) => {
      const date = isoDay(new Date(Date.parse(stats.start) + index * dayMillis));
      return days.get(date) ?? { label: date, cups: 0, priced: 0, amountCents: 0 };
    });
    const max = Math.max(1, ...trend.map(({ cups }) => cups));
    const totals = stats.totals ?? (stats.priced ? { CNY: stats.amountCents } : {});
    const slots = Object.fromEntries((stats.weekHours ?? []).map((row) => [row.weekday + ':' + row.block, row.cups]));
    const timeGrid = ((translation ?? globalThis.micaI18n)?.weekdayNames() ?? ['一', '二', '三', '四', '五', '六', '日']).map((label, index) => ({
      label, blocks: Array.from({ length: 6 }, (_, block) => {
        const cups = slots[index + ':' + block] ?? 0;
        return { hour: String(block * 4).padStart(2, '0'), cups, level: Math.min(cups, 4) };
      })
    }));
    return {
      ...stats, trend: trend.map((row) => ({ ...row, amountLabel: totalMoney(row), percent: row.cups / max * 100 })),
      timeGrid, amountLabel: totalMoney(stats), dailyLabel: totalMoney(stats, stats.dayCount),
      frequencyLabel: stats.cups ? (stats.dayCount / stats.cups).toFixed(1) + tr(' 天/杯') : '—',
      intervalLabel: stats.avgInterval == null ? '—' : Number(stats.avgInterval.toFixed(1)) + tr(' 天'),
      missing: stats.cups - stats.priced,
      brands: stats.brands.map((row) => {
        const shares = Object.entries(row.totals ?? (row.priced ? { CNY: row.amountCents } : {}))
          .filter(([currency]) => totals[currency] > 0)
          .map(([currency, value]) => ({ currency, percent: value / totals[currency] * 100 }));
        return { ...row, amountLabel: totalMoney(row),
          sharePercent: Object.keys(totals).length === 1 ? shares[0]?.percent ?? null : null,
          shares: shares.map(({ currency, percent }) => currency + ' ' + Math.round(percent) + '%').join(' · ') };
      })
    };
  }

  function spendTrend(stats, preferred) {
    const totals = stats.totals ?? (stats.priced ? { CNY: stats.amountCents } : {});
    const currencies = Object.keys(totals);
    const currency = currencies.includes(preferred) ? preferred : currencies[0];
    if (!currency) return { currencies, rows: [] };
    const value = (day) => day.totals ? day.totals[currency] : day.priced && currency === 'CNY' ? day.amountCents : undefined;
    const days = stats.trend.filter((row) => stats.dayCount <= 31 || row.cups);
    const peak = Math.max(1, ...days.map((day) => value(day) ?? 0));
    return {
      currency, currencies, average: money(totals[currency] / stats.dayCount, currency),
      rows: days.map((day) => {
        const cents = value(day);
        return { date: day.label, day: day.label.slice(5), value: cents === undefined ? '—' : money(cents, currency),
          percent: (cents ?? 0) / peak * 100 };
      })
    };
  }

  function scopedTrend(stats, scopes, currency) {
    const daily = stats.dayCount <= 31;
    const groups = new Map();
    for (const { label } of stats.trend) {
      const key = daily ? label : label.slice(0, 7);
      if (!groups.has(key)) groups.set(key, { key, start: label, day: daily ? label.slice(5) : key.slice(5), values: {} });
      groups.get(key).end = label;
    }
    const cents = (day) => day.totals ? day.totals[currency] : currency === 'CNY' && day.priced ? day.amountCents : undefined;
    for (const [id, report] of Object.entries(scopes)) {
      for (const day of report.days) {
        const row = groups.get(daily ? day.label : day.label.slice(0, 7));
        const value = currency ? cents(day) : day.cups;
        if (row && value != null) row.values[id] = (row.values[id] ?? 0) + value;
      }
    }
    const rows = [...groups.values()].map((row) => ({
      ...row, amount: Object.values(row.values).reduce((sum, value) => sum + value, 0)
    }));
    const peak = Math.max(1, ...rows.map(({ amount }) => amount));
    const label = (value) => currency ? value == null ? '—' : money(value, currency) :
      ((translation ?? globalThis.micaI18n)?.drinkCount(value ?? 0) ?? (value ?? 0) + ' 杯');
    return rows.map((row) => ({ ...row, percent: row.amount / peak * 100,
      value: label(Object.keys(row.values).length ? row.amount : undefined),
      parts: Object.keys(scopes).map((id) => ({ id, label: label(row.values[id]), percent: row.amount ? (row.values[id] ?? 0) / row.amount * 100 : 0 }))
    }));
  }

  const nutrientTypes = [['sugar', '糖', 'g'], ['energy', '热量', 'kcal'], ['caffeine', '咖啡因', 'mg']];
  function statsNutrition(stats, selected = 'sugar') {
    const format = ({ amount, known }, unit) => known ? Number(amount.toFixed(2)) + ' ' + unit : tr('未知');
    const metrics = nutrientTypes.map(([key, label, unit]) => {
      const total = stats.nutrition[key];
      return { key, label: tr(label), value: format(total, unit), known: total.known, missing: stats.cups - total.known };
    });
    const unit = nutrientTypes.find(([key]) => key === selected)?.[2];
    const days = stats.trend.filter((day) => day.cups);
    const peak = Math.max(0, ...days.map((day) => day.nutrition?.[selected]?.amount ?? 0));
    const trend = days.map((day) => {
      const value = day.nutrition?.[selected] ?? { known: 0, amount: 0 };
      return { date: day.label, day: day.label.slice(5), label: format(value, unit), missing: day.cups - value.known,
        percent: peak ? value.amount / peak * 100 : 0 };
    });
    return { metrics, trend, peak: peak ? Number(peak.toFixed(2)) + ' ' + unit : '' };
  }

  function wellnessDisplay(data, selected = 'sugar') {
    const format = (amount, unit) => Number(amount.toFixed(2)) + ' ' + unit;
    const unit = nutrientTypes.find(([key]) => key === selected)?.[2] ?? 'g';
    const goal = data.nutrition[selected].goal;
    const nutrients = nutrientTypes.map(([key, label, unit]) => {
      const { known, amount, goal, percent, missing } = data.nutrition[key];
      return { key, label: tr(label), value: known ? format(amount, unit) : data.cups ? tr('未知') : tr('无记录'),
        goalLabel: goal == null ? tr('未设目标') : tr('目标 ') + goal + ' ' + unit, percent, missing };
    });
    const max = Math.max(1, goal ?? 0, ...data.trend.map((row) => row.nutrition[selected].amount));
    const trend = data.trend.map(({ date, cups, nutrition }) => {
      const { known, amount, missing } = nutrition[selected];
      return { date, day: date.slice(5), percent: amount / max * 100, missing,
        label: known ? format(amount, unit) : cups ? tr('未知') : tr('无记录') };
    });
    return { ...data, nutrients, trend };
  }

  function posterPaper(draw, width, height, style, border, texture) {
    const night = style === 'night';
    draw.fillStyle = night ? '#31231e' : style === 'rose' ? '#f2ddd6' : '#f7f0dd';
    draw.fillRect(0, 0, width, height);
    if (texture === 'grain') {
      draw.fillStyle = night ? '#e7c4a9' : '#947054';
      draw.globalAlpha = .13;
      for (let y = 7; y < height; y += 11) {
        for (let x = 9; x < width; x += 13) draw.fillRect(x + y % 5, y + x % 3, 1, 1);
      }
      draw.globalAlpha = 1;
    }
    draw.strokeStyle = night ? '#987d6b' : '#ac9475';
    if (border !== 'none') {
      draw.setLineDash?.(border === 'dash' ? [9, 7] : []);
      draw.strokeRect(22, 22, width - 44, height - 44);
      draw.setLineDash?.([]);
    }
    draw.fillStyle = night ? '#f4e7d3' : '#382923';
    return draw.fillStyle;
  }

  const quickWaterAmounts = [100, 150, 250, 500];
  const kit = { quickWaterAmounts, guideSteps, tasteFields, tasteValue, tagGroups, tagGroupOrder, moveTagGroup, stickerSizes, money, totalMoney, recordPrice, clearBackdrop, chinaTime, iconNames, iconSections, drinkArtwork, referenceArtwork, productPictureLabel, catalogEntries,
    hasDraftContent, willCollectDrink, periodRange, statsDisplay, artFiles, nutritionLabels, chooseVariant, standardVariants, defaultCups, cupOptions, groupBrands,
    wellnessDisplay, statsNutrition, spendTrend, scopedTrend, albumPhotos, paintOwnerStamp, posterPaper, paintPosterImage, lunarLabel, entryCalendar, nutritionSummary, findNutrition, getNutritionById, matchesNutritionRecipe, detachNutrition, nutritionFields, recipeFields, mergeSuggestedVariants };
  if (typeof module === 'object' && module.exports) module.exports = kit;
  else globalThis.micaKit = kit;
}());
