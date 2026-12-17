const apiBase = new URL('./api', import.meta.url).pathname;
const { descriptions, ranges, selections, themeValues, styleFor, themeView, backgroundPath } = globalThis.micaAppearance;
const element = (id) => document.getElementById(id);
const labels = { fill: '底色', line: '下划线', text: '仅文字', system: '系统字体', serif: '衬线', mono: '等宽' };

function setTokens(style, before, after) {
  for (const token of before.split(';').filter(Boolean)) style.removeProperty(token.split(':')[0]);
  for (const token of after.split(';').filter(Boolean)) {
    const [name, value] = token.split(':');
    style.setProperty(name, value);
  }
}

let rendered = { appStyle: '', calendarStyle: '', paletteStyle: '' };
export function applyAppearance(preferences) {
  const next = themeView(preferences);
  const root = document.documentElement;
  const calendar = document.querySelector('.calendar');
  const painting = element('window-painting');
  const art = painting.dataset;
  if (painting.getAttribute('src') !== art[next.skin]) painting.src = art[next.skin];
  for (const image of document.querySelectorAll('[data-skin-image]')) {
    if (!image.hasAttribute('src')) image.src = art[image.dataset.skinImage];
  }
  root.dataset.skin = next.skin;
  setTokens(root.style, rendered.paletteStyle, next.paletteStyle);
  setTokens(root.style, rendered.appStyle, next.appStyle);
  setTokens(calendar.style, rendered.calendarStyle, next.calendarStyle);
  root.toggleAttribute('data-custom-app', Boolean(next.appStyle));
  calendar.toggleAttribute('data-custom-calendar', Boolean(next.calendarStyle));
  root.dataset.navTheme = next.nav;
  if (next.background) root.style.setProperty('--mica-background-image', 'url("' + apiBase + next.background + '")');
  else root.style.removeProperty('--mica-background-image');
  rendered = next;
}

async function prepareBackground(file) {
  if (file.size > 25_000_000) throw new Error('请选择小于 25 MB 的背景图。');
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error('无法读取背景图。'); }
  try {
    const ratio = Math.min(1, 920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const draw = canvas.getContext('2d');
    draw.fillStyle = '#fff';
    draw.fillRect(0, 0, canvas.width, canvas.height);
    draw.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.76, 0.58, 0.42]) {
      const data = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (data.length <= 330_000) return { mime: 'image/jpeg', data };
    }
    throw new Error('主题背景图压缩后仍过大。');
  } finally { bitmap.close(); }
}

