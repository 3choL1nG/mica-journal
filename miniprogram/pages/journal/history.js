const { recordPrice } = require('../../lib/mica-kit');
const { stockArtwork } = require('../../lib/artwork');
const { t, calendarDate: dayTitle, recorderText, specText } = require('../../lib/i18n');

module.exports = {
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
    // Keep the complete month in the controller for posters and date navigation.
    const groups = cells.filter((cell) => cell.date && (cell.date === day || cell.items.length)).reverse();
    let remaining = this.journalLimit ?? 6;
    const history = [];
    let historyMore = false;
    for (const { date, items } of groups) {
      if (remaining <= 0) {
        historyMore = true;
        break;
      }
      const records = items.slice(0, remaining).map(format);
      if (records.length < items.length) historyMore = true;
      history.push({ date, title: (date === today ? t('今天 · ') : '') + dayTitle(date), total: items.length, records });
      remaining -= records.length;
    }
    return { historyMore, dayLabel: (day === today ? t('今天 · ') : '') + dayTitle(day),
      entries: history.find(({ date }) => date === day)?.records ?? [], history };
  },

  moreJournal() {
    if (this.data.panel !== 'journal' || !this.data.historyMore || this.data.refreshing) return;
    this.journalLimit += 16;
    this.renderDay();
  },
  renderDay() {
    const data = this.journalDay(this.data.day);
    this.setData(data, () => this.watchJournalPictures(data.history));
  },

  selectDay(event) {
    this.showJournalDate(event.currentTarget.dataset.date);
  },
  showJournalDate(date, duration = 180) {
    if (date && this.result?.month === this.data.month && date.startsWith(this.data.month + '-') &&
        this.data.panel === 'journal' && this.data.person === this.data.shownPerson) {
      const preceding = this.result.cells.reduce((sum, cell) => sum + (cell.date > date ? cell.items.length : 0), 0);
      this.journalLimit = Math.max(this.journalLimit, preceding + 12);
      const next = this.journalDay(date);
      this.setData({ day: date, ...next }, () => {
        this.watchJournalPictures(next.history);
        wx.pageScrollTo?.({ selector: '#date-' + date, duration });
      });
    }
  },

  onReachBottom() {
    if (this.data.panel === 'journal') return this.moreJournal();
    if (this.data.panel === 'brand-management') return this.moreManagedBrands();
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
    const url = '/history?start=' + start + '&end=' + end + '&person=' + person + '&page=1&reset=1' +
      (query ? '&q=' + encodeURIComponent(query) : '') + (missing ? '&missing=' + encodeURIComponent(missing) : '');
    let target = append ? 0 : this.data[field]?.length ?? 0;
    let cursor = append ? this.data[next] : '';
    let offset = append ? this.data[field].length : 0;
    const seen = new Set(append ? this.data[field].map(({ id }) => id) : []);
    let reset = false;
    this.setData({ [loading]: true, message: '' });
    try {
      do {
        const data = await this.client.request(url + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
        if (!current()) return;
        if (data.reset) {
          // A shared edit invalidated the snapshot. Replace, then refill the visible pages once.
          target = reset ? 0 : Math.max(target, offset + data.records.length);
          reset = true;
          offset = 0;
          seen.clear();
        }
        const records = data.records.filter((record) => {
          if (seen.has(record.id) || (missing && record[missing] != null)) return false;
          seen.add(record.id);
          return true;
        });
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
    if (this.data.day === date) this.showJournalDate(date);
  }
};
