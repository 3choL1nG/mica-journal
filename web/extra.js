import { applyAppearance } from './appearance-ui.js';
import { htmlWord } from './localize.js';
const { t, specText } = globalThis.micaI18n;
const { mergeSuggestedVariants, tasteFields, tasteValue, tagGroups, tagGroupOrder } = globalThis.micaKit;
const element = (id) => document.getElementById(id);

export function displaySettings(preferences = {}) {
  applyAppearance(preferences);
  const root = document.documentElement.dataset;
  root.theme = preferences.theme ?? 'paper';
  root.accent = preferences.accent ?? 'brick';
  root.tileShape = preferences.tileShape ?? 'soft';
  root.tileSize = preferences.tileSize ?? 'normal';
  const calendar = document.querySelector('.calendar');
  calendar.dataset.calendarTheme = preferences.calendarTheme ?? 'auto';
  calendar.dataset.tileMotion = preferences.tileMotion ?? 'off';
  calendar.dataset.stickerSize = preferences.stickerSize ?? '100';
  element('calendar-stickers').setAttribute('aria-pressed', String(preferences.calendarArt === 'sticker'));
  element('sticker-size-row').hidden = preferences.calendarArt !== 'sticker';
  element('sticker-size').value = preferences.stickerSize ?? 100;
  element('sticker-size-value').textContent = (preferences.stickerSize ?? 100) + '%';
}

export function fillPickers(preferences = {}) {
  for (const [setting, field] of [['sweetnessTags', 'sweetness'], ['temperatureTags', 'temperature'], ['categoryTags', 'categories']]) {
    if (!Array.isArray(preferences[setting])) continue;
    element(field).replaceChildren(...preferences[setting].map((tag) => {
      const option = document.createElement('option');
      option.value = tag;
      option.label = specText(tag);
      return option;
    }));
  }
  const area = element('editor-tags');
  area.replaceChildren();
  for (const name of tagGroupOrder(preferences.tagGroupOrder)) {
    const { field, label: title } = tagGroups[name];
    const tags = preferences.hiddenTagGroups?.includes(name) ? [] : preferences[name] ?? [];
    const custom = Object.hasOwn(tasteFields, field) && !preferences.hiddenTagGroups?.includes(name);
    if (!tags.length && !custom) continue;
    const row = document.createElement('div');
    row.className = 'options tag-row';
    const label = document.createElement('strong');
    label.textContent = t(title);
    row.append(label);
    for (const tag of tags) {
      const button = document.createElement('button');
      button.className = 'button outline';
      button.type = 'button';
      button.textContent = specText(tag);
      button.dataset.tag = tag;
      button.dataset.field = field;
      button.setAttribute('aria-pressed', 'false');
      row.append(button);
    }
    if (custom) {
      const button = document.createElement('button');
      button.className = 'button plain custom-taste-open';
      button.type = 'button';
      button.dataset.customTaste = field;
      button.textContent = t('＋ 输入');
      button.setAttribute('aria-label', t('输入') + t(title));
      button.setAttribute('aria-controls', 'custom-taste');
      row.append(button);
      const current = document.createElement('small');
      current.dataset.tasteCurrent = field;
      current.className = 'taste-current';
      row.append(current);
    }
    area.append(row);
  }
}

export function paintQuickTags(form) {
  for (const button of element('editor-tags').querySelectorAll('[data-tag]')) {
    const { tag, field } = button.dataset;
    const value = form.elements[field].value;
    const selected = field === 'toppings' ? value.split(/[、，,]/).map((part) => part.trim()).includes(tag) : value === tag;
    button.setAttribute('aria-pressed', selected);
  }
  for (const item of element('editor-tags').querySelectorAll('[data-taste-current]')) {
    const name = item.dataset.tasteCurrent;
    const value = form.elements[name].value.trim();
    const presets = [...element('editor-tags').querySelectorAll('[data-tag][data-field="' + name + '"]')].map((tag) => tag.dataset.tag);
    item.textContent = (name === 'toppings' ? value.split(/[、，,]/).map((part) => part.trim()) : [value])
      .filter((part) => part && !presets.includes(part)).join('、');
  }
}

