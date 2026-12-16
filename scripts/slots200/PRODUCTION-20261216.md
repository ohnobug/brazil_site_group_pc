# 2026-12-16 四地 200 站上线

所属 PC 分支 codex/regional-editorial-20261209。上线基线 checkpoint/slots200-publish-20261216 指向 6e46ab55ef5b0899c35db5085600beb6e134829f。前版已保存并推送。生产机 217.216.112.216 既有 100 站使用 brid100:c59e21750a0f68b84c685bec45b0f0bcb6b8c593。入口 br-id100-edge 和新站静态容器 slots200-6e46ab55 的 Nginx 镜像 ID 为 sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8。没有替换旧站容器或镜像。新站依赖既有入口、br-id100 网络与定时证书续期。20 组证书覆盖 400 个主机名，下一次续期由现有 br-id100-renew.timer 执行。

## 文件与范围

生产目录 /opt/slots200，源站发布前状态见 checkpoint/。部署包 SHA256 为 12a3844f61eee7f5e372f02058bac3b1586fb857979ba375cc0325f181cf73d6。在此基础上 stage.py 按 stats.json 注入独立 Umami 脚本与四语说明，使用 production.json 运行。静态站发布后若在后台修改文章，需重新构建并发布页面才能同步。首版共发布 3,000 篇，weekly 草稿未合入。没有启用定时发文。

新建路由 /opt/br-id100/conf/slots200.conf 的 SHA256 为 efb121047d8559257ece08ca966d915d6a9757649f90929ff8556ffa3518946b。切换时逐批验证原 100 站容器 ID 及两个既有 Nginx 配置文件摘要。所有 7,400 个静态文件从隔离容器读取校验通过。公网逐站检查根域、www、HTTP、站点地图与一篇文章。Umami 绑定逐站检查，四站浏览器抽查在发送前拦截测试事件。公网探测可能被 Cloudflare 计入当日访问。

## 报表与同步

报表仓库 API 分支 codex/traffic-daily-report-20261212，已推送基线 checkpoint/traffic-615-20261216 对应 d0085af053658ba9b2f00d17c7c60b7bc08105cf。增量提交 18a1e32a009975fadbf359263975fb853467f6fb。报表主机 /opt/brazil-traffic-report/backups/slots200-20261216 保存两个文件原件、镜像 ID、前版状态及新校验值。未重建报告容器和机器人。报表最多可读取 21 页，7 页实测成功，原有 415 项保留，新增 200 项。今天和昨日两种采集均有 615 域名，其中新增四国各 50 站均为 ok。首图 IP 和 PV，后六图按有效 IP，排行只展示入榜站点。群订阅和定时发送启用，未发测试消息。统计源 CF 导出名单增加 200 站，区域后台 514 站，新站逐站验证 siteId、状态和 valid-html-v1。管理库原 314 站绑定及存量正文等核对通过。远端管理备份位于 /opt/brazil-site-group/backups/slots200-20261216。

## 限定回退

在源站 /opt/slots200 复核 active.sha256、入口镜像、原站路由及现有容器没有后续修改后，运行 python3 activate.py rollback 只撤下新增路由并校验和热加载。此命令保留镜像、站点、证书和数据。新站无上一版公开页面。不要用整个目录快照覆盖其他站点的更新。

如需撤销报表仓库代码，执行以下命令。原限制小于当前账号所需的 7 页，故恢复原线上脚本会使刷新失败。线上优先保留验证过的 615 站版本，若需要恢复单个文件，请核对备份和线上摘要并在双锁内操作。不要回退历史报表、订阅、数据库或文章。

    git revert --no-edit 18a1e32a009975fadbf359263975fb853467f6fb
