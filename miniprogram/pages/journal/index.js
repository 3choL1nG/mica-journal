const { guideSteps, totalMoney, recordPrice, iconNames, iconSections, tagGroups, tagGroupOrder, tasteFields, productPictureLabel, catalogEntries, hasDraftContent, willCollectDrink, periodRange, statsDisplay, statsNutrition, spendTrend, scopedTrend, albumPhotos, paintOwnerStamp, nutritionLabels, chooseVariant, standardVariants, defaultCups, cupOptions, groupBrands, posterPaper, lunarLabel, entryCalendar, nutritionSummary, findNutrition, getNutritionById, matchesNutritionRecipe, detachNutrition, nutritionFields } = require('../../lib/mica-kit');
const { stockArtwork, canvasArtwork } = require('../../lib/artwork');
const extras = require('./extras');
const appearance = require('./appearance');
const shelf = require('./shelf');
const { skins, skinFor } = require('../../lib/appearance');
const { options: languageOptions, chooseLanguage, setLanguage, messages, t, calendarDate, weekdayNames,
  lunarText, drinkCount, photoCount, drinkerText, recorderText, specText, specMessages, stampMembers, markOwners } = require('../../lib/i18n');
const languageKey = 'mica:login-language';
const dayTitle = (value) => calendarDate(value);
function amountInput(cents) {
  return cents == null ? '' : (cents / 100).toFixed(2);
}
function requestIdentifier() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-' + Math.random().toString(36).slice(2);
}
function emptyCatalog() {
  return { recent: [] };
}
const wxCall = (name, params) => new Promise((resolve, reject) =>
  wx[name]({ ...params, success: resolve, fail: reject }));
const findHistoryRecord = (page, id) => page.data.history?.flatMap((day) => day.records).find((item) => item.id === id);
const waterKey = (owner) => 'mica:water-draft:' + owner;
const photoPath = (id) => '/records/' + id + '/photo';
const dateToday = () => new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
const labels = ['一', '二', '三', '四', '五', '六', '日'];
const cupFields = ['volume', 'sugar', 'energy', 'caffeine'];
const specFields = ['time', 'rating', 'sweetness', 'temperature', 'toppings', 'category', 'place', 'currency', 'icon', 'volume', 'sugar', 'energy', 'caffeine', 'nutritionReference', 'pictureId'];
const monthQuery = (month, person) => '/month?month=' + encodeURIComponent(month) + '&person=' + encodeURIComponent(person);

const libraryBatch = 30;
const brandBatch = 24;
const catalogNeedle = (value) => value.normalize('NFKC').trim().toLowerCase();
const libraryKey = ({ brand, drinkName }) => JSON.stringify([catalogNeedle(brand), catalogNeedle(drinkName)]);
const currencies = ['CNY', 'HKD', 'TWD', 'JPY', 'USD', 'EUR', 'GBP', 'SGD', 'MYR', 'KRW', 'AUD', 'CAD', 'THB'];
const options = (values) => values.map(([value, label]) => ({ value, label }));
const settingOptions = {
  tileShape: options([['soft', '小圆角'], ['square', '直角'], ['round', '圆角']]),
  tileSize: options([['compact', '紧凑'], ['normal', '标准'], ['roomy', '宽松']]),
  calendarArt: options([['brand', '品牌标识'], ['photo', '优先照片'], ['photoOnly', '仅照片'], ['sticker', '优先贴纸'], ['count', '杯数色块']]),
  calendarTheme: options([['auto', '跟随界面'], ['paper', '暖纸'], ['night', '夜色']]),
  lunarCalendar: options([['off', '隐藏'], ['on', '显示']]),
  tileMotion: options([['off', '关'], ['on', '开']]),
  currency: options(currencies.map((code) => [code, code]))
};
const icons = options([['', '自动'], ...Object.entries(iconNames)]);

