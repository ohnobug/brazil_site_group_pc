# 2026 年 12 月 16 日国家推广广告

615 个站全部接入。46.250.237.49 核验 170 站，216.128.173.106 核验 145 站，217.216.112.216 核验 300 站。首页 615/615 通过，额外 1,216 个 sitemap 内页通过。核对每页的广告标记、国家推广链接和 sponsored 属性，并验证广告 WebP 可下载。四国代表站和新服务器代表站做了桌面与手机浏览器抽查，截图在 reports/promotions-20261216。

推广地址保持完整参数，巴西 https://y6s7.z9z4l8s8.com?ch=24446，印尼 https://s6w5.zh1-j9.com?ch=12135，菲律宾 https://e1x3g6k1.com?ch=77419，孟加拉 https://f3u7c7k8.com?ch=13925。

四张成品由内置 imagegen 生成和编辑，文字直接嵌入图片。每国各一张原创构图和配色，PNG 原件与 WebP 92 在 public/promotions-20261216。图片中的文案和按钮不承诺收益。prompts.md 记录提示词。WebP 大小约 259–322 KB。页面保留本地语言广告标签、18+ 和外部平台说明。

网页每个 HTML 页面增加一条内嵌横幅，脚本将其移至正文前，文章页末追加一条横幅。页眉增加外部平台入口，无页眉时创建入口。1640px 以上屏幕显示可关闭的右侧推广卡，关闭状态在会话中保留。手机隐藏侧边卡。链接为普通 a href，标记 sponsored nofollow noopener noreferrer，不做自动跳转或爬虫差异化展示。JavaScript 用于排版和关闭交互，不能保证搜索引擎收录。

采用现有 Nginx 入口按国家注入，保留站点容器隔离。资产由只读网关挂载提供。网关配置测试通过后热重载，未重建业务容器或修改文章和数据库。巴西网关目录原为 0700，调整为 0711，只增加目录通行权限，让非特权 worker 可读取公开广告资产。

统一后台会重新生成 managed.conf。本次安装 country-promotions.service 和每分钟维护 timer，依据最新文件追加广告配置。每次修改先比对现状，再通过 nginx -t 后 reload，失败恢复本次修改。巴西和新服务器的 path 文件监听已启用。亚洲主机达到文件监听资源限制，path 已关闭，timer 保持启用，后台更新后最多约一分钟恢复广告配置。

## 发布版本和恢复

隔离分支 codex/country-promotions-20261216。初始基线 fa0bf2e，标签 checkpoint/country-promotions-20261216 已推送。巴西最新配置基线 f92052c，标签 checkpoint/country-promotions-brazil-20261216 已推送。第三台主机配置基线 f417b7b，标签 checkpoint/country-promotions-217-20261216 已推送。baseline 保存三台主机的镜像和容器 ID，以及改动前的网关配置。两台旧网关为 nginx:1.28-alpine，新网关为 nginx:alpine，部署沿用原容器和镜像。

实现提交范围在 fa0bf2e 之后到 3178f929。代码撤销命令为 `git revert --no-edit fa0bf2e..3178f929`，只在确认该范围仍全部属于本任务后执行。恢复线上广告需先停止并禁用 country-promotions.path 和 country-promotions.timer，避免维护任务重新写入。对当前网关仅移除本次添加的 promotions-20261216 include 行及 /_country-promotion/ location，不整文件覆盖，以保留其他任务后续发布。通过 nginx -t 后热重载，保留所有文章、图片、报表、数据库和采集记录。公开素材可以保留，以免旧缓存页面出现断图。

源站备份在 /opt/brazil-site-group/backups/promotions-20261216，新服务器在 /opt/br-id100/backups/promotions-20261216。它们保存原配置、应用记录及全量核验记录。用户提供的连接凭据未写入项目或发布文件。