export function paintAnnual(draw, report, x, y, width, color) {
  const cell = width / 3;
  report.months.forEach((month, index) => {
    const left = x + index % 3 * cell;
    const top = y + Math.floor(index / 3) * 161;
    const dayWidth = (cell - 32) / 7;
    draw.strokeRect(left, top, cell - 10, 148);
    draw.fillStyle = color;
    draw.font = 'bold 21px sans-serif';
    draw.fillText(month.month + t(' 月 · ') + month.cups + t(' 杯'), left + 10, top + 9, cell - 22);
    draw.font = '12px sans-serif';
    month.counts.forEach((count, date) => {
      const slot = date + month.offset;
      const dayX = left + 9 + slot % 7 * dayWidth;
      const dayY = top + 38 + Math.floor(slot / 7) * 16;
      draw.globalAlpha = count ? 0.32 : 0.10;
      draw.fillRect(dayX, dayY, dayWidth - 1, 15);
      draw.globalAlpha = 1;
      draw.fillText(String(date + 1), dayX + 3, dayY + 1, dayWidth - 5);
    });
  });
}

export function bindExtras({ api, state, report, handle, text, updatePreferences, loadLibrary, variantInputs, openPoster, reviewBookmark, openReviewDialog, openDialog, restoreReview, ownerBadge, announce, brandMark, artwork, selectDirectoryEntry, addDirectoryDrink, selectedLibraryBrand }) {
  const owner = () => state.session?.user.id;
  const tastePanel = element('custom-taste');
  const tasteInput = element('taste-value');
  let tasteField = '';
  function hideTaste() { tastePanel.hidden = true; tasteField = ''; }
  element('editor').addEventListener('close', hideTaste);
  element('cancel-taste').onclick = hideTaste;
  element('editor-tags').onclick = (event) => {
    if (!state.form || state.form.busy || state.form.tasteSaving) return;
    const form = element('record-form');
    const custom = event.target.closest('[data-custom-taste]');
    if (custom) {
      tasteField = custom.dataset.customTaste;
      const { title, max } = tasteFields[tasteField];
    element('taste-title').textContent = t('自填') + t(title);
      tasteInput.maxLength = max;
      tasteInput.value = tasteField === 'toppings' ? '' : form.elements[tasteField].value;
      tastePanel.hidden = false;
      report('taste-error');
      tasteInput.focus();
      return;
    }
    const control = event.target.closest('[data-tag]');
    if (!control) return;
    const input = form.elements[control.dataset.field];
    const tag = control.dataset.tag;
    const value = input.name === 'notes' ? [input.value, tag].filter(Boolean).join(' ').slice(0, input.maxLength) :
      tasteValue(input.name, input.value, tag, true);
    if (value.length > input.maxLength) return;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  async function applyTaste(savePreset) {
    const form = state.form;
    const field = tasteField;
    if (!form || form.busy || !field || tasteInput.disabled) return;
    const tag = tasteInput.value.trim();
    const input = element('record-form').elements[field];
    if (!tag || (field === 'toppings' && /[、，,]/.test(tag))) return report('taste-error', t('请输入一个有效选项。'));
    const value = tasteValue(field, input.value, tag);
    if (value.length > input.maxLength) return report('taste-error', t('小料总长度超过上限。'));
    const controls = [...tastePanel.querySelectorAll('button,input')];
    for (const control of controls) control.disabled = true;
    if (savePreset) {
      form.tasteSaving = true;
      element('save').disabled = true;
    }
    try {
      if (savePreset) {
        const preferences = await updatePreferences({ addTaste: { group: tasteFields[field].group, tag } });
        if (state.form !== form || tasteField !== field) return;
        fillPickers(preferences);
      }
      if (state.form !== form || tasteField !== field) return;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      hideTaste();
      element('editor-tags').querySelector('[data-custom-taste="' + field + '"]')?.focus({ preventScroll: true });
    } catch (error) {
      if (state.form === form) handle(error, 'taste-error');
    } finally {
      for (const control of controls) control.disabled = false;
      if (savePreset) {
        form.tasteSaving = false;
        if (state.form === form) element('save').disabled = form.busy || form.conflict || Boolean(form.photoLoading);
      }
    }
  }
  element('apply-taste').onclick = () => applyTaste(false);
  element('save-taste').onclick = () => applyTaste(true);
  tasteInput.onkeydown = (event) => { if (event.key === 'Enter') { event.preventDefault(); void applyTaste(false); } };

  const directory = element('directory-dialog');
  const directoryForm = element('directory-form');
  let directorySerial = 0;
  let directoryEntries = [];
  let directoryFromRecord = false;
  let directoryFromCalendar = false;
  let directoryIndex = '';
  let directoryBrand = '';
  let directoryData;
  let directorySaved = new Map();
  function clearDirectoryResults(message = '') {
    directoryEntries = [];
    directoryData = undefined;
    element('directory-index').replaceChildren();
    element('directory-results').textContent = message;
  }
  const renderDirectory = () => {
    const { brands = [] } = directoryData ?? {};
    const initials = [...new Set(brands.map((group) => group.initial))].sort();
    element('directory-index').innerHTML = initials.length ? ['', ...initials].map((value) =>
      '<button type="button" class="button plain" aria-pressed="' + (value === directoryIndex) +
      '" data-directory-index="' + text(value) + '">' + text(value || t('全部')) + '</button>').join('') : '';
    const openGroups = brands.filter((group) => !directoryIndex || group.initial === directoryIndex);
    const single = openGroups.length === 1;
    const results = element('directory-results');
    results.classList.toggle('directory-gallery', !single && !directoryBrand);
    results.innerHTML = !single && !directoryBrand && openGroups.length ? openGroups.map((group) =>
      '<button type="button" class="directory-tile" data-directory-brand="' + text(group.name) + '">' + brandMark(group.mark) +
      '<strong>' + text(group.name) + '</strong><small>' + (group.items.length ? group.items.length + htmlWord(' 款') : htmlWord('暂无饮品')) +
      '</small></button>').join('') : openGroups.filter((group) => !directoryBrand || group.name === directoryBrand).map((group) => '<details class="directory-group"' +
      (single || directoryBrand === group.name ? ' open' : '') + '><summary>' + brandMark(group.mark) +
      '<strong>' + text(group.name) + '</strong><small>' + group.items.length + (htmlWord(' 款') + '</small></summary>') +
      (directoryBrand && !single ? '<button type="button" class="button plain" data-directory-reset>' + htmlWord('返回品牌列表') + '</button>' : '') +
      group.items.map((row) => '<div class="library-row"><div class="library-drink"><span class="product-art" aria-hidden="true">' +
        artwork(row, 'drink-option-image') + brandMark(row.mark) + '</span><div><strong>' + text(row.drinkName) +
        '</strong><small>' + text(t(row.category)) + ' · <a target="_blank" rel="noreferrer" href="' + text(row.source) +
        '">' + (row.archive ? t('历史产品资料') : t('来源')) + '</a></small></div></div>' + (directoryFromRecord || directoryFromCalendar ?
          '<button class="button outline" type="button" data-select-directory="' + text(row.id) + ('">' + htmlWord('记这杯') + '</button>') :
          '<button class="button outline" type="button" data-import="' + text(row.id) + '"' +
            (directorySaved.has(row.id) ? ' disabled' : '') + '>' + text(directorySaved.get(row.id) ?? t('收录')) + '</button>') + '</div>').join('') +
      (group.items.length ? '' : ('<p class="directory-empty">' + htmlWord('品牌暂无在线饮品。') + '<button type="button" class="button plain" data-empty-brand="') +
        text(group.name) + '">' + (directoryFromRecord || directoryFromCalendar ? t('手填饮品') : t('新建模板')) + '</button></p>') +
      '</details>').join('') || ('<p>' + htmlWord('没有匹配的资料。') + '</p>');
  };
  element('directory-index').onclick = (event) => {
    const button = event.target.closest('[data-directory-index]');
    if (!button || !directoryData) return;
    directoryIndex = button.dataset.directoryIndex;
    directoryBrand = '';
    renderDirectory();
    Array.from(element('directory-index').children).find((item) => item.dataset.directoryIndex === directoryIndex)?.focus();
  };
  async function browseDirectory() {
    const serial = ++directorySerial;
    const account = owner();
    const area = element('directory-results');
    report('directory-status');
    clearDirectoryResults(t('正在获取品牌资料…'));
    area.setAttribute('aria-busy', 'true');
    try {
      const response = await api('/directory?' + new URLSearchParams(new FormData(directoryForm)));
      if (serial !== directorySerial || owner() !== account || !directory.open) return;
      const { revision, categories, entries } = response;
      const selected = directoryForm.elements.category.value;
      directoryForm.elements.category.innerHTML = ('<option value="">' + htmlWord('全部') + '</option>') + categories.map((category) =>
        '<option>' + text(category) + '</option>').join('');
      directoryForm.elements.category.value = selected;
      const filters = ['', ...categories];
      element('directory-categories').innerHTML = filters.map((name) => '<button type="button" class="button plain" ' +
        'data-category="' + text(name) + '" aria-pressed="' + (name === selected) + '">' + htmlWord(name || '全部') + '</button>').join('');
      report('directory-status', t('资料版本 ') + revision);
      directoryEntries = entries;
      directoryData = response;
      if (!response.brands.some((group) => group.initial === directoryIndex)) directoryIndex = '';
      renderDirectory();
    } catch (error) {
      if (serial === directorySerial && owner() === account && directory.open) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'button outline';
        retry.textContent = t('重试');
        retry.onclick = browseDirectory;
        area.replaceChildren(retry);
        handle(error, 'directory-status');
      }
    } finally {
      if (serial === directorySerial) area.setAttribute('aria-busy', 'false');
    }
  }
  function openDirectory(fromRecord, initialBrand) {
    directoryForm.reset();
    directoryFromRecord = fromRecord;
    directoryFromCalendar = initialBrand === '';
    directoryIndex = '';
    directoryBrand = initialBrand ?? ((fromRecord ? (state.form?.stage === 'drink' ? state.form.pickerBrand : '') : selectedLibraryBrand()) || '');
    directoryForm.elements.q.value = directoryBrand;
    directorySaved = new Map();
    openDialog(directory);
    void browseDirectory();
  }
  element('open-directory').onclick = () => openDirectory(false);
  element('calendar-directory').onclick = () => openDirectory(false, '');
  element('add-drink-directory').onclick = () => openDirectory(false);
  element('catalog-picker').addEventListener('click', (event) => {
    if (event.target.closest('[data-picker-directory]')) openDirectory(true);
  });
  directoryForm.onsubmit = (event) => { event.preventDefault(); void browseDirectory(); };
  directoryForm.elements.category.onchange = browseDirectory;
  element('directory-categories').onclick = (event) => {
    const control = event.target.closest('[data-category]');
    if (!control) return;
    directoryForm.elements.category.value = control.dataset.category;
    directoryBrand = '';
    directoryIndex = '';
    void browseDirectory();
  };
  directoryForm.elements.q.oninput = () => {
    ++directorySerial;
    directoryIndex = '';
    directoryBrand = '';
    report('directory-status');
    clearDirectoryResults(t('提交搜索查看匹配资料。'));
    element('directory-results').setAttribute('aria-busy', 'false');
  };
  element('directory-results').onclick = async (event) => {
    if (!directoryData) return;
    const brandButton = event.target.closest('[data-directory-brand]');
    if (brandButton || event.target.closest('[data-directory-reset]')) {
      const previous = directoryBrand;
      directoryBrand = brandButton?.dataset.directoryBrand ?? '';
      renderDirectory();
      const controls = element('directory-results').querySelectorAll('button');
      const returnTarget = Array.from(controls).find((button) => button.dataset.directoryBrand === previous);
      (returnTarget ?? controls[0])?.focus({ preventScroll: true });
      return;
    }
    const empty = event.target.closest('[data-empty-brand]');
    if (empty) {
      directory.close();
      addDirectoryDrink(empty.dataset.emptyBrand, directoryFromRecord || directoryFromCalendar);
      return;
    }
    const choice = event.target.closest('[data-select-directory]');
    if (choice) {
      const entry = directoryEntries.find((item) => item.id === choice.dataset.selectDirectory);
      if (entry && (state.form || directoryFromCalendar)) {
        directory.close();
        selectDirectoryEntry(entry);
      }
      return;
    }
    const control = event.target.closest('[data-import]');
    if (!control || control.disabled) return;
    const account = owner();
    const id = control.dataset.import;
    const saved = directorySaved;
    control.disabled = true;
    control.textContent = t('收录中…');
    saved.set(id, t('收录中…'));
    try {
      const outcome = await api('/directory/import', { method: 'POST', body: { id } });
      if (owner() !== account) return;
      const label = outcome.existing ? t('已在饮品库') : t('已收录');
      saved.set(id, label);
      if (saved === directorySaved) {
        const visible = element('directory-results').querySelector('[data-import="' + CSS.escape(id) + '"]');
        if (visible) visible.textContent = label;
      }
      await loadLibrary();
    } catch (error) {
      if (owner() === account && saved === directorySaved) {
        saved.delete(id);
        const visible = element('directory-results').querySelector('[data-import="' + CSS.escape(id) + '"]');
        if (visible) {
          visible.disabled = false;
          visible.textContent = t('收录');
        }
        if (directory.open) handle(error, 'directory-status');
      }
    }
  };

  const template = element('template-form');
  element('suggest-template').onclick = async (event) => {
    const button = event.currentTarget;
    if (button.disabled) return;
    const drinkName = template.elements.drinkName.value;
    const brand = template.elements.brand.value;
    const account = owner();
    button.disabled = true;
    report('suggest-note');
    try {
      const { suggestion } = await api('/directory/suggest', { method: 'POST', body: { brand, drinkName } });
      if (owner() !== account || template.hidden || !element('library-dialog').open ||
          template.elements.drinkName.value !== drinkName || template.elements.brand.value !== brand) return;
      if (!suggestion) return report('suggest-note', t('没有可核实的匹配资料，可继续手填。'));
      const categoryChanged = !template.elements.category.value && Boolean(suggestion.category);
      if (categoryChanged) template.elements.category.value = suggestion.category;
      const rows = element('template-variants');
      const existing = [...rows.children].map((row) => Object.fromEntries(
        [...row.querySelectorAll('input')].map(({ name, value }) => [name, value])));
      const variants = mergeSuggestedVariants(existing, suggestion.variants, { estimated: suggestion.estimated, isNew: template.dataset.editing === 'false' });
      if (variants !== existing) {
        rows.replaceChildren();
        for (const variant of variants) variantInputs(variant);
      }
      report('suggest-note', !categoryChanged && variants === existing ? t('没有可填入的新资料。') :
        suggestion.estimated ? t('已填入智能建议，请确认分类及杯型再保存。') : t('已补全品牌资料。'));
    } catch (error) {
      if (owner() === account) handle(error, 'suggest-note');
    } finally { button.disabled = false; }
  };

  const wellness = element('wellness-dialog');
  const goals = element('wellness-form');
  let wellnessRaw;
  let wellnessMetric = 'sugar';
  function paintWellness() {
    const data = globalThis.micaKit.wellnessDisplay(wellnessRaw, wellnessMetric);
    const tabs = data.nutrients.map((item) => '<button class="button outline" type="button" data-nutrient="' +
      item.key + '" aria-pressed="' + (item.key === wellnessMetric) + '">' + item.label + '</button>').join('');
    const nutrients = data.nutrients.map((item) => '<li><span>' + item.label + '</span><strong>' + text(item.value) +
      ' · ' + text(item.goalLabel) + (item.percent == null ? '' : ' · ' + item.percent + '%') +
      ' · ' + item.missing + (htmlWord(' 杯未填') + '</strong></li>')).join('');
    const trend = data.trend.map((day) => '<div class="stat-trend-row"><span>' + day.day +
      '</span><meter max="100" value="' + day.percent + '" aria-label="' + day.date + '"></meter><span>' +
      text(day.label) + '</span><small>' + (day.missing ? day.missing + t(' 杯未填') : '') + '</small></div>').join('');
    element('wellness-results').innerHTML = '<p class="section-label">' + text(data.date) + (htmlWord(' · 我的记录') + '</p>') +
      '<ul class="report-list">' + nutrients + ('</ul><section><h3>' + htmlWord('近 7 日摄入趋势') + '</h3>') +
      ('<div class="filters" aria-label="' + htmlWord('营养指标') + '">') + tabs + '</div><div class="chart-bars">' + trend +
      ('</div><p class="section-label">' + htmlWord('柱长按七日峰值和个人目标中的较大值缩放。仅统计已填写的摄入量。') + '</p></section>') +
      ('<section><h3>' + htmlWord('咖啡因剩余量估算') + '</h3>') +
      (data.modeled ? '<div class="forecast">' + data.points.map((point) => '<div><strong>' + point.amount +
        ' mg</strong><small>' + (point.hours ? '+' + point.hours + t(' 小时') : t('现在')) + '</small></div>').join('') + '</div>' :
        ('<p>' + htmlWord('已有记录里还没有同时填写咖啡因和饮用时间的饮品。') + '</p>')) +
      ('<p class="section-label">' + htmlWord('半衰期 ')) + data.halfLife + t(' 小时。按过去 21 天已填剂量与时间粗略估算。今天 ') +
      data.unknown + (htmlWord(' 杯缺少估算资料。') + '</p></section>');
  }
  element('wellness-results').onclick = (event) => {
    const key = event.target.closest('[data-nutrient]')?.dataset.nutrient;
    if (!key || !wellnessRaw) return;
    wellnessMetric = key;
    paintWellness();
    element('wellness-results').querySelector('[aria-pressed="true"]')?.focus();
  };
  async function readWellness() {
    const account = owner();
    const area = element('wellness-results');
    area.textContent = t('正在读取今天的记录…');
    try {
      const data = await api('/wellness');
      if (owner() !== account || !wellness.open) return;
      wellnessRaw = data;
      paintWellness();
    } catch (error) {
      if (owner() === account) {
        area.replaceChildren();
        handle(error, 'wellness-status');
      }
    }
  }
  element('open-wellness').onclick = () => {
    wellnessMetric = 'sugar';
    report('wellness-status');
    for (const field of goals.querySelectorAll('input')) field.value = state.session.preferences?.[field.name] ?? '';
    openDialog(wellness);
    void readWellness();
  };
  goals.onsubmit = async (event) => {
    event.preventDefault();
    try {
      await updatePreferences(Object.fromEntries(new FormData(goals)));
      report('wellness-status', t('已保存目标与估算参数。'));
      await readWellness();
    } catch (error) { handle(error, 'wellness-status'); }
  };

  const vesselDialog = element('vessels-dialog');
  const vesselForm = element('vessels-form');
  let vessels = [], currentVessel = '';
  function editVessel(item) {
    currentVessel = item?.id ?? '';
    for (const field of vesselForm.querySelectorAll('[name]')) field.value = item?.[field.name] ?? '';
  }
  async function readVessels() {
    const account = owner();
    const list = element('vessels-list');
    list.textContent = t('正在打开储藏室…');
    try {
      const response = await api('/vessels');
      if (owner() !== account || !vesselDialog.open) return;
      vessels = response.vessels;
      list.innerHTML = vessels.map((item) => '<div class="library-row"><div><strong>' + text(item.name) +
        '</strong><small>' + text([item.unit, item.notes].filter(Boolean).join(' · ')) + '</small></div><div>' +
        '<button type="button" class="button plain" data-edit-vessel="' + item.id + ('">' + htmlWord('编辑') + '</button>') +
        '<button type="button" class="button plain" data-remove-vessel="' + item.id + ('">' + htmlWord('删除') + '</button></div></div>')).join('') ||
        ('<p>' + htmlWord('还没有收藏杯具。') + '</p>');
    } catch (error) {
      if (owner() === account) {
        list.replaceChildren();
        handle(error, 'vessels-status');
      }
    }
  }
  let vesselBookmark;
  vesselDialog.addEventListener('close', () => restoreReview(vesselBookmark));
  element('open-vessels').onclick = (event) => {
    vesselBookmark = reviewBookmark(event.currentTarget, element('account-dialog'));
    editVessel();
    report('vessels-status');
    openReviewDialog(vesselDialog);
    void readVessels();
  };
  element('vessel-clear').onclick = () => { editVessel(); vesselForm.elements.name.focus(); };
  element('vessels-list').onclick = async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.editVessel) {
      editVessel(vessels.find((item) => item.id === button.dataset.editVessel));
      vesselForm.elements.name.focus();
    } else if (button.dataset.removeVessel && confirm(t('删除这个杯具收藏？'))) {
      try {
        await api('/vessels/' + button.dataset.removeVessel, { method: 'DELETE' });
        if (currentVessel === button.dataset.removeVessel) editVessel();
        await readVessels();
      } catch (error) { handle(error, 'vessels-status'); }
    }
  };
  vesselForm.onsubmit = async (event) => {
    event.preventDefault();
    const control = vesselForm.querySelector('[type=submit]');
    if (control.disabled) return;
    control.disabled = true;
    try {
      await api('/vessels' + (currentVessel ? '/' + currentVessel : ''), {
        method: currentVessel ? 'PUT' : 'POST', body: Object.fromEntries(new FormData(vesselForm))
      });
      editVessel();
      await readVessels();
    } catch (error) { handle(error, 'vessels-status'); }
    finally { control.disabled = false; }
  };

  const reminderDialog = element('water-reminders');
  const reminderForm = element('reminder-form');
  const reminderInput = reminderForm.elements.reminderAt;
  const clearReminder = element('turn-off-water-reminder');
  const reminderSummary = (clock) => clock ? t('每日 {time} · 北京时间').replace('{time}', clock) : t('未设置日常提醒');
  let reminderBookmark, reminderSaving;
  function syncReminder() {
    const clock = state.session?.preferences?.reminderAt ?? '';
    const summary = reminderSummary(clock);
    reminderInput.value = clock;
    for (const id of ['reminder-active', 'water-reminder-summary']) {
      element(id).textContent = summary;
      element(id).dataset.enabled = String(Boolean(clock));
    }
    clearReminder.hidden = element('reminder-actions').hidden = !clock;
    element('notification-permission').hidden = !clock || !('Notification' in window) || Notification.permission !== 'default';
  }
  element('show-water').addEventListener('click', syncReminder);
  element('open-water-reminders').onclick = (event) => {
    if (!state.session || reminderDialog.open) return;
    reminderBookmark = reviewBookmark(event.currentTarget, element('water-dialog'));
    element('reminder-owner').innerHTML = ownerBadge(owner());
    const label = document.createElement('small');
    label.textContent = t('当前账号');
    element('reminder-owner').append(label);
    report('reminder-status');
    syncReminder();
    openReviewDialog(reminderDialog);
  };
  reminderDialog.addEventListener('cancel', (event) => { if (reminderSaving) event.preventDefault(); });
  reminderDialog.addEventListener('close', () => restoreReview(reminderBookmark));
  async function saveWaterReminder(clock) {
    if (!state.session || reminderSaving) return;
    const session = state.session;
    const controls = reminderDialog.querySelectorAll('button,input');
    reminderSaving = true;
    reminderDialog.setAttribute('aria-busy', 'true');
    for (const control of controls) control.disabled = true;
    report('reminder-status');
    try {
      await updatePreferences({ reminderAt: clock });
      if (state.session !== session) return;
      syncReminder();
      report('reminder-status', t(clock ? '已保存提醒时间。' : '已关闭日常提醒。'));
    } catch (error) {
      if (state.session === session) handle(error, 'reminder-status');
    } finally {
      reminderDialog.setAttribute('aria-busy', 'false');
      for (const control of controls) control.disabled = false;
      reminderSaving = false;
      if (!clock && clearReminder.hidden) reminderInput.focus({ preventScroll: true });
    }
  }
  reminderForm.onsubmit = (event) => {
    event.preventDefault();
    if (reminderInput.reportValidity()) return saveWaterReminder(reminderInput.value);
  };
  clearReminder.onclick = () => saveWaterReminder('');
  element('notification-permission').onclick = async () => {
    if (!('Notification' in window)) return;
    try { await Notification.requestPermission(); } catch { /* The foreground reminder remains available. */ }
    element('notification-permission').hidden = Notification.permission !== 'default';
  };
  function checkReminder() {
    const account = owner(), at = state.session?.preferences?.reminderAt;
    const { chinaTime } = globalThis.micaKit;
    if (!account || !at) return;
    const stamp = chinaTime(), date = stamp.slice(0, 10);
    const now = stamp.slice(11, 16);
    const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    if (now < at || minutes(now) - minutes(at) > 15) return;
    const key = 'mica:reminded:' + account;
    try {
      if (localStorage.getItem(key) === date) return;
      localStorage.setItem(key, date);
    } catch {
      if (checkReminder.last === account + date) return;
      checkReminder.last = account + date;
    }
    announce(t('喝水时间到了。'), 'info');
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(t('喂喝奶茶吗喝水提醒')); } catch { /* Some mobile browsers require a service worker. */ }
    }
  }
  setInterval(checkReminder, 30_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkReminder(); });

  element('show-annual').onclick = async (event) => {
    const control = event.currentTarget;
    if (!state.session || !state.monthResult || control.disabled) return;
    control.disabled = true;
    const bookmark = reviewBookmark(control);
    const account = owner(), person = state.person, year = state.month.slice(0, 4);
    try {
      const annual = await api('/annual?' + new URLSearchParams({ year, person }));
      if (owner() === account && state.person === person && state.month.startsWith(year + '-')) {
        openPoster(null, { ...annual, person }, false, bookmark);
      }
    } catch (error) { if (owner() === account) handle(error, 'page-error'); }
    finally { control.disabled = false; }
  };
}
