<div align="center">
  <img src="miniprogram/assets/mica.png" width="82" alt="奶茶猫">
  <h1>喂喝奶茶吗</h1>
  <p>两个人的饮品日历 · 微信小程序与网页共用一本手帐</p>
  <p><a href="#本地演示">本地演示</a> · <a href="#微信小程序">微信小程序</a> · <a href="#自建服务">自建服务</a> · <a href="#测试与维护">测试与维护</a></p>
</div>

今天一起点了两杯？一个人就能帮两个人记。记录会分别保留**谁喝的**和**谁记的**，月历可以看两个人，也可以只看其中一人。两个固定账号共用记录，各自保留常喝饮品、品牌排序和偏好设置。

<p align="center">
  <img src="design/preview/calendar.png" alt="暖纸月历，日期下方展示品牌、杯数和成员标记" width="345">
</p>

## 记一杯

| 选品牌 | 选饮品 | 确认这杯 |
| :---: | :---: | :---: |
| ![选择饮用人和品牌](design/preview/brands.png) | ![按商品图选择饮品](design/preview/drinks.png) | ![确认饮用人、规格、金额和日期](design/preview/confirm.png) |
| 先选谁喝，或直接复用最近常喝 | 按菜单找，没找到可以手填 | 自选杯型、冰量、甜度、小料和评分 |

以上为 0.28.0 小程序模板使用合成数据在 Chromium 中渲染的界面预览。微信原生字体和控件以设备显示为准。

- **月历与回看**　同品牌多杯显示数量，双品牌并排显示。点日期查看明细，支持补记、编辑、搜索、加照片和制作海报。
- **饮品库**　手填饮品按饮用人收录，下一次可直接复用。可以管理品牌顺序和显示状态，也能主动搜索隐藏品牌。
- **双人统计**　按人和日期查看杯数、花费与排行。未填金额和零元赠饮分开处理，不同币种分别统计。
- **个人设置**　提供暖纸、漫画、油画等风格，支持喝水目标与提醒。微信提醒需要配置订阅模板并获得用户授权。

小程序登录后可直接打开当月记录，再次回到前台时只在数据有变化时重绘月历。公共品牌和菜单可以跨次打开复用，个人常喝、记录与照片不写入公共菜单缓存。

0.30.0 内置 1,467 款饮品。在线目录覆盖 240 个品牌，其中 231 个有菜单，和内置饮品有重叠。部分菜单来自历史资料，门店供应可能变化。营养数据只在规格和配方匹配时用于参考。详见[营养资料](design/麦当劳与麦咖啡营养来源-2026-12-16.md)。

## 本地演示

推荐 Node.js 24，也支持 Node.js 22.16 及以上的 22.x。服务端使用 Node.js 内置 SQLite，无需安装运行时依赖。从终端克隆并启动演示，已经在仓库根目录时只需最后一行。

```sh
git clone https://github.com/3choL1nG/mica-journal.git
cd mica-journal
npm run demo
```

