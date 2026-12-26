// Lucian UX/UI Prompt #062 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#062
// Lucian UX/UI Prompt #250, #267 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/
// Lucian UX/UI Prompt #035, #071 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/
// Lucian UX/UI Prompt #339 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#339
// Lucian UX/UI Prompt #015 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#015
// Lucian UX/UI Prompt #061 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#061
// Lucian UX/UI Prompt #004 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#004
// Lucian UX/UI Prompt #030 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#030
// Lucian UX/UI Prompt #324 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#324
// Lucian UX/UI Prompt #062 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#062
// Lucian UX/UI Prompt #092 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#092
// Lucian UX/UI Prompt #095 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#095
// Lucian UX/UI Prompt #099 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#099
// Lucian UX/UI Prompt #044 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#044
// Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039
// Lucian UX/UI Prompt #042 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#042
// Lucian UX/UI Prompt #025 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#025
// Lucian UX/UI Prompt #070 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#070
import './mica-kit.js';
import './locale-messages.js';
import './i18n.js';
import './appearance.js';
import { applyLanguage, htmlWord } from './localize.js';
import { bindAppearance } from './appearance-ui.js';
import { bindExtras, displaySettings, fillPickers, paintAnnual, paintQuickTags } from './extra.js';

const appBase = new URL('./', import.meta.url).pathname.slice(0, -1);

const { guideSteps, iconSections, tagGroups, tagGroupOrder, moveTagGroup, totalMoney, recordPrice, drinkArtwork, productPictureLabel, catalogEntries, clearBackdrop, hasDraftContent, willCollectDrink, periodRange, statsDisplay, statsNutrition, spendTrend, scopedTrend, albumPhotos, paintOwnerStamp, nutritionLabels, chooseVariant, standardVariants, cupOptions, groupBrands, posterPaper, paintPosterImage, lunarLabel, entryCalendar, nutritionSummary, findNutrition, getNutritionById, matchesNutritionRecipe, detachNutrition, nutritionFields, recipeFields } = globalThis.micaKit;
const element = (id) => document.getElementById(id);
const { t, getLanguage, chooseLanguage, calendarDate, weekdayNames, lunarText, drinkCount, photoCount, drinkerText, recorderText, specText, stampMembers, markOwners } = globalThis.micaI18n;
const loginForm = element('login-form');
const recordForm = element('record-form');
const editor = element('editor');
const rootNavigation = element('main-navigation');
const rootTabs = { 'nav-calendar': null, 'show-stats': 'stats-dialog', 'show-library': 'library-dialog', 'nav-account': 'account-dialog' };
const navigationKey = crypto.randomUUID();
const rootOffsets = new Map();
let navigation = { key: navigationKey, index: 0, tab: 'nav-calendar', layers: [] };
history.replaceState(navigation, '');

function updateNavigation(tab, layers, push = false, entry = layers.includes('editor') && state.form
  ? { stage: state.form.stage, brand: state.form.pickerBrand }
  : null) {
  navigation = { key: navigationKey, index: navigation.index + Number(push), tab, layers, entry };
  history[push ? 'pushState' : 'replaceState'](navigation, '');
}

function openDialog(dialog, tab) {
  dialog.showModal();
  if (!state.session) return;
  if (tab) updateNavigation(tab, [], tab !== navigation.tab);
  else updateNavigation(navigation.tab, [
    ...navigation.layers.filter((id) => element(id).open), dialog.id
  ], true);
}

function rememberRoot(dialog = element(rootTabs[navigation.tab])) {
  if (dialog && !dialog.open) return;
  rootOffsets.set(navigation.tab, dialog?.scrollTop ?? window.scrollY);
}

window.addEventListener('popstate', (event) => {
  const target = event.state;
  if (!state.session || target?.key !== navigationKey) return;
  const layers = target.layers.filter((id) => navigation.layers.includes(id) && element(id).open);
  const currentLayers = navigation.layers.filter((id) => element(id).open);
  const entry = layers.includes('editor') ? target.entry : null;
  const stageChanged = Boolean(entry && state.form &&
    (state.form.stage !== entry.stage || (entry.stage === 'drink' && state.form.pickerBrand !== entry.brand)));
  if (target.index < navigation.index && target.index > 0 &&
      target.tab === navigation.tab && !stageChanged && currentLayers.join() === layers.join()) {
    navigation = { ...target, layers };
    history.back();
    return;
  }
  const currentRoot = element(rootTabs[navigation.tab]);
  const nextRoot = element(rootTabs[target.tab]);
  const leaving = currentLayers.filter((id) => !layers.includes(id)).reverse().map(element);
  if (currentRoot?.open && currentRoot !== nextRoot) leaving.push(currentRoot);
  if ((stageChanged && state.form.busy) ||
      leaving.some((dialog) => !dialog.dispatchEvent(new Event('cancel', { cancelable: true })))) {
    navigation = { ...navigation, index: target.index };
    updateNavigation(navigation.tab, currentLayers, true);
    return;
  }
  rememberRoot(currentRoot);
  navigation = target;
  updateNavigation(target.tab, layers, false, entry);
  for (const dialog of leaving) dialog.close();
  if (stageChanged) setEntryStage(entry.stage, { back: true, restore: entry });
  if (nextRoot && !nextRoot.open) nextRoot.showModal();
  placeRootTabs(target.tab, nextRoot);
  requestAnimationFrame(() => {
    if (navigation.tab !== target.tab) return;
    const top = rootOffsets.get(target.tab) ?? 0;
    if (nextRoot) nextRoot.scrollTop = top;
    else window.scrollTo({ top });
  });
});
function placeRootTabs(active, dialog) {
  if (dialog) dialog.append(rootNavigation);
  else element('navigation-home').before(rootNavigation);
  for (const id of Object.keys(rootTabs)) {
    const control = element(id);
    control.classList.toggle('is-current', id === active);
    if (id === active) control.setAttribute('aria-current', 'page');
    else control.removeAttribute('aria-current');
  }
}
const state = { session: null, month: '', person: 'all', day: '', monthResult: null, form: null, monthRequest: 0 };
const cupFields = ['volume', 'sugar', 'energy', 'caffeine'];
const specFields = ['time', 'rating', 'sweetness', 'temperature', 'toppings', 'category', 'place', 'currency', 'icon', 'nutritionReference', 'pictureId', ...cupFields];
const fields = ['drinkName', 'brand', 'cup', 'date', 'amount', 'notes', ...specFields];
let dateFormatter, dateLocale;
function dateLabel(value) {
  if (dateLocale !== getLanguage()) {
    dateLocale = getLanguage();
    dateFormatter = new Intl.DateTimeFormat(dateLocale, { timeZone: 'UTC', month: 'long', day: 'numeric', weekday: 'long' });
  }
  return dateFormatter.format(new Date(value + 'T00:00:00Z'));
}
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const shanghaiToday = () => new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
const selectedEntryDate = () => state.day && state.day !== state.session?.today ? state.day : shanghaiToday();
const journalMember = (id) => state.session?.members.find((member) => member.id === id);
const memberName = (id) => journalMember(id)?.name ?? '';
const mediaCredit = (record) => '<span class="owner-badge">' + personStamp(record.drinkerId) + '<b>' +
  text(drinkerText(memberName(record.drinkerId))) + '</b></span>' +
  (record.drinkerId === record.recorderId ? '' : '<small class="owner-recorder">' + text(recorderText(memberName(record.recorderId))) + '</small>');
const text = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
function personStamp(id) {
  const member = state.session?.members.find((item) => item.id === id);
  return member ? '<span class="person-stamp ' + (id === 'b' ? 'b' : 'a') + '" aria-hidden="true">' + text(member.stamp) + '</span>' : '';
}
function ownerBadge(id) {
  return '<span class="owner-badge">' + personStamp(id) + '<b>' + text(memberName(id)) + '</b></span>';
}
const marker = (id) => '<span class="dot ' + (id === 'b' ? 'b' : 'a') + '" aria-hidden="true"></span>';
function brandMark(mark) {
  if (!mark) return '';
  const title = mark.title === '未填品牌' ? t('未填品牌') : mark.title;
  const label = mark.title === '未填品牌' ? t('未填') : mark.label;
  const image = mark.image ? '<img loading="lazy" src="' + text(appBase + mark.image) + '" alt="' + text(title) + '">' : text(label);
  const description = mark.generated ? title + ' · ' + t('原创品牌章') : title;
  return '<span title="' + text(description) + '" class="brand-mark tone-' + text(mark.tone) + (mark.generated ? ' is-stamp' : '') +
    (mark.frameless ? ' bare-logo' : '') + '">' + image + '</span>';
}

const optionButton = (label, index, kind) => '<button class="button outline" type="button" data-' + kind +
  '="' + index + '">' + text(label) + '</button>';

function report(id, message = '') {
  const area = element(id);
  area.textContent = t(message);
  area.hidden = !message;
}

const notifications = element('announcement');
const toasts = [];
const toastDuration = 4500;
const toastIcons = {
  ok: '<svg viewBox="0 0 18 18"><path d="M4 9.4l3.2 3.2L14 5.6"/></svg>',
  info: '<svg viewBox="0 0 18 18"><path d="M3.5 4.5h11v7h-6l-3 2.5v-2.5h-2z"/></svg>',
  err: '<svg viewBox="0 0 18 18"><path d="M9 5v5M9 13h.01"/></svg>'
};
let toastOpen = false, toastFrame, previousToastFocus;

function layoutToasts() {
  let height = 0;
  toasts.forEach(({ node }, index) => {
    node.classList.toggle('back', !toastOpen && index > 0);
    node.style.setProperty('--y', (toastOpen ? -height : -index * 14) + 'px');
    node.style.setProperty('--s', toastOpen ? 1 : 1 - index * .06);
    node.style.zIndex = 50 - index;
    node.inert = !toastOpen && index > 0;
    if (toastOpen) height += node.offsetHeight + 8;
  });
}

function removeToast(toast, direction = 0) {
  if (!toasts.includes(toast)) return;
  toasts.splice(toasts.indexOf(toast), 1);
  const { node } = toast;
  if (node.contains(document.activeElement)) {
    const next = toasts[0]?.node.querySelector('button') ?? previousToastFocus;
    if (next?.isConnected) next.focus({ preventScroll: true });
  }
  node.inert = true;
  node.classList.add('leave');
  if (direction) {
    node.style.setProperty('--dir', direction);
    node.classList.add('side');
  }
  setTimeout(() => node.remove(), 450);
  layoutToasts();
}

function runToastTimer() {
  cancelAnimationFrame(toastFrame);
  if (toastOpen || !toasts.length) return;
  let last = performance.now();
  const tick = (now) => {
    const front = toasts[0];
    if (!front || toastOpen) return;
    if (!front.node.classList.contains('drag')) front.left -= now - last;
    last = now;
    front.node.style.setProperty('--left', Math.max(0, front.left / toastDuration));
    if (front.left <= 0) removeToast(front);
    if (toasts.length) toastFrame = requestAnimationFrame(tick);
  };
  toastFrame = requestAnimationFrame(tick);
}

function openToastStack(open) {
  if (open === toastOpen) return;
  toastOpen = open;
  layoutToasts();
  runToastTimer();
}

notifications.addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') openToastStack(true);
});
notifications.addEventListener('pointerleave', (event) => {
  if (event.pointerType === 'mouse' && !notifications.contains(document.activeElement)) openToastStack(false);
});
notifications.addEventListener('focusin', (event) => {
  if (!notifications.contains(event.relatedTarget)) previousToastFocus = event.relatedTarget;
  openToastStack(true);
});
notifications.addEventListener('focusout', (event) => {
  if (!notifications.contains(event.relatedTarget)) openToastStack(false);
});
notifications.addEventListener('click', (event) => {
  if (!event.target.closest('button') && toasts.length > 1) openToastStack(!toastOpen);
});

function announce(message, kind = 'ok', options = {}) {
  const node = document.createElement('div');
  node.className = 'u070-t enter';
  const color = { ok: 'var(--ux-mint)', info: 'var(--ux-accent)', err: 'var(--ux-danger)' };
  node.style.setProperty('--c', color[kind]);
  node.innerHTML = '<span class="u070-ic" aria-hidden="true">' + toastIcons[kind] +
    '</span><span class="u070-tx"><b></b></span><button class="u070-x" type="button">' +
    '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 3.5l7 7M10.5 3.5l-7 7"/></svg></button>' +
    '<span class="u070-bar" aria-hidden="true"></span>';
  node.querySelector('b').textContent = message;
  const close = node.querySelector('button');
  close.setAttribute('aria-label', t('关闭通知'));
  const toast = { node, left: toastDuration };
  if (options.detail) {
    const detail = document.createElement('small');
    detail.textContent = options.detail;
    node.querySelector('.u070-tx').append(detail);
  }
  if (options.action) {
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'u070-act';
    action.textContent = options.action.label;
    action.onclick = () => {
      removeToast(toast);
      void options.action.run();
    };
    close.before(action);
  }
  if (toasts.length === 3) removeToast(toasts.at(-1));
  notifications.append(node);
  toasts.unshift(toast);
  void node.offsetWidth;
  node.classList.remove('enter');
  notifications.querySelector('[role=status]').textContent = options.detail ? message + ' · ' + options.detail : message;
  layoutToasts();
  runToastTimer();
  close.onclick = () => removeToast(toast);

  let startX, distance = 0;
  node.onpointerdown = (event) => {
    if (event.button !== 0 || event.target.closest('button')) return;
    startX = event.clientX;
    distance = 0;
    node.setPointerCapture(event.pointerId);
    node.classList.add('drag');
  };
  node.onpointermove = (event) => {
    if (startX === undefined) return;
    distance = event.clientX - startX;
    node.style.setProperty('--dx', distance + 'px');
    node.style.setProperty('--o', Math.max(.2, 1 - Math.abs(distance) / 260));
  };
  function endDrag(event) {
    if (startX === undefined) return;
    startX = undefined;
    node.classList.remove('drag');
    if (event.type === 'pointerup' && Math.abs(distance) > 90) removeToast(toast, Math.sign(distance));
    else {
      node.style.removeProperty('--dx');
      node.style.removeProperty('--o');
    }
  }
  node.onpointerup = endDrag;
  node.onpointercancel = endDrag;
}

const authSignal = 'mica:session-change:' + appBase;
let leaving = false;
function announceAccount(member = '') {
  try { localStorage.setItem(authSignal, JSON.stringify({ member, nonce: crypto.randomUUID() })); }
  catch { /* The member precondition also covers blocked storage. */ }
}
function closeStaleSession(reason) {
  if (leaving || !state.session) return;
  if (state.form && !state.form.busy) rememberDraft();
  leaveSession(reason);
}
window.addEventListener('storage', (event) => {
  if (event.key !== authSignal || !state.session) return;
  let member;
  try { member = JSON.parse(event.newValue)?.member; } catch { return; }
  if (member !== state.session.user.id) closeStaleSession('changed');
});

async function api(path, { method = 'GET', body, expectedMember = state.session?.user.id } = {}) {
  if (leaving) throw new Error(t('账号已切换，请重新操作'));
  let response;
  try {
    response = await fetch(appBase + '/api' + path, {
      method, cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { 'Accept-Language': getLanguage(),
        ...(expectedMember ? { 'X-Mica-Member': expectedMember } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw Object.assign(new Error(t('网络连接中断，请稍后重试。')), { status: 0 });
  }
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (response.status === 409 && payload.code === 'MEMBER_CHANGED') closeStaleSession('changed');
  if (response.status === 401 && expectedMember) closeStaleSession('expired');
  if (!response.ok) throw Object.assign(new Error(payload.message || t('操作失败，请稍后重试。')), {
    status: response.status, payload
  });
  return payload;
}

const loginPassword = element('login-password');
const loginEye = element('login-eye');
const loginSubmit = element('login-submit');
let loginPending = false;

function setPasswordVisibility(visible) {
  loginPassword.type = visible ? 'text' : 'password';
  loginEye.setAttribute('aria-pressed', String(visible));
  loginEye.setAttribute('aria-label', t(visible ? '隐藏密码' : '显示密码'));
}
function loginError(message, rejectedCredentials = false) {
  report('login-error', message);
  for (const input of [loginForm.elements.username, loginPassword]) {
    input.closest('.u062-f').classList.toggle('bad', rejectedCredentials);
    if (rejectedCredentials) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'login-error');
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }
}
function leaveSession(reason) {
  if (leaving) return;
  leaving = true;
  document.body.inert = true;
  // A new document also drops outstanding views, private image URLs and in-flight requests.
  const destination = new URL(location.href);
  destination.searchParams.set('session-ended', reason);
  location.replace(destination.href);
}
function signedOut(error = '') {
  state.monthRequest++;
  state.session = null;
  state.form = null;
  state.monthResult = null;
  cancelAnimationFrame(toastFrame);
  toasts.splice(0);
  notifications.querySelectorAll('.u070-t').forEach((toast) => toast.remove());
  notifications.querySelector('[role=status]').textContent = '';
  toastOpen = false;
  previousToastFocus = null;
  displaySettings();
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  element('journal').hidden = true;
  element('account').hidden = true;
  element('main-navigation').hidden = true;
  element('loading').hidden = true;
  element('login').hidden = false;
  applyLanguage();
  loginForm.reset();
  setPasswordVisibility(false);
  const url = new URL(location.href);
  const reason = url.searchParams.get('session-ended');
  if (reason) {
    url.searchParams.delete('session-ended');
    history.replaceState(navigation, '', url);
  }
  report('login-status', reason === 'logout' ? '已退出登录' : '');
  loginError(error || (reason === 'expired' ? '登录已过期，重新登录后可以继续。' : ''));
}

function handle(error, id) {
  if (error.status === 401 && state.session) closeStaleSession('expired');
  else if (!leaving) report(id, error.message);
}

async function start(interactive = false, expectedMember) {
  if (!interactive && new URL(location.href).searchParams.get('session-ended') === 'changed') {
    return signedOut(t('账号已切换，请重新操作'));
  }
  let session;
  try {
    session = await api('/session?include=month', { expectedMember });
    if (expectedMember && session.user.id !== expectedMember) throw new Error(t('账号已切换，请重新操作'));
  } catch (error) {
    if (interactive) throw error;
    return signedOut(error.status === 401 ? '' : error.message);
  }
  session.members = stampMembers(session.members);
  state.session = session;
  applyLanguage(session.preferences?.language);
  displaySettings(session.preferences);
  state.day = session.today;
  state.month = session.today.slice(0, 7);
  state.person = 'all';
  state.monthResult = null;
  element('loading').hidden = true;
  element('login').hidden = true;
  element('journal').hidden = false;
  element('account').hidden = false;
  element('main-navigation').hidden = false;
  element('account-name').textContent = session.user.name;
  element('account-avatar').textContent = Array.from(session.user.name).slice(-1)[0] ?? '咪';
  if (interactive) {
    const receipt = element('signin-receipt');
    receipt.innerHTML = '<span aria-hidden="true">✓</span> ' + htmlWord('登录成功') + ' · ' + ownerBadge(session.user.id);
    receipt.hidden = false;
    element('title').focus({ preventScroll: true });
  }
  const initial = session.month;
  delete session.month;
  await loadMonth(initial);
}

loginEye.onclick = () => setPasswordVisibility(loginPassword.type === 'password');
loginForm.oninput = () => { loginError(); report('login-status'); };
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (loginPending) return;
  const body = Object.fromEntries(new FormData(loginForm));
  loginPending = true;
  loginForm.ariaBusy = 'true';
  loginSubmit.classList.add('busy');
  element('login-submit-label').textContent = t('正在登录…');
  const controls = [...loginForm.elements, element('login-language')];
  for (const control of controls) control.disabled = true;
  loginError();
  report('login-status');
  let rejectedCredentials = false;
  try {
    const { user } = await api('/login', { method: 'POST', body });
    announceAccount(user.id);
    loginPassword.value = '';
    setPasswordVisibility(false);
    await start(true, user.id);
    loginForm.reset();
  } catch (error) {
    rejectedCredentials = error.status === 401;
    if (rejectedCredentials) {
      loginPassword.value = '';
      setPasswordVisibility(false);
      if (!reducedMotion()) loginForm.animate([
        { transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }
      ], { duration: 360, easing: 'ease-out' });
    }
    loginError(error.message, rejectedCredentials);
  } finally {
    loginPending = false;
    for (const control of controls) control.disabled = false;
    loginSubmit.classList.remove('busy');
    loginForm.ariaBusy = 'false';
    element('login-submit-label').textContent = t('登录喂喝奶茶吗');
    if (rejectedCredentials) loginForm.elements.username.focus();
  }
});

const peopleControl = element('people');
function movePeoplePill(control, animate = false) {
  const peoplePill = control.querySelector('.u039-pill');
  const selected = control.querySelector('[aria-pressed="true"],label:has(input:checked)');
  if (!selected?.offsetWidth) return;
  if (!animate) peoplePill.style.transition = 'none';
  peoplePill.style.setProperty('--x', selected.offsetLeft + 'px');
  peoplePill.style.setProperty('--w', selected.offsetWidth + 'px');
  if (!animate) {
    void peoplePill.offsetWidth;
    peoplePill.style.transition = '';
  }
}

new ResizeObserver(() => movePeoplePill(peopleControl)).observe(peopleControl);

function personFilters(animate = false, control = peopleControl, scope = state.person) {
  const people = control === libraryPeople ? state.session.members : [{ id: 'all', name: t('两个人') }, ...state.session.members];
  people.forEach(({ id, name }) => {
    let button = control.querySelector('[data-person="' + id + '"]');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'u039-tab';
      button.dataset.person = id;
      button.innerHTML = '<span class="filter-stamps" aria-hidden="true"></span><span class="person-label"></span>';
      button.setAttribute('aria-controls', control === peopleControl ? 'calendar entries' : control === statsPeople ? 'stats-results' :
        control === libraryPeople ? 'library-content' : control === searchPeople ? 'search-results' : 'album-grid');
      control.append(button);
    }
    button.querySelector('.filter-stamps').innerHTML = (id === 'all' ? state.session.members.map((member) => member.id) : [id]).map(personStamp).join('');
    const label = button.querySelector('.person-label');
    label.textContent = name;
    label.title = name;
    button.setAttribute('aria-pressed', String(id === scope));
    button.tabIndex = id === scope ? 0 : -1;
  });
  movePeoplePill(control, animate);
}

let queuedEntry = false;
function startCalendarEntry() {
  if (!state.session || leaving) return;
  if (state.monthResult?.month !== state.month || state.renderedPerson !== state.person) {
    queuedEntry = true;
    if (!element('refresh').disabled) void loadMonth();
    return;
  }
  requestNewEntry(selectedEntryDate());
}

