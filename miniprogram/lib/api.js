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

  function authenticate(attempt, bindingCode) {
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
          return send('/wechat', 'POST', bindingCode ? { code, bindingCode } : { code });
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
        })
        .finally(() => { if (pendingLogin === login) pendingLogin = null; });
      pendingLogin = login;
    }
    return pendingLogin;
  }

  async function withSession(doRequest) {
    const attempt = generation;
    active(attempt);
    if (!token) await authenticate(attempt);
    active(attempt);
    const attemptedToken = token;
    try {
      const result = await doRequest();
      active(attempt);
      return result;
    } catch (error) {
      active(attempt);
      if (error.status !== 401) throw error;
      if (token === attemptedToken) setToken('');
      if (!token) await authenticate(attempt);
      active(attempt);
      const result = await doRequest();
      active(attempt);
      return result;
    }
  }

  return {
    assetOrigin: origin,
    setLocale(value) { locale = value; },
    bindWechat(code) { return authenticate(generation, code); },
    onMemberChange(handler) { onMemberChange = handler; },
    async request(path, method = 'GET', payload) {
      const result = await withSession(() => send(path, method, payload));
      if (path.split('?')[0] === '/session') member = result.user.id;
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
