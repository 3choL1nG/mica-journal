(function () {
  const skins = [
    { value: 'brick', key: 'soft', label: '软萌猫咪手帐' },
    { value: 'plum', key: 'comic', label: '咖啡漫画' },
    { value: 'forest', key: 'oil', label: '窗边油画' }
  ];
  const palettes = {
    soft: {
      paper: {
        ground: '#faf2e6', paper: '#fff9ef', ink: '#3b2d24', muted: '#6d594a', rule: '#e0ceb9',
        accent: '#45623b', tint: '#f0e5d6', lift: '#f6eadb', wash: '#dfe5ca', action: '#45623b', tile: '#f8eddd'
      },
      night: {
        ground: '#28251f', paper: '#342e26', ink: '#f2e5d2', muted: '#c6b49e', rule: '#625548',
        accent: '#b6c69a', tint: '#3b352a', lift: '#39332b', wash: '#454b36', action: '#b6c69a', tile: '#3b352d'
      }
    },
    comic: {
      paper: {
        ground: '#fff2de', paper: '#fff8eb', ink: '#3a2016', muted: '#6d4937', rule: '#dfc09e',
        accent: '#a83320', tint: '#f4dbbd', lift: '#f7e5ce', wash: '#f6dac3', action: '#ff962f', tile: '#f9e5ca'
      },
      night: {
        ground: '#2d211b', paper: '#3b2a22', ink: '#ffebd0', muted: '#d1a991', rule: '#745545',
        accent: '#f1a17d', tint: '#4c3327', lift: '#442e25', wash: '#54362b', action: '#ffa75b', tile: '#472f25'
      }
    },
    oil: {
      paper: {
        ground: '#f7ebd8', paper: '#fff6e8', ink: '#292c1a', muted: '#655944', rule: '#d8c6aa',
        accent: '#3f5229', tint: '#eee0ca', lift: '#f3e6d2', wash: '#e7e9cf', action: '#2d491d', tile: '#f2e4cf'
      },
      night: {
        ground: '#24261f', paper: '#303128', ink: '#eee4cd', muted: '#c5baa2', rule: '#565043',
        accent: '#a9b282', tint: '#3a3a2e', lift: '#35362a', wash: '#3f442f', action: '#a9b282', tile: '#35362a'
      }
    }
  };

  function skinFor(accent) {
    return skins.find((skin) => skin.value === accent) ?? skins[0];
  }

  function paletteFor(prefs, mode) {
    return palettes[skinFor(prefs.accent).key][mode];
  }

  const modes = ['paper', 'night'];
  const fonts = { system: 'system-ui,sans-serif', serif: 'Georgia,serif', mono: 'monospace' };
  const ranges = { height: [36, 88], radius: [0, 24], textSize: [11, 22] };
  const selections = { nav: ['fill', 'line', 'text'], font: Object.keys(fonts) };
  const descriptions = {
    app: [['ground', '界面背景色'], ['paper', '卡片颜色'], ['ink', '正文颜色'],
      ['rule', '分隔线颜色'], ['accent', '主题颜色'], ['nav', '底栏选中样式']],
    calendar: [['ground', '日历底色'], ['tile', '日期格颜色'], ['ink', '日期文字颜色'],
      ['accent', '日历强调色'], ['height', '格高'], ['radius', '格子圆角'], ['textSize', '日期字号'], ['font', '日期字体']]
  };

  function themeValues(prefs = {}, section, mode) {
    const { ground, paper, ink, rule, accent, tile } = paletteFor(prefs, mode);
    const baseline = section === 'app' ? { ground, paper, ink, rule, accent, nav: 'fill' } :
      { ground, tile, ink, accent, height: 46, radius: 13, textSize: 15, font: 'system' };
    if (section === 'calendar' && skinFor(prefs.accent).key === 'comic') baseline.radius = 10;
    if (section === 'calendar') {
      if (prefs.tileSize === 'compact') baseline.height = 44;
      if (prefs.tileSize === 'roomy') baseline.height = 88;
      if (prefs.tileShape === 'square') baseline.radius = 0;
      if (prefs.tileShape === 'round') baseline.radius = 15;
    }
    return { ...baseline, ...prefs.appearance?.[mode]?.[section] };
  }

  function onColor(hex) {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const linear = rgb.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] > 0.179 ? '#17120f' : '#fffaf5';
  }

  function declarations(vars) {
    return Object.entries(vars).map(([key, value]) => '--' + key + ':' + value).join(';');
  }

  function styleFor(section, values, size = (n) => n + 'px') {
    const vars = section === 'app' ? {
      'mica-ground': values.ground, 'mica-paper': values.paper, 'mica-ink': values.ink,
      'mica-rule': values.rule, 'mica-accent': values.accent, 'mica-on-accent': onColor(values.accent)
    } : {
      'mica-cal-ground': values.ground, 'mica-cal-tile': values.tile, 'mica-cal-ink': values.ink,
      'mica-cal-accent': values.accent, 'mica-cal-on-accent': onColor(values.accent), 'mica-cal-height': size(values.height), 'mica-cal-radius': size(values.radius),
      'mica-cal-size': size(values.textSize), 'mica-cal-font': fonts[values.font]
    };
    return declarations(vars);
  }

  function themeView(prefs = {}, size) {
    const mode = prefs.theme === 'night' ? 'night' : 'paper';
    const calendarMode = modes.includes(prefs.calendarTheme) ? prefs.calendarTheme : mode;
    const app = themeValues(prefs, 'app', mode);
    const appBase = paletteFor(prefs, mode);
    const calendarBase = paletteFor(prefs, calendarMode);
    const paletteStyle = declarations({
      ...Object.fromEntries(Object.entries(appBase).map(([key, color]) => ['skin-' + key, color])),
      'skin-on-accent': onColor(appBase.accent), 'skin-on-action': onColor(appBase.action),
      'skin-date-ground': calendarBase.ground, 'skin-date-tile': calendarBase.tile,
      'skin-date-paper': calendarBase.paper, 'skin-date-rule': calendarBase.rule, 'skin-date-ink': calendarBase.ink,
      'skin-date-muted': calendarBase.muted, 'skin-date-accent': calendarBase.accent,
      'skin-date-on-accent': onColor(calendarBase.accent), 'skin-date-wash': calendarBase.wash
    });
    return {
      skin: skinFor(prefs.accent).key, paletteStyle,
      appStyle: prefs.appearance?.[mode]?.app ? styleFor('app', app, size) : '',
      calendarStyle: prefs.appearance?.[calendarMode]?.calendar ? styleFor('calendar', themeValues(prefs, 'calendar', calendarMode), size) : '',
      nav: app.nav, background: prefs.backgrounds?.[mode] ? backgroundPath(mode, prefs.backgrounds[mode]) : ''
    };
  }

  function backgroundPath(mode, revision) {
    return '/appearance/background?mode=' + mode + '&v=' + encodeURIComponent(revision);
  }

  function validThemeValue(section, key, value) {
    if (!descriptions[section]?.some(([name]) => name === key)) return false;
    if (selections[key]) return selections[key].includes(value);
    if (ranges[key]) return Number.isInteger(value) && value >= ranges[key][0] && value <= ranges[key][1];
    return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
  }

  const kit = { modes, skins, skinFor, descriptions, ranges, selections, fonts, themeValues, styleFor, themeView, validThemeValue, backgroundPath };
  if (typeof module === 'object' && module.exports) module.exports = kit;
  else globalThis.micaAppearance = kit;
}());