async function loadMonth(initial) {
  if (!state.session) return;
  const request = ++state.monthRequest;
  const month = state.month;
  const person = state.person;
  const previousPreferences = state.session.preferences;
  const refresh = element('refresh');
  refresh.disabled = true;
  element('calendar').setAttribute('aria-busy', 'true');
  const filtering = Boolean(state.monthResult && (person !== state.renderedPerson || state.monthResult.month !== month));
  for (const region of [element('calendar'), element('entries')]) {
    region.inert = filtering;
    region.classList.toggle('filtering', filtering);
  }
  if (filtering) element('day-week').textContent = t('正在筛选…');
  report('page-error');
  try {
    const result = initial?.month === month ? { ...initial, preferences: previousPreferences } :
      await api('/month?' + new URLSearchParams({ month, person }));
    if (state.monthRequest !== request || !state.session) return;
    state.session.today = result.today;
    if (result.preferences && state.session.preferences === previousPreferences) {
      state.session.preferences = result.preferences;
      if (result.preferences.language !== previousPreferences?.language) applyLanguage(result.preferences.language);
      displaySettings(result.preferences);
      if (!editor.open) fillPickers(result.preferences);
    }
    const previousMonth = state.monthResult?.month;
    const previousPerson = state.renderedPerson;
    state.monthResult = result;
    state.renderedPerson = person;
    if (!result.cells.some((cell) => cell.date === state.day)) {
      state.day = result.today.startsWith(month + '-') ? result.today : month + '-01';
    }
    renderMonth(previousMonth && previousMonth !== month ? (month > previousMonth ? 1 : -1) : 0);
    if (filtering && previousMonth === month && !reducedMotion()) {
      const order = ['all', ...state.session.members.map((member) => member.id)];
      const offset = order.indexOf(person) > order.indexOf(previousPerson) ? 9 : -9;
      for (const region of [element('calendar'), element('entries')]) {
        region.animate([{ transform: 'translateX(' + offset + 'px)', opacity: .72 }, { transform: 'none', opacity: 1 }],
          { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
  } catch (error) {
    if (state.monthRequest !== request) return;
    queuedEntry = false;
    if (state.monthResult) {
      const selected = calendar.querySelector('[aria-pressed=true][data-date]');
      if (selected) state.day = selected.dataset.date;
      state.month = state.monthResult.month;
      state.person = state.renderedPerson;
      personFilters(true);
      renderDay();
    }
    handle(error, 'page-error');
  } finally {
    if (state.monthRequest === request) {
      refresh.disabled = false;
      for (const region of [element('calendar'), element('entries')]) {
        region.inert = false;
        region.classList.remove('filtering');
      }
      element('calendar').removeAttribute('aria-busy');
      if (queuedEntry) {
        queuedEntry = false;
        if (!document.querySelector('dialog[open]')) startCalendarEntry();
      }
    }
  }
}

let calendarMotion;
function renderMonth(direction = 0) {
  element('first-use').hidden = guideFinished();
  const { month, cells, personTotals, summary } = state.monthResult;
  const [year, number] = month.split('-').map(Number);
  const locale = getLanguage();
  element('month').textContent = locale === 'en' ? new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(year, number - 1))) : number + t('月');
  element('calendar-year').textContent = year + (locale === 'en' ? '' : t('年'));
  const summaryMonth = month === state.session.today.slice(0, 7) ? t('本月') :
    locale === 'en' ? calendarDate(month, locale, 'month') : number + t('月');
  element('calendar-summary').textContent = summaryMonth + ' ' + drinkCount(summary.cups);
  document.querySelector('.calendar').dataset.art = state.session.preferences?.calendarArt ?? 'brand';
  element('previous').disabled = month === '2000-01';
  element('next').disabled = month === '2100-12';
  const favorite = summary.favorite;
  const split = state.renderedPerson === 'all' ? '<div class="split">' + state.session.members.map((member) =>
    '<span>' + marker(member.id) + text(member.name) + ' ' + totalMoney(personTotals[member.id]) + '</span>').join('') + '</div>' : '';
  const missing = summary.cups - summary.priced;
  const unknown = missing ? '<small class="unknown">' + missing + (htmlWord(' 杯金额未填') + '</small>') : '';
  element('metrics').innerHTML =
    ('<div class="metric"><span class="metric-label">' + htmlWord('喝了') + '</span><span class="metric-value">') + summary.cups +
      ('</span><small>' + htmlWord('杯') + '</small></div>') +
    ('<div class="metric"><span class="metric-label">' + htmlWord('已记花费') + '</span><span class="metric-value') +
      (summary.priced ? '' : ' word') + '">' + totalMoney(summary) + '</span>' + split + unknown + '</div>' +
    ('<div class="metric"><span class="metric-label">' + htmlWord('最常喝') + '</span><span class="metric-value word" title="') +
      text(favorite?.drinkName) + '">' + text(favorite?.drinkName ?? '—') + '</span></div>';
  personFilters(true);
  const offset = cells.findIndex((cell) => Boolean(cell.date));
  document.querySelector('.week').innerHTML = weekdayNames(getLanguage(), state.monthResult.weekStart).map((label) => '<span>' + label + '</span>').join('');
  element('calendar').innerHTML = cells.map((cell, index) => {
    const weekday = (index + (state.monthResult.weekStart ?? 1)) % 7;
    const weekend = weekday === 0 || weekday === 6 ? ' weekend' : '';
    if (!cell.date) {
      const neighbor = new Date(Date.UTC(year, number - 1, index + 1 - offset)).getUTCDate();
      return '<span class="day empty" aria-hidden="true">' + neighbor + '</span>';
    }
    const english = getLanguage() === 'en';
    const separator = english ? ', ' : '，';
    const labels = cell.people.map(memberName).join(english ? ', ' : '、');
    const count = cell.items.length;
    const label = dateLabel(cell.date) + (count ? separator + drinkCount(count) + separator + labels : t('，暂无记录'));
    const marks = cell.marks ?? [];
    const mode = state.session.preferences?.calendarArt ?? 'brand';
    const lunar = state.session?.preferences?.lunarCalendar === 'on' ? cell.lunar : '';
    const mediaMode = mode === 'photoOnly' ? 'photo' : mode;
    const media = mediaMode === 'photo' ? cell.items.find((item) => item.hasPhoto) :
      mode === 'sticker' ? cell.items.find((item) => item.hasSticker) : null;
    const grouped = mode === 'brand' && marks.length ? markOwners(cell.items, marks) : null;
    const marksLabel = (grouped ?? marks).map(({ title, owners }) =>
      (title === '未填品牌' ? t(title) : title) + (owners?.length ? ' · ' + owners.map(memberName).join('/') : '')).join(separator);
    const brandMode = mode === 'brand';
    const art = brandMode ? (marks.length > 1 ? '<span class="day-logos">' + marks.map(brandMark).join('') + '</span>' : brandMark(marks[0])) : media ? '<img class="tile-media mode-' + mode + '" alt="" loading="lazy" src="' +
      assetOf(media, mediaMode) + '">' : mode === 'count' ? '<b class="tile-count">' +
      (cell.items.length || '') + '</b>' : mode === 'photoOnly' ? '' : marks.map(brandMark).join('');
    const pairs = brandMode && cell.people.length > 1 ? '<span class="day-pair" aria-hidden="true">' +
      cell.people.map((id) => '<i class="dot ' + id + '"></i>').join('') + '</span>' : '';
    return '<button type="button" class="day' + weekend + (marks.length ? ' populated' : '') +
      '" data-tone="' + (mode === 'photoOnly' ? 'plain' : marks[0]?.tone ?? 'plain') +
      '" data-heat="' + (mode === 'count' ? Math.min(cell.items.length, 4) : 0) + '" data-date="' + cell.date + '" aria-label="' +
      text(label + (lunar ? (english ? ', lunar ' : t('，农历')) + lunarText(lunar) : '') +
        (marksLabel ? separator + marksLabel : '')) +
      '" tabindex="' + (cell.date === state.day ? 0 : -1) + '" aria-pressed="' + (cell.date === state.day) + '"' +
      (cell.today ? ' aria-current="date"' : '') +
      '><span class="day-number">' + cell.day + (lunar ? '<small class="lunar-label">' + text(lunarText(lunar)) + '</small>' : '') + '</span>' +
      (!brandMode && count > 1 ? '<small class="day-total" aria-hidden="true">' + (count > 99 ? '99+' : count) + '</small>' : '') +
      '<span class="day-art" aria-hidden="true">' + art + '</span><span class="day-markers" aria-hidden="true">' +
      (brandMode ? '' : cell.people.map(personStamp).join('')) + '</span>' + pairs + '</button>';
  }).join('');
  calendarMotion?.cancel();
  if (direction && !reducedMotion()) {
    calendarMotion = element('calendar').animate([
      { transform: 'translateX(' + direction * 12 + 'px)', opacity: .7 }, { transform: 'none', opacity: 1 }
    ], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  renderDay();
}

function renderEntry(record) {
  const volume = record.volume != null ? record.volume + ' ml' : '';
  const meta = [record.brand, specText(record.cup), volume, specText(record.sweetness), specText(record.temperature),
    record.toppings?.split('、').map((part) => specText(part)).join(' · ')].filter(Boolean).map(text).join(' · ');
  const recorder = record.drinkerId !== record.recorderId ? '<small class="owner-recorder">' + text(recorderText(memberName(record.recorderId))) + '</small>' : '';
  const rating = record.rating ? ('<span class="rating" aria-label="' + htmlWord('喜好评分 ')) + record.rating + (' ' + htmlWord('分') + '">') + '♥'.repeat(record.rating) + '</span>' : '';
  const extras = [record.time, record.place, record.notes].filter(Boolean).map(text).join(' · ');
  const icon = artwork(record, 'entry-icon');
  return '<article class="entry review-card" data-entry-id="' + text(record.id) + '"><button type="button" class="entry-art entry-open" aria-label="' +
    text(t('打开') + record.drinkName) + '" data-record="' + text(record.id) + '">' + icon + brandMark(record.mark) +
    '</button><div><h3><button class="entry-open" type="button" data-record="' + text(record.id) + '">' + text(record.drinkName) +
    '</button></h3><p class="entry-attribution">' + ownerBadge(record.drinkerId) + recorder + '</p>' +
    (meta ? '<p class="entry-meta">' + meta + '</p>' : '') + (extras ? '<p class="entry-note">' + extras + '</p>' : '') +
    '<div class="entry-tools"><button class="button plain" data-photo="' + text(record.id) + '" type="button">' +
    (record.hasPhoto ? t('照片') : t('加照片')) + '</button><button class="button plain" data-poster="' +
    text(record.id) + ('" type="button">' + htmlWord('海报') + '</button></div></div><div class="entry-side"><span class="entry-price') + (record.amountCents === null ? ' unknown' : '') + '">' +
    text(recordPrice(record)) + '</span>' +
    rating + '<button type="button" class="button plain" data-record="' + text(record.id) + '" aria-label="' +
    text(t('编辑') + (getLanguage() === 'en' ? ' ' : '') + record.drinkName) + ('">' + htmlWord('编辑') + '</button></div></article>');
}

function renderDay() {
  element('add-selected').hidden = !state.day || state.day === state.session?.today;
  const cells = state.monthResult?.cells.filter((cell) => cell.items?.length || cell.date === state.day) ?? [];
  const filter = state.renderedPerson === 'all' ? t('两个人') : memberName(state.renderedPerson);
  element('day-week').textContent = filter + ' · ' + drinkCount(state.monthResult?.summary.cups ?? 0);
  element('day-title').textContent = t('饮品记录');
  element('entries').innerHTML = cells.slice().reverse().map((cell) => {
    const heading = '<div class="history-date"><h3 id="day-heading-' + cell.date + '">' + dateLabel(cell.date) + ' · ' + cell.items.length +
      (htmlWord(' 杯') + '</h3><button class="button plain" type="button" data-add-day="') + cell.date + ('">' + htmlWord('补记') + '</button></div>');
    const list = cell.items.map(renderEntry).join('') ||
      ('<div class="empty-day"><p>' + htmlWord('这一天还没有饮品') + '</p><button type="button" class="button outline" data-add-day="') +
      cell.date + ('">' + htmlWord('记下这一天的一杯') + '</button></div>');
    return '<section class="history-group' + (cell.date === state.day ? ' current-group' : '') + '" id="date-' +
      cell.date + '" aria-labelledby="day-heading-' + cell.date + '">' + heading + list + '</section>';
  }).join('');
}

function changeMonth(delta) {
  const [year, month] = state.month.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0, 7);
  if (next < '2000-01' || next > '2100-12') return;
  state.month = next;
  void loadMonth();
}

peopleControl.addEventListener('click', (event) => {
  const target = event.target.closest('[data-person]');
  if (!target || target.dataset.person === state.person) return;
  state.person = target.dataset.person;
  personFilters(true);
  void loadMonth();
});
function moveScopeFocus(event) {
  const tabs = [...event.currentTarget.querySelectorAll('[data-person]')];
  const index = tabs.indexOf(event.target);
  const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (index < 0 || (!direction && event.key !== 'Home' && event.key !== 'End')) return;
  event.preventDefault();
  const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) :
    tabs[(index + direction + tabs.length) % tabs.length];
  next.focus();
  next.click();
}
peopleControl.addEventListener('keydown', moveScopeFocus);
element('previous').onclick = () => changeMonth(-1);
element('next').onclick = () => changeMonth(1);
element('current').onclick = () => {
  if (!state.session) return;
  state.day = shanghaiToday();
  state.month = state.day.slice(0, 7);
  void loadMonth();
};
element('refresh').onclick = () => void loadMonth();
const calendar = element('calendar');
function selectCalendarDay(target) {
  calendar.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  const previous = calendar.querySelector('[tabindex="0"]');
  if (previous) previous.tabIndex = -1;
  target.tabIndex = 0;
  target.setAttribute('aria-pressed', 'true');
  state.day = target.dataset.date;
  renderDay();
}
calendar.addEventListener('click', (event) => {
  const target = event.target.closest('[data-date]');
  if (!target) return;
  selectCalendarDay(target);
  if (!reducedMotion()) target.querySelector('.day-number').animate([
    { transform: 'scale(.7)' }, { transform: 'none' }
  ], { duration: 400, easing: 'cubic-bezier(.34,1.45,.64,1)' });
  element('date-' + state.day)?.scrollIntoView({ block: 'nearest' });
});
calendar.addEventListener('keydown', (event) => {
  const target = event.target.closest('[data-date]');
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
  if (!target || !step) return;
  event.preventDefault();
  const days = [...calendar.querySelectorAll('[data-date]')];
  const next = days[Math.max(0, Math.min(days.length - 1, days.indexOf(target) + step))];
  target.tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
});
element('add-day').onclick = element('add-selected').onclick = startCalendarEntry;
const addButton = element('add');
const addHome = addButton.parentElement;
const mobileNavigation = matchMedia('(max-width: 800px)');
function placeAddButton() {
  if (mobileNavigation.matches) element('show-stats').after(addButton);
  else addHome.append(addButton);
}
mobileNavigation.addEventListener('change', placeAddButton);
placeAddButton();
let waterHold, waterOpenedByHold = false, pressStart;
const cancelWaterHold = () => { clearTimeout(waterHold); };
addButton.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  waterOpenedByHold = false;
  pressStart = [event.clientX, event.clientY];
  waterHold = setTimeout(() => {
    waterOpenedByHold = true;
    element('show-water').click();
  }, 550);
});
addButton.addEventListener('pointermove', (event) => {
  if (pressStart && Math.hypot(event.clientX - pressStart[0], event.clientY - pressStart[1]) > 12) cancelWaterHold();
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) addButton.addEventListener(type, cancelWaterHold);
addButton.addEventListener('contextmenu', (event) => event.preventDefault());
addButton.onclick = (event) => {
  if (!waterOpenedByHold || event.detail === 0) {
    if (state.session && !guideFinished()) finishGuide();
    const parent = rootNavigation.closest('dialog');
    if (!parent) startCalendarEntry();
    else {
      const person = parent === statsDialog ? statsContext.person : parent === libraryDialog ? libraryPerson : null;
      requestNewEntry(shanghaiToday(), parent, person === 'all' ? null : person);
    }
  }
  waterOpenedByHold = false;
};
function reviewBookmark(trigger, modal = null) {
  if (!trigger) return null;
  const attribute = ['data-nutrition-record','data-record','data-photo','data-poster','data-search-record','data-album-record','data-album-poster','data-library-detail','data-library-key']
    .find((name) => trigger.hasAttribute(name));
  const selector = attribute && '[' + attribute + '="' + CSS.escape(trigger.getAttribute(attribute)) + '"]';
  const index = selector ? [...(modal || element('entries')).querySelectorAll(selector)].indexOf(trigger) : -1;
  return { trigger, selector, index, user: state.session?.user.id,
    modal, top: modal ? modal.scrollTop : window.scrollY, listTop: element('entries').scrollTop };
}

function restoreReview(bookmark) {
  if (!bookmark || !state.session || bookmark.user !== state.session.user.id || (bookmark.modal && !bookmark.modal.open)) return;
  const root = bookmark.modal || element('entries');
  const matches = bookmark.selector ? root.querySelectorAll(bookmark.selector) : [];
  const focus = bookmark.trigger.isConnected ? bookmark.trigger : matches[bookmark.index] || matches[0];
  if (bookmark.modal) root.scrollTop = bookmark.top;
  else {
    window.scrollTo({ top: bookmark.top });
    root.scrollTop = bookmark.listTop;
  }
  if (focus) focus.focus({ preventScroll: true });
  else if (root.id === 'search-dialog') searchForm.elements.q.focus({ preventScroll: true });
  else if (bookmark.modal) root.querySelector('.review-back')?.focus({ preventScroll: true });
}

function setReviewBack(dialog, label) {
  const button = dialog.querySelector('.review-back');
  button.lastElementChild.textContent = t(label);
}

function openReviewDialog(dialog, tab) {
  if (tab) rememberRoot();
  openDialog(dialog, tab);
  dialog.scrollTop = 0;
  if (!reducedMotion()) dialog.animate([
    { transform: 'translateX(12%)', opacity: .76 }, { transform: 'none', opacity: 1 }
  ], { duration: 210, easing: 'cubic-bezier(.3,.9,.3,1)' });
}

element('entries').addEventListener('click', (event) => {
  const add = event.target.closest('[data-add-day]');
  if (add) return openForm(null, add.dataset.addDay);
  const target = event.target.closest('[data-record],[data-photo],[data-poster]');
  if (!target) {
    const card = event.target.closest('[data-entry-id]');
    if (card) card.querySelector('h3 button')?.click();
    return;
  }
  const record = monthRecords().find((item) => item.id === (target.dataset.record ?? target.dataset.photo ?? target.dataset.poster));
  if (!record) return;
  const bookmark = reviewBookmark(target);
  if (target.dataset.photo) openPhoto(record, bookmark);
  else if (target.dataset.poster) openPoster(record, null, false, bookmark);
  else openForm(record, record.date, false, bookmark);
});
const guideDialog = element('guide-dialog');
let guideStep = 0, guideBookmark;
const guideKey = () => 'mica:guide:' + state.session?.user.id;
function guideFinished() {
  if (state.session?.guideSeen) return true;
  try { return localStorage.getItem(guideKey()) === 'seen'; }
  catch { return false; }
}
function finishGuide() {
  state.session.guideSeen = true;
  try { localStorage.setItem(guideKey(), 'seen'); } catch { /* This session still remembers the choice. */ }
  element('first-use').hidden = true;
}
function startFirstCup() {
  if (!state.session) return;
  finishGuide();
  openForm(null, shanghaiToday(), false, reviewBookmark(element('add')));
}
function paintGuide(direction = 0) {
  const { title, detail } = guideSteps[guideStep];
  element('guide-title').textContent = t(title);
  element('guide-detail').textContent = t(detail);
  element('guide-progress-fill').style.setProperty('--p', guideStep / (guideSteps.length - 1));
  element('guide-steps').innerHTML = guideSteps.map(({ label }, index) =>
    '<li class="u042-st' + (index === guideStep ? ' cur' : index < guideStep ? ' done' : '') +
    '"' + (index === guideStep ? ' aria-current="step"' : '') + '><span class="u042-dot" aria-hidden="true">' +
    (index < guideStep ? '✓' : index + 1) + '</span><small>' + htmlWord(label) + '</small></li>').join('');
  element('guide-previous').disabled = guideStep === 0;
  element('guide-next').textContent = t(guideStep < guideSteps.length - 1 ? '下一步' :
    guideBookmark?.modal ? '完成' : '开始记一杯');
  if (direction && !reducedMotion()) guideDialog.querySelector('.guide-content').animate([
    { transform: 'translateX(' + (direction * 12) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }
  ], { duration: 350, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function openGuide(event) {
  const settings = element('account-dialog');
  guideBookmark = reviewBookmark(event.currentTarget, settings.open ? settings : null);
  guideStep = 0;
  paintGuide();
  openReviewDialog(guideDialog);
}
element('first-use-start').onclick = startFirstCup;
element('first-use-later').onclick = () => {
  finishGuide();
  element('add').focus();
};
element('first-use-guide').onclick = openGuide;
element('account-guide').onclick = openGuide;
guideDialog.addEventListener('close', () => restoreReview(guideBookmark));
element('guide-previous').onclick = () => { if (guideStep > 0) { guideStep--; paintGuide(-1); } };
element('guide-next').onclick = () => {
  if (guideStep < guideSteps.length - 1) { guideStep++; paintGuide(1); return; }
  const inSettings = Boolean(guideBookmark?.modal);
  if (inSettings) finishGuide();
  if (!inSettings) guideBookmark = null;
  guideDialog.close();
  if (!inSettings) startFirstCup();
};

const tagOrderList = element('tag-group-order');
let tagOrderDraft;
function paintTagOrder() {
  tagOrderList.innerHTML = tagOrderDraft.map((group, index) => {
    const label = htmlWord(tagGroups[group].label);
    const move = (direction, word, disabled) => '<button type="button" class="button plain" data-move-tag="' + direction
      + '" aria-label="' + word + (getLanguage() === 'en' ? ' ' : '') + label + '"' + (disabled ? ' disabled' : '') + '>' + word + '</button>';
    return '<li data-tag-group="' + group + '"><strong>' + label + '</strong><span>' + move(-1, t('上移'), index === 0)
      + move(1, t('下移'), index === tagOrderDraft.length - 1) + '</span></li>';
  }).join('');
}
tagOrderList.onclick = (event) => {
  const button = event.target.closest('[data-move-tag]');
  if (!button) return;
  const { tagGroup } = button.closest('[data-tag-group]').dataset;
  tagOrderDraft = moveTagGroup(tagOrderDraft, tagGroup, Number(button.dataset.moveTag));
  paintTagOrder();
  markSettingsChanged();
  const row = tagOrderList.querySelector('[data-tag-group="' + tagGroup + '"]');
  (row.querySelector('[data-move-tag="' + button.dataset.moveTag + '"]:enabled') ?? row.querySelector('button:enabled'))?.focus();
};

const accountDialog = element('account-dialog');
const settingsForm = element('preferences-form');
const settingsMode = settingsForm.querySelector('.u039-tabs');
const settingsSample = element('settings-sample');
const { styleFor, skinFor, themeValues } = globalThis.micaAppearance;
let accountBookmark, settingsSaving = false, settingsBaseline;

function accountIdentity(id) {
  return ownerBadge(id) + '<small>' + htmlWord('当前账号') + '</small>';
}
function renderAccountIdentity() {
  const { user, members } = state.session;
  element('current-account').innerHTML = accountIdentity(user.id);
  const partner = members.find(({ id }) => id !== user.id);
  element('partner-account').innerHTML = '<small>' + htmlWord('手帐伙伴') + '</small>' +
    (partner ? ownerBadge(partner.id) : text(t('待绑定')));
}
function settingsBody() {
  const data = new FormData(settingsForm);
  const body = Object.fromEntries(data);
  body.hiddenTagGroups = data.getAll('hiddenTagGroups');
  body.tagGroupOrder = tagOrderDraft;
  body.weekStart = Number(body.weekStart);
  for (const name of ['sweetnessTags', 'temperatureTags', 'toppingTags', 'noteTags', 'categoryTags']) {
    body[name] = body[name].split(/\r?\n/).map((tag) => tag.trim()).filter(Boolean);
  }
  return body;
}
function settingsFeedback(message, status = '') {
  element('account-feedback').dataset.state = status;
  report('account-feedback', message ? t(message) : '');
}
function markSettingsChanged() {
  report('account-error');
  const changed = JSON.stringify(settingsBody()) !== settingsBaseline;
  settingsFeedback(changed ? '尚未保存' : '', 'draft');
}
function paintSettingsPreview(animate = false) {
  const fields = settingsForm.elements;
  const mode = fields.theme.value;
  const locale = chooseLanguage(fields.language.value, navigator.language);
  const previous = settingsSample.lang;
  const values = themeValues({ ...state.session.preferences, accent: fields.accent.value }, 'app', mode);
  settingsSample.style.cssText = styleFor('app', values);
  settingsSample.dataset.skin = skinFor(fields.accent.value).key;
  settingsSample.dataset.mode = mode;
  settingsSample.dataset.navTheme = values.nav;
  settingsSample.lang = locale;
  for (const [index, node] of [...settingsSample.querySelectorAll('[data-sample]')].entries()) {
    node.textContent = t(node.dataset.sample, locale);
    if (animate && previous !== locale && !reducedMotion()) node.animate(
      [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 420, delay: 35 * index, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.25,1)' }
    );
  }
  movePeoplePill(settingsMode, animate);
}
settingsForm.oninput = (event) => {
  if (['theme', 'language', 'accent'].includes(event.target.name)) paintSettingsPreview(true);
  markSettingsChanged();
};
new ResizeObserver(() => { if (accountDialog.open) movePeoplePill(settingsMode); }).observe(settingsMode);

element('account').onclick = (event) => {
  if (!state.session || accountDialog.open) return;
  accountBookmark = reviewBookmark(event.currentTarget);
  report('account-error');
  settingsFeedback();
  renderAccountIdentity();
  const preferences = state.session.preferences;
  tagOrderDraft = tagGroupOrder(preferences?.tagGroupOrder);
  paintTagOrder();
  for (const control of settingsForm.querySelectorAll('input[name],select[name],textarea[name]')) {
    const value = preferences?.[control.name];
    if (control.name === 'hiddenTagGroups') { control.checked = value?.includes(control.value) ?? false; continue; }
    if (control.name === 'theme' || control.name === 'accent') {
      control.checked = (control.name === 'accent' ? skinFor(value).value : value) === control.value;
      continue;
    }
    control.value = Array.isArray(value) ? value.join('\n') : (value ?? control.value);
  }
  settingsBaseline = JSON.stringify(settingsBody());
  openReviewDialog(accountDialog, 'nav-account');
  placeRootTabs('nav-account', accountDialog);
  paintSettingsPreview();
};
accountDialog.addEventListener('cancel', (event) => { if (settingsSaving) event.preventDefault(); });
accountDialog.addEventListener('close', () => restoreReview(accountBookmark));
element('logout').onclick = async (event) => {
  const button = event.currentTarget;
  if (button.disabled) return;
  button.disabled = true;
  try {
    await api('/logout', { method: 'POST' });
    announceAccount();
    leaveSession('logout');
  } catch (error) {
    button.disabled = false;
    handle(error, 'account-error');
  }
};

function saveKey(form) {
  return 'mica:draft:' + state.session.user.id + ':' + (form.record?.id ?? 'new');
}
function readDraft(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function rememberDraft() {
  if (!state.form || !state.session) return;
  try {
    localStorage.setItem(saveKey(state.form), JSON.stringify({
      values: formValues(), photo: state.form.photo, requestId: state.form.requestId, version: state.form.draftVersion,
      pendingSave: state.form.pendingSave,
      startedOn: state.form.draftStartedOn, currencyStart: state.form.currencyStart, ratingEdited: state.form.ratingEdited
    }));
  } catch {
    report('editor-error', t('此浏览器无法保存本机草稿，请保持表单打开。'));
  }
}
function forgetDraft(form) {
  try { localStorage.removeItem(saveKey(form)); } catch { /* Storage may be unavailable. */ }
}
function formValues() {
  return Object.fromEntries(new FormData(recordForm));
}
function applyValues(value) {
  for (const name of fields) recordForm.elements.namedItem(name).value = value[name] ??
    (name === 'currency' ? (state.form?.record ? 'CNY' : state.session.preferences?.currency ?? 'CNY') : '');
  setCurrencyLabel();
  fillPickers(state.session.preferences);
  const drinker = state.session.members.find((member) => member.id === value.drinkerId) ?? state.session.user;
  element('drink-people').innerHTML = '<span class="u015-frame" aria-hidden="true"></span>' + state.session.members.map((member) =>
    '<label class="u015-opt"><input type="radio" name="drinkerId" aria-label="' + text(member.name) + '" value="' + member.id + '"' +
    (member.id === drinker.id ? ' checked' : '') + '><span class="u015-dot" aria-hidden="true"></span>' +
    personStamp(member.id) + '<span class="u015-txt"><b>' + text(member.name) + '</b><small>' +
    htmlWord(member.id === state.session.user.id ? '给自己记' : '替对方记') + '</small></span></label>').join('');
}

function baseValues(record, date) {
  return {
    ...Object.fromEntries(specFields.map((name) => [name, record?.[name] ?? ''])),
    currency: record?.currency ?? (record ? 'CNY' : state.session.preferences?.currency ?? 'CNY'),
    drinkName: record?.drinkName ?? '', brand: record?.brand ?? '', cup: record?.cup ?? '',
    date: record?.date ?? date, amount: record?.amountCents == null ? '' : (record.amountCents / 100).toFixed(2),
    notes: record?.notes ?? '', drinkerId: record?.drinkerId ?? state.session.user.id
  };
}

function requestNewEntry(date, parent = null, person = null) {
  if (!state.session || editor.open || leaving) return;
  const begin = () => {
    openForm(null, date, false, reviewBookmark(addButton, parent), null, person);
    if (state.form) state.form.entryRoot = parent;
  };
  const stored = readDraft(saveKey({}));
  if (!hasDraftContent(stored)) return begin();
  if (stored.pendingSave && stored.values.date === date && (!person || stored.values.drinkerId === person)) return begin();
  const choice = element('draft-choice');
  const { drinkerId, drinkName, brand, date: previousDate } = stored.values;
  element('draft-choice-summary').textContent = [memberName(drinkerId), previousDate, brand, drinkName].filter(Boolean).join(' · ');
  element('resume-cup').onclick = () => { choice.close(); begin(); };
  element('replace-cup').onclick = () => {
    if (!confirm(t('放弃草稿？'))) return;
    choice.close();
    forgetDraft({});
    begin();
  };
  openDialog(choice);
}

function openForm(record = null, date = state.session.today, fromSearch = false, bookmark = null, source = null, person = null) {
  if (!state.session || editor.open) return;
  element('signin-receipt').hidden = true;
  const form = { record, fromSearch, bookmark, requestId: crypto.randomUUID(), catalog: null, results: [], busy: false, conflict: false,
    pickerOffsets: new Map(), libraryChoice: source?.item, libraryPerson: source?.person };
  const stored = readDraft(saveKey(form));
  const draft = record || hasDraftContent(stored) ? stored : null;
  state.form = form;
  form.photo = draft?.photo;
  element('entry-photo-file').value = '';
  recordForm.elements.cup.closest('details').open = false;
  renderEntryPhoto();
  if (draft?.requestId) form.requestId = draft.requestId;
  if (!draft && stored) forgetDraft(form);
  if (record && draft?.values && draft.version !== record.version) {
    form.conflict = true;
    form.latest = record;
  }
  form.draftVersion = form.conflict ? draft.version : record?.version;
  form.resumed = !record && Boolean(draft?.values);
  form.pendingSave = Boolean(draft?.pendingSave);
  form.entryDate = date;
  form.draftStartedOn = draft?.startedOn ?? date;
  form.currencyStart = draft?.currencyStart ?? baseValues(record, date).currency;
  form.ratingEdited = draft?.ratingEdited ?? Boolean(draft?.values?.rating);
  form.stage = record || form.resumed ? 'details' : 'brand';
  form.backStage = 'brand';
  paintEntryIcons();
  applyValues(draft?.values ?? { ...baseValues(record, date), ...(person && { drinkerId: person }), ...(source && { drinkerId: source.person }) });
  renderCupOptions([]);
  element('catalog-search').value = '';
  element('drink-search').value = '';
  element('manual-brand').value = '';
  element('record-more').open = false;
  syncEntryStyle();
  renderEntryStage();
  element('remove').hidden = !record;
  element('entry-poster').hidden = !record;
  element('entry-stats').hidden = !record;
  element('edit-review-back').hidden = !record && !source;
  if (source || record) element('edit-review-back').lastElementChild.textContent = t(source ?
    (bookmark.modal === libraryDetail ? '返回详情' : '返回饮品库') : fromSearch ? '返回搜索' : '返回记录');
  element('custom-taste').hidden = true;
  element('reload-record').hidden = !form.conflict;
  element('return-calendar').hidden = true;
  element('restart-record').hidden = true;
  busy(form, false);
  report('editor-error', form.conflict ? t('这条草稿对应的记录已被修改，请先载入最新记录。') : '');
  renderOptions();
  openDialog(editor);
  editor.scrollTop = 0;
  element('editor-title').focus({ preventScroll: true });
  void loadCatalog(form);
}

let bundledCatalog;
async function readCatalog(person) {
  const cached = bundledCatalog;
  const query = new URLSearchParams({ person, view: 'compact' });
  if (cached) query.set('known', cached.publicVersion);
  const catalog = await api('/catalog?' + query);
  if (!catalog.publicVersion) return catalog;
  if (catalog.publicVersion === cached?.publicVersion) return { ...cached, ...catalog };
  const { publicVersion, brands, products } = catalog;
  if (brands && products) bundledCatalog = { publicVersion, brands, products };
  return catalog;
}

async function loadCatalog(form) {
  const person = formValues().drinkerId;
  const ticket = Symbol('catalog');
  form.catalogTicket = ticket;
  const cup = recordForm.elements.namedItem('cup');
  cup.readOnly = true;
  form.catalogPending = true;
  form.catalogError = false;
  renderRecents(form);
  paintCollectionCredit();
  try {
    const catalog = await readCatalog(person);
    if (state.form !== form || form.catalogTicket !== ticket || formValues().drinkerId !== person) return;
    form.catalog = catalog;
    if (!form.template) {
      const { brand, drinkName } = formValues();
      form.template = catalogEntries(catalog).find((item) => item.brand === brand && item.drinkName === drinkName &&
        (item.variants?.length || item.nutrition?.length));
    }
    if (form.template) {
      const official = catalog.products.find((item) => item.brand === form.template.brand && item.drinkName === form.template.drinkName);
      renderCupOptions(form.template.variants, official?.nutrition);
    }
    renderOptions();
    renderEntryStage();
  } catch (error) {
    if (state.form === form && form.catalogTicket === ticket) {
      if (error.status === 401) handle(error, 'editor-error');
      else form.catalogError = true;
    }
  } finally {
    if (state.form === form && form.catalogTicket === ticket) {
      form.catalogPending = false;
      cup.readOnly = false;
      renderRecents(form);
      paintCollectionCredit();
    }
  }
}

function renderRecents(form) {
  if (!form || form.record) {
    element('recent').replaceChildren();
    return;
  }
  const person = recordForm.elements.drinkerId.value;
  const snapshot = [person, form.catalog, form.catalogPending, form.catalogError];
  if (snapshot.every((value,index) => value === form.recentSnapshot?.[index])) return;
  form.recentSnapshot = snapshot;
  const choices = catalogEntries(form.catalog ?? {});
  const rows = form.catalog?.recent ?? [];
  const header = '<div class="recent-heading"><strong>' + htmlWord('最近常喝') + '</strong>' + ownerBadge(person) + '</div>';
  const items = rows.map((item, index) => {
    const product = choices.find((row) => row.brand === item.brand && row.drinkName === item.drinkName) ?? item;
    return '<button type="button" class="recent-item" data-recent="' + index + '"><span class="product-art" aria-hidden="true">' +
      artwork(product, 'drink-option-image') + brandMark(item.brand ? painterMark(item.brand) : null) + '</span><strong>' +
      text(item.drinkName) + '</strong><small>' + text([item.brand, specText(item.cup)].filter(Boolean).join(' · ')) + '</small></button>';
  }).join('');
  const area = element('recent');
  area.innerHTML = header + (rows.length ?
    '<div class="recent-list" role="group" aria-label="' + htmlWord('查看常喝') + '">' + items + '</div>' :
    '<p class="section-label" role="status">' + htmlWord(form.catalogError ? '常喝读取失败。' : form.catalogPending || !form.catalog ?
      '正在读取常喝…' : '还没有常喝记录。') + '</p>' +
      (form.catalogError ? '<button class="button plain" type="button" data-retry-recent>' + htmlWord('重试') + '</button>' : ''));

}

function paintCollectionCredit() {
  const form = state.form;
  if (!form) return;
  const { brand, drinkName, drinkerId } = formValues();
  const show = !form.record && form.stage === 'details' && willCollectDrink(form.catalog, brand, drinkName);
  const label = element('collection-credit');
  label.hidden = !show;
  label.innerHTML = show ? personStamp(drinkerId) + '<span>' +
    text(t('将收录到「{name}」的饮品库').replace('{name}', memberName(drinkerId))) + '</span>' : '';
}

function renderOptions() {
  const form = state.form;
  const catalog = form?.catalog;
  renderRecents(form);
  const hints = element('suggestions');
  if (!catalog) {
    hints.innerHTML = '';
    element('brands').innerHTML = '';
    return;
  }
  const { drinkName, brand } = formValues();
  const query = (drinkName ?? '').trim().toLowerCase();
  const brandQuery = (brand ?? '').trim().toLowerCase();
  element('brands').innerHTML = [...new Set([...catalog.brands.map((item) => item.name), ...catalog.personal.map((item) => item.brand).filter(Boolean)])]
    .map((name) => '<option value="' + text(name) + '"></option>').join('');
  const choices = catalogEntries(catalog);
  const seen = new Set();
  form.results = !query && !brandQuery ? [] : choices.filter((item) => {
    const key = item.brand + '|' + item.drinkName;
    if (seen.has(key) || (brandQuery && !item.brand.toLowerCase().includes(brandQuery)) ||
      (query && !item.drinkName.toLowerCase().includes(query) && !item.brand.toLowerCase().includes(query))) return false;
    if (item.drinkName === drinkName && item.brand === brand) return false;
    seen.add(key);
    return true;
  }).slice(0, 7);
  hints.innerHTML = form.results.length ? '<div class="options">' + form.results.map((item, index) =>
    optionButton([item.brand, item.drinkName].filter(Boolean).join(' · '), index, 'choice')).join('') + '</div>' : '';
}

recordForm.addEventListener('invalid', (event) => {
  const details = event.target.closest('details');
  if (details) details.open = true;
}, true);

recordForm.addEventListener('input', (event) => {
  if (!state.form || state.form.busy) return;
  const changed = event.target.name;
  if (changed === 'date') { paintEntryLunar(); paintEntryContext(); }
  if (recipeFields.includes(changed) || nutritionFields.includes(changed)) {
    clearNutritionReference(changed, event.target);
    paintNutrition();
  }
  rememberDraft();
  if (['sweetness', 'temperature', 'toppings', 'category', 'notes'].includes(event.target.name)) paintQuickTags(recordForm);
  if (['drinkName', 'brand', 'category', 'icon'].includes(event.target.name)) paintEntryPreview();
  if (event.target.name === 'cup') paintCups();
  if (event.target.name === 'drinkName' || event.target.name === 'brand') {
    if (!state.form.record && !state.form.ratingEdited) {
      recordForm.elements.rating.value = '';
      paintRating();
    }
    recordForm.elements.pictureId.value = '';
    paintEntryPreview();
    rememberDraft();
    const active = state.form.template;
    if (active && active[event.target.name] !== event.target.value) {
      state.form.appliedChoice = false;
      state.form.template = null;
      renderCupOptions([]);
      for (const name of [...cupFields, 'category', 'icon']) recordForm.elements.namedItem(name).value = '';
      paintNutrition();
      paintEntryPreview();
      paintQuickTags(recordForm);
    }
    rememberDraft();
    paintCollectionCredit();
    renderOptions();
  }
  if (event.target.name === 'drinkerId') {
    if (!state.form.record && !state.form.ratingEdited) {
      recordForm.elements.rating.value = '';
      rememberDraft();
    }
    state.form.catalog = null;
    if (!state.form.record && state.form.template?.pictureId === recordForm.elements.pictureId.value) recordForm.elements.pictureId.value = '';
    state.form.template = null;
    rememberDraft();
    renderCupOptions([]);
    state.form.pickerOffsets.clear();
    state.form.pickerBrand = undefined;
    state.form.pickerItems = [];
    state.form.brandIndex = '';
    state.form.backStage = 'brand';
    if (state.form.stage !== 'details') state.form.stage = 'brand';
    renderEntryStage();
    renderOptions();
    void loadCatalog(state.form);
  }
});
recordForm.addEventListener('click', (event) => {
  if (event.target.closest('[data-retry-recent]') && state.form && !state.form.busy) {
    void loadCatalog(state.form);
    return;
  }
  const option = event.target.closest('button[data-recent],button[data-choice]');
  if (!option || !state.form?.catalog) return;
  const recent = option.hasAttribute('data-recent');
  const item = recent ? state.form.catalog.recent[Number(option.dataset.recent)] : state.form.results[Number(option.dataset.choice)];
  if (!item) return;
  recordForm.elements.namedItem('drinkName').value = item.drinkName;
  recordForm.elements.namedItem('brand').value = item.brand;
  if (recent) recordForm.elements.namedItem('cup').value = item.cup;
  chooseTemplate(recent ? { ...catalogEntries(state.form.catalog).find((row) => row.brand === item.brand && row.drinkName === item.drinkName), ...item } : item);
  state.form.backStage = 'brand';
  state.form.appliedChoice = true;
  setEntryStage('details');
  rememberDraft();
  renderOptions();
  recordForm.elements.namedItem('amount').focus();
});

function busy(form, active) {
  form.busy = active;
  element('entry-workspace').inert = active;
  const save = element('save');
  save.disabled = active || form.conflict || Boolean(form.photoLoading);
  const saving = active && form.saving;
  save.classList.toggle('busy', Boolean(saving));
  save.classList.remove('ok');
  save.setAttribute('aria-busy', String(Boolean(saving)));
  if (saving) save.setAttribute('aria-label', t('正在保存…'));
  else save.removeAttribute('aria-label');
  element('editor-back').disabled = active;
  element('change-drink').disabled = active;
  for (const radio of element('drink-people').querySelectorAll('input')) radio.disabled = active;
  for (const button of editor.querySelectorAll('[data-close=editor]')) button.disabled = active;
  element('entry-photo-file').disabled = active || Boolean(form.photoLoading);
  element('remove-entry-photo').disabled = active;
  element('remove').disabled = active || form.conflict;
  element('reload-record').disabled = active;
  element('restart-record').disabled = active;
  paintEntrySteps(form);
}
function conflict(form, error) {
  form.latest = error.payload?.record ?? null;
  form.conflict = true;
  element('reload-record').hidden = !form.latest;
  const canRestart = !form.latest && !form.record;
  element('return-calendar').hidden = Boolean(form.latest);
  element('restart-record').hidden = !canRestart;
  report('editor-error', error.message + (form.latest ? t(' 载入最新记录会替换本机草稿。') :
    canRestart ? t(' 可以把草稿另记成一杯。') : t(' 返回月历可查看当前记录。')));
}

async function viewSavedDay(date, drinkerId) {
  if (!state.session) return;
  if (drinkerId && state.person !== 'all' && state.person !== drinkerId) {
    state.person = 'all';
    personFilters(true);
    await loadMonth();
  }
  const target = calendar.querySelector('[data-date="' + date + '"]');
  if (target) selectCalendarDay(target);
  else {
    state.day = date;
    state.month = date.slice(0, 7);
    await loadMonth();
  }
  const day = element('date-' + date);
  if (!day) return;
  day.tabIndex = -1;
  day.focus({ preventScroll: true });
  day.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'instant' : 'smooth' });
}

async function showSaved(record, collected, editing) {
  const session = state.session;
  state.day = record.date;
  state.month = record.date.slice(0, 7);
  if (state.person !== 'all' && state.person !== record.drinkerId) state.person = 'all';
  await loadMonth();
  if (state.session !== session) return;
  const tile = calendar.querySelector('[data-date="' + record.date + '"][aria-pressed="true"]');
  if (tile) {
    tile.focus({ preventScroll: true });
    if (matchMedia('(max-width: 800px)').matches) window.scrollTo({ top: 0 });
    else tile.scrollIntoView({ block: 'nearest' });
    if (!reducedMotion()) tile.animate([
      { boxShadow: 'inset 0 0 0 3px var(--accent)' }, { boxShadow: 'inset 0 0 0 1px var(--accent)' }
    ], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  announce(editing ? t('已更新这杯饮品') : collected ?
    t('已收录到「{name}」的饮品库').replace('{name}', memberName(record.drinkerId)) : t('已保存这杯饮品'), 'ok', {
    detail: drinkerText(memberName(record.drinkerId)) + ' · ' + record.drinkName +
      (record.recorderId !== record.drinkerId ? ' · ' + recorderText(memberName(record.recorderId)) : ''),
    action: { label: t('查看当天'), run: () => viewSavedDay(record.date, record.drinkerId) }
  });
}

recordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = state.form;
  if (!form || form.stage !== 'details' || form.busy || form.conflict || form.photoLoading || form.tasteSaving) return;
  const isEdit = Boolean(form.record);
  const body = { ...formValues(), requestId: form.requestId, version: form.record?.version, photo: form.photo };
  form.pendingSave = true;
  rememberDraft();
  form.saving = true;
  busy(form, true);
  report('editor-error');
  try {
    const { record, collected } = await api('/records' + (isEdit ? '/' + form.record.id : ''), { method: isEdit ? 'PUT' : 'POST', body });
    forgetDraft(form);
    const save = element('save');
    save.classList.remove('busy');
    save.classList.add('ok');
    save.setAttribute('aria-busy', 'false');
    save.setAttribute('aria-label', t('已保存这杯饮品'));
    if (!reducedMotion()) await new Promise((resolve) => setTimeout(resolve, 450));
    if (state.form !== form || !editor.open) return;
    editor.close();
    form.entryRoot?.close();
    if (form.libraryChoice) {
      if (libraryDetail.open) libraryDetail.close();
      if (libraryDialog.open) libraryDialog.close();
    }
    if (form.fromSearch) {
      await Promise.all([loadMonth(), loadSearch(true)]);
      restoreReview(form.bookmark);
      report('search-feedback', t('已更新这杯饮品'));
    } else if (form.bookmark?.modal === statsDetail) {
      await Promise.all([loadMonth(), loadStats(), loadStatsDetail()]);
      restoreReview(form.bookmark);
      report('stats-detail-status', t('已更新这杯饮品'));
    } else if (isEdit && form.record.date === record.date && form.bookmark &&
        (state.person === 'all' || state.person === record.drinkerId)) {
      await loadMonth();
      restoreReview(form.bookmark);
      announce(t('已更新这杯饮品'), 'ok', { detail: drinkerText(memberName(record.drinkerId)) + ' · ' + record.drinkName });
    } else await showSaved(record, collected, isEdit);
  } catch (error) {
    if (leaving) return;
    if (error.status > 0 && error.status < 500 && state.form === form) {
      form.pendingSave = false;
      rememberDraft();
    }
    if (error.status === 409) conflict(form, error);
    else handle(error, 'editor-error');
    const message = element('editor-error');
    if (!message.hidden && editor.open) message.scrollIntoView({ block: 'nearest' });
  } finally {
    form.saving = false;
    if (state.form === form) {
      busy(form, false);
      form.pendingSave = false;
    }
  }
});

element('reload-record').onclick = () => {
  const form = state.form;
  if (!form?.latest) return;
  forgetDraft(form);
  form.record = form.latest;
  form.photo = undefined;
  renderEntryPhoto();
  form.template = null;
  form.draftVersion = form.record.version;
  form.conflict = false;
  form.latest = null;
  form.stage = 'details';
  element('remove').hidden = false;
  applyValues(baseValues(form.record, form.record.date));
  renderEntryStage();
  element('reload-record').hidden = true;
  report('editor-error');
  busy(form, false);
  void loadCatalog(form);
};

element('restart-record').onclick = () => {
  const form = state.form;
  if (!form || form.busy || !form.conflict || form.record || form.latest) return;
  form.requestId = crypto.randomUUID();
  form.conflict = false;
  element('restart-record').hidden = true;
  element('return-calendar').hidden = true;
  report('editor-error');
  rememberDraft();
  busy(form, false);
};

element('return-calendar').onclick = () => {
  editor.close();
  void loadMonth();
};

element('remove').onclick = () => {
  if (!state.form?.record || state.form.busy) return;
  element('delete-caption').textContent = t('确定删除「') + state.form.record.drinkName + '」？';
  openDialog(element('delete-dialog'));
};
element('confirm-delete').onclick = async () => {
  const form = state.form;
  const control = element('confirm-delete');
  if (!form?.record || form.busy) return;
  control.disabled = true;
  busy(form, true);
  report('editor-error');
  try {
    await api('/records/' + form.record.id, { method: 'DELETE', body: { version: form.record.version } });
    forgetDraft(form);
    element('delete-dialog').close();
    editor.close();
    await Promise.all([loadMonth(), ...(form.fromSearch ? [loadSearch(true)] : []),
      ...(form.bookmark?.modal === statsDetail ? [loadStats(), loadStatsDetail()] : [])]);
    restoreReview(form.bookmark);
    if (form.fromSearch) report('search-feedback', t('已删除这杯饮品'));
    else announce(t('已删除这杯饮品'));
  } catch (error) {
    element('delete-dialog').close();
    if (error.status === 409) conflict(form, error);
    else handle(error, 'editor-error');
  } finally {
    control.disabled = false;
    if (state.form === form) busy(form, false);
  }
};

document.addEventListener('click', (event) => {
  const close = event.target.closest('[data-close]');
  if (close && !(state.form?.busy && ['editor', 'delete-dialog'].includes(close.dataset.close))) element(close.dataset.close).close();
});
for (const dialog of [editor, element('delete-dialog')]) {
  dialog.addEventListener('cancel', (event) => { if (state.form?.busy) event.preventDefault(); });
}
editor.addEventListener('close', () => {
  if (!editor.open) {
    entryMotion?.cancel();
    restoreReview(state.form?.bookmark);
    state.form = null;
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.session) void loadMonth();
});
window.addEventListener('pageshow', (event) => { if (event.persisted) location.reload(); });
void start();

function renderCupOptions(variants, references) {
  element('cups').innerHTML = cupOptions(variants, references).map((cup) => '<option value="' + text(cup) + '"></option>').join('');
  paintCups();
}

function artworkSource(value) {
  return /^[0-9a-f-]{36}$/.test(value.pictureId ?? '') ? appBase + '/api/drink-pictures/' + value.pictureId :
    appBase + '/assets/drinks/' + drinkArtwork(value) + '.png';
}

function artwork(value, pictureClass = '', lazy = false) {
  return '<img class="' + pictureClass + '" src="' + artworkSource(value) + '" alt=""' +
    (lazy ? ' loading="lazy" decoding="async"' : '') + '>';
}

function paintCups() {
  const selected = recordForm.elements.cup.value;
  const custom = recordForm.elements.cup.closest('details');
  if (selected && !Array.from(element('cups').options).some(({ value }) => value === selected)) custom.open = true;
  element('cup-chips').innerHTML = [...element('cups').options].map(({ value }) =>
    '<button class="button outline" type="button" data-cup-choice="' + text(value) + '" aria-pressed="' +
    (value === selected) + '"><i class="cup-symbol" aria-hidden="true"></i><span>' + text(specText(value)) + '</span></button>').join('');
}

function clearNutritionReference(field, changed) {
  const values = formValues();
  if (!values.nutritionReference) return;
  const reference = getNutritionById(state.form?.catalog, values.nutritionReference);
  detachNutrition(values, reference, field);
  if (values.nutritionReference) return;
  recordForm.elements.nutritionReference.value = '';
  for (const key of nutritionFields) {
    if (recordForm.elements[key] !== changed) recordForm.elements[key].value = values[key];
  }
}

function paintNutrition() {
  const values = formValues();
  const measures = nutritionLabels(values);
  element('entry-nutrition').hidden = nutritionFields.every((key) => !values[key]);
  element('entry-nutrition').innerHTML = measures.map(({ label, value }) =>
    '<span>' + label + ' <strong>' + text(value) + '</strong></span>').join('');
  const area = element('entry-reference');
  const reference = findNutrition(state.form?.catalog, values);
  area.closest('details').hidden = !reference;
  if (!reference) return;
  const summary = nutritionSummary(reference);
  const applied = values.nutritionReference === reference.id;
  const compatible = matchesNutritionRecipe(values, reference);
  area.innerHTML = '<div><strong>' + (applied ? t('已采用官网配方') : t('官网配方参考')) + '</strong>' +
    '<p>' + text(summary.recipe) + '</p>' +
    '<p>' + text(summary.values) + '</p></div>' +
    '<div class="reference-actions"><a href="' + text(reference.source) + ('" target="_blank" rel="noreferrer">' + htmlWord('来源') + '</a>') +
    (applied ? '' : compatible ? ('<button class="button outline" type="button" data-apply-reference>' + htmlWord('按此配方填入') + '</button>') :
      (reference.cup ? ('<small>' + htmlWord('杯型与口味一致时可填入') + '</small>') : '')) + '</div>';
}

element('entry-reference').onclick = (event) => {
  if (!event.target.closest('[data-apply-reference]') || state.form?.busy) return;
  const values = formValues();
  const reference = findNutrition(state.form?.catalog, values);
  if (!reference || !matchesNutritionRecipe(values, reference)) return;
  for (const key of nutritionFields) {
    if (reference[key] != null) recordForm.elements[key].value = reference[key];
  }
  recordForm.elements.nutritionReference.value = reference.id;
  paintNutrition();
  rememberDraft();
};

function paintRating() {
  const rating = Number(recordForm.elements.rating.value);
  element('rating-buttons').innerHTML = [1, 2, 3, 4, 5].map((value) =>
    '<button type="button" class="rating-choice" data-rating-choice="' + value + '" aria-label="' + value +
    t(' 分" aria-pressed="') + (value === rating) + '">' + (value <= rating ? '♥' : '♡') + '</button>').join('') +
    (rating ? ('<button type="button" class="button plain" data-rating-choice="">' + htmlWord('清除评分') + '</button>') : '');
}

function painterMark(brand) {
  const catalog = state.form?.catalog;
  const mark = [...(catalog?.brands ?? []), ...(catalog?.personalBrands ?? [])].find((record) => record.name === brand)?.mark;
  return mark ?? { label: brand ? Array.from(brand).slice(0, 2).join('') : t('无品牌'), title: brand || t('无品牌'), tone: 'plain' };
}

function paintEntryLunar() {
  const area = element('entry-lunar');
  const date = recordForm.elements.date.value;
  const value = state.monthResult?.cells.find((cell) => cell.date === date)?.lunar || lunarLabel(date);
  area.hidden = !value;
  area.textContent = value ? t('农历 ') + lunarText(value) : '';
}

const entryClock = element('entry-clock');
const entryClockTime = element('entry-clock-time');
let entryClockDraft;
function paintEntryClock() {
  const { month, date } = entryClockDraft;
  const known = entryClockDraft.lunarMonths.get(month) ?? state.monthResult?.cells;
  const first = state.session.preferences?.weekStart;
  const { previous, next, cells } = entryCalendar(month, date, first, known);
  element('entry-clock-month').textContent = calendarDate(month, getLanguage(), 'month');
  element('entry-clock-selection').textContent = t('已选 ') + date;
  for (const [step, target] of [['prev', previous], ['next', next]]) {
    const button = element('entry-clock-' + step);
    button.disabled = !target;
    button.dataset.month = target;
  }
  const grid = element('entry-clock-days');
  const focusedDay = grid.contains(document.activeElement) ? document.activeElement.dataset.clockDay : '';
  grid.innerHTML =
    weekdayNames(getLanguage(), first).map((name) => '<span class="entry-clock-weekday">' + name + '</span>').join('') +
    cells.map(({ date, day, lunar, selected, spoken }) => !date ? '<span></span>' :
      '<button type="button" class="entry-clock-day" data-clock-day="' + date + '" aria-label="' +
      text(getLanguage() === 'en' ? dateLabel(date) + (lunar ? ', lunar ' + lunarText(lunar) : '') : spoken) +
      '" aria-pressed="' + selected + '"><span>' + day + '</span><small>' + text(lunarText(lunar)) + '</small></button>').join('');
  if (focusedDay) grid.querySelector('[data-clock-day="' + focusedDay + '"]')?.focus();
  return cells.some((cell) => cell.lunar);
}

async function refreshEntryClock() {
  if (paintEntryClock()) return;
  const draft = entryClockDraft;
  const month = draft.month;
  const session = state.session;
  try {
    const { cells } = await api('/month?month=' + encodeURIComponent(month) + '&person=all');
    if (!entryClock.open || entryClockDraft !== draft || state.session !== session) return;
    draft.lunarMonths.set(month, cells.map(({ date, lunar }) => ({ date, lunar })));
    if (draft.month === month) paintEntryClock();
  } catch { /* Gregorian dates and time remain available offline. */ }
}

element('open-entry-clock').onclick = () => {
  if (!state.form || state.form.busy) return;
  const field = recordForm.elements.date;
  const date = field.validity.valid ? field.value : state.form.entryDate;
  entryClockDraft = { date, month: date.slice(0, 7), lunarMonths: new Map() };
  entryClockTime.value = recordForm.elements.time.value;
  openDialog(entryClock);
  void refreshEntryClock();
  element('entry-clock-days').querySelector('[aria-pressed=true]')?.focus();
};
for (const step of ['prev', 'next']) {
  element('entry-clock-' + step).onclick = (event) => {
    entryClockDraft.month = event.currentTarget.dataset.month;
    void refreshEntryClock();
  };
}
element('entry-clock-days').onclick = (event) => {
  const button = event.target.closest('[data-clock-day]');
  if (!button) return;
  entryClockDraft.date = button.dataset.clockDay;
  paintEntryClock();
  element('entry-clock-days').querySelector('[aria-pressed=true]')?.focus();
};
element('entry-clock-clear').onclick = () => { entryClockTime.value = ''; };
element('entry-clock-apply').onclick = () => {
  if (!state.form || state.form.busy || !entryClockDraft) return;
  recordForm.elements.date.value = entryClockDraft.date;
  recordForm.elements.time.value = entryClockTime.value;
  paintEntryLunar();
  paintEntryContext();
  rememberDraft();
  entryClock.close();
};
entryClock.addEventListener('close', () => { entryClockDraft = undefined; });

function paintEntryPreview() {
  const values = formValues();
  const selectedBrand = values.brand ? values.brand : t('无品牌');
  const recorderId = state.form?.record?.recorderId ?? state.session.user.id;
  element('record-preview').innerHTML = '<div class="entry-art">' + artwork(values, 'entry-icon') +
    brandMark(painterMark(values.brand)) + '</div><div><strong>' +
    text(values.drinkName || t('手填饮品')) + '</strong><small>' + text(selectedBrand) + ' · ' + text(dateLabel(values.date)) +
    (values.drinkerId !== recorderId ? ' · ' + text(recorderText(memberName(recorderId))) : '') + '</small></div>';
}

const entrySteps = element('editor-step');
const stepButtons = [...entrySteps.querySelectorAll('[data-entry-step]')];
function paintEntrySteps(form) {
  const step = form.stage === 'brand' ? 1 : form.stage === 'details' ? 3 : 2;
  const middleStage = step === 3 ? form.backStage : form.stage;
  entrySteps.hidden = Boolean(form.record);
  entrySteps.style.setProperty('--p', (step - 1) / 2);
  stepButtons.forEach((button, index) => {
    const current = index + 1 === step;
    const done = index + 1 < step && (index === 0 || middleStage !== 'brand');
    const item = button.parentElement;
    item.classList.toggle('cur', current);
    item.classList.toggle('done', done);
    button.disabled = !done || form.busy;
    button.tabIndex = done ? 0 : -1;
    if (current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    if (index === 1) {
      const label = t(middleStage === 'custom' ? '自填品牌' : '选饮品');
      button.setAttribute('aria-label', label);
      item.querySelector('small').textContent = label;
    }
  });
}

entrySteps.addEventListener('click', (event) => {
  const button = event.target.closest('[data-entry-step]');
  const form = state.form;
  if (!button || button.disabled || !form || form.busy || form.record) return;
  setEntryStage(button.dataset.entryStep === '1' ? 'brand' : form.backStage, { back: true });
});

const searchFields = [...document.querySelectorAll('.u025-f')].map((field) => {
  const input = field.querySelector('input');
  const label = field.querySelector('label');
  const line = field.querySelector('.u025-line');
  const clear = field.querySelector('[data-search-clear]');
  clear.onclick = () => {
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  };
  function liftLabel() {
    clear.hidden = !input.value;
    const focus = document.activeElement === input;
    const up = focus || input.value.length > 0;
    field.classList.toggle('is-focus', focus);
    field.classList.toggle('is-up', up);
    line.style.setProperty('--gap', up ? (label.offsetWidth * .8 + 2) + 'px' : '0px');
  }
  for (const event of ['focus', 'blur', 'input']) input.addEventListener(event, liftLabel);
  new ResizeObserver(liftLabel).observe(label);
  return liftLabel;
});

function paintEntryContext() {
  const date = recordForm.elements.date.value;
  const id = recordForm.elements.drinkerId.value;
  element('entry-date-context').textContent = date ? dateLabel(date) : '';
  element('entry-owner-context').innerHTML = personStamp(id) + '<b>' + text(drinkerText(memberName(id))) + '</b>';
}

function renderEntryStage() {
  const form = state.form;
  if (!form) return;
  const stage = form.stage;
  const edit = Boolean(form.record);
  const headings = { brand: t('选择品牌'), drink: t('选择饮品') + ' - ' + (form.pickerBrand || t('无品牌')), custom: t('自填品牌'), details: edit ? t('编辑饮品') : t('确认这杯') };
  const title = element('editor-title');
  title.textContent = headings[stage];
  if (stage === 'brand' || stage === 'drink') title.setAttribute('aria-label', t(stage === 'brand' ? '选品牌' : '选饮品'));
  else title.removeAttribute('aria-label');
  const owner = element('drinker-section');
  if (stage === 'details') element('entry-nutrition').after(owner);
  else element('catalog-search-row').before(owner);
  paintEntrySteps(form);
  element('editor-back').hidden = edit || stage === 'brand';
  element('change-drink').hidden = edit || stage !== 'details' || form.backStage !== 'drink';
  paintEntryContext();
  const picker = stage === 'brand' || stage === 'details';
  element('drinker-section').hidden = !picker;
  element('recent').hidden = stage !== 'brand';
  paintCollectionCredit();
  element('record-details').hidden = stage !== 'details';
  element('draft-reminder').hidden = !form.resumed;
  element('editor-actions').hidden = stage !== 'details';
  editor.dataset.stage = stage;
  if (stage === 'details') {
    const identity = element('entry-identity-fields');
    identity.open = edit || !recordForm.elements.drinkName.value;
    element('entry-recipe').open = false;
    paintEntryLunar();
    paintEntryPreview();
    paintNutrition();
    paintQuickTags(recordForm);
    paintCups();
    paintRating();
  }
  renderPicker();
}

function syncEntryStyle() {
  const style = state.session?.preferences?.recordStyle ?? 'modern';
  element('entry-style').value = style;
  const changed = editor.dataset.entryStyle !== style;
  editor.dataset.entryStyle = style;
  if (changed || style === 'classic') element('record-more').open = style === 'classic';
}

element('entry-style').onchange = async (event) => {
  const control = event.currentTarget;
  if (!state.form || state.form.busy) return syncEntryStyle();
  control.disabled = true;
  try { await updatePreferences({ recordStyle: control.value }); }
  catch (error) { handle(error, 'editor-error'); }
  finally { control.disabled = false; syncEntryStyle(); }
};

element('editor-back').onclick = () => {
  const form = state.form;
  if (!form || form.busy || form.record) return;
  setEntryStage(form.stage === 'details' ? form.backStage : 'brand', { back: true });
};

element('discard-draft').onclick = () => {
  const form = state.form;
  if (!form?.resumed || form.busy || form.conflict) return;
  forgetDraft(form);
  form.requestId = crypto.randomUUID();
  form.photo = undefined;
  renderEntryPhoto();
  form.template = null;
  form.resumed = false;
  form.pendingSave = false;
  form.appliedChoice = false;
  form.draftStartedOn = form.entryDate;
  form.currencyStart = baseValues(null, form.entryDate).currency;
  form.ratingEdited = false;
  form.pickerBrand = undefined;
  form.backStage = 'brand';
  form.catalog = null;
  applyValues({ ...baseValues(null, form.entryDate), ...(form.libraryPerson && { drinkerId: form.libraryPerson }) });
  renderCupOptions([]);
  report('editor-error');
  if (form.libraryChoice) selectDirectoryEntry(form.libraryChoice);
  else { setEntryStage('brand'); renderOptions(); }
  void loadCatalog(form);
};

let entryMotion;
function setEntryStage(stage, { back = false, restore } = {}) {
  const form = state.form;
  const changed = form.stage !== stage;
  const workspace = element('entry-workspace');
  const brands = workspace.querySelector('.brand-groups');
  if (form.stage === 'brand' || form.stage === 'drink') {
    const currentKey = form.stage === 'brand' ? 'brand' : 'drink:' + form.pickerBrand;
    form.pickerOffsets.set(currentKey, { top: editor.scrollTop, brands: brands?.scrollTop, rail: workspace.querySelector('.brand-rail')?.scrollTop });
  }
  entryMotion?.cancel();
  form.stage = stage;
  if (restore?.stage === 'drink') form.pickerBrand = restore.brand;
  if (!restore && changed && editor.open && navigation.layers.includes('editor')) updateNavigation(navigation.tab, navigation.layers, !back);
  renderEntryStage();
  const offset = back ? form.pickerOffsets.get(stage === 'brand' ? 'brand' : 'drink:' + form.pickerBrand) : undefined;
  editor.scrollTop = offset?.top ?? 0;
  const newBrands = workspace.querySelector('.brand-groups');
  if (newBrands && offset?.brands !== undefined) newBrands.scrollTop = offset.brands;
  const rail = workspace.querySelector('.brand-rail');
  if (rail && offset?.rail !== undefined) rail.scrollTop = offset.rail;
  element('editor-title').focus({ preventScroll: true });
  if (editor.open && !reducedMotion()) {
    entryMotion = workspace.animate([
      { transform: 'translateX(' + (back ? -10 : 12) + 'px)', opacity: .86 },
      { transform: 'translateX(0)', opacity: 1 }
    ], { duration: 190, easing: 'cubic-bezier(.3,.9,.3,1)' });
  }
}

element('change-drink').onclick = () => setEntryStage('drink', { back: true });

element('cup-chips').onclick = (event) => {
  const button = event.target.closest('[data-cup-choice]');
  const input = recordForm.elements.cup;
  if (!button || input.readOnly || state.form?.busy) return;
  input.value = button.dataset.cupChoice;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  element('cup-chips').querySelector('[aria-pressed="true"]')?.focus();
};

element('rating-buttons').onclick = (event) => {
  const button = event.target.closest('[data-rating-choice]');
  if (!button || state.form?.busy) return;
  state.form.ratingEdited = true;
  recordForm.elements.rating.value = button.dataset.ratingChoice;
  rememberDraft();
  paintRating();
  const selected = element('rating-buttons').querySelector('[aria-pressed="true"]') ??
    element('rating-buttons').querySelector('button');
  selected?.focus();
};

function chooseTemplate(item) {
  const variants = item.variants ?? [];
  recordForm.elements.nutritionReference.value = '';
  recordForm.elements.pictureId.value = item.pictureId ?? '';
  state.form.template = { ...item, variants };
  renderCupOptions(variants, item.nutrition);
  const cupInput = recordForm.elements.namedItem('cup');
  const selected = chooseVariant(variants, item.cup);
  recordForm.elements.namedItem('category').value = item.category ?? '';
  recordForm.elements.namedItem('icon').value = item.icon ?? '';
  if (!state.form.record && !state.form.ratingEdited) recordForm.elements.rating.value = item.favorite ?? '';
  cupInput.value = selected?.cup ?? (item.cup || '中杯');
  for (const name of cupFields) recordForm.elements.namedItem(name).value = selected?.[name] ?? '';
}

function renderPicker() {
  const area = element('catalog-picker');
  const form = state.form;
  const stage = form?.stage;
  element('catalog-search-row').hidden = stage !== 'brand';
  element('selected-picker-brand').hidden = stage !== 'drink';
  element('drink-search-row').hidden = stage !== 'drink';
  element('manual-brand-row').hidden = stage !== 'custom';
  searchFields.forEach((liftLabel) => liftLabel());
  if (stage === 'details' || stage === 'custom' || !form) {
    area.replaceChildren();
    return;
  }
  const brand = form.pickerBrand;
  if (stage === 'brand') {
    const query = element('catalog-search').value.trim().normalize('NFKC').toLowerCase();
    const brands = [...(form.catalog?.brands ?? []), ...(form.catalog?.personalBrands ?? [])].filter((item) =>
      item.name && item.name.normalize('NFKC').toLowerCase().includes(query));
    const groups = groupBrands(brands);
    if (!groups.some((group) => group.initial === form.brandIndex)) form.brandIndex = '';
    const rail = groups.length > 1 ? ('<nav class="brand-rail" aria-label="' + htmlWord('按品牌首字母定位') + '">') +
      groups.map(({ initial, id }) => '<button type="button" class="entry-open" data-brand-index="' + text(initial) +
        '" aria-controls="' + id + '" aria-pressed="' + (initial === form.brandIndex) + '">' + text(initial) + '</button>').join('') + '</nav>' : '';
    const result = groups.length ? ('<div class="brand-browser"><div class="brand-groups" tabindex="0" aria-label="' + htmlWord('品牌列表') + '">') +
      groups.map(({ id, initial, brands: items }) => '<section id="' + id + '" class="brand-group"><h3>' + text(initial) +
        '</h3><div class="brand-grid">' + items.map((item) =>
          '<button type="button" class="button outline brand-tile" data-pick-brand="' + text(item.name) +
          '">' + brandMark(item.mark) + '<span>' + text(item.name) + '</span></button>').join('') + '</div></section>').join('') +
      '</div>' + rail + '</div>' :
      '<p class="picker-empty">' + (form.catalog ? t('没找到这个品牌。可自填品牌或无品牌记录。') : t('正在读取品牌库，可先手填。')) + '</p>';
    area.innerHTML = result + '<div class="picker-actions brand-actions">' +
      ('<button class="button outline" type="button" data-pick-manual="custom">' + htmlWord('＋ 自填品牌') + '</button>') +
      ('<button class="button plain" type="button" data-picker-directory>' + htmlWord('在线品牌资料库') + '</button>') +
      ('<button class="button plain" type="button" data-pick-brand="">' + htmlWord('无品牌饮品') + '</button>') +
      ('<button class="button plain" type="button" data-pick-manual="unbranded">' + htmlWord('无品牌记录') + '</button></div>');
    const active = area.querySelector('[data-brand-index][aria-pressed="true"]');
    if (active) locateBrand(active);
    return;
  }
  element('selected-picker-brand').innerHTML = brandMark(painterMark(brand)) +
    '<span><strong>' + text(brand || t('无品牌')) + '</strong><small>' + text(drinkerText(memberName(recordForm.elements.drinkerId.value))) + '</small></span>' +
    '<button type="button" class="button plain entry-change" data-pick-manual="drink">' + htmlWord('手动填写') + '</button>';
  const query = element('drink-search').value.trim().normalize('NFKC').toLowerCase();
  form.pickerItems = catalogEntries(form.catalog ?? {}).filter((item) =>
    item.brand === brand && item.drinkName.normalize('NFKC').toLowerCase().includes(query));
  area.innerHTML = (form.pickerItems.length ? '<div class="drink-list">' + form.pickerItems.map((item, index) => {
    const label = productPictureLabel(item);
    return '<button class="drink-option" type="button" data-pick-drink="' + index + '" aria-label="' + text(item.drinkName) +
      '"' + (label ? ' aria-description="' + htmlWord(label) + '"' : '') + '>' +
      '<span class="product-art">' + artwork(item, 'drink-option-image', true) +
      (label ? '<small class="art-caption">' + htmlWord(label) + '</small>' : '') + '</span><strong>' + text(item.drinkName) +
      '</strong>' + (item.category ? '<small>' + htmlWord(item.category) + '</small>' : '') + '</button>';
  }).join('') + '</div>' : '<p class="picker-empty">' + htmlWord('没有匹配的饮品，可手填饮品名称。') + '</p>') +
    '<div class="picker-actions drink-actions"><button class="button plain" type="button" data-picker-directory>' +
    htmlWord('在线品牌资料库') + '</button></div>';
}

element('catalog-search').oninput = () => { if (state.form) state.form.brandIndex = ''; renderPicker(); };
element('drink-search').oninput = renderPicker;
for (const id of ['catalog-search', 'drink-search']) {
  element(id).addEventListener('keydown', (event) => { if (event.key === 'Enter') event.preventDefault(); });
}
recordForm.elements.namedItem('cup').onchange = () => {
  const input = recordForm.elements.cup;
  if (input.readOnly || state.form?.busy) return;
  clearNutritionReference('cup', input);
  const chosen = state.form?.template;
  if (chosen?.variants?.length) {
    const variant = chosen.variants.find((item) => item.cup === input.value);
    for (const name of cupFields) recordForm.elements.namedItem(name).value = variant?.[name] ?? '';
  }
  paintCups();
  paintNutrition();
  rememberDraft();
};

function enterManual(brand, backStage) {
  const form = state.form;
  const fields = recordForm.elements;
  if (fields.brand.value !== brand || form.appliedChoice) {
    fields.brand.value = brand;
    fields.drinkName.value = '';
    form.template = null;
    for (const name of ['cup', ...cupFields, 'category', 'icon', 'nutritionReference', 'pictureId']) fields[name].value = '';
    if (!form.ratingEdited) fields.rating.value = '';
    renderCupOptions([]);
  }
  form.appliedChoice = false;
  form.backStage = backStage;
  setEntryStage('details');
  renderOptions();
  rememberDraft();
  fields.drinkName.focus();
}

element('manual-brand-next').onclick = () => {
  const input = element('manual-brand');
  const brand = input.value.trim();
  if (!brand) {
    report('editor-error', t('请先填写品牌名称。'));
    input.focus();
    return;
  }
  report('editor-error');
  enterManual(brand, 'custom');
};
element('manual-brand').oninput = () => report('editor-error');
element('manual-brand').onkeydown = (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    element('manual-brand-next').click();
  }
};
function locateBrand(button) {
  const list = element('catalog-picker').querySelector('.brand-groups');
  const group = element(button.getAttribute('aria-controls'));
  if (!list || !group || !state.form) return;
  state.form.brandIndex = button.dataset.brandIndex;
  list.scrollTop = group.offsetTop;
  for (const key of element('catalog-picker').querySelectorAll('[data-brand-index]')) {
    key.setAttribute('aria-pressed', String(key === button));
  }
}

element('selected-picker-brand').onclick = (event) => {
  if (event.target.closest('[data-pick-manual]') && state.form?.stage === 'drink' && !state.form.busy) {
    enterManual(state.form.pickerBrand, 'drink');
  }
};
const brandPicker = element('catalog-picker');
brandPicker.addEventListener('click', (event) => {
  const control = event.target.closest('button');
  const form = state.form;
  if (!control || !form || form.busy) return;
  if (control.hasAttribute('data-brand-index')) {
    locateBrand(control);
    return;
  }
  if (control.hasAttribute('data-pick-brand')) {
    const brand = control.dataset.pickBrand;
    if (form.pickerBrand !== brand) element('drink-search').value = '';
    form.pickerBrand = brand;
    setEntryStage('drink');
    return;
  }
  const item = form.pickerItems?.[Number(control.dataset.pickDrink)];
  if (item) {
    recordForm.elements.brand.value = item.brand;
    recordForm.elements.drinkName.value = item.drinkName;
    chooseTemplate(item);
    form.backStage = 'drink';
    form.appliedChoice = true;
    setEntryStage('details');
    renderOptions();
    rememberDraft();
    return;
  }
  if (control.dataset.pickManual === 'custom') {
    setEntryStage('custom');
    element('manual-brand').focus();
  } else if (control.dataset.pickManual === 'drink') enterManual(form.pickerBrand, 'drink');
  else if (control.dataset.pickManual === 'unbranded') enterManual('', 'brand');
});

const statsForm = element('stats-form');
const statsPeriods = [...statsForm.querySelectorAll('[data-period]')];
const statsDialog = element('stats-dialog');
const statsPeople = element('stats-people');
const statsDetail = element('stats-detail');
const statsScopeName = (id) => id === 'all' ? t('两个人') : memberName(id);
const scopeRange = (start, end) => start === end ? start : start + ' ～ ' + end;

new ResizeObserver(() => movePeoplePill(statsPeople)).observe(statsPeople);
statsPeople.addEventListener('keydown', moveScopeFocus);
statsPeople.addEventListener('click', (event) => {
  const person = event.target.closest('[data-person]')?.dataset.person;
  if (!person || person === statsContext.person) return;
  statsContext.person = person;
  personFilters(true, statsPeople, person);
  void loadStats();
});
function syncStatsPeriod() {
  const index = statsPeriods.findIndex((button) => button.dataset.period === statsPeriod);
  element('stats-period-tabs').style.setProperty('--k', index);
  statsPeriods.forEach((button, position) => {
    button.setAttribute('aria-pressed', String(position === index));
    button.tabIndex = position === index ? 0 : -1;
  });
}
element('stats-period-tabs').onkeydown = (event) => {
  const index = statsPeriods.indexOf(event.target);
  const offset = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
  if (index < 0 || !offset) return;
  event.preventDefault();
  const next = statsPeriods[(index + offset + statsPeriods.length) % statsPeriods.length];
  next.focus();
  next.click();
};
const iso = (date) => date.toISOString().slice(0, 10);
let statsPeriod = 'week';
let statsContext;
function setStatsRange(anchor, shift = 0) {
  const [start, end] = periodRange(anchor, statsPeriod, state.session.preferences?.weekStart ?? 1, shift);
  statsForm.elements.start.value = start;
  statsForm.elements.end.value = end;
  element('stats-period-label').textContent = start + ' ～ ' + end;
  return loadStats();
}

function reportTable(title, rows, format, graphic = () => '') {
  if (!rows.length) return '';
  return '<section><h3>' + title + '</h3><ul class="report-list">' + rows.map((row) =>
    '<li><span class="stats-name">' + graphic(row) + text(row.label) + '</span><strong>' + format(row) + '</strong></li>').join('') + '</ul></section>';
}

function trendChart(rows, label, value) {
  if (rows.length < 2 || rows.length > 31) return '';
  const ticks = Math.ceil(rows.length / 7);
  return '<div class="ux u095"><div class="u095-ch"><div class="u095-grid" aria-hidden="true">' +
    '<span class="u095-gl"></span>'.repeat(4) +
    '</div><div class="u095-bars" role="group" aria-label="' + text(label) + '">' +
    rows.map((row, index) => {
      const date = row.key ?? row.date ?? row.label;
      const day = row.day ?? date.slice(5);
      const readable = date + ' · ' + value(row);
      const last = index === rows.length - 1;
      return '<button type="button" class="u095-b' + (last ? ' last' : '') + '" data-height="' + (row.percent / 100) +
        '" tabindex="' + ((row.key ? date === statsCursor : last) ? 0 : -1) +
        '"' + (row.key ? ' data-stat-key="' + text(row.key) + '"' : '') +
        ' aria-label="' + text(readable) + '" aria-pressed="false"><i aria-hidden="true">' +
        (row.parts?.filter((part) => part.percent).map((part) =>
          '<b class="scope-' + part.id + '" data-part-height="' + part.percent + '"></b>').join('') ?? '') + '</i>' +
        (index % ticks === 0 ? '<em aria-hidden="true">' + text(day) + '</em>' : '') + '</button>';
    }).join('') + '</div><div class="u095-tip" aria-hidden="true"></div></div></div>';
}

function showTrendBar(chart, bar) {
  const tip = chart.querySelector('.u095-tip');
  chart.classList.toggle('has', Boolean(bar));
  chart.querySelector('.u095-b.on')?.classList.remove('on');
  if (!bar) return;
  bar.classList.add('on');
  tip.textContent = bar.getAttribute('aria-label');
  const area = tip.parentElement;
  const center = bar.offsetLeft + bar.offsetWidth / 2;
  const top = bar.querySelector('i').offsetTop;
  tip.style.setProperty('--tx', Math.max(0, Math.min(area.clientWidth - tip.offsetWidth, center - tip.offsetWidth / 2)) + 'px');
  tip.style.setProperty('--ty', Math.max(-6, top - 36) + 'px');
}

function bindTrendCharts(area) {
  for (const chart of area.querySelectorAll('.u095')) {
    const bars = chart.querySelector('.u095-bars');
    const choices = [...bars.children];
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    choices.forEach((choice, index) => {
      choice.style.setProperty('--d', Math.min(index, 12));
      choice.style.setProperty('--pad', choices.length > 12 ? '1.5px' : '5px');
      choice.style.setProperty('--h', animate ? 0 : choice.dataset.height);
      for (const part of choice.querySelectorAll('[data-part-height]')) part.style.height = part.dataset.partHeight + '%';
    });
    if (animate) {
      void chart.offsetWidth;
      requestAnimationFrame(() => choices.forEach((choice) => choice.style.setProperty('--h', choice.dataset.height)));
    }
    let pin = choices.find((choice) => choice.dataset.statKey && choice.dataset.statKey === statsCursor);
    pin?.classList.add('pin');
    pin?.setAttribute('aria-pressed', 'true');
    const choose = (event) => event.target.closest('.u095-b');
    bars.onpointermove = (event) => showTrendBar(chart, choose(event) ?? pin);
    bars.onpointerleave = () => showTrendBar(chart, bars.contains(document.activeElement) ? document.activeElement : pin);
    bars.addEventListener('focusin', (event) => showTrendBar(chart, choose(event)));
    bars.addEventListener('focusout', (event) => {
      if (!bars.contains(event.relatedTarget)) showTrendBar(chart, pin);
    });
    bars.onclick = (event) => {
      const item = choose(event);
      if (!item) return;
      pin?.classList.remove('pin');
      pin?.setAttribute('aria-pressed', 'false');
      pin = item.dataset.statKey || pin !== item ? item : undefined;
      if (item.dataset.statKey) selectStatsCursor(item.dataset.statKey);
      pin?.classList.add('pin');
      pin?.setAttribute('aria-pressed', 'true');
      showTrendBar(chart, item);
    };
    bars.onkeydown = (event) => {
      const index = choices.indexOf(event.target);
      const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (index < 0 || (!offset && event.key !== 'Home' && event.key !== 'End')) return;
      event.preventDefault();
      const next = event.key === 'Home' ? choices[0] : event.key === 'End' ? choices.at(-1) :
        choices[Math.max(0, Math.min(choices.length - 1, index + offset))];
      choices.forEach((button) => { button.tabIndex = button === next ? 0 : -1; });
      next.focus();
      if (next.dataset.statKey) next.click();
    };
  }
}

function trendDetails(rows, label, value, details) {
  const graph = trendChart(rows, label, value);
  const body = '<div class="chart-bars">' + details + '</div>';
  return graph ? graph + '<details class="trend-details"><summary>' + htmlWord('记录明细') +
    '</summary>' + body + '</details>' : body;
}

function trendSection(stats) {
  if (!stats.cups) {
    statsRows = [];
    return '<p class="review-empty">' + htmlWord('这个期间没有饮用记录。') + '</p>';
  }
  const costs = spendTrend(stats, statsMoneyCurrency);
  const currency = statsTrendMode === 'amount' ? costs.currency : undefined;
  const rows = statsRows = scopedTrend(stats, statsScopes, currency);
  if (!rows.some((row) => row.key === statsCursor)) statsCursor = (rows.findLast((row) => row.amount) ?? rows.at(-1)).key;
  const detailRows = rows.map((row) => '<div class="stat-trend-row"><button type="button" class="button plain" data-stat-range="' +
    text(row.key) + '" aria-label="' + text(t('查看记录') + ' · ' + row.key) + '">' + text(row.day) + '</button>' +
    '<meter min="0" max="100" value="' + row.percent + '" aria-label="' + text(row.key) + '"></meter><strong>' +
    text(row.value) + '</strong></div>').join('');
  const graphTitle = currency ? t('每日实付金额') : t('每日杯数与实付');
  const controls = costs.currencies.length ? ('<div class="filters trend-choice" aria-label="' + htmlWord('每日趋势') + '">') +
    [['cups', t('杯数')], ['amount', t('实付金额')]].map(([id, label]) => '<button class="button outline" type="button" data-trend-mode="' + id +
      '" aria-pressed="' + (statsTrendMode === id) + '">' + label + '</button>').join('') + '</div>' : '';
  return '<h3 class="reference-stat-heading">' + htmlWord('趋势') + '</h3><section class="scoped-chart"><h4>' + text(stats.dayCount > 31 ? t('按月汇总') + ' · ' + t(currency ? '实付金额' : '杯数') : graphTitle) +
    '</h4>' + controls + (currency && costs.currencies.length > 1
      ? '<label for="stats-currency">' + htmlWord('查看币种') + '</label><select id="stats-currency">' +
        costs.currencies.map((code) => '<option' + (code === currency ? ' selected' : '') + '>' + text(code) + '</option>').join('') + '</select>' : '') +
    (currency ? '<p class="section-label">' + htmlWord('本期平均每天 ') + text(costs.average) + ' · ' + text(currency) + '</p>' : '') +
    '<div class="scoped-legend">' + Object.keys(statsScopes).map(ownerBadge).join('') + '</div>' +
    trendChart(rows, graphTitle, (row) => row.value + ' · ' + row.parts.map((part) => memberName(part.id) + ' ' + part.label).join(' / ')) +
    '<div class="stats-cursor" id="stats-cursor">' + statsCursorHtml(rows.find((row) => row.key === statsCursor)) + '</div>' +
    '<details class="trend-details"><summary>' + htmlWord('记录明细') + '</summary><div class="chart-bars">' + detailRows + '</div></details></section>';
}

function statsCursorHtml(row) {
  return '<div><strong>' + text(scopeRange(row.start, row.end)) + '</strong><span> · ' + text(row.value) + '</span></div>' +
    '<div class="scoped-legend">' + row.parts.map((part) => '<span class="stat-part">' + ownerBadge(part.id) +
      '<strong>' + text(part.label) + '</strong></span>').join('') + '</div>' +
    '<button type="button" class="button plain" data-stat-range="' + text(row.key) + '">' + htmlWord('查看这段记录') + ' <span aria-hidden="true">›</span></button>';
}
function selectStatsCursor(key) {
  const row = statsRows.find((item) => item.key === key);
  if (!row) return;
  statsCursor = key;
  element('stats-cursor').innerHTML = statsCursorHtml(row);
}

function timeGrid(stats) {
  if (!stats.timed) return '';
  return ('<table class="time-grid"><caption>' + htmlWord('一周里的饮用时段 · 每格 4 小时') + '</caption>') +
    ('<thead><tr><th scope="col">' + htmlWord('星期') + '</th>') + stats.timeGrid[0].blocks.map((slot) => '<th scope="col">' + slot.hour + (htmlWord('时') + '</th>')).join('') +
    '</tr></thead><tbody>' + stats.timeGrid.map((day) => '<tr><th scope="row">' + day.label + '</th>' +
    day.blocks.map((slot) => '<td class="time-level-' + slot.level + '">' + slot.cups + '</td>').join('') +
    '</tr>').join('') + '</tbody></table>';
}

let statsRequest = 0;
let statsMode = 'drinks';
let statsMetric = 'sugar';
let statsTrendMode = 'cups';
let statsMoneyCurrency = '';
let activeStats = null;
let statsScopes = {};
let statsRows = [];
let statsCursor;
let statsBookmark;
let detailBookmark;
let detailScope;
function paintStats() {
  const stats = activeStats;
  if (!stats) return;
  const area = element('stats-results');
  element('open-wellness').hidden = statsMode !== 'nutrition';
  if (statsMode === 'nutrition') {
    const { metrics, trend, peak } = statsNutrition(stats, statsMetric);
    const missing = metrics.find(({ key }) => key === statsMetric)?.missing;
    area.innerHTML = '<div class="stat-totals nutrition-totals">' + metrics.map((item) =>
      '<div><small>' + item.label + '</small><strong>' + item.value + '</strong><small>' + item.known + t(' 杯已知 · ') +
      item.missing + (htmlWord(' 杯未填') + '</small></div>')).join('') + '</div><div class="filters">' + metrics.map((item) =>
      '<button class="button outline" type="button" data-stats-metric="' + item.key + '" aria-pressed="' + (item.key === statsMetric) +
      '">' + item.label + '</button>').join('') + '</div>' +
      (missing ? '<button type="button" class="button outline" data-stat-range="period" data-nutrition-missing="' + statsMetric +
        '">' + missing + htmlWord(' 杯待补') + ' · ' + htmlWord('查看记录') + '</button>' : '') +
      (peak ? ('<p class="section-label">' + htmlWord('本期单日峰值 ')) + peak + '</p>' : '') +
      (trend.length ? trendDetails(trend, t('摄入量'), (row) => row.label, trend.map((day) => '<div class="stat-trend-row">' +
        '<span>' + text(day.day) + '</span>' + (day.label === t('未知') ? '<span aria-hidden="true">—</span>' :
          '<meter min="0" max="100" value="' + day.percent + '" aria-label="' + text(day.date + ' ' + t('摄入量')) + '"></meter>') +
        '<strong>' + text(day.label) + '</strong><span>' + day.missing + (htmlWord(' 杯未填') + '</span></div>')).join('')) :
        ('<p>' + htmlWord('这个期间没有饮用记录。') + '</p>'));
    bindTrendCharts(area);
    return;
  }
  const spending = (row) => row.cups + t(' 杯 · ') + text(totalMoney(row)) + (row.shares ? ' · ' + text(row.shares) : '') +
    (row.sharePercent == null ? '' : '<meter class="share-meter" min="0" max="100" value="' + row.sharePercent +
      '" aria-label="' + text(row.label + t(' 支出占比')) + '"></meter>');
  area.innerHTML = '<h3 class="reference-stat-heading">' + htmlWord('概览') + '</h3><div class="stat-cover"><div class="stat-totals">' +
    ('<div><small>' + htmlWord('杯数') + '</small><strong>') + stats.cups + (htmlWord(' 杯') + '</strong></div>') +
    '<div><small>' + htmlWord('实际平均间隔') + '</small><strong>' + (stats.avgInterval === 0 ? htmlWord('同日') : text(stats.intervalLabel)) + '</strong></div>' +
    ('<div><small>' + htmlWord('已填实付') + '</small><strong>') + (stats.priced ? text(totalMoney(stats)) : '—') + '</strong></div>' +
    ('<div><small>' + htmlWord('日均花费') + '</small><strong>') + (stats.priced ? text(totalMoney(stats, stats.dayCount)) : '—') + '</strong></div>' +
    '</div></div>' + trendSection(stats) + '<div class="stats-companion">' +
    (statsContext.person === 'all' ? '<div class="scope-totals">' + Object.entries(statsScopes).map(([id, row]) =>
      '<div>' + ownerBadge(id) + '<strong>' + text(drinkCount(row.cups)) + '</strong><small>' +
      text(row.priced ? totalMoney(row) : '—') + '</small></div>').join('') + '</div>' : '') +
    '<div class="stats-cover-actions"><button class="button outline" type="button" data-stat-range="period">' + htmlWord('查看本期记录') + '</button>' +
    (statsPeriod === 'year' ? '<button class="button plain" type="button" data-stats-annual>' + htmlWord('年度海报') + '</button>' : '') +
    '</div>' + (stats.cups > 1 ? '<p>' + htmlWord('平均间隔按第一杯到最后一杯之间的天数计算。') + '</p>' : '') +
    '<p>' + htmlWord('统计期每杯') + ' ' + stats.frequencyLabel +
    ' · ' + stats.missing + (htmlWord(' 杯金额未填') + '</p></div>') +
    reportTable(t('品牌支出与占比'),
      stats.brands.map((row) => ({ ...row, label: row.label === '未填品牌' ? t(row.label) : row.label })),
      spending, (row) => brandMark(row.mark)) + timeGrid(stats) +
    reportTable(t('饮品类型'), stats.types.map((row) => ({ ...row, label: specText(row.label) })), (row) => row.cups + t(' 杯')) +
    (stats.types.length ? ('<details><summary>' + htmlWord('分类统计图') + '</summary><div class="chart-bars">') + stats.types.map((row) =>
      '<div class="type-chart-row"><span>' + text(specText(row.label)) + '</span><meter min="0" max="' + stats.cups +
      '" value="' + row.cups + '" aria-label="' + text(specText(row.label) + (getLanguage() === 'en' ? ' · ' : '') + t('杯数占比')) +
      '"></meter><strong>' + text(drinkCount(row.cups)) + '</strong></div>'
    ).join('') + '</div></details>' : '') +
    reportTable(t('饮品排行'), stats.ranking, (row) => row.cups + t(' 杯'), (row) => artwork(row, 'stats-product')) +
    reportTable(t('常去地点'), stats.places, (row) => row.cups + t(' 杯')) +
    reportTable(t('饮用时段'), stats.hours, (row) => row.cups + t(' 杯')) + '<p>' + (stats.cups - stats.timed) + (htmlWord(' 杯未填饮用时间') + '</p>');
  bindTrendCharts(area);
}

function setStatsMode(mode) {
  statsMode = mode;
  for (const button of element('stats-mode').querySelectorAll('[data-stats-mode]')) {
    button.setAttribute('aria-pressed', String(button.dataset.statsMode === mode));
  }
  element('open-wellness').hidden = mode !== 'nutrition';
  paintStats();
}
element('stats-mode').onclick = (event) => {
  const mode = event.target.closest('[data-stats-mode]')?.dataset.statsMode;
  if (mode) setStatsMode(mode);
};
element('stats-results').onclick = (event) => {
  const detail = event.target.closest('[data-stat-range]');
  if (detail) return openStatsDetail(detail);
  const annual = event.target.closest('[data-stats-annual]');
  if (annual) return void openStatsAnnual(annual);
  const trend = event.target.closest('[data-trend-mode]')?.dataset.trendMode;
  if (trend) {
    statsTrendMode = trend;
    paintStats();
    element('stats-results').querySelector('[data-trend-mode="' + trend + '"]')?.focus();
    return;
  }
  const metric = event.target.closest('[data-stats-metric]')?.dataset.statsMetric;
  if (!metric) return;
  statsMetric = metric;
  paintStats();
  element('stats-results').querySelector('[data-stats-metric="' + metric + '"]')?.focus();
};

element('stats-results').onchange = (event) => {
  if (event.target.id !== 'stats-currency') return;
  statsMoneyCurrency = event.target.value;
  paintStats();
  element('stats-currency')?.focus();
};

async function loadStats() {
  const serial = ++statsRequest;
  const area = element('stats-results');
  activeStats = null;
  report('stats-error');
  element('retry-stats').hidden = true;
  report('stats-loading', statsScopeName(statsContext.person) + ' · ' + t('正在加载统计…'));
  area.setAttribute('aria-busy', 'true');
  area.replaceChildren();
  try {
    const query = new URLSearchParams(new FormData(statsForm));
    const person = statsContext.person;
    const scopeIds = person === 'all' ? ['all', ...state.session.members.map((member) => member.id)] : [person];
    query.set('person', person);
    if (person === 'all') query.set('include', 'members');
    const reportData = await api('/stats?' + query);
    let scopes = person === 'all' ? reportData.scopes : { [person]: reportData };
    if (!scopes) {
      const rows = await Promise.all(scopeIds.slice(1).map(async (id) => {
        const single = new URLSearchParams(query);
        single.set('person', id);
        return [id, await api('/stats?' + single)];
      }));
      scopes = Object.fromEntries(rows);
    }
    if (serial !== statsRequest || !statsDialog.open) return;
    activeStats = statsDisplay(reportData);
    statsScopes = scopes;
    paintStats();
  } catch (error) {
    if (serial === statsRequest && statsDialog.open) {
      handle(error, 'stats-error');
      element('retry-stats').hidden = false;
    }
  } finally {
    if (serial === statsRequest) {
      area.removeAttribute('aria-busy');
      report('stats-loading');
    }
  }
}
element('retry-stats').onclick = () => void loadStats();
statsForm.onsubmit = (event) => { event.preventDefault(); void loadStats(); };
statsForm.onclick = (event) => {
  const period = event.target.closest('[data-period]')?.dataset.period;
  if (!period) return;
  statsPeriod = period;
  syncStatsPeriod();
  element('stats-custom').hidden = period !== 'custom';
  element('stats-period-navigation').hidden = period === 'custom';
  if (period !== 'custom') void setStatsRange(statsContext.date);
};
element('stats-previous').onclick = () => setStatsRange(statsForm.elements.start.value, -1);
element('stats-next').onclick = () => setStatsRange(statsForm.elements.start.value, 1);
function openStats(record, trigger) {
  statsBookmark = reviewBookmark(trigger, record ? editor : null);
  statsContext = { person: record?.drinkerId ?? state.person, date: record?.date ?? state.day ?? shanghaiToday() };
  syncStatsPeriod();
  setReviewBack(statsDialog, record ? '返回编辑' : '返回');
  personFilters(false, statsPeople, statsContext.person);
  openReviewDialog(statsDialog, record ? null : 'show-stats');
  if (!record) placeRootTabs('show-stats', statsDialog);
  movePeoplePill(statsPeople);
  activeStats = null;
  statsCursor = undefined;
  statsMetric = 'sugar';
  statsTrendMode = 'cups';
  statsMoneyCurrency = '';
  setStatsMode('drinks');
  statsForm.querySelector('[data-period="' + (record ? 'custom' : 'week') + '"]').click();
  if (record) {
    statsForm.elements.start.value = record.date;
    statsForm.elements.end.value = record.date;
    void loadStats();
  }
}
element('show-stats').onclick = (event) => openStats(null, event.currentTarget);
element('entry-stats').onclick = (event) => {
  if (state.form?.record && !state.form.busy) openStats(state.form.record, event.currentTarget);
};
statsDialog.addEventListener('close', () => {
  statsRequest++;
  restoreReview(statsBookmark);
});

// Both history views keep their current page depth when returning from an edit.
async function historyBatch(params, previous, append, current) {
  const key = params.toString();
  if (previous?.key !== key) previous = null;
  const extending = Boolean(append && previous?.next);
  const ids = new Set(extending ? previous.ids : []);
  const records = [];
  let total = extending ? previous.total : undefined;
  let depth = extending ? previous.depth : 0;
  let next = extending ? previous.next : undefined;
  let reset = false;
  params.set('page', '1');
  params.set('reset', '1');
  params.set('total', '1');
  do {
    if (next) params.set('cursor', next);
    const page = await api('/history?' + params);
    if (!current()) return;
    if (page.reset) {
      reset = true;
      ids.clear();
      depth = 0;
      records.length = 0;
      total = undefined;
    }
    if (Number.isInteger(page.total)) total = page.total;
    for (const record of page.records) {
      if (!ids.has(record.id)) records.push(record);
      ids.add(record.id);
    }
    depth++;
    next = page.next;
  } while (!reset && next && depth < (previous?.depth ?? 1));
  return { records, append: extending && !reset, reset, state: { key, ids, depth, next, total } };
}

function historyCount({ ids, next, total }) {
  if (!next) return ids.size;
  return ids.size + (total == null ? '+' : ' / ' + total);
}

function paintHistory(area, batch, markup, moreButton) {
  if (!batch.append) area.replaceChildren();
  area.insertAdjacentHTML('beforeend', markup);
  moreButton.hidden = !batch.state.next;
  if (batch.reset) {
    area.scrollIntoView({ block: 'start' });
    announce(t('刷新') + ' · ' + t('饮品记录'), 'ok');
  }
}

function openStatsDetail(button) {
  if (!activeStats || statsDetail.open) return;
  const range = button.dataset.statRange === 'period' ? activeStats : statsRows.find((row) => row.key === button.dataset.statRange);
  if (!range) return;
  detailBookmark = reviewBookmark(button, statsDialog);
  detailScope = { start: range.start, end: range.end, person: statsContext.person, missing: button.dataset.nutritionMissing };
  element('stats-detail-context').textContent = statsScopeName(detailScope.person) + ' · ' + scopeRange(range.start, range.end) +
    (detailScope.missing ? ' · ' + t('营养待补') : '');
  openReviewDialog(statsDetail);
  void loadStatsDetail();
}
async function loadStatsDetail(append = false) {
  const scope = detailScope;
  if (!scope) return;
  const attempt = Symbol();
  scope.attempt = attempt;
  const current = () => statsDetail.open && detailScope === scope && scope.attempt === attempt;
  const area = element('stats-detail-rows');
  const more = element('stats-detail-more');
  more.disabled = true;
  if (!scope.history) {
    area.replaceChildren();
    more.hidden = true;
  }
  report('stats-detail-status', t('正在搜索…'));
  report('stats-detail-error');
  element('retry-stats-detail').hidden = true;
  try {
    const { missing, start, end, person } = scope;
    const query = new URLSearchParams({ start, end, person });
    if (missing) query.set('missing', missing);
    const batch = await historyBatch(query, scope.history, append, current);
    if (!current()) return;
    const { records, state: history } = batch;
    scope.history = history;
    report('stats-detail-status', drinkCount(historyCount(history)));
    const markup = records.map((record) => '<article class="review-card stats-record"><span class="review-art" aria-hidden="true">' +
      artwork(record, 'entry-icon', true) + '</span><div><strong>' +
      (missing ? '<button class="entry-open" type="button" data-nutrition-record="' + text(record.id) + '">' + text(record.drinkName) +
        ' <small>' + htmlWord('补填营养') + '</small></button>' : text(record.drinkName)) + '</strong><div class="entry-attribution">' +
      ownerBadge(record.drinkerId) + (record.drinkerId === record.recorderId ? '' : '<small class="owner-recorder">' +
        text(recorderText(memberName(record.recorderId))) + '</small>') + '</div><small>' +
      text([dateLabel(record.date), record.brand, record.time].filter(Boolean).join(' · ')) + '</small></div><span class="entry-price">' +
      text(recordPrice(record)) + '</span></article>').join('') ||
      (batch.append ? '' : '<p class="review-empty">' + htmlWord('这个期间没有饮用记录。') + '</p>');
    paintHistory(area, batch, markup, more);
  } catch (error) {
    if (!current()) return;
    report('stats-detail-status');
    handle(error, 'stats-detail-error');
    element('retry-stats-detail').hidden = append;
  } finally {
    if (current()) more.disabled = false;
  }
}
element('stats-detail-more').onclick = () => void loadStatsDetail(true);
element('retry-stats-detail').onclick = () => void loadStatsDetail();
element('stats-detail-rows').onclick = async (event) => {
  const button = event.target.closest('[data-nutrition-record]');
  if (!button || button.disabled) return;
  const scope = detailScope;
  button.disabled = true;
  try {
    const { record } = await api('/records/' + button.dataset.nutritionRecord);
    if (scope !== detailScope || !statsDetail.open) return;
    openForm(record, record.date, false, reviewBookmark(button, statsDetail));
    element('record-more').open = true;
    recordForm.elements[scope.missing]?.focus();
  } catch (error) {
    if (scope === detailScope) handle(error, 'stats-detail-error');
  } finally { button.disabled = false; }
};
statsDetail.addEventListener('close', () => { detailScope = null; restoreReview(detailBookmark); });

async function openStatsAnnual(button) {
  if (!activeStats || button.disabled) return;
  const request = statsRequest, person = statsContext.person, year = activeStats.start.slice(0, 4);
  const bookmark = reviewBookmark(button, statsDialog);
  button.disabled = true;
  try {
    const annual = await api('/annual?' + new URLSearchParams({ year, person }));
    if (statsDialog.open && request === statsRequest && button.isConnected) openPoster(null, { ...annual, person }, false, bookmark);
  } catch (error) {
    if (statsDialog.open && request === statsRequest) handle(error, 'stats-error');
  } finally { button.disabled = false; }
}

const libraryDialog = element('library-dialog');
const libraryPeople = element('library-people');
const libraryDetail = element('library-detail');
let libraryPerson, libraryBookmark, productBookmark, selectedProduct;
let libraryCatalog = null;
const ownLibrary = () => libraryPerson === state.session?.user.id;

new ResizeObserver(() => movePeoplePill(libraryPeople)).observe(libraryPeople);
libraryPeople.addEventListener('keydown', moveScopeFocus);
libraryPeople.addEventListener('click', (event) => {
  const person = event.target.closest('[data-person]')?.dataset.person;
  if (!person || person === libraryPerson) return;
  libraryPerson = person;
  templateForm.hidden = brandForm.hidden = true;
  showAddDrinkOptions(false);
  personFilters(true, libraryPeople, person);
  void loadLibrary();
});
let visibleLibraryItems = [];
let libraryBrand = null;
let libraryTicket = 0;
let currentTemplate = null;
const templateForm = element('template-form');
const brandForm = element('brand-form');
const templateCanvas = element('template-picture-canvas');
let templatePictureFile;
let templatePictureChange;
let templatePictureTicket = 0;
let templatePictureLoading = false;

function setTemplatePictureLoading(loading) {
  templatePictureLoading = loading;
  templateForm.querySelector('[type=submit]').disabled = loading;
}

function showTemplatePicture(existing) {
  const showingCanvas = Boolean(templatePictureFile);
  const preview = element('template-picture-preview');
  preview.hidden = showingCanvas || !existing;
  if (existing) preview.src = artworkSource({ pictureId: existing });
  else preview.removeAttribute('src');
  templateCanvas.hidden = !showingCanvas;
  element('template-picture-erase').hidden = !showingCanvas;
  element('template-picture-reset').hidden = !showingCanvas;
  element('template-picture-remove').hidden = !showingCanvas && !existing;
}

async function drawTemplatePicture(file) {
  const ticket = ++templatePictureTicket;
  setTemplatePictureLoading(true);
  try {
    const bitmap = await createImageBitmap(file);
    if (ticket !== templatePictureTicket || !element('library-dialog').open || templateForm.hidden) {
      bitmap.close();
      return;
    }
    const factor = 150 / Math.max(bitmap.width, bitmap.height);
    templateCanvas.width = Math.max(1, Math.round(bitmap.width * factor));
    templateCanvas.height = Math.max(1, Math.round(bitmap.height * factor));
    templateCanvas.getContext('2d').drawImage(bitmap, 0, 0, templateCanvas.width, templateCanvas.height);
    bitmap.close();
    templatePictureChange = true;
    templatePictureFile = file;
    showTemplatePicture();
  } finally {
    if (ticket === templatePictureTicket) setTemplatePictureLoading(false);
  }
}

element('template-picture-file').onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try { await drawTemplatePicture(file); }
  catch { report('library-error', t('无法读取商品图，请选择 JPEG 或 PNG。')); }
};
element('template-picture-reset').onclick = async () => {
  if (!templatePictureFile) return;
  try { await drawTemplatePicture(templatePictureFile); }
  catch { report('library-error', t('无法还原商品图。')); }
};
element('template-picture-remove').onclick = () => {
  ++templatePictureTicket;
  templatePictureFile = undefined;
  setTemplatePictureLoading(false);
  templatePictureChange = null;
  showTemplatePicture();
};

function eraseTemplatePicture(x, y) {
  const { width, height } = templateCanvas;
  if (templateCanvas.hidden) return;
  const context = templateCanvas.getContext('2d');
  const pixels = context.getImageData(0, 0, width, height);
  clearBackdrop(pixels.data, width, height, 42, x, y);
  context.putImageData(pixels, 0, 0);
}
element('template-picture-erase').onclick = () => eraseTemplatePicture(0, 0);
templateCanvas.onclick = (event) => {
  const rect = templateCanvas.getBoundingClientRect();
  eraseTemplatePicture((event.clientX - rect.left) * templateCanvas.width / rect.width,
    (event.clientY - rect.top) * templateCanvas.height / rect.height);
};
let editingBrand;
function renderLibrary() {
  if (!libraryCatalog) return;
  const query = element('library-search').value.trim().normalize('NFKC').toLowerCase();
  const all = catalogEntries(libraryCatalog);
  const records = all.filter((item) =>
    [item.brand, item.drinkName].join(' ').normalize('NFKC').toLowerCase().includes(query));
  const brands = [...libraryCatalog.brands, ...libraryCatalog.personalBrands];
  const byName = new Map(brands.map((item) => [item.name, item]));
  const counts = new Map(brands.filter(({ name }) => !query || name.normalize('NFKC').toLowerCase().includes(query))
    .map(({ name }) => [name, 0]));
  for (const { brand } of records) counts.set(brand, (counts.get(brand) ?? 0) + 1);
  const frequent = element('library-order').value === 'frequent';
  const cups = (brand) => libraryCatalog.counts ? (Object.hasOwn(libraryCatalog.counts, brand) ? libraryCatalog.counts[brand] : 0) : byName.get(brand)?.count ?? 0;
  const choices = [...counts.keys()].sort((a, b) => (frequent ? cups(b) - cups(a) : 0)
    || a.localeCompare(b, 'zh-CN'));
  if (libraryBrand !== null && !counts.has(libraryBrand)) {
    if (byName.has(libraryBrand) || all.some((item) => item.brand === libraryBrand)) choices.push(libraryBrand);
    else libraryBrand = null;
  }
  element('library-clear-search').hidden = !element('library-search').value;
  element('manage-brand').hidden = !ownLibrary() || !byName.get(libraryBrand)?.id;
  element('library-brands').innerHTML = '<button type="button" class="button outline" data-library-all aria-pressed="' +
    (libraryBrand === null) + ('">' + htmlWord('全部') + '</button>') +
    choices.map((brand) => '<button type="button" class="button outline" data-library-brand="' + text(brand) +
      '" aria-pressed="' + (libraryBrand === brand) + '">' + brandMark(byName.get(brand)?.mark) +
      '<span>' + text(brand || t('无品牌')) + '</span></button>').join('');
  const visible = libraryBrand === null ? records : records.filter((item) => item.brand === libraryBrand);
  element('library-count').textContent = (libraryBrand === null ? t('全部饮品') : libraryBrand || t('无品牌')) + ' · ' + visible.length + t(' 款');
  visibleLibraryItems = visible;
  const animate = element('library-content').firstElementChild?.classList.contains('u092-none');
  element('library-content').innerHTML = visible.map((item, index) =>
    '<article class="library-row u092-tile' + (animate && index < 6 ? ' new' : '') +
    '"><button type="button" class="library-drink library-item" data-library-detail="' + text(libraryKey(item)) +
    '" data-index="' + index + '"><span class="product-art u092-sw" aria-hidden="true">' + artwork(item, 'drink-option-image', true) +
    brandMark(byName.get(item.brand)?.mark) + '</span>' +
    '<div><strong>' + text(item.drinkName) + '</strong><small>' + text(item.brand || t('无品牌')) +
    (item.id && ownLibrary() ? t(' · 我的模板') : '') + (item.favorite ? t(' · 喜好 ') + item.favorite + '/5' : '') +
    '</small></div></button><div class="library-actions">' +
    '<button class="button plain" type="button" data-library-key="' + text(libraryKey(item)) + '" data-library-record="' + index +
    '"> ' + htmlWord('记这杯') + '</button>' + (item.id && ownLibrary() ?
      '<button class="button plain" type="button" data-template="' + text(item.id) + ('">' + htmlWord('编辑') + '</button>') :
      '') + '</div></article>').join('') || libraryEmpty(query, records, all);
  element('library-content').querySelectorAll('.u092-tile.new').forEach((tile, index) => tile.style.setProperty('--i', index));
}

function libraryEmpty(query, records, all) {
  const suggestion = (action, label, count) => '<button class="u092-sg" type="button" data-library-reset="' + action +
    '"><span>' + htmlWord(label) + '</span><b>' + count + htmlWord(' 款') + '</b></button>';
  const afterClear = all.filter((item) => libraryBrand === null || item.brand === libraryBrand).length;
  return '<div class="u092-none"><div class="u092-art" aria-hidden="true"><svg viewBox="0 0 150 92"><path class="u092-shelf" d="M8 30h134M8 56h134M8 82h134"/><g class="u092-lens"><circle cx="34" cy="38" r="20"/><path class="gl" d="M24 30a12 12 0 0 1 8-5"/><path d="M48 52l14 14"/></g></svg></div>' +
    '<p class="u092-nt">' + htmlWord('没有匹配的饮品。') + '</p><div class="u092-sgs">' +
    (query && afterClear ? suggestion('query', '清除搜索', afterClear) : '') +
    (libraryBrand !== null && records.length ? suggestion('brand', '查看所有品牌', records.length) : '') +
    '</div></div>';
}

function clearLibrarySearch() {
  element('library-search').value = '';
  renderLibrary();
  element('library-search').focus();
}
element('library-clear-search').onclick = clearLibrarySearch;

element('library-brands').onclick = (event) => {
  const control = event.target.closest('[data-library-all],[data-library-brand]');
  if (!control) return;
  libraryBrand = control.hasAttribute('data-library-all') ? null : control.dataset.libraryBrand;
  renderLibrary();
  const selected = element('library-brands').querySelector('[aria-pressed="true"]');
  selected?.focus({ preventScroll: true });
  selected?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};

const libraryKey = (item) => JSON.stringify([item.brand, item.drinkName]);
async function loadLibrary() {
  const serial = ++libraryTicket;
  const owner = state.session?.user.id;
  if (!owner) return;
  for (const id of ['new-template','open-directory','new-brand','manage-brand']) element(id).hidden = !ownLibrary();
  libraryCatalog = null;
  element('library-brands').replaceChildren();
  element('library-count').textContent = '';
  element('library-clear-search').hidden = true;
  element('library-content').textContent = t('正在打开饮品库…');
  report('library-error');
  try {
    const catalog = await readCatalog(libraryPerson);
    if (serial !== libraryTicket || state.session?.user.id !== owner || !libraryDialog.open) return;
    libraryCatalog = catalog;
    renderLibrary();
  } catch (error) {
    if (serial !== libraryTicket || state.session?.user.id !== owner) return;
    element('library-content').textContent = '';
    handle(error, 'library-error');
  }
}

function variantInputs(variant = {}) {
  const wrapper = document.createElement('fieldset');
  wrapper.className = 'template-variant form-grid';
  wrapper.innerHTML = ('<label>' + htmlWord('杯型') + '<input name="cup" maxlength="24" required value="') + text(variant.cup) + '"></label>' +
    [[ 'volume',t('容量（ml）'),5000,1 ], [ 'sugar',t('糖（g）'),1000,.01 ],
      [ 'energy',t('热量（kcal）'),3000,.01 ], [ 'caffeine',t('咖啡因（mg）'),1000,.01 ]].map(([key,label,max,step]) =>
      '<label>' + label + '<input name="' + key + '" type="number" min="0" max="' + max + '" step="' + step +
      '" value="' + text(variant[key]) + '"></label>').join('') +
    ('<button type="button" class="button plain" data-remove-variant>' + htmlWord('移除杯型') + '</button>');
  element('template-variants').append(wrapper);
}

function paintTemplateIcons() {
  const holder = element('template-icons');
  const selected = templateForm.elements.icon.value;
  const button = (icon, label) => '<button class="button outline" type="button" data-template-icon="' + icon + '" aria-pressed="' + (icon === selected) +
    '">' + (icon ? artwork({ icon }, 'template-icon-art') : '<span class="auto-icon" aria-hidden="true">A</span>') +
    '<span>' + htmlWord(label) + '</span></button>';
  holder.innerHTML = button('', t('自动')) + iconSections.map(({ title, icons }) => '<div class="template-icon-section">' +
    '<span class="section-label">' + htmlWord(title) + '</span><div class="options">' +
    icons.map(({ key, label }) => button(key, label)).join('') + '</div></div>').join('');
}
element('template-icons').onclick = (event) => {
  const button = event.target.closest('[data-template-icon]');
  if (!button) return;
  templateForm.elements.icon.value = button.dataset.templateIcon;
  for (const choice of element('template-icons').querySelectorAll('[data-template-icon]')) choice.setAttribute('aria-pressed', String(choice === button));
};
function paintEntryIcons() {
  element('entry-icons').innerHTML = ('<option value="">' + htmlWord('自动') + '</option>') + iconSections.map(({ title, icons }) =>
    '<optgroup label="' + htmlWord(title) + '">' + icons.map(({ key, label }) =>
      '<option value="' + key + '">' + htmlWord(label) + '</option>').join('') + '</optgroup>').join('');
}

function editTemplate(template) {
  if (!ownLibrary()) return;
  showAddDrinkOptions(false);
  brandForm.hidden = true;
  currentTemplate = template;
  ++templatePictureTicket;
  templatePictureChange = undefined;
  templatePictureFile = undefined;
  setTemplatePictureLoading(false);
  templateForm.dataset.editing = String(Boolean(template?.id));
  templateForm.hidden = false;
  showTemplatePicture(template?.pictureId);
  report('suggest-note');
  for (const name of ['brand', 'drinkName', 'category', 'icon', 'favorite']) {
    templateForm.elements[name].value = template?.[name] ?? (name === 'brand' ? libraryBrand ?? '' : '');
  }
  element('template-variants').replaceChildren();
  for (const variant of template?.variants ?? standardVariants) variantInputs(variant);
  element('delete-template').hidden = !template?.id;
  paintTemplateIcons();
  templateForm.elements.drinkName.focus();
}

element('show-library').onclick = (event) => {
  if (!state.session || libraryDialog.open) return;
  libraryPerson = state.session.user.id;
  libraryBookmark = reviewBookmark(event.currentTarget);
  personFilters(false, libraryPeople, libraryPerson);
  showAddDrinkOptions(false);
  templateForm.hidden = true;
  element('library-search').value = '';
  libraryBrand = null;
  brandForm.hidden = true;
  openReviewDialog(libraryDialog, 'show-library');
  placeRootTabs('show-library', libraryDialog);
  movePeoplePill(libraryPeople);
  void loadLibrary();
};
libraryDialog.addEventListener('close', () => {
  libraryTicket++;
  restoreReview(libraryBookmark);
});
function editBrand(brand) {
  if (!ownLibrary()) return;
  showAddDrinkOptions(false);
  editingBrand = brand;
  templateForm.hidden = true;
  brandForm.hidden = false;
  brandForm.elements.name.value = brand?.name ?? '';
  element('remove-brand').hidden = !brand?.id;
  brandForm.elements.name.focus();
}
element('new-brand').onclick = () => editBrand();
element('manage-brand').onclick = () => editBrand(libraryCatalog?.personalBrands.find(({ name }) => name === libraryBrand));
element('cancel-brand').onclick = () => { brandForm.hidden = true; };
element('library-order').onchange = renderLibrary;
brandForm.onsubmit = async (event) => {
  event.preventDefault();
  const submit = brandForm.querySelector('[type=submit]');
  if (!ownLibrary() || submit.disabled) return;
  submit.disabled = true;
  try {
    const id = editingBrand?.id;
    const { brand } = await api('/brands' + (id ? '/' + id : ''), {
      method: id ? 'PUT' : 'POST', body: { name: brandForm.elements.name.value }
    });
    if (!ownLibrary()) return;
    brandForm.hidden = true;
    element('library-search').value = '';
    libraryBrand = brand.name;
    await loadLibrary();
  } catch (error) { handle(error, 'library-error'); }
  finally { submit.disabled = false; }
};
element('remove-brand').onclick = async () => {
  if (!ownLibrary() || !editingBrand?.id || !confirm(t('删除这个空品牌？'))) return;
  try {
    await api('/brands/' + editingBrand.id, { method: 'DELETE' });
    brandForm.hidden = true;
    libraryBrand = null;
    await loadLibrary();
  } catch (error) { handle(error, 'library-error'); }
};
element('library-search').oninput = renderLibrary;
function showAddDrinkOptions(open) {
  element('new-template').setAttribute('aria-expanded', String(open));
  element('add-drink-options').hidden = !open;
}
element('new-template').onclick = () => {
  if (!libraryCatalog || !ownLibrary()) return;
  templateForm.hidden = true;
  brandForm.hidden = true;
  showAddDrinkOptions(element('add-drink-options').hidden);
};
element('add-custom-template').onclick = () => editTemplate(null);
element('cancel-template').onclick = () => { templateForm.hidden = true; };
element('reset-variants').onclick = () => {
  element('template-variants').replaceChildren();
  standardVariants.forEach(variantInputs);
};
element('add-variant').onclick = () => {
  if (element('template-variants').children.length < 12) variantInputs();
};
element('template-variants').onclick = (event) => {
  event.target.closest('[data-remove-variant]')?.closest('fieldset')?.remove();
};
function browseLibraryProduct(item, trigger) {
  selectedProduct = item;
  productBookmark = reviewBookmark(trigger, libraryDialog);
  element('library-detail-title').textContent = item.drinkName;
  element('library-detail-content').innerHTML = '<div class="library-hero"><div class="product-art">' +
    artwork(item, 'drink-option-image') + brandMark([...libraryCatalog.brands, ...libraryCatalog.personalBrands]
      .find((brand) => brand.name === item.brand)?.mark) + '</div><div>' + ownerBadge(libraryPerson) +
    '<strong>' + text(item.brand || t('无品牌')) + '</strong>' +
    (item.category ? '<span class="muted">' + text(specText(item.category)) + '</span>' : '') + '</div></div>' +
    (item.variants?.length ? '<div class="library-specs">' + item.variants.map((variant) => '<div><strong>' +
      text(specText(variant.cup)) + '</strong><span>' + text(nutritionLabels(variant).filter(({ key }) => variant[key] != null && variant[key] !== '').map(({ label, value }) => label + ' ' + value).join(' · ')) + '</span></div>').join('') + '</div>' : '');
  openReviewDialog(libraryDetail);
}
libraryDetail.addEventListener('close', () => restoreReview(productBookmark));

function recordFromLibrary(item, trigger, parent) {
  if (!item) return;
  openForm(null, shanghaiToday(), false, reviewBookmark(trigger, parent), { item, person: libraryPerson });
  if (state.form?.libraryChoice !== item) return;
  if (!state.form.resumed) selectDirectoryEntry(item);
  else announce(t('已恢复本机草稿。点重新记一杯可使用所选饮品。'));
}
element('record-library-detail').onclick = (event) => recordFromLibrary(selectedProduct, event.currentTarget, libraryDetail);

element('library-content').onclick = (event) => {
  const reset = event.target.closest('[data-library-reset]')?.dataset.libraryReset;
  if (reset === 'query') return clearLibrarySearch();
  if (reset === 'brand') {
    libraryBrand = null;
    renderLibrary();
    element('library-brands').querySelector('[data-library-all]')?.focus();
    return;
  }
  const photo = event.target.closest('[data-library-detail]');
  const selected = event.target.closest('[data-library-record]');
  if (photo) {
    const item = visibleLibraryItems[Number(photo.dataset.index)];
    if (item) browseLibraryProduct(item, photo);
    return;
  }
  if (selected) return recordFromLibrary(visibleLibraryItems[Number(selected.dataset.libraryRecord)], selected, libraryDialog);
  const id = event.target.closest('[data-template]')?.dataset.template;
  if (id) editTemplate(libraryCatalog.templates.find((item) => item.id === id));
};
templateForm.onsubmit = async (event) => {
  event.preventDefault();
  if (!ownLibrary() || templatePictureLoading || templateForm.querySelector('[type=submit]').disabled) return;
  const data = new FormData(templateForm);
  const body = Object.fromEntries(['brand', 'drinkName', 'category', 'icon', 'favorite'].map((name) => [name, data.get(name)]));
  if (templatePictureChange === null) body.picture = null;
  if (templatePictureChange) {
    const data = templateCanvas.toDataURL('image/png').split(',')[1];
    if (!data || data.length > 160_000) return report('library-error', t('请换一张体积更小的商品图。'));
    body.picture = { mime: 'image/png', data };
  }
  body.variants = [...element('template-variants').children].map((row) => Object.fromEntries(
    [...row.querySelectorAll('input')].map((input) => [input.name, input.value])
  ));
  const submit = templateForm.querySelector('[type=submit]');
  submit.disabled = true;
  try {
    await api('/templates' + (currentTemplate ? '/' + currentTemplate.id : ''), { method: currentTemplate ? 'PUT' : 'POST', body });
    templateForm.hidden = true;
    await loadLibrary();
  } catch (error) { handle(error, 'library-error'); }
  finally { submit.disabled = false; }
};
element('delete-template').onclick = async () => {
  if (!ownLibrary() || !currentTemplate || !confirm(t('删除这份模板？已有饮用记录仍会保留。'))) return;
  try {
    await api('/templates/' + currentTemplate.id, { method: 'DELETE' });
    templateForm.hidden = true;
    await loadLibrary();
  } catch (error) { handle(error, 'library-error'); }
};

const stickerSize = element('sticker-size');
const stickerToggle = element('calendar-stickers');

async function updateStickerDisplay(body) {
  const session = state.session;
  stickerSize.disabled = stickerToggle.disabled = true;
  try {
    const saved = await updatePreferences(body);
    if (state.session !== session) return;
    displaySettings(saved);
    if (state.monthResult && body.stickerEnabled !== undefined) renderMonth();
  } catch (error) {
    if (state.session === session) {
      displaySettings(session.preferences);
      handle(error, 'page-error');
    }
  } finally { stickerSize.disabled = stickerToggle.disabled = false; }
}

stickerToggle.onclick = () => {
  const preferences = state.session?.preferences;
  if (!preferences || stickerToggle.disabled) return;
  return updateStickerDisplay({ stickerEnabled: preferences.calendarArt !== 'sticker' });
};
stickerSize.oninput = () => {
  document.querySelector('.calendar').dataset.stickerSize = stickerSize.value;
  element('sticker-size-value').textContent = stickerSize.value + '%';
};
stickerSize.onchange = () => {
  if (state.session && !stickerSize.disabled) void updateStickerDisplay({ stickerSize: Number(stickerSize.value) });
};

async function updatePreferences(body) {
  const session = state.session;
  const preferences = await api('/preferences', { method: 'PUT', body });
  if (state.session === session) state.session.preferences = preferences;
  return preferences;
}

const settingSections = [...element('preferences-form').querySelectorAll('.u044-q')];
settingSections.forEach((heading, index) => {
  heading.onkeydown = (event) => {
    const offset = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!offset) return;
    event.preventDefault();
    settingSections[(index + offset + settingSections.length) % settingSections.length].focus();
  };
});

settingsForm.onsubmit = async (event) => {
  event.preventDefault();
  const session = state.session;
  if (!session || settingsSaving) return;
  const body = settingsBody();
  const baseline = JSON.parse(settingsBaseline);
  const changes = Object.fromEntries(Object.entries(body).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(baseline[key])));
  if (!Object.keys(changes).length) return;
  const position = accountDialog.scrollTop;
  const lastFocus = document.activeElement;
  const controls = [...accountDialog.querySelectorAll('button,input,select,textarea')].filter((control) => !control.disabled);
  settingsSaving = true;
  accountDialog.ariaBusy = 'true';
  for (const control of controls) control.disabled = true;
  report('account-error');
  settingsFeedback('正在保存…', 'saving');
  try {
    const saved = await updatePreferences(changes);
    if (state.session !== session) return;
    applyLanguage(saved.language);
    displaySettings(saved);
    renderAccountIdentity();
    paintTagOrder();
    paintSettingsPreview();
    settingsBaseline = JSON.stringify(body);
    settingsFeedback('已保存显示设置', 'saved');
    void loadMonth();
  } catch (error) {
    if (state.session === session) {
      settingsFeedback('尚未保存', 'draft');
      handle(error, 'account-error');
    }
  } finally {
    for (const control of controls) control.disabled = false;
    settingsSaving = false;
    accountDialog.ariaBusy = 'false';
    if (accountDialog.open) {
      accountDialog.scrollTop = position;
      lastFocus?.focus({ preventScroll: true });
    }
  }
};