Page({
  ...extras,
  ...appearance,
  ...shelf,
  data: {
    panel: 'loading', labels, user: null, members: [], filters: [], today: '', month: '',
    person: 'all', day: '', dayLabel: '', monthLabel: '', cells: [], entries: [],
    summary: { cups: 0, price: '—', favorite: '—', missing: 0, split: [] }, message: '', editorMessage: '',
    refreshing: false, busy: false, conflict: false, canReload: false, canRestart: false, editing: false,
    bindingRequired: false, bindingCode: '',
    languageOptions, skins, locale: 'zh-CN', words: {}, theme: {}, themePreviewDays: [17, 18, 19, 20, 21, 22, 23],
    draft: {}, catalog: emptyCatalog(), suggestions: [], hasMonth: false,
    guideSteps, guideStep: 0, guideSeen: false, drinkPictures: {}, artFallbacks: {}, failedMarks: {}, currencies, settingOptions, icons, iconNames, iconSections, tagGroups, ratingSteps: [1, 2, 3, 4, 5], cups: defaultCups, waterAmounts: Array.from({ length: 10 }, (_, index) => (index + 1) * 50)
  },

  onLoad() {
    this.client = getApp().client;
    this.client.onMemberChange(() => {
      this.resetSession('loading');
      void this.refresh();
      wx.showToast({ title: t('账号已切换，请重新操作'), icon: 'none' });
    });
    this.setData({ assetOrigin: this.client.assetOrigin });
    this.refreshSerial = 0;
    this.result = null;
    this.syncLoginLanguage();
  },

  syncLoginLanguage() {
    let preferred;
    try { preferred = wx.getStorageSync(languageKey); } catch { /* Storage is optional. */ }
    this.syncLanguage(preferred);
  },

  resolveLocale(preferred) {
    let system;
    try { system = wx.getAppBaseInfo?.().language ?? wx.getSystemInfoSync?.().language; } catch { /* Fall back to Chinese. */ }
    return chooseLanguage(preferred, system);
  },

  syncLanguage(preferred = 'auto', remember = false) {
    const locale = this.resolveLocale(preferred);
    setLanguage(locale);
    this.client.setLocale?.(locale);
    if (this.uiLocale !== locale) {
      this.uiLocale = locale;
      const localized = (items) => items.map((option) => ({ ...option, label: t(option.label, locale) }));
      this.setData({ locale, words: messages(locale), specWords: specMessages(locale), icons: localized(icons), languageOptions: localized(languageOptions),
        loginLanguage: t(languageOptions.find((option) => option.value === locale)?.label ?? '简体中文', locale),
        settingOptions: Object.fromEntries(Object.entries(settingOptions).map(([field, choices]) => [field, localized(choices)])) });
      wx.setNavigationBarTitle?.({ title: t('喂喝奶茶吗', locale) });
    }
    if (remember) {
      try { wx.setStorageSync(languageKey, preferred); } catch { /* The account still has the setting. */ }
    }
  },

  pickLanguage(event) {
    const choice = languageOptions[Number(event.detail.value)];
    if (!choice || this.data.loginPending) return;
    if (!this.data.user) return this.syncLanguage(choice.value, true);
    if (this.data.busy || this.data.panel !== 'account') return;
    this.setData({ accountFeedback: '', message: '' });
    this.paintAccountPreview({ ...this.data.accountDraft, language: choice.value });
  },

  onShow() {
    this.refreshVisible();
    this.startForegroundReminder();
  },

  onPageScroll({ scrollTop }) { this.pageTop = scrollTop; },

  onHide() { clearInterval(this.foregroundTimer); clearTimeout(this.libraryRetryTimer); },
  onUnload() {
    this.client.onMemberChange(null);
    this.tileSerial++;
    clearTimeout(this.libraryRetryTimer);
    clearInterval(this.foregroundTimer);
    clearTimeout(this.directorySearchTimer);
    this.albumObserver?.disconnect();
    this.journalPictureObserver?.disconnect();
  },

  fallbackBrand(event) {
    const source = event.currentTarget.dataset.source;
    if (source && !this.data.failedMarks[source]) this.setData({ failedMarks: { ...this.data.failedMarks, [source]: true } });
  },

  onPullDownRefresh() {
    if (Object.keys(this.data.failedMarks).length) this.setData({ failedMarks: {} });
    const { artFallbacks, drinkPictures } = this.data;
    if (Object.keys(artFallbacks).length) {
      const keep = Object.entries(drinkPictures).filter(([id, path]) => {
        if (!artFallbacks[path]) return true;
        this.drinkPictureRequests?.delete(id);
        return false;
      });
      this.setData({ artFallbacks: {}, drinkPictures: Object.fromEntries(keep) });
    }
    return this.refreshVisible().finally(() => wx.stopPullDownRefresh());
  },

  async refreshVisible() {
    const { panel, busy, editingBrand, template, searchRows } = this.data;
    if (busy) return;
    if (panel === 'album') {
      this.albumTop = this.pageTop ?? 0;
      return this.loadAlbum(true);
    }
    if (panel === 'search') return searchRows ? this.loadSearch(true) : undefined;
    if (panel === 'library') return editingBrand || template ? undefined : this.loadLibrary(true);
    if (panel === 'stats') return this.loadStats(true);
    const load = { 'stats-detail': this.loadStatsDetail, water: this.loadWater, wellness: this.readWellness,
      reminders: this.readReminders }[panel];
    if (load) return load.call(this);
    if (['loading', 'blocked', 'journal'].includes(panel)) return this.refresh();
  },

  async refresh() {
    if (this.data.panel === 'signedout' || this.data.panel === 'edit' || this.data.panel === 'account' ||
        this.data.loginPending && this.data.refreshing) return;
    const serial = ++this.refreshSerial;
    const isFirst = !this.data.user;
    this.setData({ refreshing: true, message: '', ...(isFirst && !this.data.loginPending ? { panel: 'loading' } : {}) });
    try {
      let firstMonth;
      if (isFirst) {
        const { user, members, today, preferences, month } = await this.client.request('/session?include=month');
        if (serial !== this.refreshSerial) return;
        firstMonth = month;
        let guideSeen = false;
        try { guideSeen = wx.getStorageSync('mica:guide:' + user.id) === 'seen'; } catch { /* Storage is optional. */ }
        this.setData({ user, members: stampMembers(members), today, preferences, guideSeen, month: today.slice(0, 7), day: today, person: 'all', panel: 'journal', loginReceipt: Boolean(this.data.loginPending), authNotice: '' });
        this.syncLanguage(preferences.language);
        void this.syncAppearance(preferences);
      }
      const { month, person, preferences } = this.data;
      const result = firstMonth?.month === month && person === 'all'
        ? firstMonth : await this.client.request(monthQuery(month, person));
      if (serial !== this.refreshSerial) return;
      this.result = result;
      if (result.preferences && this.data.preferences === preferences) {
        this.setData({ preferences: result.preferences });
        if (result.preferences.language !== preferences?.language) this.syncLanguage(result.preferences.language);
        void this.syncAppearance(result.preferences);
      }
      this.renderedPerson = person;
      this.renderMonth();
      if (this.pendingEntry) {
        this.pendingEntry = false;
        if (this.data.panel === 'journal') return this.openSelected();
      }
    } catch (error) {
      if (serial !== this.refreshSerial) return;
      this.pendingEntry = false;
      if (this.result) this.setData({ month: this.result.month, person: this.renderedPerson });
      this.report(error, false);
    } finally {
      if (serial === this.refreshSerial) this.setData({ refreshing: false, loginPending: false });
    }
  },

  resetSession(panel, message = '') {
    this.pendingEntry = false;
    this.refreshSerial++;
    this.waterTicket = this.libraryTicket = this.statsTicket = this.detailTicket = this.searchTicket = this.detailScope = null;
    this.tileMediaCache?.clear();
    this.tileSerial++;
    this.statsReport = this.statsScopes = this.albumModel = this.searchScope = null;
    this.albumObserver?.disconnect();
    clearTimeout(this.libraryRetryTimer);
    this.result = this.edit = this.statsEntry = this.presentedMonth = this.drinkPictureRequests = null;
    this.themeBackgroundPath = '';
    this.themeDraft = this.waterRequest = null;
    this.libraryIndex = this.directoryData = null;
    this.journalPictureObserver?.disconnect();
    this.memberCatalogs = this.directoryCache = this.brandManager = null;
    clearTimeout(this.directorySearchTimer);
    this.rootPositions = this.rootStats = null;
    this.accountGuide = false;
    this.setData({ panel, message, preferences: null, user: null, members: [], filters: [], stamps: {},
      cells: [], entries: [], history: [], library: null, libraryRows: [], libraryBrands: [], waterInfo: null,
      waterFeedback: '', waterReceipt: null, stats: null, detailRecords: null, drinkPictures: {}, artFallbacks: {}, draft: {}, album: [], searchRows: null,
      theme: {}, themeBackground: '', stickerPreviewSize: null, savedDrink: null, hasMonth: false,
      guideSeen: false, accountThemes: false, loginReceipt: false, loginPending: false, refreshing: false,
      bindingRequired: false, bindingHelp: false, bindingCode: '' });
    this.syncLoginLanguage();
    wx.pageScrollTo?.({ scrollTop: 0, duration: 0 });
  },

  report(error, inEditor) {
    if (error.stale) return;
    if (error.status === 401 || error.status === 403) {
      const unbound = error.message === t('这个微信号还没有绑定喂喝奶茶吗。');
      this.resetSession('blocked', error.message);
      this.setData({ bindingRequired: error.payload?.bindingRequired === true, bindingHelp: unbound });
    }
    else if (inEditor) this.setData({ editorMessage: error.message });
    else this.setData({ message: error.message, panel: this.data.user ? this.data.panel : 'blocked' });
  },

  renderMonth() {
    const { month, today, cells, summary, personTotals } = this.result;
    const { person, members, locale } = this.data;
    const oldMonth = this.presentedMonth;
    this.presentedMonth = month;
    const monthMotion = oldMonth && oldMonth !== month ? (month > oldMonth ? 'month-next' : 'month-prev') + Number(month.slice(5)) % 2 : '';
    const day = cells.some((cell) => cell.date === this.data.day) ? this.data.day :
      (today.startsWith(month + '-') ? today : month + '-01');
    const [year, number] = month.split('-').map(Number);
    const offset = cells.findIndex((cell) => Boolean(cell.date));
    const stamps = Object.fromEntries(members.map((member) => [member.id, member.stamp]));
    const namesById = Object.fromEntries(members.map((member) => [member.id, member.name]));
    const calendarMode = this.data.preferences?.calendarArt ?? 'brand';
    const displayCells = cells.map(({ items, ...cell }, index) => {
      const count = items?.length ?? 0;
      const names = cell.people?.map((id) => namesById[id]).join('、');
      const weekday = (index + (this.result.weekStart ?? 1)) % 7;
      const neighbor = cell.date ? null : new Date(Date.UTC(year, number - 1, index + 1 - offset)).getUTCDate();
      const join = locale === 'en' ? ', ' : '，';
      const lunar = lunarText(cell.lunar);
      const suffix = this.data.preferences?.lunarCalendar === 'on' && lunar ? (locale === 'en' ? ', lunar ' : t('，农历')) + lunar : '';
      const marks = calendarMode === 'brand' && count
        ? [...new Map(items.map(({ mark }) => [mark.title.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase(), mark])).values()] : [];
      const brandOwners = marks.length ? markOwners(items, marks) : null;
      if (brandOwners) {
        if (brandOwners.length > 2 && cell.people.length > 1) {
          const other = brandOwners.findIndex((mark) => mark.owners.some((id) => !brandOwners[0].owners.includes(id)));
          if (other > 1) [brandOwners[1], brandOwners[other]] = [brandOwners[other], brandOwners[1]];
        }
        cell = { ...cell, marks: brandOwners.slice(0, 2) };
      }
      const brands = brandOwners?.map(({ title, owners }) => t(title) + ' · ' + owners.map((id) => namesById[id]).join('/')).join(join);
      return { ...cell, leadMark: items?.[0]?.mark ?? cell.marks?.[0], lunarDisplay: lunar, neighbor, weekend: weekday === 0 || weekday === 6, count,
        spoken: cell.date && dayTitle(cell.date) + join + drinkCount(count) + (names ? join + names : '') + suffix + (brands ? join + brands : '') };
    });
    const filterName = person === 'all' ? t('两个人') : namesById[person];
    const result = this.result;
    const dayData = this.journalDay(day);
    this.tileSerial = (this.tileSerial ?? 0) + 1;
    this.setData({
      hasMonth: true, monthMotion, stamps, namesById, shownPerson: person,
      filterSummary: filterName + ' · ' + drinkCount(summary.cups),
      drinkCountSummary: (month === today.slice(0, 7) ? t('本月') : locale === 'en' ? calendarDate(month, locale, 'month') : number + t('月')) +
        ' ' + drinkCount(summary.cups),
      labels: weekdayNames(locale, this.result.weekStart), monthLabel: calendarDate(month, locale, 'month'),
      monthYear: year, monthNumber: number, splitMonth: locale !== 'en', today, day, cells: displayCells,
      filters: [{ id: 'all', name: t('两个人') }, ...members].map((item) => ({ ...item, selected: item.id === person })),
      summary: {
        cups: summary.cups, price: totalMoney(summary), priced: summary.priced,
        favorite: summary.favorite?.drinkName ?? '—', missing: summary.cups - summary.priced,
        split: person === 'all' ? members.map((member) => ({ ...member, price: totalMoney(personTotals[member.id]) })) : []
      },
      ...dayData
    }, () => {
      if (this.result !== result || this.data.panel !== 'journal') return;
      this.watchJournalPictures(dayData.history);
      void this.loadTileMedia(cells);
    });
  },

  journalDay(day) {
    const { members } = this.data;
    const { today, cells } = this.result;
    const lookup = (id) => members.find((member) => member.id === id)?.name ?? '';
    const format = (record) => ({
      ...record, artwork: stockArtwork(record), amountLabel: recordPrice(record),
      drinker: lookup(record.drinkerId),
      recorder: record.recorderId === record.drinkerId ? '' : recorderText(lookup(record.recorderId)),
      ratingLabel: record.rating ? '♥'.repeat(record.rating) : '',
      details: [record.brand, specText(record.cup), record.volume != null ? record.volume + ' ml' : '', specText(record.sweetness),
        specText(record.temperature), record.toppings?.split('、').map((part) => specText(part)).join(' · ')]
        .filter(Boolean).join(' · ')
    });
    const history = cells.filter((cell) => cell.date && (cell.date === day || cell.items.length)).slice().reverse()
      .map((cell) => ({ date: cell.date, title: (cell.date === today ? t('今天 · ') : '') + dayTitle(cell.date), records: cell.items.map(format) }));
    return { dayLabel: (day === today ? t('今天 · ') : '') + dayTitle(day),
      entries: history.find(({ date }) => date === day)?.records ?? [], history };
  },

  renderDay() {
    const data = this.journalDay(this.data.day);
    this.setData(data, () => this.watchJournalPictures(data.history));
  },

  selectDay(event) {
    const { date } = event.currentTarget.dataset;
    if (date && date.startsWith(this.data.month + '-') && (!this.data.refreshing || this.data.person === this.data.shownPerson)) {
      this.setData({ day: date });
      this.renderDay();
      if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ selector: '#date-' + date, duration: 180 });
    }
  },

  selectPerson(event) {
    const { person } = event.currentTarget.dataset;
    if (person === this.data.person) return;
    this.setData({ person });
    return this.refresh();
  },

  moveMonth(event) {
    const [year, month] = this.data.month.split('-').map(Number);
    const next = new Date(Date.UTC(year, month - 1 + Number(event.currentTarget.dataset.delta), 1)).toISOString().slice(0, 7);
    if (next < '2000-01' || next > '2100-12') return;
    this.setData({ month: next });
    return this.refresh();
  },

  goToday() {
    const today = dateToday();
    this.setData({ day: today, month: today.slice(0, 7) });
    return this.refresh();
  },

  inputBindingCode(event) {
    this.setData({ bindingCode: event.detail.value.replace(/[^0-9]/g, '').slice(0, 4) });
  },

  async retry() {
    if (this.data.loginPending) return;
    if (this.data.user) this.setData({ panel: 'journal' });
    else this.setData({ panel: 'blocked', loginPending: true, authNotice: '' });
    if (this.data.bindingRequired) {
      const code = this.data.bindingCode;
      if (code.length !== 4) {
        this.setData({ loginPending: false });
        return;
      }
      this.setData({ bindingCode: '', message: '', refreshing: true });
      try {
        await this.client.bindWechat(code);
        this.setData({ bindingRequired: false, refreshing: false });
      } catch (error) {
        this.report(error, false);
        this.setData({ loginPending: false, refreshing: false });
        return;
      }
    }
    return this.refresh();
  },

  openSearch() {
    this.searchReturnTop = this.pageTop ?? 0;
    const searchEnd = this.data.day || dateToday();
    const searchStart = new Date(+new Date(searchEnd + 'T00:00:00Z') - 89 * 86400000).toISOString().slice(0, 10);
    this.searchTicket = this.searchRecordTicket = this.reviewSearchId = null;
    this.searchScope = null;
    this.setData({ panel: 'search', searchFeedback: '', searchLoading: false, searchPerson: this.data.person,
      searchStart: searchStart < '2000-01-01' ? '2000-01-01' : searchStart, searchEnd, searchQuery: '',
      searchRows: null, searchOpening: false, message: '' }, () => this.scrollEditor());
  },
  searchField(event) { this.setData({ [event.currentTarget.dataset.field]: event.detail.value }); },
  setSearchPerson(event) {
    const { person } = event.currentTarget.dataset;
    if (person !== this.data.searchPerson) {
      this.setData({ searchPerson: person });
      return this.loadSearch();
    }
  },
  clearReviewSearch() {
    this.setData({ searchQuery: '' });
    return this.loadSearch();
  },
  scrollReview(id) {
    if (id && typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ selector: '#review-' + id, duration: 0 });
  },
  onReachBottom() {
    if (this.data.panel === 'search') return this.moreSearch();
    if (this.data.panel === 'stats-detail') return this.moreDetail();
  },
  moreSearch() {
    if (this.data.searchNext && !this.data.searchLoading) return this.loadSearch(true, true);
  },
  moreDetail() {
    if (this.data.detailNext && !this.data.detailLoading) return this.loadStatsDetail(true);
  },
  loadSearch(keep = false, append = false) {
    if (keep !== true || !this.searchScope) {
      const { searchStart, searchEnd, searchQuery, searchPerson } = this.data;
      this.searchScope = { searchStart, searchEnd, searchQuery, searchPerson };
      this.reviewSearchId = null;
      this.setData({ searchRows: null, searchNext: '' });
    }
    const { searchStart: start, searchEnd: end, searchPerson: person, searchQuery: query } = this.searchScope;
    this.setData({ searchFeedback: '' });
    return this.readHistory('search', { start, end, person, query }, append);
  },
  async readHistory(kind, scope, append) {
    const search = kind === 'search';
    const panel = search ? 'search' : 'stats-detail';
    const field = search ? 'searchRows' : 'detailRecords';
    const next = kind + 'Next', loading = kind + 'Loading';
    const ticket = this[kind + 'Ticket'] = Symbol(kind);
    const current = () => this[kind + 'Ticket'] === ticket && this.data.panel === panel;
    const { start, end, person, query, missing } = scope;
    const url = '/history?start=' + start + '&end=' + end + '&person=' + person + '&page=1' +
      (query ? '&q=' + encodeURIComponent(query) : '') + (missing ? '&missing=' + encodeURIComponent(missing) : '');
    const target = append ? 0 : this.data[field]?.length ?? 0;
    let cursor = append ? this.data[next] : '';
    let offset = append ? this.data[field].length : 0;
    this.setData({ [loading]: true, message: '' });
    try {
      do {
        const data = await this.client.request(url + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
        if (!current()) return;
        const records = missing ? data.records.filter((record) => record[missing] == null) : data.records;
        if (!search) void this.loadDrinkPictures(records);
        const rows = records.map((record) => {
          const drinker = this.data.namesById[record.drinkerId];
          const recorder = record.drinkerId === record.recorderId ? '' : recorderText(this.data.namesById[record.recorderId]);
          return search ? { id: record.id, date: record.date, drinkName: record.drinkName, drinkerId: record.drinkerId,
            brand: record.brand, category: record.category, drinker, recorder, artwork: stockArtwork(record),
            searchMeta: [record.date, record.brand, record.time, recordPrice(record)].filter(Boolean).join(' · ') } :
            { ...record, drinker, art: stockArtwork(record), price: recordPrice(record), author: recorder };
        });
        const delta = offset ? Object.fromEntries(rows.map((row, n) => [field + '[' + (offset + n) + ']', row])) : { [field]: rows };
        offset += rows.length;
        cursor = data.next || '';
        this.setData({ ...delta, [next]: cursor }, () => {
          if (current() && search && !append && (!cursor || offset >= target) &&
            this.data.searchRows.some((row) => row.id === this.reviewSearchId)) this.scrollReview(this.reviewSearchId);
        });
      } while (cursor && offset < target);
    } catch (error) {
      if (current()) this.report(error, false);
    } finally {
      if (this[kind + 'Ticket'] === ticket) this.setData({ [loading]: false });
    }
  },
  async openSearchRecord(event) {
    const { id } = event.currentTarget.dataset;
    if (!id || this.data.searchOpening) return;
    const ticket = this.searchTicket;
    const selection = this.searchRecordTicket = Symbol('search-record');
    const user = this.data.user?.id;
    this.setData({ searchOpening: true, message: '' });
    try {
      const { record } = await this.client.request('/records/' + id);
      if (this.data.panel === 'search' && this.searchTicket === ticket && this.searchRecordTicket === selection && this.data.user?.id === user) {
        this.reviewSearchId = id;
        await this.openForm(record, record.date, 'search');
      }
    } catch (error) {
      if (this.data.panel === 'search' && this.searchTicket === ticket) this.report(error, false);
    } finally {
      if (this.searchRecordTicket === selection) this.setData({ searchOpening: false });
    }
  },
  async jumpSearchDate(event) {
    const { date } = event.currentTarget.dataset;
    const person = this.searchScope?.searchPerson ?? this.data.searchPerson;
    this.setData({ panel: 'journal', day: date, month: date.slice(0, 7), person, searchRows: null });
    await this.refresh();
    if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ selector: '#date-' + date, duration: 180 });
  },

  toggleCalendarTools() { this.setData({ calendarToolsOpen: !this.data.calendarToolsOpen }); },

  async openStats() {
    this.statsEntry = null;
    this.statsParentTop = this.pageTop;
    this.setData({ panel: 'stats', stats: null, statsPerson: this.data.person, statsBack: 'journal',
      statsAnchor: this.data.day, statsMode: 'drinks', statsMetric: 'sugar', statsTrendMode: 'cups', statsSpendCurrency: '', showTypeChart: false, message: '' });
    this.scrollEditor();
    return this.setStatsPeriod({ currentTarget: { dataset: { period: 'week' } } });
  },
  openEntryStats() {
    const edit = this.edit;
    const record = edit?.record;
    if (!record || this.data.busy || this.data.conflict || edit.backPanel === 'stats-detail') return;
    const { showIdentity, showRecipe, showRecordMore } = this.data;
    this.statsEntry = { edit, stored: this.draftSnapshot(), sections: { showIdentity, showRecipe, showRecordMore } };
    this.statsParentTop = this.pageTop;
    this.setData({ panel: 'stats', stats: null, statsPerson: record.drinkerId, statsBack: 'edit', statsAnchor: record.date,
      statsPeriod: 'custom', statsStart: record.date, statsEnd: record.date, statsMode: 'drinks', statsMetric: 'sugar', statsTrendMode: 'cups', statsSpendCurrency: '', showTypeChart: false, message: '' });
    this.scrollEditor();
    return this.loadStats();
  },
  restoreStatsEntry(showNutrition = false) {
    const source = this.statsEntry;
    this.statsEntry = null;
    if (!source) return;
    const { edit, stored, sections } = source;
    const pending = this.openForm(edit.record, stored.values.date, edit.backPanel, edit.returnDay, edit.person, stored);
    this.setData({ ...sections, showRecordMore: showNutrition || sections.showRecordMore }, () => {
      if (showNutrition) wx.pageScrollTo?.({ selector: '#entry-nutrition-fields', offsetTop: -52, duration: 0 });
      else this.scrollEditor(this.statsParentTop ?? 0);
    });
    return pending;
  },
  setStatsPerson(event) {
    const statsPerson = event.currentTarget.dataset.person;
    if (statsPerson !== this.data.statsPerson) {
      this.setData({ statsPerson });
      return this.loadStats();
    }
  },
  setStatsPeriod(event) {
    const period = event.currentTarget.dataset.period;
    this.setData({ statsPeriod: period });
    if (period !== 'custom') return this.moveStatsRange(this.data.statsAnchor, 0);
  },
  shiftStats(event) {
    return this.moveStatsRange(this.data.statsStart, Number(event.currentTarget.dataset.shift));
  },
  moveStatsRange(anchor, shift) {
    const [statsStart, statsEnd] = periodRange(anchor, this.data.statsPeriod, this.data.preferences?.weekStart ?? 1, shift);
    this.setData({ statsStart, statsEnd });
    return this.loadStats();
  },
  setStatsMode(event) {
    this.setData({ statsMode: event.currentTarget.dataset.mode });
  },
  setStatsMetric(event) {
    const statsMetric = event.currentTarget.dataset.metric;
    if (this.data.stats) this.setData({ statsMetric, periodNutrition: statsNutrition(this.statsReport, statsMetric) });
  },
  setStatsTrend(event) {
    this.setData({ statsTrendMode: event.currentTarget.dataset.mode });
    this.renderScopedTrend();
  },
  toggleTypeChart() { this.setData({ showTypeChart: !this.data.showTypeChart }); },
  setStatsCurrency(event) {
    const currency = this.data.spend?.currencies[Number(event.detail.value)];
    if (!currency || !this.data.stats) return;
    this.setData({ statsSpendCurrency: currency, spend: spendTrend(this.statsReport, currency) });
    this.renderScopedTrend();
  },
  statsDate(event) { this.setData({ [event.currentTarget.dataset.field]: event.detail.value }); },
  async loadStats(keep = false) {
    const { statsStart, statsEnd, statsPerson: person } = this.data;
    const ticket = Symbol('stats');
    this.statsTicket = ticket;
    this.setData({ ...(keep === true ? {} : { stats: null }), statsLoading: true, message: '' });
    try {
      const url = '/stats?start=' + statsStart + '&end=' + statsEnd + '&person=';
      const { scopes: combined, ...report } = await this.client.request(url + person + (person === 'all' ? '&include=members' : ''));
      if (this.statsTicket !== ticket || !['stats', 'stats-detail'].includes(this.data.panel)) return;
      const scopes = person !== 'all' ? { [person]: report } : combined ?? Object.fromEntries(
        await Promise.all(this.data.members.map(async ({ id }) => [id, await this.client.request(url + id)])));
      if (this.statsTicket !== ticket || !['stats', 'stats-detail'].includes(this.data.panel)) return;
      const stats = this.statsReport = statsDisplay(report);
      this.statsScopes = scopes;
      const names = Object.fromEntries(this.data.members.map(({ id, name }) => [id, name]));
      this.setData({
        stats: { ...stats, trend: [],
          ranking: stats.ranking.map((row) => ({ ...row, art: stockArtwork(row) })),
          personLabel: person === 'all' ? t('两个人') : names[person] },
        statOwners: Object.entries(scopes).map(([id, row]) => ({ id, name: names[id], cups: drinkCount(row.cups),
          amount: row.priced ? totalMoney(row) : '—' })),
        periodNutrition: statsNutrition(stats, this.data.statsMetric), spend: spendTrend(stats, this.data.statsSpendCurrency)
      });
      this.renderScopedTrend();
    } catch (error) {
      if (this.statsTicket === ticket && this.data.panel === 'stats') this.report(error, false);
    } finally {
      if (this.statsTicket === ticket) this.setData({ statsLoading: false });
    }
  },

  renderScopedTrend() {
    if (!this.data.stats) return;
    const currency = this.data.statsTrendMode === 'amount' ? this.data.spend.currency : undefined;
    const rows = this.statsReport.cups ? scopedTrend(this.statsReport, this.statsScopes, currency) : [];
    const selected = rows.find((row) => row.key === this.data.statCursor?.key) ?? rows.slice().reverse().find((row) => row.amount) ?? rows.at(-1);
    this.setData({ statBars: rows, statCursor: selected ?? null });
  },
  selectStatBar(event) {
    const row = this.data.statBars.find(({ key }) => key === event.currentTarget.dataset.key);
    if (row) this.setData({ statCursor: row });
  },
  openStatsDetail(event) {
    const key = event.currentTarget.dataset.key;
    const range = key === 'period' ? this.data.stats : this.data.statBars.find((row) => row.key === key);
    if (!range) return;
    this.statsReturnTop = this.pageTop;
    const { start, end } = range;
    const { missing } = event.currentTarget.dataset;
    this.detailScope = { start, end, person: this.data.statsPerson, missing };
    this.setData({ panel: 'stats-detail', detailRecords: null, detailNext: '', detailMissing: Boolean(missing),
      detailLabel: this.data.stats.personLabel + ' · ' + (start === end ? start : start + ' ～ ' + end) +
        (missing ? ' · ' + t('营养待补') : '') }, () => this.scrollEditor());
    return this.loadStatsDetail();
  },
  loadStatsDetail(append = false) {
    if (this.detailScope) return this.readHistory('detail', this.detailScope, append === true);
  },
  async openStatsRecord(event) {
    const record = this.data.detailRecords?.find((item) => item.id === event.currentTarget.dataset.id);
    if (!this.detailScope?.missing || !record || this.data.busy) return;
    if (record.id === this.statsEntry?.edit.record.id) return this.restoreStatsEntry(true);
    this.detailEditTop = this.pageTop;
    await this.openForm(record, record.date, 'stats-detail');
    if (this.data.panel === 'edit') this.setData({ showRecordMore: true }, () => {
      wx.pageScrollTo?.({ selector: '#entry-nutrition-fields', offsetTop: -52, duration: 0 });
    });
  },

  async openLibrary() {
    this.libraryPageTop = this.pageTop;
    this.libraryTop = this.libraryBrandTop = this.libraryResultsTop = 0;
    this.libraryLimit = libraryBatch;
    this.libraryBrandLimit = brandBatch;
    this.setData({ panel: 'library', message: '', libraryState: 'loading', library: null, librarySearch: '', librarySearchOpen: false, librarySearchFocus: false, libraryBrand: '',
      libraryPerson: this.data.user.id, libraryOwn: true, libraryBrandOffset: 0, libraryResultOffset: 0,
      editingBrand: null, template: null }, () => this.scrollEditor());
    return this.loadLibrary();
  },
  selectLibraryPerson(event) {
    const libraryPerson = event.currentTarget.dataset.person;
    if (this.data.busy || this.data.editingBrand || this.data.template || libraryPerson === this.data.libraryPerson) return;
    this.libraryBrandTop = this.libraryResultsTop = 0;
    this.libraryLimit = libraryBatch;
    this.libraryBrandLimit = brandBatch;
    this.setData({ libraryPerson, libraryOwn: libraryPerson === this.data.user.id,
      library: null, libraryState: 'loading', libraryBrandOffset: 0, libraryResultOffset: 0, editingBrand: null, template: null });
    return this.loadLibrary();
  },
  retryLibrary() {
    if (this.data.libraryState === 'retrying' || this.data.panel !== 'library') return;
    return this.loadLibrary(true, Math.min((this.libraryAttempt ?? 0) + 1, 2));
  },
  async loadLibrary(force = false, attempt = 0) {
    clearTimeout(this.libraryRetryTimer);
    this.libraryAttempt = attempt;
    const ticket = this.libraryTicket = Symbol('library');
    const person = this.data.libraryPerson;
    const current = () => this.libraryTicket === ticket && this.data.panel === 'library' && this.data.libraryPerson === person;
    this.setData({ message: '', libraryState: attempt ? 'retrying' : 'loading' });
    try {
      const library = await this.readMemberCatalog(person, force);
      if (!current()) return;
      const entries = catalogEntries(library);
      const brands = new Map([...library.brands, ...library.personalBrands].map((item) => [item.name, item]));
      const names = new Set([...entries.map(({ brand }) => brand), ...library.personalBrands.filter(({ id }) => id).map(({ name }) => name)]);
      this.libraryIndex = { catalog: library, entries, brands, names };
      this.setData({ library: true, libraryState: 'ready', libraryBanner: this.bannerBrands(brands, library.shelf) });
      this.filterLibrary();
    } catch (error) {
      if (!current() || error.stale) return;
      this.report(error, false);
      if (!current() || this.data.library) return;
      this.setData({ libraryState: 'error' });
      let seconds = [5, 8, 0][attempt];
      const tick = () => {
        if (!current()) return;
        this.setData({ libraryRetry: seconds });
        if (seconds) this.libraryRetryTimer = setTimeout(() => {
          if (!current()) return;
          if (--seconds) tick();
          else this.retryLibrary();
        }, 1000);
      };
      tick();
    }
  },
  stashLibraryBrand(event) { this.libraryBrandTop = event.detail.scrollTop; },
  stashLibraryResults(event) { this.libraryResultsTop = event.detail.scrollTop; },
  openLibraryDetail(event) {
    const item = this.data.libraryRows[Number(event.currentTarget.dataset.index)];
    if (!item) return;
    this.libraryTop = this.pageTop;
    if (this.data.librarySearchFocus) wx.hideKeyboard?.();
    this.setData({ panel: 'library-detail', libraryDetail: item, librarySearchFocus: false,
      libraryBrandOffset: this.libraryBrandTop ?? 0, message: '' }, () => this.scrollEditor());
  },
  restoreLibrary(top) {
    this.setData({ libraryBrandOffset: this.libraryBrandTop ?? 0, libraryResultOffset: this.libraryResultsTop ?? 0 },
      () => wx.pageScrollTo?.({ scrollTop: top ?? 0, duration: 0 }));
  },
  searchLibrary(event) {
    this.libraryLimit = libraryBatch;
    this.libraryBrandLimit = brandBatch;
    this.libraryResultsTop = 0;
    const librarySearch = event.detail.value;
    if (!this.data.librarySearch.trim()) this.librarySearchBrand = this.data.libraryBrand;
    this.setData({ librarySearch, libraryBrand: librarySearch.trim() ? null : this.librarySearchBrand, libraryResultOffset: 0 });
    this.filterLibrary();
  },
  clearLibrarySearch() { this.searchLibrary({ detail: { value: '' } }); },
  toggleAccountThemes() { this.setData({ accountThemes: !this.data.accountThemes }); },
  showMoreLibrary() {
    this.libraryLimit = (this.libraryLimit ?? libraryBatch) + libraryBatch;
    this.filterLibrary();
  },
  showMoreLibraryBrands() {
    if (!this.data.libraryHasMoreBrands) return;
    this.libraryBrandLimit += brandBatch;
    this.filterLibrary();
  },
  filterLibrary() {
    const index = this.libraryIndex;
    if (!this.data.library || !index) return;
    const query = catalogNeedle(this.data.librarySearch);
    const rows = query ? index.entries.filter((item) => catalogNeedle(item.brand + ' ' + item.drinkName).includes(query) ||
      index.brands.get(item.brand)?.aliases?.some((alias) => catalogNeedle(alias).includes(query))) : index.entries;
    const shelf = index.catalog.shelf ?? {};
    const names = this.orderedBrands(query ? new Set([...rows.map(({ brand }) => brand), ...[...index.brands.values()]
      .filter(({ name, aliases }) => [name, ...(aliases ?? [])].some((value) => catalogNeedle(value).includes(query)))
      .map(({ name }) => name)]) : [...index.names].filter((name) => !shelf.hidden?.includes(name)), shelf.order);
    const selected = this.data.libraryBrand;
    if (selected !== null && !names.includes(selected) && index.brands.has(selected) && !shelf.hidden?.includes(selected) && !query) names.push(selected);
    const active = selected === null || names.includes(selected) ? selected : names[0] ?? null;
    const result = active === null ? (query ? rows : rows.filter(({ brand }) => !shelf.hidden?.includes(brand))) :
      rows.filter((row) => row.brand === active);
    const visible = result.slice(0, this.libraryLimit ?? libraryBatch);
    const limit = this.libraryBrandLimit ?? brandBatch;
    this.setData({
      libraryBrand: active, libraryHasMoreBrands: names.length > limit,
      libraryBrands: names.slice(0, limit).map((name) => ({ name, mark: index.brands.get(name)?.mark, selected: name === active })),
      libraryTotal: result.length, libraryRows: visible.map((row) => ({
        ...row, art: stockArtwork(row), mark: index.brands.get(row.brand)?.mark, key: libraryKey(row)
      }))
    });
    void this.loadDrinkPictures(visible);
  },
  recordUnlisted(event) {
    const { brand } = event.currentTarget.dataset;
    if (this.data.busy || this.data.directoryMenu?.name !== brand || this.data.directoryBack !== 'library') return;
    const pending = this.openForm(null, dateToday(), 'directory', '', this.data.libraryPerson, undefined, 'quick');
    this.enterManual(brand, 'brand');
    return pending;
  },
  recordLibraryItem(event) {
    const from = this.data.panel;
    const item = from === 'library-detail' ? this.data.libraryDetail : this.data.libraryRows[Number(event.currentTarget.dataset.index)];
    if (!item) return;
    if (from === 'library') this.libraryTop = this.pageTop;
    else this.libraryDetailTop = this.pageTop;
    const pending = this.openForm(null, dateToday(), from, '', this.data.libraryPerson, undefined, 'quick');
    if (!this.edit) return pending;
    this.selectTemplate(item);
    this.setData({ picking: '', entryBack: 'brand', appliedChoice: true });
    this.syncRecordPreview();
    this.rememberDraft();
    return pending;
  },
  editLibraryBrand(event) {
    if (!this.data.libraryOwn) return;
    const { brand: name } = event.currentTarget.dataset;
    this.brandFromManager = this.data.panel === 'brand-management';
    if (this.brandFromManager) this.managerTop = this.pageTop;
    else this.libraryTop = this.pageTop;
    const brand = this.libraryIndex?.catalog.personalBrands.find((item) => item.id && item.name === name);
    this.setData({ panel: 'library', editingBrand: brand ?? { name: '' }, template: null, message: '' },
      () => this.scrollEditor());
  },
  brandName(event) { this.setData({ editingBrand: { ...this.data.editingBrand, name: event.detail.value } }); },
  cancelBrand() {
    if (this.brandFromManager) {
      this.brandFromManager = false;
      this.setData({ panel: 'brand-management', editingBrand: null, message: '' }, () => this.scrollEditor(this.managerTop));
      this.paintBrandManagement();
    } else this.setData({ editingBrand: null, message: '' }, () => this.restoreLibrary(this.libraryTop));
  },
  async saveLibraryBrand() {
    const value = this.data.editingBrand;
    if (!value || this.data.busy) return;
    this.setData({ busy: true });
    try {
      const id = value.id;
      const { brand } = await this.client.request('/brands' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', { name: value.name });
      const original = this.libraryIndex.catalog.personalBrands.find((item) => item.id === id);
      if (this.brandFromManager) {
        if (original) {
          const substitute = (name) => name === original.name ? brand.name : name;
          this.brandManager.order = this.brandManager.order.map(substitute);
          this.brandManager.hidden = this.brandManager.hidden.map(substitute);
        } else this.brandManager.order.push(brand.name);
      } else this.setData({ librarySearch: '', libraryBrand: brand.name });
      await this.loadLibrary(true);
      this.cancelBrand();
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },
  deleteLibraryBrand() {
    const id = this.data.editingBrand?.id;
    if (!id || this.data.busy) return;
    wx.showModal({ title: t('删除这个空品牌？'), success: async ({ confirm }) => {
      if (!confirm) return;
      try {
        await this.client.request('/brands/' + id, 'DELETE');
        const name = this.libraryIndex.catalog.personalBrands.find((item) => item.id === id)?.name;
        if (this.brandFromManager) {
          this.brandManager.order = this.brandManager.order.filter((item) => item !== name);
          this.brandManager.hidden = this.brandManager.hidden.filter((item) => item !== name);
        }
        if (this.data.libraryBrand === name) this.setData({ libraryBrand: '' });
        await this.loadLibrary(true);
        this.cancelBrand();
      } catch (error) { this.report(error, false); }
    } });
  },
  filterLibraryBrand(event) {
    this.libraryLimit = libraryBatch;
    this.libraryResultsTop = 0;
    this.setData({ libraryBrand: event.currentTarget.dataset.all ? null : event.currentTarget.dataset.brand, libraryResultOffset: 0 });
    this.filterLibrary();
  },
  editTemplate(event, top = this.pageTop) {
    if (!this.data.libraryOwn) return;
    this.libraryTop = top;
    const id = event.currentTarget.dataset.id;
    const template = this.libraryIndex?.catalog.templates.find((item) => item.id === id) ??
      { brand: this.data.libraryBrand ?? '', drinkName: '', category: '', icon: '', favorite: '', variants: standardVariants };

    this.templatePictureTicket = Symbol('picture');
    this.templatePictureSource = this.templatePictureCanvas = null;
    this.templatePictureRemoved = false;
    this.setData({ template, templatePictureEditing: false, templatePictureLoading: false, message: '', editingBrand: null });
  },
  templateField(event) {
    const { field, index } = event.currentTarget.dataset;
    const template = this.data.template;
    if (index === undefined) this.setData({ template: { ...template, [field]: event.detail.value } });
    else this.setData({ template: { ...template, variants: template.variants.map((item, i) =>
      i === Number(index) ? { ...item, [field]: event.detail.value } : item) } });
  },
  variantAction(event) {
    const template = this.data.template;
    const { index } = event.currentTarget.dataset;
    const variants = index === undefined ? [...template.variants, { cup: '', volume: '', sugar: '', energy: '', caffeine: '' }] :
      template.variants.filter((item, i) => i !== Number(index));
    if (variants.length <= 12) this.setData({ template: { ...template, variants } });
  },
  rateTemplate(event) { this.setData({ template: { ...this.data.template, favorite: event.currentTarget.dataset.score } }); },
  resetVariants() { this.setData({ template: { ...this.data.template, variants: standardVariants } }); },
  cancelTemplate() {
    this.templatePictureTicket = Symbol('picture');
    this.templatePictureSource = this.templatePictureCanvas = null;
    this.setData({ template: null, templatePictureEditing: false, templatePictureLoading: false, message: '' },
      () => this.restoreLibrary(this.libraryTop));
  },
  async saveTemplate() {
    const template = this.data.template;
    if (!template || this.data.busy || this.data.templatePictureLoading) return;
    this.setData({ busy: true });
    try {
      const body = { ...template, ...await this.templatePictureBody() };
      await this.client.request('/templates' + (template.id ? '/' + template.id : ''), template.id ? 'PUT' : 'POST', body);
      this.cancelTemplate();
      await this.loadLibrary(true);
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },
  deleteTemplate() {
    const id = this.data.template?.id;
    if (!id || this.data.busy) return;
    wx.showModal({ title: t('删除模板'), content: t('已有饮用记录仍会保留。'), success: async ({ confirm }) => {
      if (!confirm) return;
      try {
        await this.client.request('/templates/' + id, 'DELETE');
        this.cancelTemplate();
        await this.loadLibrary(true);
      } catch (error) { this.report(error, false); }
    } });
  },

  async openPhoto(event) {
    const id = event.currentTarget.dataset.id;
    const photoBack = this.data.panel === 'album' ? 'album' : 'journal';
    const photoRecord = photoBack === 'album' ? this.leaveAlbum(id) : findHistoryRecord(this, id);
    if (!photoRecord) return;
    const ticket = Symbol('photo');
    this.photoPreviewTicket = ticket;
    this.photoUpload = null;
    const thumb = this.data.albumThumbs?.[photoRecord.thumbKey];
    this.setData({ panel: 'photo', photoRecord, photoBack, photoPreview: thumb || '', photoStatus: '', retryPhoto: false, message: '' }, () => this.scrollEditor());
    if (!photoRecord.hasPhoto || thumb) return;
    try {
      const photoPreview = await this.client.download(photoPath(photoRecord.id) + '?image=1');
      if (this.data.panel === 'photo' && this.photoPreviewTicket === ticket && !this.photoUpload) {
        this.setData({ photoPreview });
      }
    } catch (error) {
      if (this.data.panel === 'photo' && this.photoPreviewTicket === ticket && !this.photoUpload) this.report(error, false);
    }
  },
  previewReviewPhoto() {
    const path = this.data.photoPreview;
    if (path && typeof wx.previewImage === 'function') wx.previewImage({ current: path, urls: [path] });
  },
  openPhotoPoster() {
    const poster = this.data.photoRecord;
    if (!poster || this.data.busy) return;
    this.photoTop = this.pageTop;
    this.setData({ panel: 'poster', poster, posterBack: 'photo', annual: null, posterStyle: 'paper',
      posterBorder: 'line', posterTexture: 'plain', posterLayout: 'classic', message: '' }, () => this.paintPoster());
    this.scrollEditor();
  },
  async readSelectedPhoto({ width = 960, quality = 70, maximum = 960_000 } = {}) {
    const result = await wxCall('chooseMedia', { count: 1, mediaType: ['image'], sizeType: ['compressed'] });
    const file = result.tempFiles[0].tempFilePath;
    const compressed = await wxCall('compressImage', { src: file, quality, compressedWidth: width });
    const preview = compressed.tempFilePath;
    const data = await new Promise((resolve, reject) => wx.getFileSystemManager().readFile({
      filePath: preview, encoding: 'base64', success: (result) => resolve(result.data), fail: reject
    }));
    if (data.length > maximum) throw { status: 422, message: t('照片压缩后仍过大，请选择另一张。') };
    return { data, preview, mime: data.startsWith('iVBORw0KGgo') ? 'image/png' : 'image/jpeg' };
  },

  async chooseEntryPhoto() {
    const edit = this.edit;
    if (!edit || this.data.busy) return;
    this.setData({ busy: true, editorMessage: '' });
    try {
      edit.photo = await this.readSelectedPhoto();
      this.setData({ entryPhoto: edit.photo.preview, photoPending: true });
      this.rememberDraft();
    } catch (error) {
      if (!String(error.errMsg ?? '').includes('cancel')) this.setData({
        editorMessage: error.status === undefined ? t('无法读入照片，请选择 JPEG 或 PNG。') : error.message
      });
    } finally { this.setData({ busy: false }); }
  },
  removeEntryPhoto() {
    if (!this.edit || this.data.busy) return;
    this.edit.photo = undefined;
    this.setData({ entryPhoto: '', photoPending: false });
    this.rememberDraft();
  },
  openEntryPoster() {
    const record = this.edit?.record;
    if (!record || this.data.busy) return;
    this.setData({ panel: 'poster', poster: record, posterBack: 'edit', annual: null, posterStyle: 'paper', posterBorder: 'line', posterTexture: 'plain', posterLayout: 'classic', message: '' },
      () => this.paintPoster());
  },

  async choosePhoto() {
    const { photoRecord } = this.data;
    if (!photoRecord || this.data.busy) return;
    this.setData({ busy: true, message: '', photoStatus: t('正在处理照片…') });
    try {
      this.photoUpload = await this.readSelectedPhoto();
      this.setData({ photoPreview: this.photoUpload.preview });
      await this.uploadPickedPhoto(photoRecord);
    } catch (error) {
      if (!String(error.errMsg ?? '').includes('cancel')) {
        this.report(error.status !== undefined ? error :
          { message: t('无法读入照片。请选择清晰的小尺寸 JPEG 或 PNG。') }, false);
      }
      this.setData({ photoStatus: this.data.retryPhoto ? t('已保留这张照片。') : '' });
    } finally { this.setData({ busy: false }); }
  },

  async retryPhotoUpload() {
    if (!this.data.retryPhoto || !this.photoUpload || this.data.busy || !this.data.photoRecord) return;
    this.setData({ busy: true });
    try { await this.uploadPickedPhoto(this.data.photoRecord); }
    finally { this.setData({ busy: false }); }
  },

  async uploadPickedPhoto(photoRecord) {
    const { data, mime } = this.photoUpload;
    this.setData({ retryPhoto: false, photoStatus: t('正在上传照片…'), message: '' });
    try {
      await this.client.request(photoPath(photoRecord.id), 'PUT', { version: photoRecord.version, mime, data });
    } catch (error) {
      const conflict = error.status === 409;
      this.setData({ retryPhoto: !conflict, photoStatus: conflict ?
        t('这杯有更新。返回月历刷新后再修改。') : t('已保留这张照片。') });
      this.report(error, false);
      return;
    }
    await this.finishPhotoReview('已保存照片');
  },
  removePhoto() {
    const { photoRecord } = this.data;
    if (!photoRecord || this.data.busy) return;
    wx.showModal({ title: t('移除照片？'), success: async ({ confirm }) => {
      if (!confirm || this.data.busy || this.data.panel !== 'photo' || this.data.photoRecord?.id !== photoRecord.id) return;
      this.setData({ busy: true, message: '', photoStatus: t('正在移除照片…') });
      try {
        await this.client.request(photoPath(photoRecord.id), 'DELETE', { version: photoRecord.version });
        await this.finishPhotoReview('已移除照片');
      } catch (error) {
        this.setData({ photoStatus: '' });
        this.report(error, false);
      } finally { this.setData({ busy: false }); }
    } });
  },
  async finishPhotoReview(message) {
    const { photoBack, photoRecord } = this.data;
    this.photoUpload = null;
    this.setData({ panel: photoBack || 'journal', photoRecord: null, stickerRecord: null, photoPreview: '', retryPhoto: false, photoStatus: '' }, () => {
      if (photoBack === 'album') this.restoreAlbum();
    });
    await Promise.all([this.refresh(), photoBack === 'album' && this.loadAlbum(true)]);
    if (this.data.panel === 'journal' && photoRecord) {
      wx.pageScrollTo?.({ selector: '#date-' + photoRecord.date, duration: 0 });
    }
    wx.showToast({ title: t(message), icon: 'success' });
  },
  openAlbum() {
    this.albumObserver?.disconnect();
    this.albumPageTop = this.pageTop;
    const albumBack = this.data.panel === 'account' ? 'account' : 'journal';
    this.albumTop = 0;
    this.albumModel = { month: this.data.month, user: this.data.user.id, thumbs: new Set(), records: null };
    this.setData({ panel: 'album', albumBack, album: [], albumThumbs: {}, albumPerson: this.data.person, albumMonth: this.data.month, albumMonthTitle: this.data.monthLabel, albumCount: '',
      message: '' }, () => this.scrollEditor());
    return this.loadAlbum();
  },
  changeAlbumMonth(event) {
    const month = event.detail.value;
    const { albumModel: model } = this;
    if (!model || month === model.month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return;
    this.albumObserver?.disconnect();
    this.albumTop = 0;
    this.albumModel = { month, user: model.user, thumbs: new Set(), records: null };
    this.setData({ albumMonth: month, albumMonthTitle: calendarDate(month, this.data.locale, 'month'), album: [], albumThumbs: {}, albumCount: '' });
    return this.loadAlbum();
  },
  async findAlbumDrink() {
    const month = this.albumModel?.month ?? this.data.month;
    const { albumPerson: person } = this.data;
    const day = this.data.day.startsWith(month + '-') ? this.data.day : month + '-01';
    this.albumObserver?.disconnect();
    this.albumModel = null;
    this.setData({ panel: 'journal', month, day, person, message: '' });
    await this.refresh();
    if (this.data.panel === 'journal') wx.pageScrollTo?.({ selector: '.entries', duration: 0 });
  },
  async loadAlbum(keep = false) {
    const model = this.albumModel;
    if (!model) return;
    const ticket = model.ticket = Symbol('album');
    const current = () => this.albumModel === model && model.ticket === ticket && this.data.panel === 'album' && this.data.user?.id === model.user;
    this.setData({ albumLoading: true, message: '' });
    try {
      const report = await this.client.request(monthQuery(model.month, 'all'));
      if (!current()) return;
      model.records = albumPhotos(report);
      this.renderAlbum(keep ? this.albumTop : 0);
    } catch (error) {
      if (current()) this.report(error, false);
    } finally {
      if (current()) this.setData({ albumLoading: false });
    }
  },
  setAlbumPerson(event) {
    const albumPerson = event.currentTarget.dataset.person;
    if (albumPerson === this.data.albumPerson) return;
    this.setData({ albumPerson });
    this.albumTop = 0;
    if (this.albumModel?.records) this.renderAlbum(0);
  },
  renderAlbum(top) {
    const person = this.data.albumPerson;
    const album = this.albumModel.records.filter((record) => person === 'all' || record.drinkerId === person)
      .map((record) => ({ ...record, thumbKey: record.id + ':' + record.version, art: stockArtwork(record), day: dayTitle(record.date) }));
    this.setData({ album, albumCount: photoCount(album.length) }, () => {
      this.watchAlbumThumbs();
      wx.pageScrollTo?.({ scrollTop: top, duration: 0 });
    });
  },
  restoreAlbum() {
    this.watchAlbumThumbs();
    wx.pageScrollTo?.({ scrollTop: this.albumTop ?? 0, duration: 0 });
  },
  watchAlbumThumbs() {
    this.albumObserver?.disconnect();
    const model = this.albumModel;
    if (!model || typeof wx.downloadFile !== 'function') return;
    const records = this.data.album;
    if (!records.length) return;
    const load = async (record) => {
      if (!record || model !== this.albumModel || this.data.user?.id !== model.user || model.thumbs.has(record.thumbKey)) return;
      model.thumbs.add(record.thumbKey);
      try {
        const path = await this.client.download(photoPath(record.id) + '?image=1&version=' + record.version);
        if (model === this.albumModel && this.data.user?.id === model.user) {
          this.setData({ albumThumbs: { ...this.data.albumThumbs, [record.thumbKey]: path } });
        }
      } catch { /* The drink artwork stays visible and the full photo can be reopened. */ }
    };
    const observer = this.albumObserver = wx.createIntersectionObserver?.(this, { observeAll: true });
    if (observer) observer.relativeToViewport({ bottom: 160 }).observe('.album-thumb', ({ dataset }) => {
      if (this.data.panel === 'album') void load(records.find((record) => record.id === dataset?.id));
    });
    else void (async () => {
      for (let start = 0; start < records.length && this.data.panel === 'album' && model === this.albumModel; start += 4) {
        await Promise.all(records.slice(start, start + 4).map(load));
      }
    })();
  },
  leaveAlbum(id) {
    const record = this.data.album.find((item) => item.id === id);
    if (record) {
      this.albumTop = this.pageTop;
      this.albumObserver?.disconnect();
    }
    return record;
  },
  openPoster(event) {
    const id = event.currentTarget.dataset.id;
    const posterBack = this.data.panel === 'album' ? 'album' : 'journal';
    const poster = id ? (posterBack === 'album' ? this.leaveAlbum(id) : findHistoryRecord(this, id)) : null;
    if (id ? !poster : this.data.refreshing || this.data.person !== this.data.shownPerson) return;
    this.setData({ panel: 'poster', poster, posterBack, annual: null, posterStyle: 'paper', posterBorder: 'line', posterTexture: 'plain', posterLayout: 'classic', message: '' }, () => {
      this.scrollEditor();
      this.paintPoster();
    });
  },
  paintPoster() {
    const ticket = Symbol('poster');
    this.posterTicket = ticket;
    return new Promise((resolve) => wx.createSelectorQuery().select('#poster-canvas').fields({ node: true }).exec(async (parts) => {
      const canvas = parts?.[0]?.node;
      if (!canvas) return resolve(null);
      const { annual, posterStyle, posterBorder, posterTexture } = this.data;
      canvas.width = 720;
      canvas.height = annual ? 1050 : 850;
      const draw = canvas.getContext('2d');
      posterPaper(draw, canvas.width, canvas.height, posterStyle, posterBorder, posterTexture);
      draw.font = 'bold 30px sans-serif';
      draw.fillText(t('喂喝奶茶吗 · 饮品手帐'), 52, 90);
      draw.font = 'bold 48px sans-serif';
      const record = this.data.poster;
      const member = (id) => this.data.members.find((item) => item.id === id);
      draw.fillText(record ? record.drinkName : annual ? annual.year + t(' 年度手帐') : this.data.month + t(' 饮品墙'), 52, 174, 620);
      if (record) paintOwnerStamp(draw, member(record.drinkerId), 52, 197, 44, drinkerText(member(record.drinkerId)?.name ?? ''), 550);
      draw.font = '26px sans-serif';
      const lines = record ? [
        [record.brand, record.date, record.time, specText(record.cup), record.volume != null ? record.volume + ' ml' : ''].filter(Boolean).join(' · '),
        recordPrice(record), [record.sweetness, record.temperature, ...String(record.toppings ?? '').split('、')]
          .filter(Boolean).map((item) => specText(item)).join(' · '), record.notes
      ] : [(annual?.person ?? this.data.person) === 'all' ? t('两个人') :
        this.data.members.find((member) => member.id === (annual?.person ?? this.data.person))?.name,
        (annual?.cups ?? this.data.summary.cups) + t(' 杯 · 已填实付 ') + (annual ? totalMoney(annual) : this.data.summary.price),
        (annual ? annual.cups - annual.priced : this.data.summary.missing) + t(' 杯金额未填')];
      lines.filter(Boolean).forEach((value, i) => draw.fillText(value, 52, (record ? 277 : 245) + i * (record ? 44 : 43), 620));
      if (annual) this.drawAnnual(draw, annual);
      else if (!record) {
        this.data.members.filter(({ id }) => this.data.person === 'all' || id === this.data.person)
          .forEach((item, i) => paintOwnerStamp(draw, item, 52 + i * 300, 339, 25, item.name, 280));
        const images = new Map();
        await Promise.all(this.result.cells.map(async (cell, i) => {
          const x = 48 + i % 7 * 90, y = 375 + Math.floor(i / 7) * 75;
          draw.strokeRect(x, y, 86, 71);
          if (!cell.date) return;
          draw.font = '18px sans-serif';
          const cups = cell.items.length;
          draw.fillText(cell.day + (cups > 1 ? ' · ' + cups : ''), x + 8, y + 18, 72);
          const items = cell.items.slice(0, 2);
          await Promise.all(items.map(async (item, position) => {
            const key = item.pictureId || stockArtwork(item);
            if (!images.has(key)) {
              const source = item.pictureId
                ? this.client.download('/drink-pictures/' + item.pictureId).catch(() => canvasArtwork(item))
                : canvasArtwork(item);
              images.set(key, source.then((path) => new Promise((resolveImage) => {
                const image = canvas.createImage();
                image.onload = () => resolveImage(image);
                image.onerror = () => resolveImage(null);
                image.src = path;
              })));
            }
            const image = await images.get(key);
            if (this.posterTicket !== ticket) return;
            if (image) {
              const slot = items.length === 1 ? 42 : 33;
              const scale = Math.min(slot / image.width, 43 / image.height);
              draw.drawImage(image, items.length === 1 ? x + 43 - image.width * scale / 2 : x + 5 + position * 39,
                y + 22, image.width * scale, image.height * scale);
            }
            paintOwnerStamp(draw, member(item.drinkerId), x + (items.length === 1 ? 60 : 24 + position * 39), y + 51, 17);
          }));
        }));
      }
      if (record) {
        try { await this.overlayPoster(canvas, record, ticket); }
        catch { /* The text remains available if the picture could not be loaded. */ }
      }
      resolve(this.posterTicket === ticket ? canvas : null);
    }));
  },
  async savePoster() {
    if (this.data.busy) return;
    this.setData({ busy: true, message: '' });
    try {
      const canvas = await this.paintPoster();
      if (!canvas) throw new Error();
      const { tempFilePath } = await wxCall('canvasToTempFilePath', { canvas, fileType: 'png' });
      await wxCall('saveImageToPhotosAlbum', { filePath: tempFilePath });
      wx.showToast({ title: t('已保存到相册'), icon: 'success' });
    } catch (error) {
      this.setData({ message: String(error.errMsg ?? '').includes('auth') ? t('请在微信设置中允许保存到相册。') : t('无法保存海报，请重试。') });
    } finally { this.setData({ busy: false }); }
  },

  async saveStickerDisplay(body) {
    if (this.data.stickerDisplayBusy) return;
    const user = this.data.user?.id;
    this.setData({ stickerDisplayBusy: true });
    try {
      const preferences = await this.client.request('/preferences', 'PUT', body);
      if (this.data.user?.id !== user) return;
      this.setData({ preferences, stickerPreviewSize: null });
      if (body.stickerEnabled !== undefined && this.result) this.renderMonth();
    } catch (error) {
      if (this.data.user?.id === user) {
        this.setData({ stickerPreviewSize: null });
        this.report(error, false);
      }
    } finally { this.setData({ stickerDisplayBusy: false }); }
  },
  toggleTileStickers() {
    return this.saveStickerDisplay({ stickerEnabled: this.data.preferences?.calendarArt !== 'sticker' });
  },
  previewStickerSize(event) {
    if (!this.data.stickerDisplayBusy) this.setData({ stickerPreviewSize: Number(event.detail.value) });
  },
  setStickerSize(event) { return this.saveStickerDisplay({ stickerSize: Number(event.detail.value) }); },

  async updatePreferences(event) {
    const { field, value } = event.currentTarget.dataset;
    const next = field === 'weekStart' ? Number(value) : value;
    try {
      const preferences = await this.client.request('/preferences', 'PUT', { [field]: next });
      this.setData({ preferences, message: '' });
      if (field === 'language') this.syncLanguage(preferences.language);
      if (field === 'theme') void this.syncAppearance(preferences);
      if (field === 'recordStyle' && this.data.panel === 'edit') this.setData({ showRecordMore: next === 'classic' });
    } catch (error) { this.report(error, false); }
  },
  async chooseEntryStyle(event) {
    const { value } = event.currentTarget.dataset;
    if (this.data.entryStyleSaving || value === this.data.preferences?.recordStyle) return;
    this.setData({ entryStyleSaving: true });
    try { await this.updatePreferences({ currentTarget: { dataset: { field: 'recordStyle', value } } }); }
    finally { this.setData({ entryStyleSaving: false }); }
  },

  openWater() {
    if (!this.data.user || this.data.busy) return;
    try { this.waterRequest = wx.getStorageSync(waterKey(this.data.user.id)); } catch { this.waterRequest = null; }
    const amount = this.waterRequest?.amount ?? 100;
    this.setData({ panel: 'water', waterBack: this.data.panel === 'account' ? 'account' : 'journal', waterDate: this.waterRequest?.date ?? dateToday(), waterAmount: amount,
      waterScale: this.data.waterAmounts.includes(amount) ? amount : 100, waterManualOpen: Boolean(this.waterRequest),
      waterGoalOpen: false, waterInfo: null, waterReceipt: null, waterFeedback: '', waterGoal: '', message: '' });
    this.waterPageTop = this.pageTop;
    wx.pageScrollTo?.({ scrollTop: 0, duration: 0 });
    return this.loadWater();
  },
  waterField(event) {
    if (this.data.busy) return;
    const { field, value } = event.currentTarget.dataset;
    const next = value ?? event.detail.value;
    this.setData({ [field]: next });
    if (field === 'waterAmount' && this.data.waterAmounts.includes(Number(next))) this.setData({ waterScale: Number(next) });
    if (field === 'waterDate') return this.loadWater();
  },
  toggleWaterOptions(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({ [field]: !this.data[field] });
  },
  setWaterInfo(info) {
    this.setData({ waterInfo: info, waterGoal: info.goal, waterPercent: Math.round(info.total / info.goal * 100),
    waterRemaining: Math.max(0, info.goal - info.total), waterLoading: false });
    if (this.data.waterReceipt && !info.records.some(({ id }) => id === this.data.waterReceipt.id)) {
      this.setData({ waterReceipt: null, waterFeedback: '' });
    }
  },
  async loadWater() {
    const { waterDate: date, user, waterInfo } = this.data;
    const ticket = this.waterTicket = Symbol();
    const current = () => this.waterTicket === ticket && this.data.user?.id === user.id &&
      this.data.waterDate === date && this.data.panel === 'water';
    if (waterInfo?.date !== date) this.setData({ waterInfo: null, waterGoal: '', waterReceipt: null, waterFeedback: '' });
    this.setData({ waterRetry: false, waterLoading: !this.data.waterInfo, message: '' });
    try {
      const info = await this.client.request('/water?date=' + date);
      if (current()) this.setWaterInfo(info);
    } catch (error) {
      if (!current()) return;
      this.setData({ waterRetry: true, waterLoading: false });
      this.report(error, false);
    }
  },
  async changeWater(change) {
    if (this.data.busy || this.data.panel !== 'water' || !this.data.user) return;
    const { user, waterDate: date } = this.data;
    const current = () => this.data.user?.id === user.id && this.data.panel === 'water' && this.data.waterDate === date;
    this.waterTicket = null;
    this.setData({ busy: true, waterRetry: false, message: '' });
    try { await change({ date, owner: user.id, current }); }
    catch (error) {
      if (current()) {
        this.setData({ waterLoading: false });
        this.report(error, false);
      }
    } finally { this.setData({ busy: false }); }
  },
  saveWater() { return this.writeWater(Number(this.data.waterAmount), true); },
  writeWater(amount, manual = false) {
    return this.changeWater(async ({ date, owner, current }) => {
      const recent = this.waterRequest;
      if (!recent || recent.date !== date || recent.amount !== amount || recent.owner !== owner) {
        this.waterRequest = { date, amount, requestId: requestIdentifier(), owner };
      }
      const pending = this.waterRequest;
      try { wx.setStorageSync(waterKey(owner), pending); } catch { /* The request also lives in memory. */ }
      let info;
      try { info = await this.client.request('/water', 'POST', pending); }
      catch (error) {
        if (error.status === 409) this.clearWaterRequest(owner);
        throw error;
      }
      this.clearWaterRequest(owner);
      if (!current()) return;
      this.setWaterInfo(info);
      this.setData({ waterReceipt: info.records.find(({ id }) => id === owner + ':' + pending.requestId) ?? null,
        waterFeedback: t('已记 {amount} ml').replace('{amount}', amount), ...(manual ? { waterManualOpen: false } : {}) },
      () => { if (manual) wx.pageScrollTo?.({ selector: '.water-quick', duration: 0 }); });
    });
  },
  clearWaterRequest(owner) {
    this.waterRequest = null;
    try { wx.removeStorageSync(waterKey(owner)); } catch { /* Storage may be unavailable. */ }
  },
  updateWaterGoal() {
    return this.changeWater(async ({ current }) => {
      const preferences = await this.client.request('/preferences', 'PUT', { waterGoal: Number(this.data.waterGoal) });
      if (!current()) return;
      this.setData({ preferences, waterGoalOpen: false });
      if (this.data.waterInfo) this.setWaterInfo({ ...this.data.waterInfo, goal: preferences.waterGoal });
      else await this.loadWater();
      if (this.data.waterReceipt) wx.showToast({ title: t('已更新饮水目标。'), icon: 'none' });
      else this.setData({ waterFeedback: t('已更新饮水目标。') });
    });
  },
  undoWater() {
    if (this.data.waterReceipt) return this.deleteWater(this.data.waterReceipt.id);
  },
  removeWater(event) {
    const { id } = event.currentTarget.dataset;
    const date = this.data.waterDate;
    wx.showModal({ title: t('撤掉这条喝水记录？'), success: ({ confirm }) => {
      if (confirm && this.data.waterDate === date) void this.deleteWater(id);
    } });
  },
  deleteWater(id) {
    return this.changeWater(async ({ current }) => {
      const info = this.data.waterInfo;
      const record = info?.records.find((item) => item.id === id);
      try { await this.client.request('/water/' + id, 'DELETE'); }
      catch (error) { if (error.status !== 404) throw error; }
      if (!current()) return;
      if (record) {
        this.setWaterInfo({ ...info, total: info.total - record.amount, records: info.records.filter((item) => item.id !== id) });
        const feedback = t('已撤销 {amount} ml').replace('{amount}', record.amount);
        if (this.data.waterReceipt) wx.showToast({ title: feedback, icon: 'none' });
        else this.setData({ waterFeedback: feedback });
      }
      await this.loadWater();
    });
  },

  openGuide() {
    this.accountGuide = this.data.panel === 'account';
    if (this.accountGuide) this.openAccountPanel('guide', { guideStep: 0, guideFromAccount: true });
    else this.setData({ panel: 'guide', guideStep: 0, guideFromAccount: false, message: '' },
      () => wx.pageScrollTo?.({ scrollTop: 0, duration: 0 }));
  },
  stepGuide(event) {
    const next = this.data.guideStep + Number(event.currentTarget.dataset.delta);
    if (next < 0) return;
    if (next < guideSteps.length) {
      this.setData({ guideStep: next });
      return;
    }
    if (this.accountGuide) {
      this.finishGuide();
      this.returnAccount();
    } else return this.openToday();
  },

  async switchRoot(event) {
    const { tab } = event.currentTarget.dataset;
    const { panel } = this.data;
    if (this.data.busy || panel === tab) return;
    const positions = this.rootPositions ??= {};
    positions[panel] = this.pageTop ?? 0;
    if (panel === 'stats' && this.data.statsBack === 'journal') {
      const keys = ['statsPerson', 'statsPeriod', 'statsMode', 'statsMetric', 'statsStart', 'statsEnd', 'statsAnchor',
        'statsTrendMode', 'statsSpendCurrency', 'showTypeChart', 'statCursor'];
      this.rootStats = Object.fromEntries(keys.map((key) => [key, this.data[key]]));
    }
    if (tab === 'journal') {
      this.setData({ panel: 'journal', message: '' }, () => this.scrollEditor(positions.journal ?? 0));
      return this.refresh();
    }
    if (tab === 'stats' && this.rootStats) {
      this.setData({ ...this.rootStats, panel: tab, statsBack: 'journal' });
      await this.loadStats();
      if (this.data.panel === tab) this.scrollEditor(positions.stats);
      return;
    }
    if (tab === 'library' && positions.library !== undefined && this.data.libraryPerson) {
      this.setData({ panel: tab }, () => this.restoreLibrary(positions.library));
      return this.loadLibrary();
    }
    return { stats: this.openStats, library: this.openLibrary, account: this.openAccount }[tab]?.call(this);
  },
  openAccountDisplay() {
    this.accountIndexTop = this.pageTop;
    const { theme, language, accent } = this.data.preferences;
    this.paintAccountPreview({ theme, language, accent: skinFor(accent).value });
    this.setData({ accountDisplay: true, accountFeedback: '' }, () => this.scrollEditor());
  },
  openAccount() {
    if (!this.data.user || this.data.busy) return;
    const { theme, language, accent } = this.data.preferences;
    this.accountJournalTop = this.pageTop;
    this.setData({ panel: 'account', accountDisplay: false, accountFeedback: '', message: '',
      accountPartner: this.data.members.find(({ id }) => id !== this.data.user.id) },
    () => wx.pageScrollTo?.({ scrollTop: 0, duration: 0 }));
    this.paintAccountPreview({ theme, language, accent: skinFor(accent).value });
  },
  openAccountPanel(panel, data = {}) {
    this.accountTop = this.pageTop;
    this.setData({ ...data, panel, message: '' }, () => wx.pageScrollTo?.({ scrollTop: 0, duration: 0 }));
  },
  returnAccount(feedback) {
    this.accountGuide = false;
    this.setData({ panel: 'account', message: '', ...(feedback ? { accountFeedback: feedback } : {}) },
      () => wx.pageScrollTo?.({ scrollTop: this.accountTop ?? 0, duration: 0 }));
  },

  async logout() {
    if (this.data.busy) return;
    this.setData({ busy: true });
    try {
      await this.client.logout();
      this.resetSession('signedout');
      this.setData({ authNotice: '已退出登录' });
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  finishGuide() {
    if (this.data.guideSeen || !this.data.user) return;
    try { wx.setStorageSync('mica:guide:' + this.data.user.id, 'seen'); } catch { /* This session still remembers the choice. */ }
    this.setData({ guideSeen: true });
  },
  openToday() {
    this.finishGuide();
    return this.openForm(null, dateToday());
  },
  openNavEntry() {
    const { panel, statsPerson, libraryPerson } = this.data;
    if (this.data.busy) return;
    if (panel === 'journal') {
      if (this.data.refreshing && this.result?.month !== this.data.month) {
        this.pendingEntry = true;
        return;
      }
      return this.openSelected();
    }
    if (panel === 'stats') this.statsReturnTop = this.pageTop;
    if (panel === 'library') this.libraryTop = this.pageTop;
    if (panel === 'account') this.accountEntryTop = this.pageTop;
    const person = panel === 'stats' ? statsPerson : panel === 'library' ? libraryPerson : undefined;
    return this.openForm(null, dateToday(), panel, '', person === 'all' ? undefined : person);
  },
  openSelected() {
    this.finishGuide();
    return this.openDay();
  },
  openDay(event) {
    const date = event?.currentTarget.dataset.date ?? this.data.day;
    const { person } = this.data;
    return this.openForm(null, date, 'journal', date, person === 'all' ? undefined : person);
  },

  openRecord(event) {
    const { id } = event.currentTarget.dataset;
    const record = this.data.history?.flatMap((day) => day.records).find((item) => item.id === id);
    if (record) return this.openForm(record, record.date, 'journal', record.date);
  },

  initialValues(record, date) {
    return {
      ...Object.fromEntries(specFields.map((field) => [field, String(record?.[field] ?? '')])),
      currency: record?.currency ?? (record ? 'CNY' : this.data.preferences?.currency ?? 'CNY'),
      drinkerId: record?.drinkerId ?? this.data.user.id, date, drinkName: record?.drinkName ?? '',
      brand: record?.brand ?? '', cup: record?.cup ?? '', notes: record?.notes ?? '',
      amount: amountInput(record?.amountCents)
    };
  },

  openForm(record, date, backPanel = 'journal', returnDay = '', person, stored, slot = 'new') {
    if (!this.data.user) return;
    const prefix = 'mica:draft:' + this.data.user.id + ':';
    const key = prefix + (record?.id ?? slot);
    const paused = {};
    if (stored === undefined) {
      try {
        if (record) stored = wx.getStorageSync(key);
        else for (const name of ['new', 'quick']) {
          const draft = wx.getStorageSync(prefix + name);
          if (draft?.values && hasDraftContent(draft)) paused[name] = draft;
        }
      } catch { stored = null; }
    }
    const pausedDraft = paused[slot];
    const initial = this.initialValues(record, date);
    if (person && !record) initial.drinkerId = person;
    const hasConflict = Boolean(record && stored?.values && stored.version !== record.version);
    this.edit = {
      key, record, backPanel, returnDay, person, requestId: stored?.requestId ?? requestIdentifier(), latest: hasConflict ? record : null,
      draftVersion: hasConflict ? stored.version : record?.version,
      photo: stored?.photo, startedOn: stored?.startedOn ?? date, currencyStart: stored?.currencyStart ?? initial.currency,
      ratingEdited: stored?.ratingEdited ?? Boolean(stored?.values?.rating), pickerOffsets: new Map(), pausedDraft, paused
    };
    this.setData({
      panel: 'edit', loginReceipt: false, fromLibrary: backPanel === 'library' || backPanel === 'library-detail', fromStatsDetail: backPanel === 'stats-detail', savedDrink: null, customTaste: null, nameMissing: false, showIdentity: Boolean(record) || !stored?.values?.drinkName, showRecipe: false, entryCustomCup: false, picking: record || stored?.values ? '' : 'brand', entryBack: 'brand',
      entryDate: date, appliedChoice: false, resumed: !record && Boolean(stored?.values),
      resumableDraft: paused.new ? { name: paused.new.values.drinkName, date: paused.new.values.date } : null,
      quickDraft: paused.quick ? { name: paused.quick.values.drinkName, date: paused.quick.values.date } : null,
      brandChangeOnly: false, brandLimit: brandBatch,
      pickedBrand: '', brandSearch: '', brandIndex: '', drinkSearch: '', customBrand: '', pickerItems: [], allPickerItems: [],
      activeTemplate: null, cups: defaultCups, showRecordMore: this.data.preferences?.recordStyle === 'classic', entryPhoto: stored?.photo?.preview ?? '', photoPending: Boolean(stored?.photo),
      entryHasPhoto: Boolean(record?.hasPhoto),
      draft: { ...initial, ...stored?.values }, editing: Boolean(record),
      conflict: hasConflict, canReload: hasConflict, canRestart: false, catalog: emptyCatalog(), brandTiles: [], brandLetters: [], catalogReady: false, suggestions: [],
      editorMessage: hasConflict ? t('这条草稿对应的记录已被修改，请先载入最新记录。') : ''
    });
    this.syncRecordPreview();
    this.scrollEditor();
    return this.fetchCatalog();
  },

  resumeNewDraft(event) {
    const edit = this.edit;
    const slot = event?.currentTarget?.dataset?.slot === 'quick' ? 'quick' : 'new';
    const draft = edit?.paused?.[slot];
    if (!draft || this.data.busy || this.data.picking !== 'brand') return;
    return this.openForm(null, this.data.entryDate, edit.backPanel, edit.returnDay, edit.person, draft, slot);
  },

  discardNewDraft() {
    if (!this.edit || this.edit.record || !this.data.resumed || this.data.busy || this.data.conflict) return;
    this.forgetDraft(this.edit);
    this.edit.requestId = requestIdentifier();
    this.edit.photo = undefined;
    const draft = this.initialValues(null, this.data.entryDate);
    if (this.edit.person) draft.drinkerId = this.edit.person;
    this.edit.startedOn = this.data.entryDate;
    this.edit.currencyStart = draft.currency;
    this.edit.ratingEdited = false;
    this.edit.catalog = this.edit.choices = null;
    this.setData({
      draft, catalog: emptyCatalog(), catalogReady: false, customTaste: null, activeTemplate: null, cups: defaultCups, entryPhoto: '', photoPending: false,
      picking: 'brand', entryBack: 'brand', appliedChoice: false, resumed: false, nameMissing: false, editorMessage: '', showRecordMore: this.data.preferences?.recordStyle === 'classic'
    });
    this.syncRecordPreview();
    this.scrollEditor();
    return this.fetchCatalog();
  },

  draftSnapshot() {
    const { requestId, draftVersion, photo, startedOn, currencyStart, ratingEdited } = this.edit;
    return { requestId, version: draftVersion, values: { ...this.data.draft }, photo, startedOn, currencyStart, ratingEdited };
  },

  rememberDraft() {
    if (!this.edit) return;
    const snapshot = this.draftSnapshot();
    if (this.edit.pausedDraft && !hasDraftContent(snapshot)) return;
    if (this.edit.pausedDraft) {
      this.edit.pausedDraft = null;
      this.setData(this.edit.key.endsWith(':quick') ? { quickDraft: null } : { resumableDraft: null });
    }
    try {
      wx.setStorageSync(this.edit.key, snapshot);
    } catch { this.setData({ editorMessage: t('无法保存本机草稿，请保持表单打开。') }); }
  },

  forgetDraft(edit) {
    try { wx.removeStorageSync(edit.key); } catch { /* Storage may be unavailable. */ }
  },

  openEntryClock() {
    if (this.data.panel !== 'edit' || this.data.busy) return;
    const { date, time } = this.data.draft;
    this.entryClockTop = this.pageTop;
    this.setData({ panel: 'entry-clock', entryClock: { month: date.slice(0, 7), date, time } }, () => this.scrollEditor());
    return this.paintEntryClock();
  },

  async paintEntryClock() {
    const { month } = this.data.entryClock;
    const week = this.data.preferences?.weekStart;
    const edit = this.edit;
    const known = this.result?.month === month ? this.result.cells : [];
    const display = (cells) => {
      const view = entryCalendar(month, this.data.entryClock.date, week, cells);
      return { ...view, label: calendarDate(month, this.data.locale, 'month'), weekdays: weekdayNames(this.data.locale, week),
        cells: view.cells.map((cell) => ({ ...cell, lunar: lunarText(cell.lunar, this.data.locale),
          spoken: cell.date && this.data.locale === 'en' ?
            dayTitle(cell.date) + (cell.lunar ? ', lunar ' + lunarText(cell.lunar) : '') : cell.spoken })) };
    };
    const view = display(known);
    this.setData({ entryClockView: view });
    if (view.cells.some((cell) => cell.lunar)) return;
    const ticket = Symbol('entry-clock');
    this.entryClockTicket = ticket;
    try {
      const { cells } = await this.client.request(monthQuery(month, 'all'));
      if (this.data.panel === 'entry-clock' && this.edit === edit && this.entryClockTicket === ticket &&
          this.data.entryClock.month === month) {
        this.setData({ entryClockView: display(cells) });
      }
    } catch { /* The Gregorian dates and time stay usable offline. */ }
  },

  moveEntryClock(event) {
    const month = event.detail?.value || event.currentTarget.dataset.month;
    if (!month) return;
    this.setData({ entryClock: { ...this.data.entryClock, month } });
    return this.paintEntryClock();
  },

  selectEntryDate(event) {
    const { date } = event.currentTarget.dataset;
    this.setData({ entryClock: { ...this.data.entryClock, date },
      entryClockView: { ...this.data.entryClockView, cells: this.data.entryClockView.cells.map((cell) =>
        ({ ...cell, selected: cell.date === date })) } });
  },

  setEntryClockTime(event) {
    this.setData({ entryClock: { ...this.data.entryClock, time: event.detail?.value ?? '' } });
  },

  adoptEntryClock() {
    if (this.data.panel !== 'entry-clock' || !this.edit || this.data.busy) return;
    const { date, time } = this.data.entryClock;
    this.setData({ draft: { ...this.data.draft, date, time } });
    this.rememberDraft();
    this.syncRecordPreview();
    return this.closePanel();
  },

  changeField(event) {
    const { field } = event.currentTarget.dataset;
    if (!['drinkName', 'brand', 'cup', 'amount', 'notes', 'date', ...specFields].includes(field)) return;
    if (field === 'cup' && this.data.catalogLoading) return;
    const value = event.detail.value;
    const draft = { ...this.data.draft, [field]: value };
    const active = this.data.activeTemplate;
    this.clearNutritionReference(draft, field);
    if (['drinkName', 'brand'].includes(field) && value !== this.data.draft[field]) {
      draft.pictureId = '';
      if (!this.edit?.record && !this.edit?.ratingEdited) draft.rating = '';
    }
    if (field === 'cup') this.applyCup(draft, active);
    if ((field === 'drinkName' || field === 'brand') && active && active[field] !== value) {
      for (const key of [...cupFields, 'category', 'icon']) draft[key] = '';
      this.setData({ activeTemplate: null, cups: defaultCups });
    }
    this.setData({ draft, ...(field === 'drinkName' && value.trim() ? { nameMissing: false } : {}) });
    this.rememberDraft();
    if (field === 'drinkName' || field === 'brand') this.findSuggestions();
    if (['drinkName', 'brand', 'icon', 'category', 'cup', ...cupFields, 'sweetness', 'temperature', 'toppings', 'date'].includes(field)) this.syncRecordPreview();
  },

  applyCup(draft, template) {
    if (!template?.variants.length) return;
    const variant = template.variants.find((item) => item.cup === draft.cup);
    for (const key of cupFields) draft[key] = String(variant?.[key] ?? '');
  },

  chooseCup(event) {
    if (this.data.catalogLoading) return;
    const draft = { ...this.data.draft, cup: event.currentTarget.dataset.cup };
    if (draft.cup !== this.data.draft.cup) {
      this.clearNutritionReference(draft, 'cup');
      this.applyCup(draft, this.data.activeTemplate);
    }
    this.setData({ draft });
    this.syncRecordPreview();
    this.rememberDraft();
  },


  chooseDrinker(event) {
    const drinkerId = event.currentTarget.dataset.id;
    if (!this.edit || this.data.busy || drinkerId === this.data.draft.drinkerId) return;
    const rating = this.edit?.record || this.edit?.ratingEdited ? this.data.draft.rating : '';
    const pictureId = !this.edit.record && this.data.activeTemplate?.pictureId === this.data.draft.pictureId ? '' : this.data.draft.pictureId;
    this.edit.catalog = this.edit.choices = null;
    this.setData({ draft: { ...this.data.draft, drinkerId, rating, pictureId }, catalog: emptyCatalog(), catalogReady: false, suggestions: [], brandTiles: [], brandLetters: [], brandSearch: '', brandIndex: '', brandLimit: brandBatch, activeTemplate: null, cups: defaultCups, picking: this.data.picking ? 'brand' : '' });
    this.rememberDraft();
    this.syncRecordPreview();
    return this.fetchCatalog();
  },

  async fetchCatalog() {
    const edit = this.edit;
    const person = this.data.draft.drinkerId;
    const ticket = Symbol('catalog');
    if (!edit) return;
    edit.catalogTicket = ticket;
    this.setData({ catalogLoading: true, catalogError: false });
    try {
      const catalog = await this.readMemberCatalog(person);
      if (this.edit === edit && edit.catalogTicket === ticket && this.data.draft.drinkerId === person) {
        const brands = [...catalog.brands, ...(catalog.personalBrands ?? [])];
        const choices = edit.choices = new Map(catalogEntries(catalog).map((item) => [libraryKey(item), item]));
        const marks = new Map(brands.map(({ name, mark }) => [name, mark]));
        const recent = catalog.recent.filter(({ brand }) => !catalog.shelf?.hidden?.includes(brand)).map((item) => {
          const key = libraryKey(item);
          const product = choices.get(key) ?? item;
          return { ...item, key, art: stockArtwork(product), pictureId: product.pictureId, mark: marks.get(item.brand) };
        });
        edit.catalog = { ...catalog, brands };
        this.setData({ catalog: { recent }, catalogReady: true });
        void this.loadDrinkPictures(recent);
        if (!this.data.activeTemplate) {
          const { brand, drinkName } = this.data.draft;
          const item = choices.get(libraryKey({ brand, drinkName }));
          if (item?.variants?.length || item?.nutrition?.length) this.setData({ activeTemplate: { ...item, variants: item.variants ?? [] } });
        }
        const active = this.data.activeTemplate;
        if (active) {
          const official = catalog.products.find((item) => item.brand === active.brand && item.drinkName === active.drinkName);
          this.setData({ cups: cupOptions(active.variants, official?.nutrition) });
        }
        this.filterBrands();
        this.findSuggestions();
        this.syncRecordPreview();
      }
    } catch (error) {
      if (this.edit === edit && edit.catalogTicket === ticket) {
        if ([401, 403].includes(error.status)) this.report(error, true);
        else this.setData({ catalogError: true });
      }
    } finally {
      if (this.edit === edit && edit.catalogTicket === ticket) this.setData({ catalogLoading: false });
    }
  },

  openBrandChange() {
    if (this.data.busy) return;
    this.brandChangeTop = this.pageTop;
    this.setData({ brandChangeOnly: true, picking: 'brand', brandSearch: '', brandIndex: '', brandLimit: brandBatch });
    this.filterBrands();
    this.scrollEditor();
  },

  finishBrandChange(brand) {
    if (brand !== undefined) {
      this.changeField({ currentTarget: { dataset: { field: 'brand' } }, detail: { value: brand } });
    }
    this.setData({ brandChangeOnly: false, picking: '' }, () => this.scrollEditor(this.brandChangeTop ?? 0));
  },

  findSuggestions() {
    const { draft } = this.data;
    const query = catalogNeedle(draft.drinkName);
    const brand = catalogNeedle(draft.brand);
    const suggestions = [];
    if (query || brand) {
      for (const [key, item] of this.edit?.choices ?? []) {
        const name = catalogNeedle(item.drinkName);
        const label = catalogNeedle(item.brand);
        if (brand && !label.includes(brand) || query && !name.includes(query) && !label.includes(query) ||
            item.brand === draft.brand && item.drinkName === draft.drinkName) continue;
        suggestions.push({ ...item, key });
        if (suggestions.length === 7) break;
      }
    }
    this.setData({ suggestions });
  },

  useChoice(event) {
    const { index, recent } = event.currentTarget.dataset;
    const isRecent = recent === true || recent === 'true';
    const item = (isRecent ? this.data.catalog.recent : this.data.suggestions)[Number(index)];
    if (!item) return;
    this.selectTemplate(isRecent ? { ...this.edit?.choices?.get(item.key), ...item } : item);
    this.setData({ picking: '', entryBack: 'brand', appliedChoice: true });
    this.syncRecordPreview();
    this.rememberDraft();
    this.findSuggestions();
  },

  selectTemplate(item) {
    const { variants = [] } = item;
    const match = chooseVariant(variants, item.cup);
    const draft = {
      ...this.data.draft, nutritionReference: '', pictureId: item.pictureId ?? '', brand: item.brand, drinkName: item.drinkName, cup: match?.cup ?? (item.cup || '中杯')
    };
    draft.category = item.category ?? '';
    draft.icon = item.icon ?? '';
    if (!this.edit?.record && !this.edit?.ratingEdited) draft.rating = item.favorite ?? '';
    for (const field of cupFields) draft[field] = String(match?.[field] ?? '');
    this.setData({ draft, activeTemplate: { ...item, variants },
      cups: cupOptions(variants, item.nutrition) });
  },

  clearNutritionReference(draft, field) {
    const reference = getNutritionById(this.edit?.catalog ?? {}, draft.nutritionReference);
    detachNutrition(draft, reference, field);
  },

  applyNutritionReference() {
    const draft = { ...this.data.draft };
    const reference = findNutrition(this.edit?.catalog ?? {}, draft);
    if (this.data.busy || !reference || !matchesNutritionRecipe(draft, reference)) return;
    for (const key of nutritionFields) {
      if (reference[key] != null) draft[key] = String(reference[key]);
    }
    draft.nutritionReference = reference.id;
    this.setData({ draft });
    this.syncRecordPreview();
    this.rememberDraft();
  },

  copyNutritionSource() {
    const reference = findNutrition(this.edit?.catalog ?? {}, this.data.draft);
    if (reference) wx.setClipboardData({ data: reference.source });
  },

  syncRecordPreview() {
    const draft = this.data.draft;
    const { brand, drinkerId } = draft;
    const catalog = this.edit?.catalog ?? {};
    const mark = catalog.brands?.find((item) => item.name === brand)?.mark ??
      { label: brand ? Array.from(brand).slice(0, 2).join('') : t('无品牌'), title: brand || t('无品牌'), tone: 'plain' };
    const reference = findNutrition(catalog, draft);
    void this.loadDrinkPictures([draft]);
    const lunar = this.data.cells.find((cell) => cell.date === draft.date)?.lunar || lunarLabel(draft.date);
    const preferences = this.data.preferences ?? {};
    const toppings = draft.toppings.split(/[、，,]/).map((part) => part.trim()).filter(Boolean);
    const quickGroups = tagGroupOrder(preferences.tagGroupOrder).filter((group) => !preferences.hiddenTagGroups?.includes(group))
      .map((group) => {
        const { field, label } = tagGroups[group];
        const tags = preferences[group] ?? [];
        const custom = Boolean(tasteFields[field]);
        const current = (field === 'toppings' ? toppings : [draft[field]]).filter((part) => part && !tags.includes(part)).join('、');
        return { group, field, label, tags, custom, current };
      }).filter(({ tags, custom }) => tags.length || custom);
    const collectCredit = !this.edit?.record && this.data.catalogReady && willCollectDrink(catalog, brand, draft.drinkName) ?
      t('将收录到「{name}」的饮品库').replace('{name}', this.data.namesById[drinkerId]) : '';
    this.setData({ quickGroups, collectCredit, preview: {
      lunar: lunarText(lunar), art: stockArtwork(draft), measures: nutritionLabels(draft),
      hasMeasures: nutritionFields.some((key) => draft[key] !== '' && draft[key] != null),
      reference: reference ? { applied: draft.nutritionReference === reference.id,
        compatible: matchesNutritionRecipe(draft, reference), cup: reference.cup, ...nutritionSummary(reference) } : null,
      toppings: Object.fromEntries(toppings.map((part) => [part, true])), mark,
      drinker: drinkerText(this.data.members.find((item) => item.id === drinkerId)?.name ?? ''),
      author: this.edit?.record
        ? (drinkerId !== this.edit.record.recorderId ? recorderText(this.data.members.find((item) => item.id === this.edit.record.recorderId)?.name ?? '') : '')
        : (drinkerId !== this.data.user?.id ? recorderText(this.data.user?.name ?? '') : '')
    } });
  },

  pickerOffsetKey(stage) {
    return stage === 'drink' ? 'drink:' + this.data.pickedBrand : stage;
  },

  rememberPickerOffset() {
    if (this.data.picking) this.edit?.pickerOffsets?.set(this.pickerOffsetKey(this.data.picking), this.pageTop ?? 0);
  },

  restorePicker(stage) {
    const top = this.edit?.pickerOffsets?.get(this.pickerOffsetKey(stage)) ?? 0;
    this.setData({ picking: stage, editorMessage: '' }, () => this.scrollEditor(top));
  },

  backEntry() {
    if (this.data.brandChangeOnly && !this.data.busy) {
      if (this.data.picking === 'custom') return this.restorePicker('brand');
      return this.finishBrandChange();
    }
    if (!this.data.busy) this.restorePicker(this.data.picking ? 'brand' : this.data.entryBack);
  },

  scrollEditor(scrollTop = 0) {
    if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ scrollTop, duration: 0 });
  },

  clearEntrySearch(event) {
    const empty = { detail: { value: '' } };
    if (event.currentTarget.dataset.field === 'brand') this.searchBrand(empty);
    else this.searchDrink(empty);
  },

  searchBrand(event) {
    this.setData({ brandSearch: event.detail.value, brandIndex: '', brandLimit: brandBatch });
    this.filterBrands();
  },
  jumpBrandIndex(event) {
    this.setData({ brandIndex: event.currentTarget.dataset.index, brandLimit: brandBatch });
    this.filterBrands();
  },
  moreEntryBrands() {
    this.setData({ brandLimit: this.data.brandLimit + brandBatch });
    this.filterBrands();
  },
  filterBrands() {
    const query = this.data.brandSearch?.trim().normalize('NFKC').toLowerCase() ?? '';
    const shelf = this.edit?.catalog?.shelf ?? {};
    const brands = (this.edit?.catalog?.brands ?? []).filter((item) =>
      item.name && (query ? [item.name, ...(item.aliases ?? [])].some((name) => catalogNeedle(name).includes(query)) : item.entryPicker !== false && !shelf.hidden?.includes(item.name)));
    const letters = groupBrands(brands).map(({ initial }) => initial);
    const selected = letters.includes(this.data.brandIndex) ? this.data.brandIndex : '';
    const list = selected ? brands.filter(({ initial }) => initial === selected) : brands;
    const order = this.orderedBrands(list.map(({ name }) => name), shelf.order);
    const byName = new Map(list.map((item) => [item.name, item]));
    const limit = this.data.brandLimit ?? brandBatch;
    this.setData({ brandIndex: selected, brandLetters: ['', ...letters], brandTiles: order.slice(0, limit).map((name) => {
      const { mark } = byName.get(name);
      return { name, mark };
    }), brandHasMore: order.length > limit });
  },

  pickBrand(event) {
    const brand = event.currentTarget.dataset.brand;
    if (this.data.brandChangeOnly) return this.finishBrandChange(brand);
    this.rememberPickerOffset();
    const item = this.edit?.catalog?.brands.find((entry) => entry.name === brand);
    const items = [...(this.edit?.choices?.values() ?? [])].filter((entry) => entry.brand === brand)
      .map((entry) => ({ ...entry, art: stockArtwork(entry), pictureLabel: productPictureLabel(entry) }));
    void this.loadDrinkPictures(items);
    const name = brand === this.data.pickedBrand ? this.data.drinkSearch : '';
    const query = (name || '').trim().normalize('NFKC').toLowerCase();
    this.setData({ textMenu: items.every((entry) => entry.pictureLabel && !entry.icon && !entry.pictureId),
      picking: 'drink', pickedBrand: brand, pickedMark: item?.mark, drinkSearch: name,
      pickerItems: items.filter((entry) => entry.drinkName.normalize('NFKC').toLowerCase().includes(query)),
      allPickerItems: items, editorMessage: '' });
    this.scrollEditor();
  },

  searchDrink(event) {
    const query = event.detail.value.trim().normalize('NFKC').toLowerCase();
    this.setData({ drinkSearch: event.detail.value, pickerItems: this.data.allPickerItems.filter((item) =>
      item.drinkName.normalize('NFKC').toLowerCase().includes(query)) });
  },

  pickDrink(event) {
    const item = this.data.pickerItems[Number(event.currentTarget.dataset.index)];
    if (!item) return;
    this.rememberPickerOffset();
    this.selectTemplate(item);
    this.setData({ picking: '', entryBack: 'drink', appliedChoice: true, showIdentity: false, showRecipe: false });
    this.syncRecordPreview();
    this.rememberDraft();
    this.findSuggestions();
    this.scrollEditor();
  },

  customBrandInput(event) { this.setData({ customBrand: event.detail.value, editorMessage: '' }); },

  confirmCustomBrand() {
    const brand = this.data.customBrand.trim();
    if (!brand) return this.setData({ editorMessage: t('请先填写品牌名称。') });
    if (this.data.brandChangeOnly) return this.finishBrandChange(brand);
    this.enterManual(brand, 'custom');
  },

  manualEntry(event) {
    const mode = event.currentTarget.dataset.mode;
    if (mode === 'custom') {
      this.setData({ picking: 'custom', customBrand: this.data.brandSearch.trim() || this.data.customBrand, editorMessage: '' });
      this.scrollEditor();
      return;
    }
    this.enterManual(mode === 'chosen' ? this.data.pickedBrand : '', mode === 'chosen' ? 'drink' : 'brand',
      mode === 'chosen' ? this.data.drinkSearch?.trim() : '');
  },

  enterManual(brand, entryBack, name = '') {
    this.rememberPickerOffset();
    const draft = { ...this.data.draft };
    if (draft.brand !== brand || this.data.appliedChoice) {
      draft.brand = brand;
      draft.drinkName = '';
      for (const field of ['cup', ...cupFields, 'category', 'icon', 'nutritionReference', 'pictureId']) draft[field] = '';
      if (!this.edit?.ratingEdited) draft.rating = '';
      this.setData({ activeTemplate: null, cups: defaultCups });
    }
    if (name) draft.drinkName = name.slice(0, 60);
    this.setData({ draft, picking: '', entryBack, appliedChoice: false, showIdentity: true, showRecipe: false, editorMessage: '' });
    this.syncRecordPreview();
    this.rememberDraft();
    this.findSuggestions();
    this.scrollEditor();
  },

  chooseRating(event) {
    if (!this.edit || this.data.busy) return;
    this.edit.ratingEdited = true;
    this.changeField({ currentTarget: { dataset: { field: 'rating' } }, detail: { value: event.currentTarget.dataset.value } });
  },

  toggleEntryCup() { this.setData({ entryCustomCup: !this.data.entryCustomCup }); },
  toggleEntryIdentity() { this.setData({ showIdentity: !this.data.showIdentity }); },
  toggleEntryRecipe() { this.setData({ showRecipe: !this.data.showRecipe }); },

  toggleRecordMore() { this.setData({ showRecordMore: !this.data.showRecordMore }); },

  handleConflict(error, edit) {
    edit.latest = (error.payload || {}).record ?? null;
    const canRestart = !edit.latest && !edit.record;
    const note = edit.latest ? t(' 载入最新记录会替换本机草稿。') :
      canRestart ? t(' 可以把草稿另记成一杯。') : t(' 返回月历可查看当前记录。');
    this.setData({ conflict: true, canReload: Boolean(edit.latest), canRestart, editorMessage: error.message + note });
  },

  reloadRecord() {
    const edit = this.edit;
    if (!edit?.latest) return;
    this.forgetDraft(edit);
    edit.record = edit.latest;
    edit.photo = undefined;
    edit.key = 'mica:draft:' + this.data.user.id + ':' + edit.record.id;
    this.forgetDraft(edit);
    edit.draftVersion = edit.record.version;
    edit.latest = null;
    edit.catalog = edit.choices = null;
    this.setData({
      picking: '', editing: true, activeTemplate: null, cups: defaultCups, draft: this.initialValues(edit.record, edit.record.date),
      entryPhoto: '', entryHasPhoto: Boolean(edit.record.hasPhoto), photoPending: false,
      catalog: emptyCatalog(), suggestions: [], conflict: false, canReload: false, canRestart: false, editorMessage: ''
    });
    this.syncRecordPreview();
    return this.fetchCatalog();
  },

  restartDraft() {
    const edit = this.edit;
    if (!edit || this.data.busy || !this.data.canRestart || edit.record || edit.latest) return;
    edit.requestId = requestIdentifier();
    this.setData({ conflict: false, canRestart: false, editorMessage: '' });
    this.rememberDraft();
  },

  async saveRecord() {
    const edit = this.edit;
    if (!edit || this.data.busy || this.data.conflict) return;
    if (!this.data.draft.drinkName.trim()) {
      return this.setData({ showIdentity: true, nameMissing: true, editorMessage: '' }, () => {
        wx.pageScrollTo?.({ selector: '#entry-name-field', offsetTop: -16, duration: 0 });
      });
    }
    this.rememberDraft();
    this.setData({ busy: true, savingDrink: true, editorMessage: '' });
    try {
      const { record, collected } = await this.client.request('/records' + (edit.record ? '/' + edit.record.id : ''),
        edit.record ? 'PUT' : 'POST', {
          ...this.data.draft, version: edit.record?.version, requestId: edit.requestId,
          ...(edit.photo ? { photo: { mime: edit.photo.mime, data: edit.photo.data } } : {})
        });
      this.forgetDraft(edit);
      this.invalidateMemberCatalog(record.drinkerId);
      if (edit.record && edit.record.drinkerId !== record.drinkerId) this.invalidateMemberCatalog(edit.record.drinkerId);
      this.edit = null;
      const fromSearch = edit.backPanel === 'search';
      const fromStats = edit.backPanel === 'stats-detail';
      const visible = this.data.person === 'all' || this.data.person === record.drinkerId;
      this.setData(fromSearch || fromStats ? { panel: edit.backPanel } : {
        panel: 'journal', day: record.date, month: record.date.slice(0, 7), person: visible ? this.data.person : 'all',
        savedDrink: { date: record.date, name: record.drinkName, drinkerId: record.drinkerId,
          drinker: this.data.namesById[record.drinkerId] ?? '',
          recorder: record.drinkerId !== record.recorderId ? recorderText(this.data.namesById[record.recorderId]) : '',
          message: edit.record ? t('已更新这杯饮品') : collected ? t('已收录到「{name}」的饮品库').replace('{name}', this.data.namesById[record.drinkerId]) : t('已记下这杯饮品') }
      });
      if (fromSearch || fromStats) wx.showToast({ title: t('已更新这杯饮品'), icon: 'success' });
      else this.scrollEditor();
      await this.refresh();
      if (fromSearch && this.data.panel === 'search') {
        await this.loadSearch(true);
        this.setData({ searchFeedback: '已更新这杯饮品' });
      } else if (fromStats && this.data.panel === 'stats-detail') {
        await this.loadStats();
        await this.loadStatsDetail();
        this.scrollEditor(this.detailEditTop ?? 0);
      } else if (visible && edit.record && edit.record.date === record.date && typeof wx.pageScrollTo === 'function') {
        wx.pageScrollTo({ selector: '#date-' + record.date, duration: 0 });
      }
    } catch (error) {
      if (error.status === 409) this.handleConflict(error, edit);
      else this.report(error, true);
    } finally {
      this.setData({ busy: false, savingDrink: false });
    }
  },

  async viewSavedDay() {
    const saved = this.data.savedDrink;
    if (!saved) return;
    if (this.data.person !== 'all' && this.data.person !== saved.drinkerId) {
      this.setData({ person: 'all' });
      await this.refresh();
    }
    if (!this.data.history?.some((day) => day.date === saved.date)) return;
    this.setData({ savedDrink: null }, () => {
      if (typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ selector: '#date-' + saved.date, duration: 180 });
    });
  },

  askDelete() {
    if (!this.edit?.record || this.data.busy || this.data.conflict) return;
    wx.showModal({
      title: t('删除这杯饮品'), content: t('确定删除「') + this.edit.record.drinkName + '」？', confirmColor: '#a02d33',
      success: ({ confirm }) => { if (confirm) this.deleteRecord(); }
    });
  },

  async deleteRecord() {
    const edit = this.edit;
    if (!edit?.record || this.data.busy || this.data.conflict) return;
    this.setData({ busy: true, editorMessage: '' });
    try {
      await this.client.request('/records/' + edit.record.id, 'DELETE', { version: edit.record.version });
      this.invalidateMemberCatalog(edit.record.drinkerId);
      this.forgetDraft(edit);
      this.edit = null;
      const fromSearch = edit.backPanel === 'search';
      const fromStats = edit.backPanel === 'stats-detail';
      this.setData({ panel: fromSearch || fromStats ? edit.backPanel : 'journal' });
      wx.showToast({ title: t('已删除'), icon: 'none' });
      await this.refresh();
      if (fromSearch && this.data.panel === 'search') {
        await this.loadSearch(true);
        this.setData({ searchFeedback: '已删除这杯饮品' });
      } else if (fromStats && this.data.panel === 'stats-detail') {
        await this.loadStats();
        await this.loadStatsDetail();
        this.scrollEditor(this.detailEditTop ?? 0);
      }
    } catch (error) {
      if (error.status === 409) this.handleConflict(error, edit);
      else this.report(error, true);
    } finally {
      this.setData({ busy: false });
    }
  },

  closePanel() {
    if (this.data.busy) return;
    const { panel, photoBack, posterBack, directoryBack } = this.data;
    if (panel === 'brand-management') return this.closeBrandManagement();
    if (panel === 'directory' && this.data.directoryBrand && !this.data.directoryDirect) return this.backDirectoryList();
    if (panel === 'directory') clearTimeout(this.directorySearchTimer);
    if (panel === 'stats' && this.data.statsBack === 'edit' && this.statsEntry) return this.restoreStatsEntry();
    if (panel === 'library') {
      if (this.data.editingBrand) return this.cancelBrand();
      if (this.data.template) return this.cancelTemplate();
    }
    if (panel === 'account' && this.data.accountDisplay) {
      this.setData({ accountDisplay: false }, () => this.scrollEditor(this.accountIndexTop ?? 0));
      return;
    }
    const returnDay = panel === 'edit' ? this.edit?.returnDay :
      panel === 'photo' ? this.data.photoRecord?.date : panel === 'poster' ? this.data.poster?.date : '';
    if (panel === 'album') {
      this.albumObserver?.disconnect();
      this.albumModel = null;
    }
    if (panel === 'stats-detail') this.detailScope = null;
    if (['theme', 'personal-settings', 'vessels'].includes(panel) || (panel === 'guide' && this.accountGuide)) {
      if (panel === 'theme') this.themeDraft = null;
      if (panel === 'personal-settings' && this.data.personalDirty) {
        return wx.showModal({ title: t('放弃草稿？'),
          success: ({ confirm }) => { if (confirm) this.returnAccount(); } });
      }
      return this.returnAccount();
    }
    const parents = { 'library-detail': 'library', 'stats-detail': 'stats', stats: this.data.statsBack, edit: this.edit?.backPanel, 'entry-clock': 'edit', directory: directoryBack || 'library', wellness: 'stats', reminders: 'water',
      sticker: 'photo', photo: photoBack || 'journal', poster: posterBack || 'journal', album: this.data.albumBack, water: this.data.waterBack };
    const parent = parents[panel] || 'journal';
    if (panel === 'photo') this.photoUpload = null;
    if (parent !== 'edit' && !(parent === 'stats' && this.data.statsBack === 'edit')) this.edit = null;
    this.stickerCanvas = null;
    if (parent !== 'journal') {
      this.setData({ panel: parent, message: '' }, () => {
        if (parent === 'search') this.scrollReview(this.reviewSearchId);
        else if (parent === 'stats-detail') this.scrollEditor(this.detailEditTop ?? 0);
        else if (parent === 'album') this.restoreAlbum();
        else if (parent === 'account') this.scrollEditor((panel === 'album' ? this.albumPageTop : panel === 'edit' ? this.accountEntryTop : this.waterPageTop) ?? 0);
        else if (parent === 'library') this.restoreLibrary(this.libraryTop);
        else if (panel === 'entry-clock') this.scrollEditor(this.entryClockTop ?? 0);
        else if (panel === 'directory' && parent === 'edit') this.scrollEditor(this.directoryParentTop);
        else if (parent === 'library-detail') wx.pageScrollTo?.({ scrollTop: this.libraryDetailTop ?? 0, duration: 0 });
        else if (parent === 'photo' && panel === 'poster') wx.pageScrollTo?.({ scrollTop: this.photoTop ?? 0, duration: 0 });
        else if (parent === 'stats' || panel === 'stats' && parent === 'edit') {
          wx.pageScrollTo?.({ scrollTop: (parent === 'stats' ? this.statsReturnTop : this.statsParentTop) ?? 0, duration: 0 });
        } else if (panel === 'reminders') wx.pageScrollTo?.({ scrollTop: this.waterTop ?? 0, duration: 0 });
        else this.scrollEditor();
      });
      if (panel === 'directory' && parent === 'library') return this.loadLibrary();
      if (panel === 'reminders' && !this.data.waterInfo) return this.loadWater();
      return;
    }
    this.setData({ panel: 'journal', photoPreview: '', photoRecord: null, stickerRecord: null, annual: null, album: [], albumThumbs: {} });
    if (panel === 'water') wx.pageScrollTo?.({ scrollTop: this.waterPageTop ?? 0, duration: 0 });
    return this.refresh().then(() => {
      if (this.data.panel === 'journal' && panel === 'search') wx.pageScrollTo?.({ scrollTop: this.searchReturnTop ?? 0, duration: 0 });
      if (this.data.panel === 'journal' && panel === 'stats') wx.pageScrollTo?.({ scrollTop: this.statsParentTop ?? 0, duration: 0 });
      if (this.data.panel === 'journal' && panel === 'album') wx.pageScrollTo?.({ scrollTop: this.albumPageTop ?? 0, duration: 0 });
      if (this.data.panel === 'journal' && panel === 'account') wx.pageScrollTo?.({ scrollTop: this.accountJournalTop ?? 0, duration: 0 });
      if (this.data.panel === 'journal' && panel === 'library') wx.pageScrollTo?.({ scrollTop: this.libraryPageTop ?? 0, duration: 0 });
      if (this.data.panel === 'journal' && returnDay && this.data.history?.some((day) => day.date === returnDay) &&
          typeof wx.pageScrollTo === 'function') wx.pageScrollTo({ selector: '#date-' + returnDay, duration: 0 });
    });
  }
});
