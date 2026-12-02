# Cine Tela Viva — 巴西葡语新闻门户

## 设计与范围

参考 https://www.bbc.com/news/topics/cmj34zmw77wt 的 Brazil 专题。保留黑白报刊式导航、左侧日期、中间标题摘要、右侧图片和分隔线，使用独立 Cine Tela Viva 品牌。浏览语言 pt-BR，日期时区 America/Sao_Paulo。新闻列表、分类、视频筛选、搜索、分页、阅读、来源与政策页均为 SSR，文章继续读取按域名隔离的统一后台。

参考内容为注明来源和日期的简短选读，不镜像 BBC 全文，不声称实时更新，摘要详情 noindex 且不进入 sitemap。后台新发布完整文章正常索引。

## 大改前检查点

- 基线提交：`f5b9ad9f87f94f46dacce7bd1eab099b16989b0f`，父版本 `cf968ec`。
- 标签：`baseline/cinetelaviva.com.br/20261202`。
- 检查点分支：`checkpoint/cinetelaviva-20261202`，已连同标签推送。
- 隔离工作区：`C:/Users/22815/.codex/worktrees/cinetelaviva-bbc-br/pc`；共享脏工作区未改动。

## 发布前生产状态

2026-12-02 读取服务器记录：

- PC：`4ad93dd489ae81331de99203a116e572a47f40d0`
- API：`22ad04457bfd687865b7f53f64a74a1b64723533`
- Admin：`d9fc4db8d42ab552abd99e780826f6f1a41907c9`

发布仅选择 SERVICES=pc，并在发布前重新读取状态。镜像恢复须核对后续是否有其他 PC 发布，避免覆盖并行任务。代码/样式回退保留文章、图片、数据库与采集记录。

## 域名检查

注册局 RDAP 返回 active，注册时间 2026-12-02T03:42:18Z，到期时间 2027-12-02T03:42:18Z。现有九个业务站未使用此域名。初查 apex/www 无 A 记录，用户已表示会设置 DNS；目标生产地址 216.128.173.106。