const waterDialog = element('water-dialog');
const waterForm = element('water-form');
const quickWater = element('water-quick-options');
const waterControls = [waterForm.elements.date, waterForm.elements.amount, element('water-scale'),
  ...['undo-water', 'save-water', 'update-goal', 'water-goal', 'retry-water', 'open-water-reminders'].map(element),
  waterDialog.querySelector('[data-close]')];
const waterScale = element('water-scale');
const waterAmounts = Array.from({ length: 10 }, (_, index) => (index + 1) * 50);

function syncWaterAmount() {
  const amount = Number(waterForm.elements.amount.value);
  waterScale.value = amount;

  element('water-amount-preview').textContent = waterForm.elements.amount.value ? waterForm.elements.amount.value + ' ml' : '';
  for (const button of quickWater.querySelectorAll('[data-water-quick]')) button.setAttribute('aria-pressed', String(Number(button.dataset.waterQuick) === amount));
}
waterScale.oninput = () => {
  waterForm.elements.amount.value = waterScale.value;
  syncWaterAmount();
};
waterForm.elements.amount.oninput = syncWaterAmount;
const waterKey = (owner) => 'mica:water-draft:' + owner;
function readWaterRequest(owner) {
  try { return JSON.parse(localStorage.getItem(waterKey(owner))); }
  catch { return null; }
}
function storeWaterRequest(owner, value) {
  try {
    if (value) localStorage.setItem(waterKey(owner), JSON.stringify(value));
    else localStorage.removeItem(waterKey(owner));
  } catch { /* Retrying this view can still use its in-memory request. */ }
}
let waterRequest, waterReceipt, waterData, waterBusy, waterBookmark;
let waterLoad = 0;
const ringSummary = element('water-summary');
const waterRing = ringSummary.querySelector('.u099-r');
const waterRingParts = [...waterRing.querySelectorAll('.a,.b,.cap')];
const circumference = 2 * Math.PI * 70;
let shownWater = 0, waterFrame, waterView;
function drawWaterRing(ratio) {
  const [first, lap, cap] = waterRingParts;
  first.setAttribute('stroke-dasharray', Math.min(ratio, 1) * circumference + ' ' + circumference);
  lap.setAttribute('stroke-dasharray', Math.max(0, ratio - 1) * circumference + ' ' + circumference);
  lap.style.display = ratio > 1 ? '' : 'none';
  cap.setAttribute('cx', 82 + Math.cos(ratio * Math.PI * 2) * 70);
  cap.setAttribute('cy', 82 + Math.sin(ratio * Math.PI * 2) * 70);
  waterRing.classList.toggle('over', ratio > 1.02);
}

