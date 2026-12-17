(function () {
  const dictionaries = typeof module === 'object' && module.exports ? require('./locale-messages') : globalThis.micaLocaleMessages;
  const options = [
    { value: 'auto', label: '跟随系统' },
    { value: 'zh-CN', label: '简体中文' },
    { value: 'zh-TW', label: '繁體中文' },
    { value: 'en', label: 'English' }
  ];
  const builtInSpecs = new Set([
    '标准份', '一杯', '1盒', '小杯', '中杯', '大杯', '特大杯', '超大杯', '咖啡', '奶茶', '茶饮', '饮品', '水', '酒水', '未分类',
    '正常甜', '少糖', '半糖', '无糖', '标准糖', '不另外加糖', '常温', '热', '冰',
    '少冰', '去冰', '标准冰', '正常冰', '珍珠', '椰果', '布丁', '奶盖'
  ]);
  let language = 'zh-CN';

  function chooseLanguage(preferred, system = 'zh-CN') {
    if (preferred === 'en' || preferred === 'zh-TW' || preferred === 'zh-CN') return preferred;
    const lower = String(system).replace(/_/g, '-').toLowerCase();
    if (/^zh-(?:tw|hk|mo|hant)(?:-|$)/.test(lower)) return 'zh-TW';
    return /^en(?:-|$)/.test(lower) ? 'en' : 'zh-CN';
  }

  function setLanguage(value) { language = chooseLanguage(value); }
  function getLanguage() { return language; }
  function messages(value = language) { return dictionaries[value] ?? {}; }

  function t(label, value = language) {
    if (typeof label !== 'string') return label;
    const word = label.trim();
    const dictionary = messages(value);
    if (!Object.prototype.hasOwnProperty.call(dictionary, word)) return label;
    const offset = label.indexOf(word);
    const before = label.slice(0, offset), after = label.slice(offset + word.length);
    const translation = dictionary[word];
    const initial = before ? translation.trimStart() : translation;
    return before + (after ? initial.trimEnd() : initial) + after;
  }

  function errorText(message, locale = language) {
    const localized = t(message, locale);
    if (localized !== message || typeof message !== 'string') return localized;
    const length = /^请填写有效的([^，]+)，最多 (\d+) 个字符。$/.exec(message);
    if (length) {
      const field = t(length[1], locale);
      if (locale === 'en') return 'Enter a valid value for ' + field + ' (max. ' + length[2] + ' characters).';
      if (locale === 'zh-TW') return '請填寫有效的' + field + '，最多 ' + length[2] + ' 個字元。';
      return message;
    }
    const field = /^请填写有效的(.+)。$/.exec(message)?.[1];
    if (!field) return message;
    if (locale === 'en') return 'Enter a valid value for ' + t(field, locale) + '.';
    return locale === 'zh-TW' ? '請填寫有效的' + t(field, locale) + '。' : message;
  }

  function calendarDate(date, locale = language, kind = 'day') {
    const [y, m, d] = date.split('-').map(Number);
    if (kind === 'month') {
      if (locale === 'en') return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + y;
      return y + '年' + m + '月';
    }
    if (locale === 'en') return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + d;
    return m + '月' + d + '日';
  }

  function weekdayNames(locale = language, first = 1) {
    const days = locale === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '一', '二', '三', '四', '五', '六'];
    return [...days.slice(first), ...days.slice(0, first)];
  }

  function lunarText(label, locale = language) {
    if (!label || locale === 'zh-CN') return label;
    if (locale === 'zh-TW') return label.replace(/闰/g, '閏').replace(/腊/g, '臘');
    const digits = '一二三四五六七八九十';
    const last = label.slice(-1);
    if (label === '二十') return '20';
    if (label === '三十') return '30';
    if (label.startsWith('初')) return String(digits.indexOf(last) + 1);
    if (label === '十') return '10';
    if (label.startsWith('十')) return String(11 + digits.indexOf(last));
    if (label.startsWith('廿')) return String(21 + digits.indexOf(last));
    const name = label.replace(/^(闰|閏)/, '');
    const month = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月',
      '冬月', '腊月'].indexOf(name) + 1;
    return month ? (name === label ? 'M' : 'Leap M') + month : label;
  }

  function drinkCount(count, locale = language) {
    return locale === 'en' ? count + (count === 1 ? ' drink' : ' drinks') : count + ' 杯';
  }

  function photoCount(count, locale = language) {
    return locale === 'en' ? count + (count === 1 ? ' photo' : ' photos') :
      count + (locale === 'zh-TW' ? ' 張照片' : ' 张照片');
  }

  function drinkerText(name, locale = language) {
    return locale === 'en' ? 'Drinker: ' + name : name + t('饮用', locale);
  }

  function recorderText(name, locale = language) {
    return locale === 'en' ? 'Logged by ' + name : name + t('记录', locale);
  }

  function specText(label, locale = language) { return builtInSpecs.has(label) ? t(label, locale) : label; }
  function specMessages(locale = language) {
    return Object.fromEntries([...builtInSpecs].map((label) => [label, t(label, locale)]));
  }

  function stampMembers(members) {
    const marks = members.map(({ name }) => Array.from(name.trim()).filter((symbol) => /[\p{L}\p{N}]/u.test(symbol)));
    const tails = marks.map((symbols) => symbols.at(-1));
    const heads = marks.map((symbols) => symbols[0]);
    const preferred = heads.map((symbol, index) => symbol?.toLowerCase() !== symbol?.toUpperCase() ? symbol.toUpperCase() : tails[index]);
    const unique = (symbols) => symbols.every(Boolean) &&
      new Set(symbols.map((symbol) => symbol.normalize('NFKC').toUpperCase())).size === members.length;
    const initials = unique(preferred) ? preferred : unique(heads) ? heads : unique(tails) ? tails : members.map(({ id }) => id.toUpperCase());
    return members.map((member, index) => ({ ...member, stamp: initials[index] }));
  }

  function markOwners(items, marks) {
    const key = (title) => title.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
    const groups = new Map(marks.map((mark) => [key(mark.title), new Set()]));
    if (groups.size !== marks.length) return null;
    for (const item of items) {
      const people = groups.get(key(item.mark.title));
      if (!people) return null;
      people.add(item.drinkerId);
    }
    return marks.map((mark) => ({ ...mark, owners: [...groups.get(key(mark.title))].sort() }));
  }

  const kit = { stampMembers, markOwners, options, chooseLanguage, setLanguage, getLanguage, messages, t, errorText, calendarDate, weekdayNames,
    lunarText, drinkCount, photoCount, drinkerText, recorderText, specText, specMessages };
  if (typeof module === 'object' && module.exports) module.exports = kit;
  else globalThis.micaI18n = kit;
}());
