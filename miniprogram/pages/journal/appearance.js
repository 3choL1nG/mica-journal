const { ranges, descriptions, selections, validThemeValue, skinFor, themeValues, styleFor, themeView, backgroundPath } = require('../../lib/appearance');
const { t, getLanguage, options } = require('../../lib/i18n');
const labels = { fill: '底色', line: '下划线', text: '仅文字', system: '系统字体', serif: '衬线', mono: '等宽' };

module.exports = {
  syncAppearance(preferences = this.data.preferences) {
    const theme = themeView(preferences);
    const night = preferences?.theme === 'night';
    wx.setNavigationBarColor?.({
      frontColor: night ? '#ffffff' : '#000000',
      backgroundColor: themeValues({ accent: preferences?.accent }, 'app', night ? 'night' : 'paper').ground
    });
    this.setData({ theme });
    const path = theme.background;
    if (!path || typeof wx.downloadFile !== 'function') {
      this.themeBackgroundPath = '';
      this.setData({ themeBackground: '' });
      return;
    }
    if (this.themeBackgroundPath === path) return;
    this.themeBackgroundPath = path;
    const owner = this.data.user?.id;
    this.setData({ themeBackground: '' });
    return this.client.download(path).then((source) => {
      if (this.data.user?.id === owner && this.themeBackgroundPath === path) this.setData({ themeBackground: source });
    }).catch(() => {
      if (this.themeBackgroundPath === path) this.themeBackgroundPath = '';
    });
  },

  paintAccountPreview(draft = this.data.accountDraft) {
    const preferences = this.data.preferences;
    const locale = this.resolveLocale(draft.language);
    const values = themeValues({ ...preferences, accent: draft.accent }, 'app', draft.theme);
    const accountWords = Object.fromEntries(['今日记录', '月历', '记一杯'].map((word) => [word, t(word, locale)]));
    this.setData({ accountDraft: draft, accountWords, accountStyle: styleFor('app', values),
      accountNav: values.nav, accountPreviewLocale: locale, accountLanguageIndex: Math.max(0, options.findIndex(({ value }) => value === draft.language)),
      accountDirty: draft.language !== preferences.language || draft.theme !== preferences.theme || draft.accent !== skinFor(preferences.accent).value });
  },

  previewAccountSkin(event) {
    if (this.data.busy) return;
    const { value } = event.currentTarget.dataset;
    this.setData({ accountFeedback: '', message: '' });
    this.paintAccountPreview({ ...this.data.accountDraft, accent: skinFor(value).value });
  },

  previewAccountTheme(event) {
    if (this.data.busy) return;
    this.setData({ accountFeedback: '', message: '' });
    this.paintAccountPreview({ ...this.data.accountDraft, theme: event.currentTarget.dataset.mode });
  },

  async saveAccountDisplay() {
    if (this.data.busy || !this.data.accountDirty) return;
    const { user, accountDraft, preferences } = this.data;
    const body = Object.fromEntries(Object.entries(accountDraft).filter(([key, value]) => value !== preferences[key]));
    this.setData({ busy: true, accountFeedback: '', message: '' });
    try {
      const saved = await this.client.request('/preferences', 'PUT', body);
      if (this.data.user?.id !== user.id) return;
      this.setData({ preferences: saved, accountFeedback: '已保存显示设置' });
      this.syncLanguage(saved.language);
      this.paintAccountPreview({ theme: saved.theme, language: saved.language, accent: skinFor(saved.accent).value });
      void this.syncAppearance(saved);
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },

  openTheme(event) {
    const { section, mode } = event.currentTarget.dataset;
    const prefs = this.data.preferences;
    if (this.data.busy || !descriptions[section] || !prefs) return;
    this.themeDraft = { section, mode, values: themeValues(prefs, section, mode), changes: {} };
    this.openAccountPanel('theme', { themeSection: section, themeMode: mode, themePhoto: '', themeLoading: false });
    this.paintTheme();
    return this.loadThemePhoto();
  },

  async loadThemePhoto() {
    const draft = this.themeDraft;
    const version = draft.section === 'app' && this.data.preferences?.backgrounds?.[draft.mode];
    if (!version || typeof wx.downloadFile !== 'function') return;
    try {
      const themePhoto = await this.client.download(backgroundPath(draft.mode, version));
      if (this.themeDraft === draft && this.data.panel === 'theme' && draft.background === undefined) this.setData({ themePhoto });
    } catch { /* The rest of the theme preview still works. */ }
  },

  paintTheme() {
    const { section, values, invalid = {} } = this.themeDraft;
    this.setData({
      themePreviewStyle: styleFor(section, values), themeNav: values.nav,
      themeFields: descriptions[section].map(([name, label]) => ({
        name, label, value: invalid[name] ?? values[name], min: ranges[name]?.[0], max: ranges[name]?.[1],
        choices: selections[name]?.map((key) => ({ key, label: t(labels[key], getLanguage()) })),
        choice: t(labels[values[name]], getLanguage())
      }))
    });
  },

  themeField(event) {
    const { name } = event.currentTarget.dataset;
    const draft = this.themeDraft;
    if (!draft || !descriptions[draft.section].some(([field]) => name === field)) return;
    const raw = event.detail.value;
    const value = ranges[name] ? Number(raw) : selections[name] ? selections[name][Number(raw)] : raw.trim();
    draft.invalid ??= {};
    if (!validThemeValue(draft.section, name, value)) draft.invalid[name] = raw;
    else {
      delete draft.invalid[name];
      draft.values[name] = draft.changes[name] = value;
    }
    if (!ranges[name] && !selections[name] && !validThemeValue(draft.section, name, value)) return;
    this.paintTheme();
  },

  async pickThemePhoto() {
    const draft = this.themeDraft;
    if (!draft || draft.section !== 'app' || this.data.busy || this.data.themeLoading) return;
    this.setData({ themeLoading: true, message: '' });
    try {
      const { data, mime, preview } = await this.readSelectedPhoto({ width: 760, quality: 56, maximum: 330_000 });
      if (this.themeDraft !== draft || this.data.panel !== 'theme') return;
      draft.background = { data, mime };
      this.setData({ themePhoto: preview });
    } catch (error) {
      if (!String(error.errMsg ?? '').includes('cancel') && this.data.panel === 'theme') {
        this.setData({ message: error.message || t('无法读取背景图。') });
      }
    } finally { if (this.themeDraft === draft) this.setData({ themeLoading: false }); }
  },

  removeThemePhoto() {
    if (this.data.themeLoading || !this.themeDraft) return;
    this.themeDraft.background = null;
    this.setData({ themePhoto: '' });
  },

  resetTheme() {
    const { section, mode } = this.themeDraft;
    this.themeDraft.values = themeValues({ ...this.data.preferences, appearance: {} }, section, mode);
    this.themeDraft.changes = {};
    this.themeDraft.invalid = {};
    this.themeDraft.reset = true;
    if (section === 'app') this.removeThemePhoto();
    this.paintTheme();
  },

  async saveTheme() {
    const draft = this.themeDraft;
    if (!draft || this.data.busy || this.data.themeLoading) return;
    if (Object.keys(draft.invalid ?? {}).length) return this.setData({ message: t('颜色请填写六位十六进制值，例如 #A33E28。') });
    const { section, mode, changes, background, reset } = draft;
    this.setData({ busy: true, message: '' });
    try {
      const preferences = await this.client.request('/appearance', 'PUT', { section, mode, changes, background, reset });
      this.themeDraft = null;
      this.setData({ preferences });
      this.paintAccountPreview();
      this.returnAccount('已保存主题');
      void this.syncAppearance(preferences);
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  }
};
