export function reminderConfig(env) {
  const templateId = env.MICA_WX_REMINDER_TEMPLATE?.trim();
  const textField = env.MICA_WX_REMINDER_TEXT_FIELD?.trim();
  const timeField = env.MICA_WX_REMINDER_TIME_FIELD?.trim();
  if (!templateId || !textField || !timeField || !env.MICA_WECHAT_APPID || !env.MICA_WECHAT_SECRET) return null;
  if (!/^[\w-]{20,128}$/.test(templateId) || !/^thing\d+$/.test(textField) ||
      !/^(time|date)\d+$/.test(timeField)) throw new Error('微信提醒模板配置无效。');
  return { templateId, textField, timeField, appid: env.MICA_WECHAT_APPID, secret: env.MICA_WECHAT_SECRET };
}

export function makeReminderSender(config, fetcher = fetch) {
  let token, until = 0;
  async function post(url, data) {
    const response = await fetcher(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data), signal: AbortSignal.timeout(6000), redirect: 'error'
    });
    if (!response.ok) throw new Error('微信服务响应失败。');
    return response.json();
  }
  return async ({ openid, date, clock }) => {
    if (until <= Date.now()) {
      const response = await post('https://api.weixin.qq.com/cgi-bin/stable_token', {
        grant_type: 'client_credential', appid: config.appid, secret: config.secret, force_refresh: false
      });
      if (!response.access_token) return { ok: false, code: response.errcode ?? 'token' };
      token = response.access_token;
      until = Date.now() + Math.max(0, Number(response.expires_in) - 60) * 1000;
    }
    const url = new URL('https://api.weixin.qq.com/cgi-bin/message/subscribe/send');
    url.searchParams.set('access_token', token);
    const response = await post(url, {
      touser: openid, template_id: config.templateId, page: 'pages/journal/index',
      miniprogram_state: 'trial', lang: 'zh_CN', data: {
        [config.textField]: { value: '喂喝奶茶吗喝水提醒' },
        [config.timeField]: { value: date + ' ' + clock }
      }
    });
    return { ok: response.errcode === 0, code: response.errcode ?? 'response' };
  };
}
