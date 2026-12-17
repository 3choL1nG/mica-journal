const { chooseLanguage, setLanguage, getLanguage, t } = globalThis.micaI18n;
const languageKey = 'mica:login-language';
const systemLanguage = () => navigator.language;
const stored = () => {
  try { return localStorage.getItem(languageKey) ?? 'auto'; } catch { return 'auto'; }
};

const staticLabels = [];
for (const input of document.querySelectorAll('label input[type=file]')) {
  if (input.id === 'entry-photo-file') continue;
  const affordance = document.createElement('span');
  affordance.className = 'button outline file-control';
  affordance.setAttribute('aria-hidden', 'true');
  affordance.textContent = '选择图片';
  input.classList.add('file-input');
  input.after(affordance);
}
const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
for (let node = walker.nextNode(); node; node = walker.nextNode()) {
  if (!/\p{Script=Han}/u.test(node.nodeValue)) continue;
  const parent = node.parentElement;
  if (parent.tagName === 'OPTION' && !parent.hasAttribute('value')) parent.value = parent.textContent;
  staticLabels.push({ node, name: 'nodeValue', word: node.nodeValue });
}
for (const node of document.querySelectorAll('[aria-label],[title],[placeholder],[alt]')) {
  for (const name of ['aria-label', 'title', 'placeholder', 'alt']) {
    const word = node.getAttribute(name);
    if (word && /\p{Script=Han}/u.test(word)) staticLabels.push({ node, name, word, attribute: true });
  }
}

export function applyLanguage(preferred, { remember = false } = {}) {
  const priority = preferred === undefined ? stored() : preferred;
  if (remember) {
    try { localStorage.setItem(languageKey, priority); } catch { /* Account choice is still available in memory. */ }
  }
  const locale = chooseLanguage(priority, systemLanguage());
  setLanguage(locale);
  document.documentElement.lang = locale;
  for (const { node, name, word, attribute } of staticLabels) {
    if (attribute) node.setAttribute(name, t(word));
    else node[name] = t(word);
  }
  const control = document.getElementById('login-language');
  if (control) control.value = locale;
  return getLanguage();
}

export const htmlWord = (value) => t(value).replace(/[&<>"']/g, (character) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
