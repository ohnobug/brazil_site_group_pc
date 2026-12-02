# Cine Tela Viva 采集管线发布记录

站点：cinetelaviva.com.br，pt-BR，America/Sao_Paulo。站点 ID：c085ed7c-3ef2-5b8f-bfe5-6c51631a74e6。

本地验收产物保存在 E:/brazil_site_group/reports/cinetelaviva-2026-12-02/。

## 已推送的基线与独立功能提交

| 仓库 | 基线标签 | 基线提交 | 管线功能提交 |
| --- | --- | --- | --- |
| API | baseline/cinetelaviva-news-pipeline/20261202 | 4a1d029378d407db39adf901f7ec9d2a270ecb75 | 861d18c7eef70a7d625e580c1356dc662a720ad2 |
| admin | baseline/cinetelaviva-pipeline-admin/20261202 | 843faa6a31ae6a49df9f306e69e01ed5ce1df8f0 | ad7434e2b7f1a1be5f047488d85e97c055ecaa86 |
| PC | baseline/cinetelaviva-news-front/20261202 | b6e0241a031db177e47b797ff13bb00fa8e1dd94 | 2e4037c106c134247404fc31a4e4cba7a55d2f2c |

全部使用独立 worktree，未混入共享工作区的未提交修改。PC 构建 #44 使用功能提交后继 92bd246f74e95cf762357537c7598758e68d921c，包含其他任务的 PixelTela 更新，发布时予以保留。

## 执行规则

- 来源为 Agência Brasil 官方九个栏目：政治、经济、体育、综合、健康、教育、文化、环境和司法。
- 每个栏目每 60 分钟执行，初始错峰一分钟；常规批次最多八篇。
- 使用 SQL 持久任务、RabbitMQ 和已有服务器执行器，关闭聊天或本地电脑不影响执行。容器使用现有重启与健康检查设置。
- 逐篇保存发现与导入进度，规范网址和站点联合去重；已导入文章不覆盖运营编辑。
- 请求遵守 robots，至少十秒间隔。失败保留进度，5/10/20 分钟退避，最多三次自动重试；停用来源或站点后不继续自动重试。
- 采用原始巴西葡语全文，保留作者、来源、图片署名及原始发布日期；排除合作通讯社和禁止转载内容。转载依据：https://agenciabrasil.ebc.com.br/sobre。
- 后台采集页可调整来源自动发布与定时开关、查看日志和执行记录。

## 验证

- API #51、admin #35、PC #44 的 Jenkins 构建和 UAT 部署均 SUCCESS。
- 单元/集成检查覆盖解析、署名与转载排除、URL 限制、去重、跨站隔离、定时调度、暂停保护、失败重试及配置幂等。
- UAT 真实定时任务 01796203952109253225-b7790b39-498f-4b00-9e01-eaec2b2a64d1，trigger=schedule、status=succeeded、imported=1。
- UAT 原始文章日期 2026-12-01T22:47:00-03:00，正文 2049 字符，来源完整，重复网址 0；nextAt 比 lastRunAt 晚 3600 秒。
- UAT 试运行后九个采集计划全部暂停，避免测试环境持续重复采集。
- UAT 首篇真实文章发布后：首页、文章、九个栏目、搜索、分页、隐私和编辑政策等内链均 200，未知路径 404；CSS SHA-256 为 de0c353b48c568cbde3a31ba24d02dfff062515d30399cc5c757d2f1b7a568e2。
- 前端 100 篇文章夹具在 320/375/768/1440px 验证分页无横向溢出。

## 发布前线上版本

2026-12-02T09:39Z 观察：

- API：7616397aac7b2f14d368ab5315dfa4d55c5f117f。
- admin：5494800fc15f584917394756b10b07a14b721737。
- PC：2e203a782620d0b2be884170f372131f64236a44。
- 另一个较早的 production #55 正持有发布锁并备份数据库；本次等待其结束，随后在锁内重新检查实际版本。
- #55 后续 SUCCESS，标准公网 HTTPS 验收通过；其 API b50c0da / admin 8155b5c / PC 2e4037c 是本次管线发布前最新线上基线。本次新镜像均包含这些提交，PC 也保留后继 PixelTela 修改。

## 精确代码回退

先在后台停用本站九个 Agência Brasil 来源和定时计划，保留数据。分别从对应仓库最新 main 创建回退提交：

```sh
# API 仓库
git revert 861d18c7eef70a7d625e580c1356dc662a720ad2
# admin 仓库
git revert ad7434e2b7f1a1be5f047488d85e97c055ecaa86
# PC 仓库
git revert 2e4037c106c134247404fc31a4e4cba7a55d2f2c
```

验证回退镜像后再发布。若线上已有其他任务更新，不能直接恢复旧共享镜像覆盖这些更新。上述代码回退不删除文章、图片、数据库、采集记录、发布记录和统计。数据回滚须另行明确授权。

前一轮美化发布记录的生产文件已规范化为 /opt/brazil-site-group/releases/20261202T083941743967Z.json，旧 release.md 中的带站点前缀路径已失效。

## 正式发布与首轮补数

- 2026-12-02T09:47:38Z 原生发布完成，记录 /opt/brazil-site-group/releases/20261202T094738809459Z.json。
- 实际目标镜像：API 861d18c7eef70a7d625e580c1356dc662a720ad2；admin ad7434e2b7f1a1be5f047488d85e97c055ecaa86；PC 92bd246f74e95cf762357537c7598758e68d921c，均使用 46.250.237.49:8443/brazil-site-group/brazil-site-group-SERVICE:SHA 格式。
- 发布持有原生 .promotion.lock，锁内检查现有版本，备份 20261202T094413968527Z.sql.gz，沿用健康检查与失败回退。未执行数据库恢复，也未触碰 v2fly。
- 新域名源站使用真实 SNI、系统 CA 与主机名校验，首页及全部内部路径/静态文件 200，未知路径 404，www 携带路径与查询参数 301 到 apex；其他所有启用站点公网主页 200，后台与统计健康。
- 发布后另行执行原生 production_runtime.verify_public()，标准公网 TLS、后台资源基路径、API、统计和所有启用域名页面全部通过。
- 正式九个来源和九个每小时计划已创建并启用，2026-12-02T09:58:38Z 首轮九个真实补数任务排队，目标 125 篇。
- 2026-12-02T10:25:14Z 首轮补数与定时验证全部结束：125 篇真实全文，十个执行任务全部 succeeded，排队/运行/失败均为零；九个小时计划继续启用。
- 正式定时任务 01796205878119545064-e7d8a5dc-6600-46e5-bf47-078c395b6610，trigger=schedule，succeeded，新增零篇且未重复发布已采集文章；lastRunAt=1796205878，nextAt=1796209478，相差 3600 秒。
- 最终审计：重复来源网址 0、缺失原始日期 0、缺失官方来源 0，正文文字长度 654–21254 字符。栏目分布：综合 15、环境 15、经济 14、政治 15、健康 13、文化 12、教育 15、司法 15、体育 11。
- 详细数据见 pipeline-final-audit.json、pipeline-final-status.json；正式容器与 worker healthy 记录见 pipeline-health.json。
- 正常公网 DNS 浏览器检查（未固定源站 IP）：1440/375/320px 首页、真实全文和第七页均 200，无溢出、无失败图片；九个分类、搜索、sitemap 与 robots 均 200。截图 pipeline-1440.png、pipeline-375.png、pipeline-preview.png 和 pipeline-article-375.png；结果 pipeline-public-browser.json。
