# JogoNova Inglês

巴西葡语英语学习站，独立静态容器，不替换共享 PC/API/Admin 镜像。

- 域名：https://jogonova.com.br/
- 2,888 个采集词目、18 个基础补充词；2,906 个词目均有葡语释义及 IPA。
- 77 个词条提供原创双语例句；语音来自浏览器 Speech Synthesis，缺少英语语音时给葡语提示。
- 字母目录、分页、独立单词页、葡英双语搜索、收藏、学习进度、10 题练习和 IPA 指南。
- 收藏和进度仅保存在当前浏览器，不需要账号，不同步到服务器。
- Umami 统计从站群后台的本站绑定读取，首页及内页共用统计加载器；尊重 Do Not Track，统计 URL 不包含搜索参数。

## 来源与构建

运行 `node collect.mjs` 采集公开字母索引及开放词典数据，再运行 `node enrich.mjs` 应用 pt-BR 补充、修订及例句。原站只提取词目事实，不镜像原站课程正文、广告和录音。

`node build.mjs` 生成 dist；`node audit.mjs` 检查所有 HTML、sitemap、内部链接、重复 slug、释义与音标完整性。Dockerfile 在 Node 22 构建阶段从源码生成页面，然后用 Nginx 提供静态服务。无需 npm 依赖。

统计改动运行 `node build.mjs && node --test statistics.test.cjs && node audit.mjs`。Nginx 的 `/_site/config` 依赖同一 Docker 网络中的 `api:8000`；统计接入、验证及独立回退见 [Umami 接入记录](reports/umami-2026-12-03.md)。

词典数据为 FreeDict English–Portuguese 0.3 的 GPL-2.0-or-later 派生数据；data 中提供对应原始词条、修改后 JSON 和许可证，网站的“关于”页可下载。英语 IPA 主要来自 ipa-dict en_US / cmudict-ipa（MIT）；FreeDict 及编辑补充覆盖少量缺项。collection.json 保留来源、采集时间和原页面摘要。

## 验证与发布

本地静态审计：3,168 个 HTML、3,164 个可索引页面、104,825 个内部链接，错误 0。真实浏览器已验证搜索、跨页收藏、学习进度、答案显示、完整 10 题练习及无声环境提示；320/375/768/1024/1440px 六类页面共 30 组无横向溢出。

`deploy.py SHA --uat` 将已构建的指定 SHA 镜像运行在 UAT 回环端口 18125。`deploy.py SHA` 在生产创建独立容器，登记单个域名，申请 apex/www 证书并以锁保护的网关流程生效。脚本保存发布前共享镜像、单站配置和发布记录；失败恢复单站设置和上一独立容器，不修改共享镜像或回滚业务数据库。

改动前已推送基线 `baseline/jogonova-english/20261202`，提交 `771e063`。发布记录和精确回退命令见 reports/release.md。回退保留文章、图片、数据库和采集记录。