function animateWaterRing(data) {
  cancelAnimationFrame(waterFrame);
  const target = Math.min(2, data.total / data.goal);
  const previous = shownWater;
  const since = performance.now();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(now) {
    const elapsed = reduced || previous === target ? 1 : Math.min(1, (now - since) / 550);
    const next = previous + (target - previous) * (1 - (1 - elapsed) ** 3);
    if (shownWater < 1 && next >= 1 && !reduced) {
      waterRing.classList.remove('fl');
      void waterRing.getBoundingClientRect();
      waterRing.classList.add('fl');
    }
    shownWater = next;
    drawWaterRing(next);
    if (elapsed < 1) waterFrame = requestAnimationFrame(draw);
  }
  draw(since);
}

function waterMessage(message, amount) {
  return t(message).replace('{amount}', amount);
}
function setWaterReceipt(message, record) {
  waterReceipt = record;
  element('water-receipt').hidden = !message;
  element('water-feedback').textContent = message || '';
  element('undo-water').hidden = !record;
}
function setWaterBusy(busy) {
  waterBusy = busy;
  waterDialog.setAttribute('aria-busy', String(busy));
  for (const control of [...waterControls, ...waterDialog.querySelectorAll('[data-water-quick],[data-water-remove]')]) {
    control.disabled = busy;
  }
}
function renderWater(data) {
  waterData = data;
  const progress = Math.round(data.total * 100 / data.goal);
  element('water-loading').hidden = true;
  ringSummary.hidden = false;
  element('water-total').textContent = data.total;
  element('water-goal-label').textContent = ' / ' + data.goal + ' ml';
  element('water-remaining').textContent = data.total >= data.goal
    ? progress + '% · ' + t('目标已达成')
    : progress + t('% · 还差 ') + (data.goal - data.total) + ' ml';
  animateWaterRing(data);
  element('water-goal').value = data.goal;
  element('water-history').innerHTML = data.records.map((record) =>
    '<div class="library-row"><strong>' + record.amount + ' ml</strong><button type="button" class="button plain" data-water-remove="' +
    text(record.id) + '"' + (waterBusy ? ' disabled' : '') + '>' + htmlWord('撤掉这条') + '</button></div>').join('') ||
    '<p class="muted">' + htmlWord('这一天还没有喝水记录。') + '</p>';
}
function clearWaterError() {
  report('water-error');
  element('retry-water').hidden = true;
}
async function loadWater() {
  const ticket = ++waterLoad;
  const session = state.session;
  const date = waterForm.elements.date.value;
  const view = session.user.id + ':' + date;
  if (waterView !== view) {
    waterView = view;
    waterData = undefined;
    cancelAnimationFrame(waterFrame);
    shownWater = 0;
    waterRing.classList.remove('fl');
    ringSummary.hidden = true;
    element('water-goal').value = '';
    element('water-history').replaceChildren();
    setWaterReceipt();
  }
  if (!waterData) report('water-loading', t('正在读取喝水记录…'));
  clearWaterError();
  const current = () => ticket === waterLoad && state.session === session && waterDialog.open;
  try {
    const data = await api('/water?date=' + encodeURIComponent(date));
    if (current()) {
      renderWater(data);
      if (waterReceipt && !data.records.some(({ id }) => id === waterReceipt.id)) setWaterReceipt();
    }
  } catch (error) {
    if (current()) {
      element('water-loading').hidden = true;
      element('retry-water').hidden = false;
      handle(error, 'water-error');
    }
  }
}
element('account-water').onclick = element('show-water').onclick = (event) => {
  if (!state.session || waterDialog.open) return;
  const { user } = state.session;
  waterBookmark = reviewBookmark(event.currentTarget, event.currentTarget.closest('dialog'));
  waterRequest = readWaterRequest(user.id);
  waterForm.elements.date.value = waterRequest?.date ?? shanghaiToday();
  waterForm.elements.amount.value = waterRequest?.amount ?? '100';
  element('water-manual').open = Boolean(waterRequest);
  element('water-goal-settings').open = false;
  element('water-owner').innerHTML = ownerBadge(user.id) + '<small>' + htmlWord('当前账号') + '</small>';
  quickWater.innerHTML = waterAmounts.map((amount) => '<button class="button outline" type="button" data-water-quick="' +
    amount + '" aria-label="' + text(t('快捷记水') + ' ' + waterMessage('水量 {amount} ml', amount)) +
    '"><strong>' + amount + '</strong><small>ml</small></button>').join('');
  syncWaterAmount();
  waterView = null;
  openReviewDialog(waterDialog);
  void loadWater();
};
waterDialog.addEventListener('cancel', (event) => { if (waterBusy) event.preventDefault(); });
waterDialog.addEventListener('close', () => {
  ++waterLoad;
  cancelAnimationFrame(waterFrame);
  restoreReview(waterBookmark);
});
waterForm.elements.date.onchange = () => {
  if (waterForm.elements.date.reportValidity()) void loadWater();
};
element('retry-water').onclick = loadWater;
quickWater.onclick = (event) => {
  const amount = event.target.closest('[data-water-quick]')?.dataset.waterQuick;
  if (amount) { waterForm.elements.amount.value = amount; syncWaterAmount(); }
};
waterForm.onsubmit = (event) => {
  event.preventDefault();
  return saveWater(Number(waterForm.elements.amount.value), true);
};
async function changeWater(change) {
  const session = state.session;
  const date = waterForm.elements.date.value;
  if (!session || waterBusy || !waterDialog.open || !waterForm.elements.date.reportValidity()) return;
  const current = () => state.session === session && waterDialog.open;
  ++waterLoad;
  setWaterBusy(true);
  clearWaterError();
  try { await change({ date, owner: session.user.id, current }); }
  catch (error) {
    if (current()) {
      element('water-loading').hidden = true;
      handle(error, 'water-error');
    }
  } finally { setWaterBusy(false); }
}
function saveWater(amount, manual = false) {
  return changeWater(async ({ date, owner, current }) => {
    const body = { date, amount };
    if (waterRequest?.date !== date || waterRequest?.amount !== amount || waterRequest?.owner !== owner) {
      waterRequest = { ...body, requestId: crypto.randomUUID(), owner };
    }
    const pending = waterRequest;
    storeWaterRequest(owner, pending);
    let data;
    try { data = await api('/water', { method: 'POST', body: pending }); }
    catch (error) {
      if (!leaving && (error.status === 409 || error.status === 422)) {
        storeWaterRequest(owner, null);
        waterRequest = null;
      }
      throw error;
    }
    storeWaterRequest(owner, null);
    if (!current()) return;
    waterRequest = null;
    renderWater(data);
    const record = data.records.find(({ id }) => id === owner + ':' + pending.requestId);
    setWaterReceipt(waterMessage('已记 {amount} ml', amount), record);
    if (manual) {
      element('water-manual').open = false;
      element('water-receipt').scrollIntoView({ block: 'nearest' });
      element('water-manual').querySelector('summary').focus({ preventScroll: true });
    }
  });
}
element('update-goal').onclick = () => {
  const input = element('water-goal');
  if (!input.value || !input.reportValidity()) return;
  return changeWater(async ({ current }) => {
    const preferences = await updatePreferences({ waterGoal: Number(input.value) });
    if (!current()) return;
    if (waterData) renderWater({ ...waterData, goal: preferences.waterGoal });
    else await loadWater();
    element('water-goal-settings').open = false;
    if (waterReceipt) announce(t('已更新饮水目标。'));
    else setWaterReceipt(t('已更新饮水目标。'));
  });
};
function removeWater(id) {
  return changeWater(async ({ current }) => {
    const record = waterData?.records.find((record) => record.id === id);
    try { await api('/water/' + id, { method: 'DELETE' }); }
    catch (error) { if (error.status !== 404) throw error; }
    if (!current()) return;
    if (record) {
      renderWater({ ...waterData, total: waterData.total - record.amount, records: waterData.records.filter((item) => item.id !== id) });
      if (!waterReceipt || waterReceipt.id === id) setWaterReceipt(waterMessage('已撤销 {amount} ml', record.amount));
      else announce(waterMessage('已撤销 {amount} ml', record.amount));
    }
    await loadWater();
  });
}
element('undo-water').onclick = () => {
  if (!waterReceipt) return;
  const amount = waterReceipt.amount;
  return removeWater(waterReceipt.id).then(() => {
    if (!waterReceipt && waterDialog.open) quickWater.querySelector('[data-water-quick="' + amount + '"]')?.focus({ preventScroll: true });
  });
};
element('water-history').onclick = (event) => {
  const id = event.target.closest('[data-water-remove]')?.dataset.waterRemove;
  if (id && !waterBusy && confirm(t('撤掉这条喝水记录？'))) return removeWater(id);
};

