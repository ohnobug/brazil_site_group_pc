# PixelTela BR：巴西葡语小游戏门户

当前模式（2026-12-02 更新）：48 个游戏全部直接外链 Poki，原本地小游戏入口已停用。最新行为、检查点与回退见 [全站 Poki 外链更新](poki-links-2026-12-02.md)。下文保留首次发布时的历史记录。

日期：2026-12-02（北京时间）。域名 `pixeltelabr.com`，站点 ID `8556e6d9-a99e-5369-9939-0b485b5608d2`，语言 `pt-BR`，时区 `America/Sao_Paulo`。参考 [Poki 中文站](https://poki.com/zh) 的游戏封面网格、轻导航和分类浏览方式，采用独立 PixelTela BR 品牌。

## 域名核对

结合历史聊天、生产站点表和 DNS：原有八站已经发布；`cinejogora.com` 已登记，由另一个聊天开发影视功能。本任务开始时其生产状态仍为停用。新增候选域名中只有 `pixeltelabr.com` 已解析到生产机 `216.128.173.106`，因此选择该域名。

本任务未使用的五个域名为 `cinetelaviva.com.br`、`jogopixelbr.com.br`、`telaflixbrasil.com.br`、`telamundo.com.br`、`jogonova.com.br`；核对时均没有可用 A/AAAA 解析，也没有在生产站点表登记。域名所有权以用户声明为准，本次没有购买域名或修改注册商账户。

## 功能与设计

- 薄荷色背景、白色悬浮导航、游戏封面网格、原创游戏专栏；搜索、分类、详情和说明页使用 SSR。
- 54 个条目：6 款本站原创小游戏，48 个外部游戏介绍。外部游戏明确通过“Jogar no Poki”在原站打开，没有复制第三方游戏代码或伪造内嵌播放器。
- 本地游戏：Cobra Tropical、Memória Pop、2048、Jogo da Velha、Campo Minado、Reflexo Relâmpago；支持相应键盘或触摸按钮。
- 收藏及最近浏览仅保存在当前浏览器，提供清空操作；不用账号。统计复用本站独立 Umami 绑定，广告复用现有按站点管理模块。
- 分类、游戏和政策页具有独立 canonical；搜索、收藏、最近浏览 noindex；未知游戏和分类返回 404。发布 sitemap 不包含用户本地数据页面。
- 全站静态资源本地提供。外部游戏封面和来源校验见 `public/jogonova/sources.json`；本地 SVG 封面可通过 `scripts/prepare-jogonova-art.py` 维护；Nunito 字体来自 Google Fonts。

实现位于 `src/jogonova.ts`、`views/jogonova/`、`public/jogonova/`。保留现有 NestJS/EJS 栈，通过域名中间件隔离；未更换其他站点的模板。

## Git 检查点与回退

共享目录存在大量其他任务未提交内容，本任务使用独立托管工作区开发，没有修改共享索引或清理共享目录。

- 改版前基线提交：`ba6ff3dc8cc5cb42018e67dcc97c538e501548b0`，内容父版本 `4b0e29b97f8d0666157062927c4fd95bc9cf8ff6`。
- 日期标签：`baseline/pixeltelabr.com/20261202`，开发前已推送远端。较早的 `baseline/jogonova.com.br/20261202` 指向同一基线，反映 DNS 核对前的初始候选域名。
- 独立功能提交：`10937a6ccfa1b67cc82473ebfbc6e3afa1fdb77f`，已推送。提交已经合并当时最新 CineJogora 及播放进度修复，保留这些更新。

在本任务工作区仅撤销游戏站代码和资源的精确命令：

```powershell
git -C C:/Users/22815/.codex/worktrees/jogonova-poki-br/pc revert 10937a6ccfa1b67cc82473ebfbc6e3afa1fdb77f
```

此操作保留其他任务代码、文章、图片、数据库、采集记录和新增的站点登记。不恢复整份数据库，不通过检查点强制覆盖远端 main。回退提交仍需正常验证、构建及前台发布。

## 发布前线上版本

推广前再次读取并保存：

```text
API   46.250.237.49:8443/brazil-site-group/brazil-site-group-api:22ad04457bfd687865b7f53f64a74a1b64723533
Admin 46.250.237.49:8443/brazil-site-group/brazil-site-group-admin:d9fc4db8d42ab552abd99e780826f6f1a41907c9
PC    46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:4ad93dd489ae81331de99203a116e572a47f40d0
```

发布仅选择 `SERVICES=pc`，使用 Jenkins 已验证 SHA 镜像；API 和 Admin 取发布锁内当前运行版本。线上恢复优先使用经验证镜像，但必须先重读当前发布记录：若其他任务已经发布新的 PC 功能，不能直接恢复上述旧 PC 镜像，以免移除其他任务的更新；应在最新代码上执行上述单提交 revert 并构建。

## 接入和验证记录

- UAT 通过现有后台接口新增单站点，站点数 9→10，验证原有站点及工作区数据保留，Umami 绑定成功。
- 生产整份工作区 PUT 多次被连接重置。确认 API 健康、无重启且无 OOM 后，改为 Pydantic 校验单站点，在事务内锁定工作区版本，只执行本站 INSERT 和 revision 增量；同事务核对其余站点记录完全相同。未修改文章、作品、图片或采集表。Umami 仅同步本站。
- 网关通过现有 `gateway()` 渲染、`nginx -t` 和原子 reload。仅为本站用现有 ACME 账户签发 HTTPS 证书，证书到期日 2027-03-02，纳入现有生产续期任务。
- 本地 TypeScript、JavaScript 语法和 77 项测试通过；Jenkins PC #39 成功，同一源码镜像已部署 UAT。
- UAT 首页、分类、搜索、两类游戏详情、sitemap 和样式实际 HTTP 验证通过。
- 浏览器确认桌面/手机布局、无横向页面溢出、图片成功加载，控制台无错误；6 款本地游戏启动与基础操作、双人胜负、反应抢跑/结果、收藏跨页持久化已实际验证。

## 生产发布结果

- 正式网址：https://pixeltelabr.com/ 。Jenkins PC #39、生产 #50 均为 SUCCESS。
- 部署前台 SHA：`10937a6ccfa1b67cc82473ebfbc6e3afa1fdb77f`，本次只推广 PC 镜像。
- 发布前数据库备份：`20261202T074526421006Z.sql.gz`。没有执行数据恢复。
- 正式 HTTPS 复核 13 条路径，包括预期的未知游戏 404；57 个首页资源逐一 200 且 SHA-256 与对应源码文件一致；原有八站 HTTPS 首页全部 200、语言仍为 pt-BR。
- 独立统计绑定 `8556e6d9-a99e-5369-9939-0b485b5608d2` 已出现在本站正式 HTML 中。
- 详细线上检查见同目录 `verification.json`。

验证边界：浏览器已完成本地同版本的桌面和 390px 手机检查及全部本地游戏基础操作。生产浏览器连接连续超时，没有取得正式站截图，也没有宣称完成生产逐像素验收或 375/768/1440px 三档完整视觉验收。生产可用性、页面和资源一致性由真实 HTTPS 请求核对。


## 收尾时的跨聊天状态

本次收尾再次查询生产数据库，站点数已为 11：原有八站和 PixelTela BR 共 9 站启用，`cinejogora.com` 与 `cinetelaviva.com.br` 均为停用。后者已由另一个聊天新增为 BBC 主题参考的葡语新闻门户，相关源码提交 `295d8e51b91010cbf7337473fb3e40ad71287f59` 已进入远端 main；本任务的文档提交合并了它，没有覆盖该功能。

因此，收尾时尚未用于站群站点的域名为四个：`jogopixelbr.com.br`、`telaflixbrasil.com.br`、`telamundo.com.br`、`jogonova.com.br`。前文五域名列表是初始核对快照，不代表其他聊天结束后的最终状态。