export function bindAppearance({ preferences, open, save, report, t }) {
  const dialog = element('appearance-dialog');
  const form = element('appearance-form');
  const controls = element('appearance-controls');
  const imageInput = element('appearance-file');
  const preview = element('appearance-preview');
  let draft, restore;
  let previewStyle = '';
  const previewLabel = (mode) => t(mode === 'night' ? '夜色' : '暖纸');

  function paint() {
    const { section, mode, values, background, originalBackground } = draft;
    const tokens = styleFor(section, values);
    setTokens(preview.style, previewStyle, tokens);
    previewStyle = tokens;
    preview.dataset.section = section;
    preview.dataset.navTheme = values.nav;
    const current = preview.querySelector('img');
    const saved = originalBackground ? apiBase + backgroundPath(mode, originalBackground) : '';
    const source = background === null ? '' : background ? 'data:' + background.mime + ';base64,' + background.data : saved;
    if (current?.getAttribute('src') !== source) {
      current?.remove();
      const image = new Image();
      image.alt = '';
      if (source) { image.src = source; preview.prepend(image); }
    }
    element('appearance-remove').disabled = !source || draft.saving || draft.reading;
  }

  function field([name, label]) {
    const line = document.createElement('label');
    line.textContent = t(label);
    const input = document.createElement(selections[name] ? 'select' : 'input');
    input.name = name;
    if (selections[name]) {
      for (const id of selections[name]) input.add(new Option(t(labels[id]), id));
    } else if (ranges[name]) {
      input.type = 'range';
      [input.min, input.max] = ranges[name];
    } else input.type = 'color';
    input.value = draft.values[name];
    line.append(input);
    if (ranges[name]) {
      const value = document.createElement('output');
      value.value = input.value + ' px';
      line.append(value);
    }
    return line;
  }

  function makePreview(section) {
    const card = document.createElement('div');
    card.className = 'theme-preview-card';
    if (section === 'calendar') {
      card.textContent = t('月历预览');
      const grid = document.createElement('div');
      grid.className = 'theme-preview-grid';
      for (const num of [17, 18, 19, 20, 21, 22, 23]) {
        const cell = document.createElement('span');
        cell.textContent = num;
        grid.append(cell);
      }
      card.append(grid);
    } else {
      const title = document.createElement('strong');
      title.textContent = t('两个人的饮品手帐');
      const rule = document.createElement('p');
      rule.textContent = t('今日记录');
      const nav = document.createElement('span');
      nav.className = 'theme-preview-tab';
      nav.textContent = t('月历');
      card.append(title, rule, nav);
    }
    preview.replaceChildren(card);
  }

  function busy() {
    const blocked = Boolean(draft?.saving || draft?.reading);
    for (const control of form.querySelectorAll('button, input, select')) control.disabled = blocked;
    dialog.querySelector('.review-back').disabled = draft?.saving;
    element('appearance-save-label').textContent = t(draft?.saving ? '正在保存…' : '保存主题');
    element('appearance-remove').disabled = blocked || (draft?.background === null || (!draft?.background && !draft?.originalBackground));
  }

  for (const button of document.querySelectorAll('[data-appearance]')) button.onclick = () => {
    const { appearance: section, mode } = button.dataset;
    const prefs = preferences();
    if (!prefs) return;
    draft = { section, mode, values: themeValues(prefs, section, mode), changes: {},
      originalBackground: section === 'app' ? prefs.backgrounds?.[mode] : '' };
    element('appearance-title').textContent = t(section === 'app' ? '界面主题' : '日历主题') + ' · ' + previewLabel(mode);
    element('appearance-photo-tools').hidden = section !== 'app';
    imageInput.value = '';
    controls.replaceChildren(...descriptions[section].map(field));
    makePreview(section);
    report('appearance-error');
    busy();
    paint();
    restore = open(button, dialog);
  };

  controls.oninput = (event) => {
    const input = event.target;
    const value = ranges[input.name] ? Number(input.value) : input.value;
    draft.values[input.name] = draft.changes[input.name] = value;
    const output = input.parentElement.querySelector('output');
    if (output) output.value = value + ' px';
    paint();
  };

  imageInput.onchange = async () => {
    const file = imageInput.files[0];
    if (!file || !draft) return;
    const selected = draft;
    selected.reading = true;
    report('appearance-error');
    busy();
    try {
      const image = await prepareBackground(file);
      if (draft === selected && dialog.open) {
        draft.background = image;
        paint();
      }
    } catch (error) { if (draft === selected && dialog.open) report('appearance-error', error.message); }
    finally { if (draft === selected) { draft.reading = false; imageInput.value = ''; busy(); } }
  };

  element('appearance-remove').onclick = () => { draft.background = null; paint(); };
  element('appearance-reset').onclick = () => {
    const { section, mode } = draft;
    draft.reset = true;
    draft.changes = {};
    draft.values = themeValues({ ...preferences(), appearance: {} }, section, mode);
    if (section === 'app') draft.background = null;
    controls.replaceChildren(...descriptions[section].map(field));
    paint();
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const current = draft;
    if (!current || current.saving || current.reading) return;
    const { section, mode, reset, changes, background } = current;
    current.saving = true;
    report('appearance-error');
    busy();
    try {
      await save({ section, mode, reset, changes, background });
      if (draft === current) dialog.close();
    } catch (error) { if (draft === current) report('appearance-error', error.message); }
    finally { if (draft === current) { draft.saving = false; busy(); } }
  };
  dialog.addEventListener('close', () => restore?.());
  dialog.addEventListener('cancel', (event) => { if (draft?.saving) event.preventDefault(); });
}