const monthRecords = () => state.monthResult?.cells.flatMap((cell) => cell.items ?? []) ?? [];
const photoPath = (id) => '/records/' + id + '/photo';
const assetOf = (record, type = 'photo') => appBase + '/api/records/' + record.id + '/' + type + '?image=1&version=' + record.version;
const photoSource = (id, version) => assetOf({ id, version });
const photoDialog = element('photo-dialog');
const photoFrame = element('photo-frame');
const photoPreview = element('photo-preview');
let mediaRecord, photoSaveDraft, photoBookmark, localPhotoUrl;

function showPhotoSource(source = '') {
  photoFrame.classList.remove('is-zoom');
  photoFrame.scrollTo(0, 0);
  const zoom = element('photo-zoom');
  zoom.setAttribute('aria-pressed', 'false');
  zoom.textContent = t('放大照片');
  if (source) photoPreview.src = source;
  else photoPreview.removeAttribute('src');
  photoFrame.hidden = zoom.hidden = !source;
  element('photo-empty').hidden = Boolean(source);
}

function releaseLocalPhoto() {
  if (localPhotoUrl) URL.revokeObjectURL(localPhotoUrl);
  localPhotoUrl = undefined;
}
element('photo-zoom').onclick = () => {
  const zoomed = photoFrame.classList.toggle('is-zoom');
  const zoom = element('photo-zoom');
  zoom.setAttribute('aria-pressed', String(zoomed));
  zoom.textContent = t(zoomed ? '缩小照片' : '放大照片');
  photoFrame.scrollTo(zoomed ? (photoFrame.scrollWidth - photoFrame.clientWidth) / 2 : 0,
    zoomed ? (photoFrame.scrollHeight - photoFrame.clientHeight) / 2 : 0);
};
photoPreview.ondblclick = () => element('photo-zoom').click();

