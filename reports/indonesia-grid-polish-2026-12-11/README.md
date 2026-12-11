# 30 站卡片布局修复

已更新全部30个独立前台容器。使用 Website Design 和响应式布局规范保留现有三类风格，按真实内容数量修复首页、推荐、列表、工作室和主图小卡片的排版。

## 原因与改进

- Slot Purnama 实际只有2张卡片，原样式却固定3列，右侧空出436px；Bayu PG 固定4列，仅2张卡片，空出654px。图片均正常加载。
- 现在2张卡片按等宽2列铺满，1440px视口下各626px、间距28px，右侧空位均为0。
- 3张内容使用3列；更多内容按容量均衡分行，最后一行不足时自动铺满。手机、平板和桌面分别安排列数。
- 放大少量卡片的封面，统一卡片间距与阅读入口对齐；杂志型列表按实际奇偶数量决定是否使用通栏主文章。没有新增占位内容。

## 验证

107项单元及集成测试通过；30站首页四种宽度（375/768/1024/1440px）、列表与详情两种宽度共240项本地检查和240项公网检查全部通过。逐行测量左右边缘验证空列，而非仅检查截图加载。

全部513篇原生正文和177张原图重新核对通过。统一管理后台、API、旧共享PC容器的版本及容器ID保持不变，网关配置哈希保持不变。此次仅更新前台容器，没有写入内容数据库。

证据：[修改前实测](before-comparison.json)、[修改后实测](after-comparison.json)、[公网布局](browser-public.json)、[正文和原图](verify.json)、[版本清单](release-manifest.json)。

## 版本与恢复

- 检查点标签：`checkpoint/indonesia-grid-polish-20261211`，基线提交 `b05bd3fa809ba6d0c90caf27e63222cf9bcf464e`，修改前已推送。
- 界面提交：`dfd7a1bb6fee22290b66540facc2824551184266`；发布标签：`release/indonesia-grid-polish-20261211`。
- 线上原镜像逐站记录在 [snapshot.json](snapshot.json)，主机备份位于 `/opt/brazil-site-group/backups/indonesia-grid-polish-20261211`。

PC仓库中的精确撤销命令：

`git revert --no-edit dfd7a1bb6fee22290b66540facc2824551184266`

只恢复 Slot Purnama 至其之前验证过的镜像：

`python3 /opt/brazil-site-group/deploy/rollback-indonesia-grid-polish-20261211.py slotpurnama.com`

脚本仅更新选中站的镜像，发现后续版本时停止；保留其他站、后台、文章、图片、数据库和采集记录。本次没有执行回退。
