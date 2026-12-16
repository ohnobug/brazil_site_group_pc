# 两帧广告基础接入：上线核验

实现版本 fccdff2ba4167a7d96597949ccf9329cf0cedfa5，已推送。三台主机每台 46 个文件更新成功、nginx -t 通过，网关路由配置哈希未变。

615 个既有站点（46:170、216:145、217:300）逐一核验：首页 200、新 gif2 脚本、正确国家标记、目标地址及 sponsored 属性全部通过。另抽查 6 站、12 个电脑/手机视口，GIF 可解码且恰好 2 帧，链接保留 ch 参数、手机底栏可关闭、无横向溢出。40 项本地行为检查通过。未点击线上广告，浏览器核验阻断统计 POST。

原方案为四国共用 12 组尺寸素材。用户随后明确要求“每个网站的广告分别设计”，并要求手机和 PC 使用不同图片。后续逐站设计属于新一阶段；本记录不代表已完成 615 套独立设计。

精确代码回退：git revert --no-edit fccdff2ba4167a7d96597949ccf9329cf0cedfa5

线上广告回退使用 scripts/promotion-more-deploy.cjs rollback HOST，检查无后续广告版本后才恢复。Nginx 原镜像、ID 和网关配置哈希保存在各主机备份目录 runtime-before.json；部署结果在 deploy-result.json。回退保留文章、文章图片、数据库和采集记录。

本地证据目录：E:/brazil_site_group/reports/promotion-more-slots-20261216。包含 tests.json、behavior-check.json、public-browser.json、origin-三台主机.json、deploy-三台主机.json 和 model-runtime-final.json。