打开 [http://127.0.0.1:4127](http://127.0.0.1:4127)。终端会输出两组演示账号和密码。用普通窗口和隐私窗口分别登录，在一个窗口替另一人记一杯，再刷新另一窗口核对月历、饮用人和录入人。

演示数据保存在内存中，按 `Ctrl+C` 退出后清空。端口冲突时可改用 `MICA_DEMO_PORT=4128 npm run demo`。演示服务只供本机网页试用，微信登录需要单独配置。

## 微信小程序

1. 先准备下方的持久化服务。将 `MICA_WECHAT_APPID` 和 `MICA_WECHAT_SECRET` 配置在服务端，密钥只留在服务端。
2. 在开发机提供 `MICA_WECHAT_APPID` 和 `MICA_MINI_API_ORIGIN`。后者是含部署子路径的 HTTPS 地址，例如 `https://example.com/mica`，末尾无需添加 `/api`。
3. 运行 `npm run mini:configure`，再用微信开发者工具导入 [miniprogram](miniprogram/) 目录。命令会生成本地的 `project.config.json` 和 `runtime.js`，两者已由 Git 忽略。
4. 在微信公众平台配置 request 和 downloadFile 合法域名，添加体验成员。上传开发版后，在版本管理中核对并指定体验版。项目只使用体验版。
5. 首次绑定由管理员为指定成员临时开启，使用下方的绑定命令。体验成员资格和应用内账号绑定需要分别完成。

在服务端运行 `npm run ops -- wechat-bind a`，将一次性绑定码私下交给对应成员。绑定完成后，再为 `b` 执行同样操作。一次只能启用一个成员的绑定码。完成后执行 `npm run ops -- wechat-bind-close`，关闭绑定入口。不要把绑定码写进日志或 Issue。

## 自建服务

使用独立的数据库和备份目录。以下命令适用于全新环境，在已有环境中请保留原配置。

```sh
cp -n .env.example .env
```

| 配置 | 用途 |
| --- | --- |
| `MICA_HOST`、`MICA_PORT` | 默认监听 `127.0.0.1:4127`，对外由 HTTPS 反向代理提供服务 |
| `MICA_ORIGIN` | 网页来源，填写协议、主机和可选端口，例如 `https://example.com` |
| `MICA_DB`、`MICA_BACKUP_DIR` | 默认使用 `data/mica.sqlite` 和 `backups/`，部署时建议放在版本目录之外 |
| `MICA_CATALOG_FILE` | 可选的外部菜单文件，留空使用内置资料 |
| `MICA_WX_REMINDER_*` | 可选的订阅模板和字段，启用后需定时运行 `npm run reminders:send` |

首次初始化需要为 `a`、`b` 各准备一份受保护的 JSON 文件，放在仓库之外。每份包含 `username`、`name` 和 `password`，登录名唯一，密码长度为 12 至 128 个字符。用自己的路径替换下方示例。

```sh
npm run member -- a < /secure/member-a.json
npm run member -- b < /secure/member-b.json
npm start
```

生产环境设置 `NODE_ENV=production` 和 HTTPS 来源。若网站挂在 `/mica/` 下，反向代理需将该前缀去掉再转发给 Node.js。访问站点路径下的 `health`，应返回 `{"ok":true}`。再用两个账号分别登录核对。更新登录名、密码或微信绑定会撤销对应成员的已有会话。

## 测试与维护

```sh
TZ=Asia/Shanghai npm test
```

测试需要本机回环端口，覆盖双人归属、草稿、分页、统计、微信绑定、提醒及备份恢复。若要运行真实浏览器交互测试，额外设置 `MICA_PLAYWRIGHT_PATH` 指向可加载的 Playwright 包，必要时用 `MICA_CHROME_PATH` 指定 Chrome 可执行文件。微信接口在自动化测试中使用替身，真机仍需验证登录、弱网、相册和订阅送达。

| 操作 | 命令 |
| --- | --- |
| 只读汇总超过恢复期限的记录与媒体占用 | `npm run ops -- retention-report` |
| 备份并校验数据库 | `npm run ops -- backup` |
| 查看可恢复的已删记录 | `npm run ops -- deleted` |
| 恢复 30 天内删除的一杯 | `npm run ops -- restore-record <记录ID>` |
| 将备份恢复到全新路径 | `npm run ops -- restore-backup <备份文件> <新数据库路径>` |

恢复后先检查新库再切换服务。真实账号文件、密钥、绑定码、数据库和备份都应留在受保护的环境中。

## 仓库导航

| 路径 | 内容 |
| --- | --- |
| [web/](web/) · [miniprogram/](miniprogram/) | 网页和原生微信小程序 |
| [server/](server/) | HTTP 接口、SQLite 存储、品牌菜单、营养与提醒 |
| [scripts/](scripts/) · [test/](test/) | 演示数据、账号与备份工具、回归测试 |
| [server/catalog.js](server/catalog.js) · [server/shared-catalog.js](server/shared-catalog.js) | 内置品牌和在线目录 |
| [环境变量示例](.env.example) · [配置脚本](scripts/configure-mini.js) | 部署选项与微信接口地址 |

## 开源版素材

仓库随附 474 枚文字章和 10 种通用饮品插画。开源版不附带第三方品牌 Logo、商品照片或用户数据。已有文字章可直接使用。要重新生成时，请准备 Python 3、Pillow 和本机可用的中文字体，运行 `python3 scripts/build-brand-stamps.py --font /path/to/font.ttf --font-index 0`。此操作会更新品牌章目录。

## 许可证

本项目自有源码采用 [GNU GPL 第 3 版](LICENSE)（`GPL-3.0-only`）。第三方组件保留各自的许可证，详见[第三方声明](THIRD_PARTY_NOTICES.md)。
