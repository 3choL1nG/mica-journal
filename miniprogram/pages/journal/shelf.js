const { t } = require('../../lib/i18n');

const managerBatch = 24;
const emptyShelf = { hidden: [], order: [] };
const popular = ['喜茶', '奈雪的茶', '霸王茶姬', '古茗', '瑞幸咖啡', '幸运咖', '库迪咖啡', '星巴克',
  '麦咖啡', '肯德基', 'M Stand', '柠季', '茶百道', '一点点', '蜜雪冰城', '甜啦啦'];
const rank = new Map(['', ...popular].map((name, index) => [name, index]));
const needle = (name) => name.trim().normalize('NFKC').toLowerCase();

function orderedBrands(names, order = []) {
  const positions = new Map(order.map((name, index) => [name, index]));
  return [...names].sort((a, b) => (positions.get(a) ?? Infinity) - (positions.get(b) ?? Infinity) ||
    (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity) || a.localeCompare(b, 'zh-CN'));
}

module.exports = {
  orderedBrands,
  bannerBrands(brands, shelf) {
    return popular.filter((name) => !shelf?.hidden?.includes(name)).map((name) => brands.get(name)).filter(Boolean).slice(0, 5)
      .map(({ name, mark }) => ({ name, mark }));
  },

  readMemberCatalog(person, force = false) {
    const cache = this.memberCatalogs ??= new Map();
    const hit = cache.get(person);
    if (!force && hit && (!hit.updated || Date.now() - hit.updated < 30_000)) return hit.pending;
    const entry = { updated: 0 };
    entry.pending = this.client.request('/catalog?person=' + encodeURIComponent(person) + '&view=mobile').then((catalog) => {
      entry.updated = Date.now();
      return catalog;
    }, (error) => {
      if (cache.get(person) === entry) cache.delete(person);
      throw error;
    });
    cache.set(person, entry);
    return entry.pending;
  },
  invalidateMemberCatalog(person) { this.memberCatalogs?.delete(person); },

  toggleLibrarySearch() {
    if (this.data.librarySearchOpen) {
      this.clearLibrarySearch();
      this.setData({ librarySearchOpen: false, librarySearchFocus: false });
    } else this.setData({ librarySearchOpen: true, librarySearchFocus: true });
  },
  blurLibrarySearch() { this.setData({ librarySearchFocus: false }); },

  openBrandManagement() {
    if (!this.data.libraryOwn || !this.libraryIndex || this.data.busy) return;
    this.libraryTop = this.pageTop;
    const { hidden, order } = this.libraryIndex.catalog.shelf ?? emptyShelf;
    this.managerLimit = managerBatch;
    this.brandManager = { hidden: [...hidden], order: orderedBrands(this.libraryIndex.names, order) };
    this.setData({ panel: 'brand-management', managerQuery: '', managerDirty: false, message: '' }, () => this.scrollEditor());
    this.paintBrandManagement();
  },
  paintBrandManagement() {
    if (!this.brandManager) return;
    const { order, hidden } = this.brandManager;
    const query = needle(this.data.managerQuery);
    const managerRows = [];
    for (const [index, name] of order.entries()) {
      const { id, mark, aliases = [] } = this.libraryIndex.brands.get(name) ?? {};
      if (query && ![name || t('无品牌'), ...aliases].some((label) => needle(label).includes(query))) continue;
      if (managerRows.length === this.managerLimit) return this.setData({ managerRows, managerHasMore: true });
      managerRows.push({ name, mark, id, shown: !hidden.includes(name), position: index + 1 });
    }
    this.setData({ managerRows, managerHasMore: false });
  },
  moreManagedBrands() {
    if (!this.data.managerHasMore || !this.brandManager) return;
    this.managerLimit += managerBatch;
    this.paintBrandManagement();
  },
  managedActions(event) {
    const manager = this.brandManager;
    if (this.data.busy || !manager) return;
    const { brand } = event.currentTarget.dataset;
    const index = manager.order.indexOf(brand);
    const actions = [];
    if (this.libraryIndex.brands.get(brand)?.id) actions.push(['编辑品牌', () => this.editLibraryBrand(event)]);
    if (index > 0) {
      actions.push(['置顶', () => this.moveManagedBrand(event, -index)]);
      actions.push(['上移', () => this.moveManagedBrand(event, -1)]);
    }
    if (index >= 0 && index < manager.order.length - 1) actions.push(['下移', () => this.moveManagedBrand(event, 1)]);
    if (index >= 0 && manager.order.length > 1) actions.push(['移动到指定位置', () => {
      wx.showModal({ title: t('移动到指定位置'), editable: true, placeholderText: '1 – ' + manager.order.length,
        success: ({ confirm, content }) => {
          if (!confirm || this.brandManager !== manager || this.data.busy || this.data.panel !== 'brand-management') return;
          const position = Number(content);
          if (!Number.isInteger(position) || position < 1 || position > manager.order.length) {
            return wx.showToast({ icon: 'none', title: t('请输入有效序号') });
          }
          this.moveManagedBrand(event, position - 1 - manager.order.indexOf(brand));
        }
      });
    }]);
    if (!actions.length) return;
    wx.showActionSheet({
      itemList: actions.map(([label]) => t(label)),
      success: ({ tapIndex }) => {
        if (manager === this.brandManager && this.data.panel === 'brand-management' && !this.data.busy) actions[tapIndex]?.[1]();
      }
    });
  },
  searchManagedBrands(event) {
    this.managerLimit = managerBatch;
    this.setData({ managerQuery: event.detail.value });
    this.paintBrandManagement();
  },
  clearManagedSearch() { this.searchManagedBrands({ detail: { value: '' } }); },
  changeBrandVisibility(event) {
    if (!this.brandManager || this.data.busy) return;
    const { brand } = event.currentTarget.dataset;
    const hidden = this.brandManager.hidden;
    this.brandManager.hidden = hidden.includes(brand) ? hidden.filter((name) => name !== brand) : [...hidden, brand];
    this.setData({ managerDirty: true });
    this.paintBrandManagement();
  },
  moveManagedBrand(event, offset) {
    if (!this.brandManager || this.data.busy) return;
    const { brand, delta } = event.currentTarget.dataset;
    const { order } = this.brandManager;
    const from = order.indexOf(brand), to = from + (offset ?? Number(delta));
    if (from < 0 || !Number.isInteger(to) || to === from || to < 0 || to >= order.length) return;
    order.splice(from, 1);
    order.splice(to, 0, brand);
    if (to === this.managerLimit && !this.data.managerQuery) this.managerLimit += managerBatch;
    if (to === 0) this.scrollEditor();
    this.setData({ managerDirty: true });
    this.paintBrandManagement();
  },
  async saveBrandManagement() {
    if (!this.brandManager || !this.data.libraryOwn || this.data.busy) return;
    this.setData({ busy: true, message: '' });
    try {
      const { brandShelf } = await this.client.request('/preferences', 'PUT', { brandShelf: this.brandManager });
      this.libraryIndex.catalog.shelf = brandShelf;
      this.libraryIndex.pinned = null;
      this.setData({ libraryBanner: this.bannerBrands(this.libraryIndex.brands, brandShelf) });
      this.invalidateMemberCatalog(this.data.user.id);
      this.returnFromBrandManagement();
      wx.showToast({ title: t('已保存'), icon: 'success' });
    } catch (error) { this.report(error, false); }
    finally { this.setData({ busy: false }); }
  },
  returnFromBrandManagement() {
    this.brandManager = null;
    this.setData({ panel: 'library', managerRows: [], managerDirty: false, message: '' },
      () => this.restoreLibrary(this.libraryTop));
    this.filterLibrary();
  },
  closeBrandManagement() {
    if (!this.data.managerDirty) return this.returnFromBrandManagement();
    wx.showModal({ title: t('放弃调整？'),
      success: ({ confirm }) => { if (confirm) this.returnFromBrandManagement(); } });
  }
};
