# 60站设计调整发布记录（2026-12-09）

状态：60站已发布并验证。逐站编排目录、多栏资料、封面拼贴、品牌侧栏、图片索引及章节阅读，导航、列表和阅读框架配套。共享基础图文组件；实际差异见桌面、手机和内容页截图，不以配置名称数量作为视觉验收证据。

DouPHP学习记录位于 E:/brazil_site_group/reports/douphp-design-study-2026-12-08。逐站设计对应见 DESIGN-MAP.md。本次保留所有原生文章、授权源图、URL和独立统计，不修改其他55站及TelaMundo。

验证：118项既有测试、240个本地视口场景、120个公网浏览器场景通过。隔离镜像与生产均验证 1598 篇原生全文、1420 张源图校验值、60个独立Umami ID和55个旧站。公网检查屏蔽统计请求并使用DNT，避免制造访问量。

PC镜像：46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:476287a5bc03ab3c9c773d25c6ca0949cf9cefaf。
发布前镜像：46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:7de1c302d07d0d97215bc4f99412e2d428aa5179。
Admin/API保持原版本，具体镜像、摘要及服务器备份目录见 production.json；没有数据库迁移或数据回滚。

基线提交1fc084958a3cd5d29c94c9938814a2acff936bed，标签 checkpoint/sixty-distinct-design-20261209 已在大改前推送。运行时发布提交476287a5bc03ab3c9c773d25c6ca0949cf9cefaf，辅助脚本和验证记录另存于工作分支。

## 保留内容的恢复

已通过反向补丁检查，精确回退本任务代码及辅助脚本：

```sh
git revert --no-edit 93c22f33127eef6a2269954522e884f0597f2c79 476287a5bc03ab3c9c773d25c6ca0949cf9cefaf b53bec281f58c5a3f1746d35d8ad2ea3df99b87d 2841b0ca4cf6801c7807b6f6cba9672c964fb7fb fbc4cc05931b9ce2778e678e2be5cb88bf6a9227 3e7ce8953d63976827c8f5d40da05c54aa4520a6
```

线上优先复用发布前已验证镜像，仅更换PC。保留文章、图片、数据库与采集记录。若线上已有后续任务发布，先合并其变更再构建恢复版本，不能直接覆盖。服务器发布前备份：/opt/brazil-site-group/backups/sixty-distinct-design-20261209/release-20261209T024758Z。

图册：E:/brazil_site_group/reports/sixty-distinct-design-2026-12-09/index.html；改版前图册保留于 E:/brazil_site_group/reports/sixty-homepages-2026-12-09/index.html。
