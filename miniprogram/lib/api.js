const tokenKey = 'mica:session';
const { t } = require('./i18n');

function fail(message, status, payload) {
  return Object.assign(new Error(message), { status, payload });
}

function createClient(platform, origin) {
  let token;
  try { token = platform.getStorageSync(tokenKey); } catch { token = ''; }
  let member, onMemberChange, pendingLogin, generation = 0, closing = false;
  let locale = 'zh-CN';
  let menu, pendingMenu, launch;
  const menuKey = 'mica:public-menu:v1:' + origin;
  const sessionPath = '/session?include=month';

  // Only the two fields covered by publicVersion can survive an account switch.
  function publicMenu(data) {
    if (!data || typeof data.publicVersion !== 'string' || !data.publicVersion ||
        !Array.isArray(data.brands) || !data.brands.length || !Array.isArray(data.products) || !data.products.length) return;
    return { brands: data.brands, products: data.products, publicVersion: data.publicVersion };
  }
  function restoreMenu() {
    if (menu || !platform.getStorage) return menu;
    if (!pendingMenu) pendingMenu = new Promise(resolve => {
      try {
        platform.getStorage({ key: menuKey,
          success({ data }) { menu ??= publicMenu(data); resolve(menu); },
          fail() { resolve(); }
        });
      } catch { resolve(); }
    });
    return pendingMenu;
  }
  function saveMenu(data) {
    menu = publicMenu(data);
    if (!menu) return;
    try { platform.setStorage?.({ key: menuKey, data: menu, fail() {} }); } catch { /* Optional public cache. */ }
  }

  function setToken(next) {
    token = next;
    try {
      if (next) platform.setStorageSync(tokenKey, next);
      else platform.removeStorageSync(tokenKey);
    } catch { /* Fall back to the in-memory session. */ }
  }

  function send(path, method = 'GET', data) {
    return new Promise((resolve, reject) => {
      const header = { 'Accept-Language': locale };
      if (token) header.Authorization = 'Bearer ' + token;
      if (data !== undefined) header['Content-Type'] = 'application/json';
      platform.request({
        url: origin + '/api' + path, method, data, header, timeout: 8000,
        success(response) {
          const status = response.statusCode;
          if (status >= 200 && status < 300) return resolve(response.data);
          reject(fail((response.data || {}).message || '操作失败，请稍后重试。', status, response.data));
        },
        fail() { reject(fail(t('网络连接中断，请稍后重试。', locale), 0)); }
      });
    });
  }

  function active(attempt) {
    if (closing || attempt !== generation) throw Object.assign(new Error(''), { stale: true });
  }

  function authenticate(attempt, bindingCode, wantMonth = false) {
    if (!pendingLogin) {
      const login = new Promise((resolve, reject) => platform.login({
        success(result) {
          if (result.code) resolve(result.code);
          else reject(fail(t('暂时无法获取微信登录凭证。', locale), 401));
        },
        fail() { reject(fail(t('微信登录暂不可用，请稍后再试。', locale), 0)); }
      }))
        .then((code) => {
          active(attempt);
          return send('/wechat', 'POST', { code, ...(bindingCode && { bindingCode }), ...(wantMonth && { include: 'month' }) });
        })
        .then((result) => {
          active(attempt);
          setToken(result.token);
          const changed = member && member !== result.user.id;
          member = result.user.id;
          if (changed) {
            generation++;
            pendingLogin = null;
            onMemberChange?.();
            active(attempt);
          }
          if (result.session?.user?.id === member && result.session.month) return result.session;
        })
        .finally(() => { if (pendingLogin === login) pendingLogin = null; });
      pendingLogin = login;
    }
    return pendingLogin;
  }

  async function withSession(doRequest, wantMonth = false, attempt = generation) {
    active(attempt);
    const initial = !token && await authenticate(attempt, null, wantMonth);
    active(attempt);
    if (wantMonth && initial) return initial;
    const attemptedToken = token;
    try {
      const result = await doRequest();
      active(attempt);
      return result;
    } catch (error) {
      active(attempt);
      if (error.status !== 401) throw error;
      if (token === attemptedToken) setToken('');
      const renewed = !token && await authenticate(attempt, null, wantMonth);
      active(attempt);
      if (wantMonth && renewed) return renewed;
      const result = await doRequest();
      active(attempt);
      return result;
    }
  }

  return {
    assetOrigin: origin,
    setLocale(value) { locale = value; },
    bindWechat(code) { return authenticate(generation, code, true); },
    primeSession() {
      if (launch || closing) return;
      const started = Date.now();
      const ready = withSession(() => send(sessionPath), true).then(data => ({ data }), error => ({ error }));
      launch = { started, ready };
    },
    onMemberChange(handler) { onMemberChange = handler; },
    async request(path, method = 'GET', payload) {
      const mobile = method === 'GET' && path.startsWith('/catalog?') && /[?&]view=mobile(&|$)/.test(path);
      const attempt = generation;
      const initial = method === 'GET' && path === sessionPath;
      const preload = initial && launch;
      if (initial) launch = null;
      const known = mobile && (menu || await restoreMenu());
      const url = known ? path + '&known=' + encodeURIComponent(known.publicVersion) : path;
      let result;
      if (preload && Date.now() - preload.started < 5000) {
        const response = await preload.ready;
        active(attempt);
        if (response.error) throw response.error;
        result = response.data;
      } else {
        result = await withSession(() => send(url, method, payload), initial, attempt);
      }
      active(attempt);
      if (path.split('?')[0] === '/session') member = result.user.id;
      if (mobile && result.publicVersion) {
        if (result.brands && result.products) saveMenu(result);
        else if (known && known.publicVersion === result.publicVersion) return { ...result, ...known };
        else {
          result = await withSession(() => send(path), false, attempt);
          saveMenu(result);
        }
      }
      return result;
    },
    download(path) {
      return withSession(() => new Promise((resolve, reject) => platform.downloadFile({
        url: origin + '/api' + path, header: { Authorization: 'Bearer ' + token }, timeout: 8000,
        success(result) {
          if (result.statusCode === 200) resolve(result.tempFilePath);
          else reject(fail(t('无法读取图片，请重试。', locale), result.statusCode));
        },
        fail() { reject(fail(t('图片下载中断，请重试。', locale), 0)); }
      })));
    },
    async logout() {
      generation++;
      pendingLogin = null;
      launch = null;
      closing = true;
      try {
        if (token) {
          try { await send('/logout', 'POST'); }
          catch (error) { if (error.status !== 401) throw error; }
        }
        member = undefined;
        setToken('');
      } finally { closing = false; }
    }
  };
}

module.exports = { createClient };
