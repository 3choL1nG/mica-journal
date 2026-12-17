import { writeFileSync } from 'node:fs';

const appid = process.env.MICA_WECHAT_APPID?.trim() ?? '';
const endpoint = new URL(process.env.MICA_MINI_API_ORIGIN || process.env.MICA_ORIGIN || 'http://127.0.0.1:4127');
const isLocal = ['127.0.0.1', 'localhost'].includes(endpoint.hostname);
if (endpoint.protocol !== 'https:' && !(isLocal && endpoint.protocol === 'http:')) throw new Error('真机体验请配置 HTTPS 的 API 地址。');
if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash) throw new Error('小程序 API 地址只能包含服务地址和路径。');
if (appid && !/^wx[a-z0-9]{16}$/i.test(appid)) throw new Error('微信 AppID 格式有误。');
const root = new URL('../miniprogram/', import.meta.url);
const apiOrigin = endpoint.origin + endpoint.pathname.replace(/\/+$/, '');
writeFileSync(new URL('runtime.js', root), `module.exports = ${JSON.stringify({ apiOrigin })};\n`);
writeFileSync(new URL('project.config.json', root), JSON.stringify({
  appid: appid || 'touristappid', projectname: 'mica', miniprogramRoot: './',
  compileType: 'miniprogram', setting: { es6: true, minified: true, urlCheck: !isLocal }
}, null, 2) + '\n');
console.log(isLocal || !appid ? '已生成本地调试配置。真机体验还需要真实 AppID 与 HTTPS 地址。' : '已生成喂喝奶茶吗小程序配置。');
