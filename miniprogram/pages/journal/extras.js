const { t } = require('../../lib/i18n');
const { stockArtwork, canvasArtwork, canvasBrand } = require('../../lib/artwork');
const { clearBackdrop, tasteFields, tasteValue, tagGroups, tagGroupOrder, moveTagGroup, chinaTime, wellnessDisplay, mergeSuggestedVariants, paintPosterImage, referenceArtwork } = require('../../lib/mica-kit');
const call = (name, options) => new Promise((resolve, reject) => wx[name]({ ...options, success: resolve, fail: reject }));
const dateNow = () => chinaTime().slice(0, 10);
const message = (error, fallback) => error.message || fallback;
const tagFields = Object.keys(tagGroups);
const amountGoals = ['sugarGoal', 'energyGoal', 'caffeineGoal', 'halfLife'];
const mediaPath = (id, kind = 'photo') => '/records/' + id + '/' + kind + '?image=1';

function ownerMatches(page, panel, owner) {
  return page.data.panel === panel && page.data.user?.id === owner;
}

function chooseCanvas(selector, options) {
  return new Promise((resolve) => wx.createSelectorQuery().select(selector).fields(options).exec((parts) => resolve(parts?.[0] ?? null)));
}

function readCanvasImage(canvas, source) {
  return new Promise((resolve, reject) => {
    const image = canvas.createImage();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

const stateLabels = {
  pending: '已排程', sending: '发送中', sent: '微信已接受', failed: '发送失败',
  uncertain: '送达未知', cancelled: '已取消', expired: '已错过'
};

module.exports = {
  fallbackProductImage(event) {
    const { request, source, custom, brand, name, category } = event.currentTarget.dataset;
    if (!request || this.data.artFallbacks[request]) return;
    if (request === custom) {
      this.setData({ artFallbacks: { ...this.data.artFallbacks, [request]: true } });
    } else if (request === source && source.startsWith(this.data.assetOrigin + '/assets/drinks/')) {
      const fallback = '/assets/drinks/' + referenceArtwork({ brand, drinkName: name, category }) + '.png';
      this.setData({ artFallbacks: { ...this.data.artFallbacks, [request]: fallback } });
    }
  },

  watchJournalPictures(history) {
    this.journalPictureObserver?.disconnect();
    this.journalPictureObserver = null;
    if (this.data.panel !== 'journal' || typeof wx.downloadFile !== 'function' ||
        !history.some(({ records }) => records.some(({ pictureId }) => pictureId))) return;
    const result = this.result;
    const observer = this.journalPictureObserver = wx.createIntersectionObserver?.(this, { observeAll: true });
    if (observer) observer.relativeToViewport({ bottom: 180 }).observe('.history-picture', ({ dataset, intersectionRatio }) => {
      if (this.result === result && this.data.panel === 'journal' && intersectionRatio > 0 && dataset?.pictureId) {
        void this.loadDrinkPictures([dataset]);
      }
    });
    else void this.loadDrinkPictures(history.flatMap(({ records }) => records));
  },

  async loadDrinkPictures(items) {
    if (typeof wx.downloadFile !== 'function') return;
    const cache = this.drinkPictureRequests ??= new Map();
    const ids = [...new Set(items.map((item) => item.pictureId).filter(Boolean))];
    await Promise.all(ids.map(async (id) => {
      if (cache.has(id)) return;
      const pending = this.client.download('/drink-pictures/' + id);
      cache.set(id, pending);
      try {
        const path = await pending;
        if (this.drinkPictureRequests === cache) this.setData({ drinkPictures: { ...this.data.drinkPictures, [id]: path } });
      } catch { cache.delete(id); }
    }));
  },

  async chooseTemplatePicture() {
    const ticket = this.templatePictureTicket;
    if (!this.data.template || this.data.busy) return;
    let result;
    try { result = await call('chooseMedia', { count: 1, mediaType: ['image'], sizeType: ['compressed'] }); }
    catch (error) {
      if (this.templatePictureTicket === ticket && !String(error.errMsg ?? '').includes('cancel')) {
        this.setData({ message: t('无法打开相册。请检查微信的照片权限后重试。') });
      }
      return;
    }
    if (this.templatePictureTicket !== ticket) return;
    this.templatePictureSource = result.tempFiles?.[0]?.tempFilePath;
    await this.resetTemplatePicture();
  },

  async resetTemplatePicture() {
    const source = this.templatePictureSource;
    const ticket = this.templatePictureTicket;
    if (!source) return;
    this.setData({ templatePictureEditing: true, templatePictureLoading: true, message: '' });
    await new Promise((resolve) => wx.nextTick(resolve));
    try {
      const area = await chooseCanvas('#template-picture-canvas', { node: true, size: true, rect: true });
      if (!area?.node) throw new Error(t('无法读取画布。'));
      const canvas = area.node;
      const image = await readCanvasImage(canvas, source);
      if (this.templatePictureTicket !== ticket || this.templatePictureSource !== source || !this.data.template) return;
      // Keep aspect ratio inside the square canvas so pointer coordinates match what is visible.
      canvas.width = canvas.height = 150;
      const scale = 150 / Math.max(image.width, image.height);
      const width = Math.round(image.width * scale), height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, (150 - width) / 2, (150 - height) / 2, width, height);
      this.templatePictureCanvas = canvas;
      this.templatePictureBounds = area;
      this.templatePictureOrigin = { x: Math.ceil((150 - width) / 2), y: Math.ceil((150 - height) / 2) };
      this.templatePictureRemoved = false;
    } catch {
      if (this.templatePictureTicket !== ticket) return;
      this.templatePictureCanvas = null;
      this.setData({ templatePictureEditing: false, message: t('无法打开商品图，请重试。') });
    } finally {
      if (this.templatePictureTicket === ticket) this.setData({ templatePictureLoading: false });
    }
  },

  eraseTemplatePicture(event) {
    const canvas = this.templatePictureCanvas;
    if (!canvas || this.data.templatePictureLoading) return;
    const point = event?.touches?.[0] ?? event?.changedTouches?.[0];
    const area = this.templatePictureBounds;
    const x = point ? (point.clientX - area.left) * canvas.width / area.width : this.templatePictureOrigin.x;
    const y = point ? (point.clientY - area.top) * canvas.height / area.height : this.templatePictureOrigin.y;
    const draw = canvas.getContext('2d');
    const pixels = draw.getImageData(0, 0, canvas.width, canvas.height);
    clearBackdrop(pixels.data, canvas.width, canvas.height, 42, x, y);
    draw.putImageData(pixels, 0, 0);
  },

  removeTemplatePicture() {
    this.templatePictureTicket = Symbol('picture');
    this.templatePictureSource = this.templatePictureCanvas = null;
    this.templatePictureRemoved = true;
    this.setData({ templatePictureEditing: false, templatePictureLoading: false, template: { ...this.data.template, pictureId: '' } });
  },

  async templatePictureBody() {
    if (this.templatePictureRemoved) return { picture: null };
    if (!this.templatePictureCanvas) return {};
    const { tempFilePath } = await call('canvasToTempFilePath', { canvas: this.templatePictureCanvas, fileType: 'png' });
    const data = await new Promise((resolve, reject) => wx.getFileSystemManager().readFile({
      filePath: tempFilePath, encoding: 'base64', success: (result) => resolve(result.data), fail: reject
    }));
    if (data.length > 160_000) throw new Error(t('请换一张体积更小的商品图。'));
    return { picture: { mime: 'image/png', data } };
  },
  setPersonalField(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({ ['personalSettings.' + field]: event.detail.value, personalDirty: true });
  },

  selectPersonalField(event) {
    const { field } = event.currentTarget.dataset;
    const options = this.data.settingOptions[field];
    const chosen = options[Number(event.detail.value)];
    if (this.data.personalSettings[field] !== chosen.value) {
      this.setData({ ['personalSettings.' + field]: chosen.value, ['settingLabels.' + field]: chosen.label, personalDirty: true });
    }
  },

  openPersonalSettings() {
    const preferences = this.data.preferences;
    const personalSettings = Object.fromEntries(Object.keys(this.data.settingOptions).map((field) => [field, preferences[field]]));
    personalSettings.tagGroupOrder = tagGroupOrder(preferences.tagGroupOrder);
    personalSettings.hiddenTagGroups = preferences.hiddenTagGroups;

    for (const field of tagFields) personalSettings[field] = (preferences[field] ?? []).join('\n');
    const settingLabels = {};
    for (const [field, options] of Object.entries(this.data.settingOptions)) {
      settingLabels[field] = options.find((choice) => choice.value === preferences[field])?.label ?? options[0].label;
    }
    const activeTag = personalSettings.tagGroupOrder[0];
    this.openAccountPanel('personal-settings', { personalSettings, settingLabels, activeTag, activeTagIndex: 0,
      activeTagHidden: personalSettings.hiddenTagGroups?.includes(activeTag) ?? false, personalDirty: false });
  },

  pickPersonalTag(event) {
    const { field, index } = event.currentTarget.dataset;
    if (!this.data.busy) this.setData({ activeTag: field, activeTagIndex: index,
      activeTagHidden: this.data.personalSettings.hiddenTagGroups?.includes(field) ?? false });
  },

  togglePersonalTag() {
    const { activeTag, activeTagHidden, personalSettings, busy } = this.data;
    if (busy) return;
    const hidden = new Set(personalSettings.hiddenTagGroups);
    if (activeTagHidden) hidden.delete(activeTag);
    else hidden.add(activeTag);
    this.setData({ 'personalSettings.hiddenTagGroups': [...hidden], activeTagHidden: !activeTagHidden, personalDirty: true });
  },

  shiftTagGroup(event) {
    const { group, direction } = event.currentTarget.dataset;
    const { personalSettings, activeTag } = this.data;
    const order = moveTagGroup(personalSettings.tagGroupOrder, group, Number(direction));
    if (order !== personalSettings.tagGroupOrder) this.setData({ personalSettings: { ...personalSettings, tagGroupOrder: order },
      activeTagIndex: order.indexOf(activeTag), personalDirty: true });
  },

  async savePersonalSettings() {
    if (this.data.busy) return;
    const body = { ...this.data.personalSettings };
    for (const field of tagFields) body[field] = (body[field] ?? '').split(/\r?\n/).map((tag) => tag.trim()).filter(Boolean);
    this.setData({ busy: true, message: '' });
    try {
      const preferences = await this.client.request('/preferences', 'PUT', body);
      this.setData({ preferences, personalDirty: false });
      this.paintAccountPreview();
      this.returnAccount('已保存显示与快捷项。');
      void this.syncAppearance(preferences);
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  openTaste(event) {
    const field = event.currentTarget.dataset.field;
    if (!Object.prototype.hasOwnProperty.call(tasteFields, field) || this.data.busy) return;
    this.setData({ customTaste: { field, ...tasteFields[field], value: field === 'toppings' ? '' : this.data.draft[field] } });
  },
  typeTaste(event) {
    if (this.data.customTaste) this.setData({ customTaste: { ...this.data.customTaste, value: event.detail.value, error: '' } });
  },
  cancelTaste() { this.setData({ customTaste: null }); },
  async applyTaste(event) {
    const edit = this.edit;
    const taste = this.data.customTaste;
    if (!edit || !taste || this.data.busy) return;
    const tag = taste.value.trim();
    if (!tag || (taste.field === 'toppings' && /[、，,]/.test(tag))) {
      this.setData({ 'customTaste.error': t('请输入一个有效选项。') });
      return;
    }
    const value = tasteValue(taste.field, this.data.draft[taste.field], tag);
    if (value.length > (taste.field === 'toppings' ? 100 : taste.max)) {
      this.setData({ 'customTaste.error': t('选项长度超过上限。') });
      return;
    }
    const save = [true, 'true'].includes(event.currentTarget.dataset.save);
    if (save) this.setData({ busy: true });
    try {
      if (save) {
        const preferences = await this.client.request('/preferences', 'PUT', { addTaste: { group: taste.group, tag } });
        if (this.edit !== edit) return;
        this.setData({ preferences });
      }
      if (this.edit !== edit) return;
      this.changeField({ currentTarget: { dataset: { field: taste.field } }, detail: { value } });
      this.cancelTaste();
    } catch (error) {
      if (this.edit === edit) this.setData({ 'customTaste.error': error.message ?? t('暂时无法保存常用项。') });
    } finally { if (save) this.setData({ busy: false }); }
  },

  applyTag(event) {
    const { field, tag } = event.currentTarget.dataset;
    let value = tag;
    if (field === 'toppings') {
      value = tasteValue(field, this.data.draft[field] ?? '', tag, true);
      if (value.length > 100) return;
    }
    if (field === 'notes') value = [this.data.draft.notes, tag].filter(Boolean).join(' ').slice(0, 300);
    this.changeField({ currentTarget: { dataset: { field } }, detail: { value } });
  },

  pickRecordChoice(event) {
    const { field } = event.currentTarget.dataset;
    const index = Number(event.detail.value);
    const value = field === 'currency' ? this.data.currencies[index] : this.data.icons[index].value;
    this.changeField({ currentTarget: { dataset: { field } }, detail: { value } });
  },

  pickTemplateIcon(event) {
    const icon = event.currentTarget.dataset.icon ?? '';
    if (!this.data.template || !this.data.icons.some((item) => item.value === icon)) return;
    this.setData({ template: { ...this.data.template, icon } });
  },

  showAddDrinkOptions() {
    if (!this.data.libraryOwn || this.data.busy) return;
    wx.showActionSheet({
      itemList: [t('从饮品库添加'), t('自定义添加')],
      success: ({ tapIndex }) => {
        if (this.data.panel !== 'library' || !this.data.libraryOwn) return;
        if (tapIndex === 0) this.openDirectory();
        if (tapIndex === 1) this.editTemplate({ currentTarget: { dataset: {} } });
      }
    });
  },

  openDirectory(event) {
    const from = this.data.panel;
    if (from === 'library') this.libraryTop = this.pageTop;
    this.directoryParentTop = this.pageTop ?? 0;
    const brand = from === 'library' && event?.currentTarget?.dataset?.mode !== 'browse'
      ? this.data.libraryBrand
      : (from === 'edit' && this.data.picking === 'drink' ? this.data.pickedBrand : '');
    this.directoryTop = 0;
    this.directoryLimit = 24;
    this.directoryData = null;
    this.setData({ panel: 'directory', directoryBack: from, directoryCanImport: from === 'library' && this.data.libraryOwn,
      directoryQuery: brand || '', directoryCategory: '', directoryIndex: '', directoryBrand: brand || '',
      directoryDirect: !!brand, directoryCategories: [], directorySaved: {}, directoryGroups: [], directoryLetters: [] },
    () => this.scrollEditor());
    return brand ? this.loadDirectoryMenu(brand) : this.readDirectory();
  },

  directoryField(event) {
    this.directoryTicket = null;
    clearTimeout(this.directorySearchTimer);
    this.setData({ directoryQuery: event.detail.value, directoryInfo: null, directoryIndex: '', directoryBrand: '',
      directoryGroups: [], directoryLetters: [], directoryStage: 'query', message: '' });
    this.directorySearchTimer = setTimeout(() => {
      if (this.data.panel === 'directory') void this.readDirectory();
    }, 260);
  },

  clearDirectorySearch() {
    this.directoryField({ detail: { value: '' } });
    return this.readDirectory();
  },

  directoryFilter(event) {
    this.setData({ directoryCategory: event.currentTarget.dataset.category, directoryIndex: '' });
    return this.readDirectory();
  },

  async readDirectory() {
    clearTimeout(this.directorySearchTimer);
    const account = this.data.user.id;
    const ticket = this.directoryTicket = Symbol('directory');
    this.directoryLimit = 24;
    const { directoryQuery, directoryCategory } = this.data;
    this.setData({ directoryInfo: null, directoryBrand: '', directoryMenu: null, directoryGroups: [],
      directoryStage: 'loading', message: '' });
    try {
      const cacheable = !directoryQuery.trim() && !directoryCategory;
      const cached = cacheable && this.directoryCache?.until > Date.now() && this.directoryCache.info;
      const directoryInfo = cached || await this.client.request('/directory?q=' + encodeURIComponent(directoryQuery.trim()) +
        '&category=' + encodeURIComponent(directoryCategory) + '&compact=1&scope=online&view=brands');
      if (ownerMatches(this, 'directory', account) && this.directoryTicket === ticket) {
        if (cacheable && !cached) this.directoryCache = { info: directoryInfo, until: Date.now() + 120_000 };
        this.directoryData = new Map(directoryInfo.brands.map(({ name, mark, initial, count, items }) =>
          [name, { name, mark, initial, count: count ?? items.length }]));
        this.setData({ directoryInfo: { revision: directoryInfo.revision }, directoryCategories: directoryInfo.categories, directoryStage: 'ready' });
        this.paintDirectory();
      }
    } catch (error) {
      if (ownerMatches(this, 'directory', account) && this.directoryTicket === ticket) {
        this.setData({ directoryStage: 'error' });
        this.report(error, false);
      }
    }
  },

  paintDirectory() {
    const brands = [...(this.directoryData?.values() ?? [])];
    const letters = [...new Set(brands.map(({ initial }) => initial))].sort();
    const index = letters.includes(this.data.directoryIndex) ? this.data.directoryIndex : '';
    const groups = brands.filter(({ initial }) => !index || initial === index)
      .sort((a, b) => Number(!a.count) - Number(!b.count) || a.initial.localeCompare(b.initial) || a.name.localeCompare(b.name, 'zh-CN'));
    this.setData({ directoryLetters: ['', ...letters], directoryIndex: index,
      directoryGroups: groups.slice(0, this.directoryLimit), directoryHasMore: groups.length > this.directoryLimit });
  },
  moreDirectoryBrands() {
    this.directoryLimit += 24;
    this.paintDirectory();
  },
  directoryEntry(id) {
    return this.data.directoryMenu?.items.find((item) => item.id === id);
  },
  directoryJump(event) {
    if (!this.data.directoryInfo) return;
    this.directoryLimit = 24;
    this.setData({ directoryIndex: event.currentTarget.dataset.letter });
    this.paintDirectory();
  },
  directoryShowBrand(event) {
    const { brand } = event.currentTarget.dataset;
    if (!this.directoryData?.has(brand)) return;
    this.directoryTop = this.pageTop ?? 0;
    return this.loadDirectoryMenu(brand);
  },
  async loadDirectoryMenu(brand = this.data.directoryBrand) {
    const account = this.data.user.id;
    const ticket = this.directoryTicket = Symbol('directory-menu');
    this.setData({ directoryBrand: brand, directoryMenu: null, directoryStage: 'loading', message: '' }, () => this.scrollEditor());
    try {
      const query = this.data.directoryDirect ? '' : this.data.directoryQuery.trim();
      const { brands } = await this.client.request('/directory?compact=1&scope=online&brand=' + encodeURIComponent(brand) +
        '&q=' + encodeURIComponent(query) + '&category=' + encodeURIComponent(this.data.directoryCategory));
      if (!ownerMatches(this, 'directory', account) || this.directoryTicket !== ticket) return;
      const group = brands.find(({ name }) => name === brand);
      this.setData({ directoryStage: 'ready', directoryMenu: { name: brand,
        mark: group?.mark ?? this.libraryIndex?.brands.get(brand)?.mark ?? this.data.pickedMark,
        items: (group?.items ?? []).map((item) => ({ ...item, art: stockArtwork(item) })) } });
    } catch (error) {
      if (!ownerMatches(this, 'directory', account) || this.directoryTicket !== ticket) return;
      this.setData({ directoryStage: 'error' });
      this.report(error, false);
    }
  },
  backDirectoryList() {
    this.directoryTicket = null;
    this.setData({ directoryBrand: '', directoryMenu: null, directoryStage: 'ready', message: '' },
      () => this.scrollEditor(this.directoryTop));
  },
  retryDirectory() {
    return this.data.directoryBrand ? this.loadDirectoryMenu() : this.readDirectory();
  },
  newDirectoryDrink(event) {
    const brand = event.currentTarget.dataset.brand;
    if (this.data.directoryMenu?.name !== brand) return;
    if (this.data.directoryBack === 'edit' && this.edit) {
      this.setData({ panel: 'edit' });
      this.enterManual(brand, this.data.picking);
    } else if (this.data.directoryBack === 'journal') {
      const pending = this.openSelected();
      this.enterManual(brand, 'brand');
      return pending;
    } else if (this.data.directoryCanImport) {
      this.setData({ panel: 'library', libraryBrand: brand, librarySearch: '' });
      this.filterLibrary();
      this.editTemplate({ currentTarget: { dataset: {} } }, this.libraryTop);
    }
  },
  recordDirectoryEntry(event) {
    const { id } = event.currentTarget.dataset;
    const item = this.directoryEntry(id);
    if (!item || this.data.busy) return;
    if (this.data.directoryBack === 'journal') this.openSelected();
    if (!this.edit) return;
    this.selectTemplate(item);
    this.setData({ panel: 'edit', entryBack: this.data.picking, picking: '', appliedChoice: true,
      showIdentity: false, showRecipe: false, editorMessage: '' });
    this.syncRecordPreview();
    this.rememberDraft();
    this.scrollEditor();
  },

  async importDirectory(event) {
    const { id } = event.currentTarget.dataset;
    if (!this.data.directoryCanImport || this.data.busy || this.data.directorySaved[id] || !this.directoryEntry(id)) return;
    this.setData({ busy: true });
    try {
      const result = await this.client.request('/directory/import', 'POST', { id });
      this.invalidateMemberCatalog(this.data.user.id);
      if (this.data.panel === 'directory') this.setData({ ['directorySaved.' + id]: result.existing ? t('已在饮品库') : t('已收录') });
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  copyDirectorySource(event) {
    wx.setClipboardData({ data: event.currentTarget.dataset.source });
  },

  async suggestTemplate() {
    const template = this.data.template;
    if (!template?.drinkName.trim() || this.data.busy) return this.setData({ message: t('请先填写饮品名称。') });
    this.setData({ busy: true });
    try {
      const { suggestion } = await this.client.request('/directory/suggest', 'POST', {
        brand: template.brand, drinkName: template.drinkName
      });
      const current = this.data.template;
      if (!current || current.drinkName !== template.drinkName || current.brand !== template.brand) return;
      if (!suggestion) return this.setData({ message: t('没有可核实的匹配资料，可继续手填。') });
      const category = current.category || suggestion.category;
      const variants = mergeSuggestedVariants(current.variants, suggestion.variants, { estimated: suggestion.estimated, isNew: !current.id });
      this.setData({ template: { ...current, category, variants },
        message: category === current.category && variants === current.variants ? t('没有可填入的新资料。') :
          suggestion.estimated ? t('已填入智能建议，请确认分类及杯型。') : t('已补全品牌资料。') });
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  openWellness() {
    this.statsReturnTop = this.pageTop;
    const source = this.data.preferences;
    const goals = Object.fromEntries(amountGoals.map((field) => [field, source[field] ?? '']));
    this.setData({ panel: 'wellness', wellnessMetric: 'sugar', wellness: null, goals, message: '' });
    this.scrollEditor();
    return this.readWellness();
  },

  nutritionInput(event) {
    this.setData({ ['goals.' + event.currentTarget.dataset.field]: event.detail.value });
  },

  async readWellness() {
    const owner = this.data.user.id;
    try {
      const info = await this.client.request('/wellness');
      if (!ownerMatches(this, 'wellness', owner)) return;
      this.wellnessRaw = info;
      this.setData({ wellness: wellnessDisplay(info, this.data.wellnessMetric) });
    } catch (error) {
      if (ownerMatches(this, 'wellness', owner)) this.report(error, false);
    }
  },

  pickWellnessMetric(event) {
    const key = event.currentTarget.dataset.key;
    if (!this.wellnessRaw || !this.wellnessRaw.nutrition[key]) return;
    this.setData({ wellnessMetric: key, wellness: wellnessDisplay(this.wellnessRaw, key) });
  },

  async saveWellness() {
    if (this.data.busy) return;
    this.setData({ busy: true });
    try {
      const preferences = await this.client.request('/preferences', 'PUT', this.data.goals);
      this.setData({ preferences, message: t('已保存目标与估算参数。') });
      await this.readWellness();
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  openVessels() {
    this.openAccountPanel('vessels', { vessel: {}, vessels: null });
    return this.readVessels();
  },

  async readVessels() {
    const owner = this.data.user.id;
    try {
      const { vessels } = await this.client.request('/vessels');
      if (ownerMatches(this, 'vessels', owner)) this.setData({ vessels });
    } catch (error) {
      if (ownerMatches(this, 'vessels', owner)) this.report(error, false);
    }
  },

  vesselField(event) {
    this.setData({ ['vessel.' + event.currentTarget.dataset.field]: event.detail.value });
  },

  editVessel(event) {
    const { id } = event.currentTarget.dataset;
    this.setData({ vessel: this.data.vessels?.find((item) => item.id === id) ?? {}, message: '' });
  },

  async saveVessel() {
    if (this.data.busy) return;
    this.setData({ busy: true });
    try {
      const vessel = this.data.vessel;
      await this.client.request('/vessels' + (vessel.id ? '/' + vessel.id : ''), vessel.id ? 'PUT' : 'POST', vessel);
      this.setData({ vessel: {}, message: t('已保存杯具。') });
      await this.readVessels();
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  async removeVessel(event) {
    const { id } = event.currentTarget.dataset;
    const result = await call('showModal', { title: t('删除这个杯具？') });
    if (!result.confirm) return;
    try {
      await this.client.request('/vessels/' + id, 'DELETE');
      if (this.data.vessel.id === id) this.setData({ vessel: {} });
      await this.readVessels();
    } catch (error) { this.report(error, false); }
  },

  openReminders() {
    if (this.data.busy) return;
    this.waterTop = this.pageTop;
    this.setData({ panel: 'reminders', reminderAt: this.data.preferences.reminderAt || '', reminderDate: dateNow(),
      reminderJobs: [], reminderTemplate: '', reminderState: '', message: '' });
    wx.pageScrollTo?.({ scrollTop: 0, duration: 0 });
    return this.readReminders();
  },

  reminderField(event) {
    if (this.data.busy) return;
    this.setData({ [event.currentTarget.dataset.field]: event.detail.value });
  },

  async readReminders() {
    const ticket = this.reminderTicket = Symbol(), owner = this.data.user?.id;
    const current = () => this.data.panel === 'reminders' && this.reminderTicket === ticket && this.data.user?.id === owner;
    this.setData({ reminderState: 'loading' });
    try {
      const { templateId, reminders, reminderAt } = await this.client.request('/reminders');
      if (!current()) return;
      const wasEditing = this.data.reminderAt !== (this.data.preferences.reminderAt || '');
      const latest = reminderAt === undefined ? {} : {
        preferences: { ...this.data.preferences, reminderAt },
        reminderAt: wasEditing ? this.data.reminderAt : reminderAt
      };
      this.setData({ ...latest, reminderState: 'ready', reminderTemplate: templateId, reminderJobs: reminders.map((item) => ({
        ...item, label: stateLabels[item.status] ?? item.status
      })) });
    } catch (error) {
      if (!current()) return;
      this.setData({ reminderState: 'failed' });
      this.report(error, false);
    }
  },

  disableReminder() { return this.applyReminderTime(''); },
  saveReminderTime() {
    if (this.data.reminderAt) return this.applyReminderTime(this.data.reminderAt);
  },
  async applyReminderTime(reminderAt) {
    if (this.data.busy) return;
    const owner = this.data.user?.id;
    this.reminderTicket = null;
    this.setData({ busy: true, message: '' });
    try {
      const preferences = await this.client.request('/preferences', 'PUT', { reminderAt });
      if (this.data.user?.id === owner) this.setData({ preferences, reminderAt: preferences.reminderAt,
        message: t(reminderAt ? '已保存提醒时间。' : '已关闭日常提醒。') });
    } catch (error) { if (this.data.user?.id === owner) this.report(error, false); }
    finally {
      this.setData({ busy: false });
      if (this.data.user?.id === owner && this.data.reminderState === 'loading') await this.readReminders();
    }
  },

  async subscribeReminder() {
    if (this.data.busy || this.data.reminderState !== 'ready' || !this.data.reminderTemplate) return;
    const owner = this.data.user?.id;
    const { reminderTemplate, reminderDate, reminderAt } = this.data;
    if (!reminderAt || reminderAt !== this.data.preferences.reminderAt) {
      return this.setData({ message: t('请先保存提醒时间。') });
    }
    const due = +new Date(reminderDate + 'T' + reminderAt + ':00+08:00');
    if (due <= Date.now() || due - Date.now() > 7 * 86_400_000) return this.setData({ message: t('请选择未来 7 天内的提醒。') });
    this.setData({ busy: true });
    try {
      const subscribed = await call('requestSubscribeMessage', { tmplIds: [reminderTemplate] });
      if (this.data.user?.id !== owner || this.data.panel !== 'reminders') return;
      if (subscribed[reminderTemplate] !== 'accept') return this.setData({ message: t('本次未同意微信通知。') });
      const { reminder } = await this.client.request('/reminders', 'POST', { date: reminderDate, expectedClock: reminderAt });
      if (this.data.user?.id !== owner) return;
      this.setData({ message: t('已排程这一次微信提醒。') + ' ' + reminderDate + ' ' + reminder.clock });
      await this.readReminders();
    } catch (error) {
      if (this.data.user?.id !== owner) return;
      if (error.payload?.code === 'REMINDER_CHANGED') {
        const reminderAt = error.payload.reminderAt || '';
        this.setData({ reminderAt, preferences: { ...this.data.preferences, reminderAt } });
        await this.readReminders();
      }
      this.setData({ message: message(error, t('无法开启微信提醒。')) });
    }
    finally { this.setData({ busy: false }); }
  },

  async cancelReminder(event) {
    if (this.data.busy) return;
    this.setData({ busy: true });
    try {
      await this.client.request('/reminders/' + event.currentTarget.dataset.id, 'DELETE');
      await this.readReminders();
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  startForegroundReminder() {
    if (typeof wx.showToast !== 'function') return;
    clearInterval(this.foregroundTimer);
    this.foregroundTimer = setInterval(() => {
      const at = this.data.preferences?.reminderAt, account = this.data.user?.id;
      if (!at || !account) return;
      const stamp = chinaTime();
      const now = stamp.slice(11, 16), date = stamp.slice(0, 10);
      const minute = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
      if (now < at || minute(now) - minute(at) > 15) return;
      const storage = 'mica:reminded:' + account;
      if (this.lastReminder === account + date) return;
      try {
        if (wx.getStorageSync(storage) === date) return;
        wx.setStorageSync(storage, date);
      } catch { /* The in-memory duplicate check still works. */ }
      this.lastReminder = account + date;
      wx.showToast({ title: t('喝水时间到了'), icon: 'none' });
    }, 30_000);
  },

  async loadTileMedia(cells) {
    const choice = this.data.preferences?.calendarArt;
    const mode = choice === 'photoOnly' ? 'photo' : choice;
    if ((mode !== 'photo' && mode !== 'sticker') || typeof wx.downloadFile !== 'function') return;
    const serial = (this.tileSerial ?? 0) + 1;
    this.tileSerial = serial;
    const owner = this.data.user?.id, month = this.data.month, person = this.data.person;
    const cache = this.tileMediaCache ??= new Map();
    const current = () => serial === this.tileSerial && this.data.user?.id === owner &&
      this.data.month === month && this.data.person === person && this.data.panel === 'journal';
    const jobs = cells.entries();
    const worker = async () => {
      while (current()) {
        const next = jobs.next();
        if (next.done) return;
        const [index, cell] = next.value;
        const record = cell.items?.find((item) => mode === 'photo' ? item.hasPhoto : item.hasSticker);
        if (!record) continue;
        const key = [owner, mode, record.id, record.version].join(':');
        let pending = cache.get(key);
        if (!pending) {
          pending = this.client.download(mediaPath(record.id, mode));
          cache.set(key, pending);
          if (cache.size > 64) cache.delete(cache.keys().next().value);
        }
        try {
          const path = await pending;
          if (current()) this.setData({ ['cells[' + index + '].media']: path, ['cells[' + index + '].mediaKey']: key });
        } catch {
          if (cache.get(key) === pending) cache.delete(key);
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, worker));
  },
  tileMediaError(event) {
    const { index, key } = event.currentTarget.dataset;
    if (this.data.cells[index]?.mediaKey !== key) return;
    this.tileMediaCache?.delete(key);
    this.setData({ ['cells[' + index + '].media']: '' });
  },

  async openSticker() {
    const record = this.data.photoRecord;
    if (!record?.hasPhoto) return;
    this.setData({ panel: 'sticker', stickerRecord: record, stickerTolerance: 42, message: '' });
    await this.resetSticker();
  },

  async resetSticker() {
    const record = this.data.stickerRecord;
    if (!record || this.data.busy) return;
    const ticket = Symbol('sticker');
    this.stickerTicket = ticket;
    const current = () => this.data.panel === 'sticker' && this.stickerTicket === ticket;
    this.setData({ stickerReady: false, stickerRetry: false, stickerStatus: t('正在读取照片…'), message: '' });
    try {
      const [canvasInfo, source] = await Promise.all([
        chooseCanvas('#sticker-canvas', { node: true, size: true, rect: true }),
        this.client.download(mediaPath(record.id))
      ]);
      if (!current()) return;
      if (!canvasInfo) throw new Error(t('无法打开抠图画布，请重试。'));
      const canvas = canvasInfo.node, image = await readCanvasImage(canvas, source);
      if (!current()) return;
      const scale = Math.min(1, 200 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      this.stickerCanvas = canvas;
      this.stickerBounds = canvasInfo;
      this.setData({ stickerReady: true, stickerStatus: '' });
    } catch (error) {
      if (current()) this.setData({ stickerStatus: '', message: message(error, t('无法开启抠图，请重试。')) });
    }
  },

  eraseStickerCorner() { this.eraseSticker(); },

  stickerTolerance(event) { this.setData({ stickerTolerance: event.detail.value }); },

  eraseSticker(event) {
    const canvas = this.stickerCanvas;
    if (!canvas || this.data.panel !== 'sticker' || !this.data.stickerReady || this.data.busy) return;
    const bounds = this.stickerBounds;
    const point = event?.touches?.[0] ?? event?.changedTouches?.[0];
    const x = point ? (point.clientX - bounds.left) * canvas.width / bounds.width : 0;
    const y = point ? (point.clientY - bounds.top) * canvas.height / bounds.height : 0;
    const draw = canvas.getContext('2d');
    const pixels = draw.getImageData(0, 0, canvas.width, canvas.height);
    clearBackdrop(pixels.data, canvas.width, canvas.height, this.data.stickerTolerance, x, y);
    draw.putImageData(pixels, 0, 0);
  },

  async saveSticker() {
    if (!this.stickerCanvas || !this.data.stickerReady || this.data.busy) return;
    this.setData({ busy: true, stickerStatus: t('正在生成贴纸…'), message: '' });
    const { stickerRecord: record } = this.data;
    try {
      const { tempFilePath } = await call('canvasToTempFilePath', { canvas: this.stickerCanvas, fileType: 'png' });
      const data = await new Promise((resolve, reject) => wx.getFileSystemManager().readFile({
        filePath: tempFilePath, encoding: 'base64', success: (result) => resolve(result.data), fail: reject
      }));
      this.setData({ stickerStatus: t('正在上传贴纸…') });
      await this.client.request('/records/' + record.id + '/sticker', 'PUT', { version: record.version, data });
      this.stickerCanvas = null;
      await this.finishPhotoReview('已保存贴纸');
    } catch (error) {
      const conflict = error.status === 409;
      this.setData({ stickerRetry: !conflict, stickerStatus: conflict ?
        t('这杯有更新。返回月历刷新后再修改。') : t('已保留当前抠图。'), message: message(error, t('无法保存贴纸，请重试。')) });
    }
    finally { this.setData({ busy: false }); }
  },

  async removeSticker() {
    const record = this.data.photoRecord;
    if (!record?.hasSticker || this.data.busy) return;
    const confirm = await call('showModal', { title: t('移除贴纸？'), content: t('原照片会保留。') });
    if (!confirm.confirm || this.data.photoRecord !== record || this.data.panel !== 'photo' || this.data.busy) return;
    this.setData({ busy: true });
    try {
      await this.client.request('/records/' + record.id + '/sticker', 'DELETE', { version: record.version });
      await this.finishPhotoReview('已移除贴纸');
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  async openAnnual() {
    const { month, user, panel, stats, statsPerson } = this.data;
    const fromStats = panel === 'stats';
    const person = fromStats ? statsPerson : this.data.person;
    const year = (fromStats ? stats?.start : month)?.slice(0, 4);
    if (!year || this.annualTicket) return;
    const ticket = this.annualTicket = Symbol('annual');
    const top = this.pageTop;
    try {
      const annual = await this.client.request('/annual?year=' + year + '&person=' + person);
      if (!ownerMatches(this, panel, user.id) || (fromStats ? this.data.stats !== stats : this.data.person !== person || !this.data.month.startsWith(year))) return;
      this.statsReturnTop = top;
      this.setData({ panel: 'poster', poster: null, posterBack: panel, annual: { ...annual, person, scopeLabel: person === 'all' ? t('两个人') : this.data.members.find(({ id }) => id === person)?.name },
        posterStyle: 'paper', posterBorder: 'line', posterTexture: 'plain', message: '' }, () => {
        this.scrollEditor();
        this.paintPoster();
      });
    } catch (error) {
      if (ownerMatches(this, panel, user.id)) this.report(error, false);
    } finally {
      if (this.annualTicket === ticket) this.annualTicket = null;
    }
  },

  posterOption(event) {
    const { field, value } = event.currentTarget.dataset;
    this.setData({ [field]: value }, () => this.paintPoster());
  },

  posterTheme(event) {
    this.setData({ posterStyle: event.currentTarget.dataset.style }, () => this.paintPoster());
  },

  drawAnnual(draw, report) {
    report.months.forEach((month, index) => {
      const left = 50 + index % 3 * 207, top = 325 + Math.floor(index / 3) * 161;
      draw.strokeRect(left, top, 196, 148);
      draw.font = '22px sans-serif';
      draw.fillText(month.month + t(' 月 · ') + month.cups + t(' 杯'), left + 10, top + 29, 174);
      draw.font = '12px sans-serif';
      month.counts.forEach((count, date) => {
        const slot = date + month.offset;
        const x = left + 9 + slot % 7 * 25, y = top + 38 + Math.floor(slot / 7) * 16;
        draw.globalAlpha = count ? 0.32 : 0.10;
        draw.fillRect(x, y, 24, 15);
        draw.globalAlpha = 1;
        draw.fillText(String(date + 1), x + 3, y + 12, 20);
      });
    });
  },

  async overlayPoster(canvas, record, ticket) {
    const loadStock = () => canvasArtwork(record);
    const custom = record.pictureId ?
      this.client.download('/drink-pictures/' + record.pictureId).catch(loadStock) : loadStock();
    const fromPhoto = ['album','photo'].includes(this.data.posterBack);
    const kind = record.hasSticker && !(record.hasPhoto && fromPhoto) ? 'sticker' : 'photo';
    const asset = record.hasSticker || record.hasPhoto ?
      this.client.download(mediaPath(record.id, kind)).catch(() => custom) : custom;
    const collage = this.data.posterLayout === 'collage';
    const secondary = collage && (record.hasSticker || record.hasPhoto ? custom : canvasBrand(record.mark));
    const sources = [asset, secondary].filter(Boolean);
    const boxes = sources.length === 2 ?
      [{ x: 52, y: 474, width: 353, height: 320 }, { x: 427, y: 544, width: 241, height: 219 }] :
      [{ x: 52, y: 424, width: 616, height: 367 }];
    const draw = canvas.getContext('2d');
    if (collage) for (const box of boxes) draw.strokeRect(box.x, box.y, box.width, box.height);
    await Promise.allSettled(sources.map(async (path, index) => {
      const image = await readCanvasImage(canvas, await path);
      if (this.posterTicket === ticket && this.data.panel === 'poster') paintPosterImage(draw, image, boxes[index]);
    }));
  },

  async sharePoster() {
    if (this.data.busy) return;
    if (typeof wx.showShareImageMenu !== 'function') return this.setData({ message: t('当前微信版本可先保存到相册，再选择分享。') });
    this.setData({ busy: true, message: '' });
    try {
      const canvas = await this.paintPoster();
      if (!canvas) throw new Error();
      const { tempFilePath } = await call('canvasToTempFilePath', { canvas, fileType: 'png' });
      await call('showShareImageMenu', { path: tempFilePath });
    } catch (error) {
      if (!String(error.errMsg ?? '').includes('cancel')) this.setData({ message: t('无法打开分享面板，可先保存到相册。') });
    } finally { this.setData({ busy: false }); }
  }
};