function openPhoto(record, bookmark) {
  mediaRecord = record;
  element('photo-title').textContent = record.drinkName + t(' · 照片');
  element('photo-file').value = '';
  element('photo-poster').disabled = false;
  photoSaveDraft = undefined;
  photoBookmark = bookmark;
  releaseLocalPhoto();
  element('photo-context').innerHTML = mediaCredit(record) + '<time datetime="' + text(record.date) + '">' + text(dateLabel(record.date)) + '</time>';
  setReviewBack(photoDialog, bookmark?.modal?.id === 'album-dialog' ? '返回图册' : '返回记录');
  showPhotoSource(record.hasPhoto ? photoSource(record.id, record.version) : '');
  element('photo-remove').hidden = !record.hasPhoto;
  element('sticker-tools').hidden = !record.hasPhoto;
  element('sticker-workspace').hidden = true;
  element('sticker-preview').hidden = !record.hasSticker;
  if (record.hasSticker) element('sticker-preview').src = assetOf(record, 'sticker');
  else element('sticker-preview').removeAttribute('src');
  element('delete-sticker').hidden = !record.hasSticker;
  report('photo-error');
  report('photo-status');
  report('sticker-status');
  element('photo-save').textContent = t('保存照片');
  element('save-sticker').textContent = t('保存透明贴纸');
  openReviewDialog(photoDialog);
  const thumb = bookmark?.trigger.querySelector('img');
  if (thumb && record.hasPhoto && !reducedMotion()) {
    const from = thumb.getBoundingClientRect();
    const to = photoFrame.getBoundingClientRect();
    if (to.width && to.height) photoFrame.animate([
      { transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + (from.width / to.width) + ')', opacity: .6 },
      { transform: 'none', opacity: 1 }
    ], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
photoDialog.addEventListener('close', () => {
  releaseLocalPhoto();
  restoreReview(photoBookmark);
});
element('photo-poster').onclick = (event) => {
  if (mediaRecord) openPoster(mediaRecord, null, false, reviewBookmark(event.currentTarget, photoDialog));
};
async function resizePhoto(file) {
  if (!file || file.size > 30_000_000) throw new Error(t('请选择小于 30 MB 的照片。'));
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error(t('无法读取此图片，请选择 JPEG 或 PNG。')); }
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = canvas.toDataURL('image/jpeg', 0.78).split(',')[1];
  if (!data || data.length > 1_390_000) throw new Error(t('照片压缩后仍过大，请选择另一张。'));
  return data;
}
function renderEntryPhoto(message = '') {
  const { photo, record } = state.form ?? {};
  const preview = element('entry-photo-preview');
  const source = photo ? 'data:image/jpeg;base64,' + photo.data : record?.hasPhoto ? photoSource(record.id, record.version) : '';
  if (source) preview.src = source;
  else preview.removeAttribute('src');
  preview.hidden = !source;
  element('remove-entry-photo').hidden = !photo;
  element('entry-photo-hint').textContent = message || (photo ? t('保存饮品时一并保存照片') : '');
}
element('entry-photo-file').onchange = async (event) => {
  const form = state.form;
  const file = event.target.files[0];
  if (!form || form.busy || !file) return;
  form.photoLoading = true;
  busy(form, false);
  renderEntryPhoto(t('正在处理照片…'));
  try {
    form.photo = { mime: 'image/jpeg', data: await resizePhoto(file) };
    if (state.form !== form) return;
    rememberDraft();
    renderEntryPhoto();
  } catch (error) {
    if (state.form === form) renderEntryPhoto(error.message);
  } finally {
    if (state.form === form) {
      form.photoLoading = false;
      busy(form, false);
      event.target.value = '';
    }
  }
};
element('remove-entry-photo').onclick = () => {
  if (!state.form || state.form.busy || state.form.photoLoading) return;
  state.form.photo = undefined;
  renderEntryPhoto();
  rememberDraft();
};
element('entry-poster').onclick = (event) => {
  if (state.form?.record && !state.form.busy) openPoster(state.form.record, null, true, reviewBookmark(event.currentTarget, editor));
};

async function writePhoto(method) {
  const record = mediaRecord;
  if (!record || element('photo-save').disabled || element('save-sticker').disabled) return;
  element('photo-save').disabled = true;
  element('photo-poster').disabled = true;
  element('photo-remove').disabled = true;
  element('photo-file').disabled = true;
  photoDialog.querySelector('.review-back').disabled = true;
  const bookmark = photoBookmark, owner = state.session;
  report('photo-error');
  try {
    const body = { version: record.version };
    if (method === 'PUT') {
      if (!photoSaveDraft) {
        const file = element('photo-file').files[0];
        if (!file) throw new Error(t('请先选择照片。'));
        report('photo-status', t('正在处理照片…'));
        const data = await resizePhoto(file);
        if (mediaRecord !== record || !element('photo-dialog').open) return;
        photoSaveDraft = { mime: 'image/jpeg', data };
      }
      Object.assign(body, photoSaveDraft);
    }
    report('photo-status', method === 'PUT' ? t('正在上传照片…') : t('正在移除照片…'));
    await api(photoPath(record.id), { method, body });
    if (state.session !== owner) return;
    if (mediaRecord === record) photoDialog.close();
    const inAlbum = bookmark?.modal === albumDialog && albumDialog.open;
    await Promise.all([loadMonth(), inAlbum && loadAlbum(true)]);
    if (state.session !== owner) return;
    if (inAlbum && albumDialog.open) {
      report('album-feedback', t(method === 'PUT' ? '已保存照片' : '已移除照片'));
    } else announce(t(method === 'PUT' ? '已保存照片' : '已移除照片'), 'ok', { detail: record.drinkName });
    restoreReview(bookmark);
  } catch (error) {
    if (mediaRecord === record) {
      if (error.status === 409) report('photo-status', t('这杯有更新。关闭照片窗口，刷新记录后再修改。'));
      else if (method === 'PUT' && photoSaveDraft) {
        element('photo-save').textContent = t('重试上传照片');
        report('photo-status', t('已保留这张照片。'));
      } else report('photo-status');
      handle(error, 'photo-error');
    }
  }
  finally {
    element('photo-save').disabled = false;
    element('photo-poster').disabled = false;
    element('photo-remove').disabled = false;
    element('photo-file').disabled = false;
    photoDialog.querySelector('.review-back').disabled = false;
  }
}
photoDialog.addEventListener('cancel', (event) => {
  if (element('photo-save').disabled || element('save-sticker').disabled) event.preventDefault();
});
element('photo-save').onclick = () => void writePhoto('PUT');
element('photo-file').onchange = (event) => {
  photoSaveDraft = undefined;
  releaseLocalPhoto();
  const file = event.target.files[0];
  if (file) localPhotoUrl = URL.createObjectURL(file);
  element('photo-poster').disabled = Boolean(file);
  showPhotoSource(localPhotoUrl || (mediaRecord?.hasPhoto ? photoSource(mediaRecord.id, mediaRecord.version) : ''));
  element('photo-save').textContent = t('保存照片');
  report('photo-status');
  report('photo-error');
};
element('photo-remove').onclick = () => { if (confirm(t('移除这杯饮品的照片？'))) void writePhoto('DELETE'); };
const albumDialog = element('album-dialog');
const albumGrid = element('album-grid');
const albumPeople = element('album-people');
let album;

new ResizeObserver(() => movePeoplePill(albumPeople)).observe(albumPeople);
albumPeople.addEventListener('keydown', moveScopeFocus);
albumPeople.addEventListener('click', (event) => {
  const scope = event.target.closest('[data-person]')?.dataset.person;
  if (scope) selectAlbumScope(scope);
});

function selectAlbumScope(person) {
  if (!album || album.person === person) return;
  album.offsets.set(album.person, albumDialog.scrollTop);
  album.person = person;
  personFilters(true, albumPeople, person);
  if (!album.records) return;
  renderAlbum();
  albumDialog.scrollTop = album.offsets.get(person) ?? 0;
}

function renderAlbum() {
  const records = album.records.filter((record) => album.person === 'all' || album.person === record.drinkerId);
  element('album-count').textContent = photoCount(records.length);
  albumGrid.innerHTML = records.map((record) => {
    const title = text(record.drinkName), id = text(record.id), drinker = text(drinkerText(memberName(record.drinkerId)));
    return '<figure class="album-card"><button class="u061-th" type="button" data-album-record="' + id + '" aria-label="' +
      htmlWord('查看照片') + ' · ' + title + ' · ' + drinker + '"><img src="' + photoSource(record.id, record.version) +
      '" loading="lazy" alt=""><span class="album-credit">' + ownerBadge(record.drinkerId) + '</span></button>' +
      '<figcaption><strong>' + title + '</strong><time datetime="' + text(record.date) + '">' + text(calendarDate(record.date, getLanguage())) + '</time>' +
      '<button class="button plain album-poster" type="button" data-album-poster="' + id + '" aria-label="' + htmlWord('制作海报') +
      ' · ' + title + ' · ' + drinker + '">' + htmlWord('海报') + '<span aria-hidden="true"> ›</span></button></figcaption></figure>';
  }).join('') || '<div class="review-empty"><span>' +
    htmlWord(album.person === 'all' ? '本月还没有饮品照片。' : '此成员本月还没有照片。') + '</span>' +
    '<button class="button outline" type="button" data-album-find>' + htmlWord('查看饮品记录') + '</button>' +
    (album.person === 'all' ? '' : '<button class="button outline" type="button" data-album-all>' + htmlWord('两个人') + ' ›</button>') + '</div>';
}

async function loadAlbum(keep = false) {
  const current = album;
  if (!current || !albumDialog.open) return;
  const pending = current.pending = Symbol('album');
  const valid = () => album === current && current.pending === pending && albumDialog.open;
  if (!keep) {
    current.records = null;
    albumGrid.replaceChildren();
    element('album-count').textContent = t('正在加载图册…');
  }
  report('album-error');
  element('retry-album').hidden = true;
  albumGrid.setAttribute('aria-busy', 'true');
  try {
    const result = await api('/month?' + new URLSearchParams({ month: current.month, person: 'all' }));
    if (!valid()) return;
    current.records = albumPhotos(result);
    renderAlbum();
  } catch (error) {
    if (valid()) {
      if (!keep) element('album-count').textContent = '';
      handle(error, 'album-error');
      element('retry-album').hidden = false;
    }
  } finally {
    if (valid()) albumGrid.removeAttribute('aria-busy');
  }
}

element('account-album').onclick = element('show-album').onclick = (event) => {
  if (!state.session || albumDialog.open) return;
  album = { month: state.month, person: state.person, bookmark: reviewBookmark(event.currentTarget, event.currentTarget.closest('dialog')), offsets: new Map() };
  element('album-month').textContent = calendarDate(album.month, getLanguage(), 'month');
  report('album-feedback');
  personFilters(false, albumPeople, album.person);
  openReviewDialog(albumDialog);
  movePeoplePill(albumPeople);
  void loadAlbum();
};
element('retry-album').onclick = () => void loadAlbum();
albumDialog.addEventListener('close', () => {
  restoreReview(album?.bookmark);
  album = null;
});
albumGrid.onclick = (event) => {
  if (event.target.closest('[data-album-find]')) {
    albumDialog.close();
    if (accountDialog.open) accountDialog.close();
    requestAnimationFrame(() => {
      element('entries').scrollIntoView({ block: 'start' });
      element('entries').focus({ preventScroll: true });
    });
    return;
  }
  if (event.target.closest('[data-album-all]')) {
    selectAlbumScope('all');
    albumPeople.querySelector('[data-person=all]').focus({ preventScroll: true });
    return;
  }
  const control = event.target.closest('[data-album-record],[data-album-poster]');
  if (!control) return;
  const record = album?.records?.find((item) => item.id === (control.dataset.albumRecord ?? control.dataset.albumPoster));
  if (!record) return;
  const bookmark = reviewBookmark(control, albumDialog);
  if (control.dataset.albumPoster) openPoster(record, null, false, bookmark);
  else openPhoto(record, bookmark);
};

let posterRecord = null;
let posterAnnual = null;
let posterMonth = null;
let posterPaint = 0;
async function paintPoster() {
  const serial = ++posterPaint;
  const canvas = element('share-canvas'), context = canvas.getContext('2d');
  const style = element('share-style').value;
  canvas.width = 760;
  canvas.height = posterAnnual ? 1050 : 850;
  const color = posterPaper(context, canvas.width, canvas.height, style, element('share-border').value, element('share-texture').value);
  context.textBaseline = 'top';
  context.font = 'bold 32px system-ui';
  context.fillText(t('喂喝奶茶吗 · 饮品手帐'), 52, 48);
  function headline(value, y) {
    context.font = 'bold 52px system-ui';
    context.fillText(value, 52, y, 656);
  }
  function lines(items, y) {
    context.font = '28px system-ui';
    for (const item of items.filter(Boolean)) {
      context.fillText(item, 52, y, 656);
      y += 46;
    }
  }
  if (posterAnnual) {
    headline(posterAnnual.year + t(' 年度手帐'), 116);
    lines([statsScopeName(posterAnnual.person),
      posterAnnual.cups + t(' 杯 · 已填实付 ') + totalMoney(posterAnnual)], 197);
    paintAnnual(context, posterAnnual, 52, 342, 656, color);
    return;
  }
  const record = posterRecord;
  if (record) {
    headline(record.drinkName, 126);
    paintOwnerStamp(context, journalMember(record.drinkerId), 52, 199, 44, drinkerText(memberName(record.drinkerId)), 550);
    lines([
      [record.brand, record.date, record.time, specText(record.cup), record.volume != null && record.volume + ' ml'].filter(Boolean).join(' · '),
      recordPrice(record),
      [record.sweetness, record.temperature, ...String(record.toppings ?? '').split('、')]
        .filter(Boolean).map((part) => specText(part)).join(' · '), record.notes
    ], 258);
    const fromPhoto = posterBookmark?.modal === albumDialog || posterBookmark?.modal === photoDialog;
    const source = record.hasPhoto && fromPhoto ? photoSource(record.id, record.version) : record.hasSticker ? assetOf(record, 'sticker') :
      record.hasPhoto ? photoSource(record.id, record.version) : artworkSource(record);
    const collage = element('share-layout').value === 'collage';
    const art = artworkSource(record);
    const brandImage = record.mark?.image ? appBase + record.mark.image : '';
    const secondary = !collage ? '' : source !== art ? art : brandImage;
    const pictures = [source, secondary].filter(Boolean);
    const boxes = pictures.length === 2 ?
      [{ x: 53, y: 453, width: 376, height: 322 }, { x: 450, y: 532, width: 245, height: 227 }] :
      [{ x: 53, y: 381, width: 654, height: 389 }];
    if (collage) for (const box of boxes) context.strokeRect(box.x, box.y, box.width, box.height);
    await Promise.all(pictures.map(async (path, index) => {
      const image = new Image();
      image.src = path;
      try {
        await image.decode();
        if (serial === posterPaint) paintPosterImage(context, image, boxes[index]);
      } catch { /* Export remains available with the record text. */ }
    }));
    return;
  }
  const { month, summary, cells, person } = posterMonth;
  headline(month + t(' 饮品墙'), 116);
  lines([person, summary.cups + t(' 杯 · 已填实付 ') + totalMoney(summary),
    (summary.cups - summary.priced) + t(' 杯金额未填')], 190);
  const members = state.session.members.filter((member) => posterMonth.scope === 'all' || posterMonth.scope === member.id);
  members.forEach((member, index) => paintOwnerStamp(context, member, 52 + index * 320, 318, 28, member.name, 300));
  context.font = '20px system-ui';
  const images = new Map();
  await Promise.all(cells.map(async (cell, index) => {
    const x = 52 + index % 7 * 94, y = 356 + Math.floor(index / 7) * 78;
    context.strokeRect(x, y, 90, 73);
    if (!cell.date) return;
    context.fillText(cell.day + (cell.items.length > 1 ? ' · ' + cell.items.length : ''), x + 7, y + 4, 72);
    const items = cell.items.slice(0, 2);
    await Promise.all(items.map(async (item, position) => {
      const xStamp = items.length === 1 ? x + 62 : x + 25 + position * 41;
      const source = artworkSource(item);
      if (!images.has(source)) {
        const image = new Image();
        image.src = source;
        images.set(source, image.decode().then(() => image).catch(() => null));
      }
      const image = await images.get(source);
      if (serial !== posterPaint) return;
      if (image) {
        const slot = items.length === 1 ? 48 : 33;
        const ratio = Math.min(slot / image.naturalWidth, 43 / image.naturalHeight);
        const left = items.length === 1 ? x + 45 - image.naturalWidth * ratio / 2 : x + 5 + 41 * position;
        context.drawImage(image, left, y + 25, image.naturalWidth * ratio, image.naturalHeight * ratio);
      }
      paintOwnerStamp(context, journalMember(item.drinkerId), xStamp, y + 53, 17);
    }));
  }));
}
const posterDialog = element('share-dialog');
let posterBookmark;
function openPoster(record = null, annual = null, fromEditor = false, bookmark = null) {
  posterBookmark = bookmark;
  const from = bookmark?.modal?.id;
  setReviewBack(posterDialog, fromEditor ? '返回编辑' : from === 'photo-dialog' ? '返回照片' :
    from === 'stats-dialog' ? '返回统计' : from === 'album-dialog' ? '返回图册' : '返回记录');
  report('poster-feedback');
  report('poster-error');
  element('poster-actions').dataset.state = 'idle';
  posterRecord = record;
  posterAnnual = annual;
  element('share-snapshot').hidden = !fromEditor;
  element('share-layout-field').hidden = !record;
  element('share-layout').value = 'classic';
  if (!record && !annual) posterMonth = { ...state.monthResult, month: state.monthResult.month,
    person: statsScopeName(state.renderedPerson), scope: state.renderedPerson };
  const person = element('poster-owner');
  person.hidden = !record;
  person.innerHTML = record ? mediaCredit(record) : '';
  report('poster-context', record ? '' : annual ? statsScopeName(annual.person) + ' · ' + annual.year :
    posterMonth.person + ' · ' + posterMonth.month);
  openReviewDialog(posterDialog);
  void paintPoster();
}
element('show-month-share').onclick = (event) => {
  if (state.monthResult?.month === state.month && state.person === state.renderedPerson) {
    openPoster(null, null, false, reviewBookmark(event.currentTarget));
  }
};
for (const id of ['share-style', 'share-layout', 'share-border', 'share-texture']) element(id).onchange = paintPoster;
function pngPoster() {
  return new Promise((resolve) => element('share-canvas').toBlob(resolve, 'image/png'));
}
posterDialog.addEventListener('close', () => restoreReview(posterBookmark));
posterDialog.addEventListener('cancel', (event) => {
  if (element('download-poster').disabled) event.preventDefault();
});

async function exportPoster(share) {
  const button = element('download-poster');
  if (button.disabled) return;
  const actions = element('poster-actions');
  report('poster-error');
  report('poster-feedback', t('正在生成海报…'));
  actions.dataset.state = 'run';
  const controls = [...posterDialog.querySelectorAll('button, select')].filter((control) => !control.disabled);
  controls.forEach((control) => { control.disabled = true; });
  try {
    await paintPoster();
    const png = await pngPoster();
    if (!png) throw new Error(t('无法保存海报，请重试。'));
    if (!posterDialog.open) return;
    if (share) await navigator.share({ files: [new File([png], '喂喝奶茶吗.png', { type: 'image/png' })] });
    else {
      const url = URL.createObjectURL(png);
      const link = document.createElement('a');
      link.href = url;
      link.download = '喂喝奶茶吗-' + (posterRecord?.date ?? posterAnnual?.year ?? posterMonth?.month ?? state.month) + '.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      report('poster-feedback', t('已开始下载'));
      actions.dataset.state = 'done';
    }
    if (share) report('poster-feedback');
  } catch (error) {
    report('poster-feedback');
    if (error.name !== 'AbortError') report('poster-error', t(share ? '系统分享失败，可以先下载海报。' : '无法保存海报，请重试。'));
  } finally {
    if (actions.dataset.state === 'run') actions.dataset.state = 'idle';
    controls.forEach((control) => { control.disabled = false; });
  }
}
element('download-poster').onclick = () => void exportPoster(false);
element('native-share').hidden = !navigator.canShare?.({ files: [new File([''], 'mica.png', { type: 'image/png' })] });
element('native-share').onclick = () => void exportPoster(true);


const searchForm = element('search-form');
const dateEarlier = (isoDate, days) => iso(new Date(+new Date(isoDate + 'T00:00:00Z') - days * 86400000));
let searchTicket = 0;
let searchHistory;
element('search-more').onclick = () => void loadSearch(true, true);
let openSearchTicket = 0;
let searchPerson = 'all';
const searchPeople = element('search-people');
searchPeople.addEventListener('keydown', moveScopeFocus);
new ResizeObserver(() => movePeoplePill(searchPeople)).observe(searchPeople);
searchPeople.onclick = (event) => {
  const person = event.target.closest('[data-person]')?.dataset.person;
  if (!person || person === searchPerson) return;
  const focus = event.target.closest('[data-person]');
  searchPerson = person;
  personFilters(true, searchPeople, searchPerson);
  if (!focus.isConnected) searchPeople.querySelector('[data-person="' + person + '"]')?.focus({ preventScroll: true });
  if (searchForm.reportValidity()) void loadSearch();
};
element('show-search').onclick = () => {
  const date = selectedEntryDate();
  const start = dateEarlier(date, 89);
  ++searchTicket;
  searchHistory = null;
  element('search-more').hidden = true;
  searchForm.elements.start.value = start < '2000-01-01' ? '2000-01-01' : start;
  searchForm.elements.end.value = date;
  searchForm.elements.q.value = '';
  searchPerson = state.person;
  personFilters(false, searchPeople, searchPerson);
  element('search-results').replaceChildren();
  element('search-count').textContent = '';
  element('clear-history-search').hidden = true;
  report('search-feedback');
  report('search-error');
  openReviewDialog(element('search-dialog'));
  movePeoplePill(searchPeople);
  searchForm.elements.q.focus();
};
searchForm.onsubmit = (event) => { event.preventDefault(); void loadSearch(); };
function clearHistorySearch() {
  searchForm.elements.q.value = '';
  element('clear-history-search').hidden = true;
  searchForm.elements.q.focus();
  void loadSearch();
}
element('clear-history-search').onclick = clearHistorySearch;
searchForm.elements.q.oninput = () => { element('clear-history-search').hidden = !searchForm.elements.q.value; };
async function loadSearch(keep = false, append = false) {
  if (!element('search-dialog').open) return;
  const serial = ++searchTicket;
  const area = element('search-results');
  const query = new URLSearchParams(new FormData(searchForm));
  query.set('person', searchPerson);
  area.setAttribute('aria-busy', 'true');
  const current = () => searchTicket === serial && element('search-dialog').open;
  const more = element('search-more');
  more.disabled = true;
  if (!keep) {
    more.hidden = true;
    searchHistory = null;
    area.replaceChildren();
  }
  element('search-count').textContent = t('正在搜索…');
  report('search-feedback');
  report('search-error');
  try {
    const batch = await historyBatch(query, searchHistory, append, current);
    if (!current()) return;
    const { records, state: history } = batch;
    searchHistory = history;
    element('search-count').textContent = historyCount(history) + t(' 条记录');
    const markup = records.map((record) => '<article class="library-row review-card search-item"><span class="review-art" aria-hidden="true">' +
      artwork(record, 'entry-icon', true) + '</span><div><strong><button class="entry-open" type="button" data-search-record="' +
      text(record.id) + '">' + text(record.drinkName) + '<small class="search-edit-label">' + htmlWord('编辑') +
      '</small></button></strong><div class="entry-attribution">' + ownerBadge(record.drinkerId) +
      (record.drinkerId === record.recorderId ? '' : '<small class="owner-recorder">' + text(recorderText(memberName(record.recorderId))) + '</small>') +
      '</div><small>' + text([record.date, record.brand, record.time, recordPrice(record)].filter(Boolean).join(' · ')) +
      '</small></div><button class="button plain" type="button" data-jump-date="' + record.date +
      ('">' + htmlWord('到这一天') + '</button></article>')).join('') ||
      (batch.append ? '' : '<div class="u092-none review-empty"><p class="u092-nt">' + htmlWord('没有匹配的记录。') + '</p>' +
      (query.get('q') ? '<button class="u092-sg" type="button" data-clear-history>' + htmlWord('清除搜索') + '</button>' : '') + '</div>');
    paintHistory(area, batch, markup, more);
  } catch (error) {
    if (searchTicket !== serial) return;
    if (!keep) area.textContent = '';
    element('search-count').textContent = searchHistory ? historyCount(searchHistory) + t(' 条记录') : '';
    handle(error, 'search-error');
  } finally {
    if (searchTicket === serial) {
      area.removeAttribute('aria-busy');
      more.disabled = false;
    }
  }
}
element('search-results').onclick = async (event) => {
  if (event.target.closest('[data-clear-history]')) return clearHistorySearch();
  const open = event.target.closest('[data-search-record]');
  if (open && !open.disabled && !editor.open) {
    const serial = searchTicket;
    const selection = ++openSearchTicket;
    const account = state.session?.user.id;
    open.disabled = true;
    try {
      const { record } = await api('/records/' + open.dataset.searchRecord);
      if (searchTicket === serial && openSearchTicket === selection && element('search-dialog').open && state.session?.user.id === account) {
        openForm(record, record.date, true, reviewBookmark(open, element('search-dialog')));
      }
    } catch (error) {
      if (searchTicket === serial && openSearchTicket === selection && element('search-dialog').open) handle(error, 'search-error');
    } finally { open.disabled = false; }
    return;
  }
  const date = event.target.closest('[data-jump-date]')?.dataset.jumpDate;
  if (!date) return;
  element('search-dialog').close();
  await viewSavedDay(date);
};


function setCurrencyLabel() {
  const value = recordForm.elements.namedItem('currency').value;
  element('record-amount-label').textContent = !value || value === 'CNY' ? t('金额（元）') : t('金额（') + value + '）';
}
recordForm.elements.namedItem('currency').addEventListener('change', setCurrencyLabel);
const stickerCanvas = element('sticker-canvas');
let stickerLoad = 0;
async function drawSticker() {
  const record = mediaRecord;
  if (!record || element('save-sticker').disabled) return;
  const serial = ++stickerLoad;
  report('photo-error');
  report('sticker-status', t('正在读取照片…'));
  element('save-sticker').textContent = t('保存透明贴纸');
  try {
    const image = new Image();
    image.src = assetOf(record);
    await image.decode();
    if (serial !== stickerLoad || mediaRecord !== record || !element('photo-dialog').open) return;
    const ratio = Math.min(1, 280 / Math.max(image.naturalWidth, image.naturalHeight));
    stickerCanvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    stickerCanvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    stickerCanvas.getContext('2d', { willReadFrequently: true }).drawImage(image, 0, 0, stickerCanvas.width, stickerCanvas.height);
    element('sticker-workspace').hidden = false;
  } catch (error) { handle(error, 'photo-error'); }
  finally { if (serial === stickerLoad) report('sticker-status'); }
}
function eraseSticker(x, y) {
  if (element('save-sticker').disabled) return;
  const context = stickerCanvas.getContext('2d', { willReadFrequently: true });
  const { width, height } = stickerCanvas;
  const image = context.getImageData(0, 0, width, height);
  clearBackdrop(image.data, width, height, Number(element('sticker-tolerance').value), x, y);
  context.putImageData(image, 0, 0);
}
stickerCanvas.onclick = (event) => {
  const bounds = stickerCanvas.getBoundingClientRect();
  eraseSticker((event.clientX - bounds.left) * stickerCanvas.width / bounds.width,
    (event.clientY - bounds.top) * stickerCanvas.height / bounds.height);
};
element('open-sticker').onclick = drawSticker;
element('reset-sticker').onclick = drawSticker;
element('sticker-corner').onclick = () => eraseSticker(0, 0);
async function writeSticker(remove) {
  const record = mediaRecord;
  if (!record || element('save-sticker').disabled || element('photo-save').disabled) return;
  element('save-sticker').disabled = true;
  element('photo-poster').disabled = true;
  photoDialog.querySelector('.review-back').disabled = true;
  report('photo-error');
  report('sticker-status', remove ? t('正在移除贴纸…') : t('正在上传贴纸…'));
  const body = { version: record.version };
  if (!remove) {
    let data = stickerCanvas.toDataURL('image/png').split(',')[1];
    if (data.length > 236_000) {
      const smaller = document.createElement('canvas');
      smaller.width = Math.max(1, Math.round(stickerCanvas.width * 0.65));
      smaller.height = Math.max(1, Math.round(stickerCanvas.height * 0.65));
      smaller.getContext('2d').drawImage(stickerCanvas, 0, 0, smaller.width, smaller.height);
      data = smaller.toDataURL('image/png').split(',')[1];
    }
    body.data = data;
  }
  try {
    await api('/records/' + record.id + '/sticker', { method: remove ? 'DELETE' : 'PUT', body });
    const bookmark = photoBookmark;
    photoDialog.close();
    const inAlbum = bookmark?.modal === albumDialog && albumDialog.open;
    await Promise.all([loadMonth(), inAlbum && loadAlbum(true)]);
    if (inAlbum && albumDialog.open) {
      report('album-feedback', t(remove ? '已移除贴纸' : '已保存贴纸'));
    } else announce(remove ? t('已移除贴纸') : t('已保存贴纸'));
    restoreReview(bookmark);
  } catch (error) {
    handle(error, 'photo-error');
    if (!remove && error.status !== 409) {
      element('save-sticker').textContent = t('重试上传贴纸');
      report('sticker-status', t('已保留当前抠图。'));
    } else report('sticker-status', error.status === 409 ? t('这杯有更新。关闭照片窗口，刷新记录后再修改。') : '');
  }
  finally {
    element('save-sticker').disabled = false;
    element('photo-poster').disabled = false;
    photoDialog.querySelector('.review-back').disabled = false;
  }
}
element('save-sticker').onclick = () => void writeSticker(false);
element('delete-sticker').onclick = () => { if (confirm(t('移除贴纸？原照片会保留。'))) void writeSticker(true); };

function selectDirectoryEntry(item) {
  if (!state.form && state.session) {
    openForm(null, selectedEntryDate());
    if (state.form?.resumed) {
      state.form.libraryChoice = item;
      return;
    }
  }
  if (!state.form || state.form.busy) return;
  recordForm.elements.brand.value = item.brand;
  recordForm.elements.drinkName.value = item.drinkName;
  chooseTemplate(item);
  state.form.backStage = state.form.stage;
  state.form.appliedChoice = true;
  setEntryStage('details');
  renderOptions();
  rememberDraft();
}
function addDirectoryDrink(brand, fromRecord) {
  if (fromRecord && !state.form && state.session) openForm(null, selectedEntryDate());
  if (fromRecord && state.form && !state.form.resumed) enterManual(brand, state.form.stage);
  if (!fromRecord && libraryDialog.open && ownLibrary()) {
    libraryBrand = brand;
    element('library-search').value = '';
    renderLibrary();
    editTemplate(null);
  }
}
bindExtras({ api, state, report, handle, text, updatePreferences, loadLibrary, variantInputs, openPoster, reviewBookmark, openReviewDialog, openDialog, restoreReview, ownerBadge, announce,
  brandMark, artwork, selectDirectoryEntry, addDirectoryDrink, selectedLibraryBrand: () => libraryBrand });
bindAppearance({
  preferences: () => state.session?.preferences,
  open(trigger, dialog) {
    const bookmark = reviewBookmark(trigger, accountDialog);
    element('appearance-owner').innerHTML = accountIdentity(state.session.user.id);
    openReviewDialog(dialog);
    return () => restoreReview(bookmark);
  },
  save: async (patch) => {
    const session = state.session;
    const preferences = await api('/appearance', { method: 'PUT', body: patch });
    if (state.session !== session) return;
    session.preferences = preferences;
    displaySettings(preferences);
    paintSettingsPreview();
    const hasDraft = JSON.stringify(settingsBody()) !== settingsBaseline;
    settingsFeedback('已保存主题', 'saved');
    if (hasDraft) element('account-feedback').append(' · ' + t('尚未保存'));
  }, report, t
});
applyLanguage();
element('login-language').onchange = (event) => {
  applyLanguage(event.target.value, { remember: true });
  setPasswordVisibility(loginPassword.type === 'text');
  loginError();
};

element('nav-calendar').onclick = () => {
  if (navigation.tab !== 'nav-calendar') updateNavigation('nav-calendar', [], true);
  window.scrollTo({ top: 0 });
};

element('nav-account').onclick = () => element('account').click();
for (const [tab, dialogId] of Object.entries(rootTabs)) {
  const button = element(tab);
  const destination = dialogId ? element(dialogId) : null;
  const activate = button.onclick;
  button.onclick = (event) => {
    const parent = rootNavigation.closest('dialog');
    if (parent && parent === destination) return;
    if (parent === accountDialog && settingsSaving) return;
    if (parent) {
      rememberRoot(parent);
      placeRootTabs('nav-calendar');
      parent.close();
    }
    activate?.(event);
  };
  destination?.addEventListener('close', () => {
    if (rootNavigation.parentElement !== destination || destination.open) return;
    placeRootTabs('nav-calendar');
    if (navigation.tab === tab) updateNavigation('nav-calendar', []);
  });
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('close', () => {
    if (dialog.open || !navigation.layers.includes(dialog.id)) return;
    updateNavigation(navigation.tab, navigation.layers.filter((id) => element(id).open));
  });
}
