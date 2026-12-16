# 广告素材与可见性修复：完成记录

四国素材已替换到三台服务器：印尼 K234.TOP、菲律宾 A45.APP、孟加拉 600VIP.COM、巴西 H456.COM。目标链接及 ch 参数保留。

发现并修复了部分模板的主广告被插进默认关闭的 CMS 折叠区的问题。新脚本避开关闭的 details、隐藏和 inert 容器；正文广告提高到标题后或首个长段落后。没有增加并发广告数量。

新图由内置 imagegen 生成，PNG 与质量 92 的 WebP 均保存在 public/promotions-20261216，详细提示词在同目录 prompts-brand-refresh.json。四张图片均为 2172×724。

24 个本地浏览器用例通过，覆盖四国、首页/文章页、三种旧广告模式、延迟统计、冒泡被阻止的点击和关闭的折叠区；没有发送真实点击事件。

公网复核了原来隐藏广告的 pgshapla.com、spinsulyap.com，以及 perlasslots.com、fichacarioca.com、akashslotsbd.com：均为 200，主广告可见、图片加载正常、手机无横向溢出。

上线前 2704 次曝光事件对应 1864 个访问、465 个站；点击记录为 0。约 80% 曝光被识别为美国。统计尚未剔除测试、代理及自动访问，不能直接当作真实客户数，也不能据此保证换图后点击率提升。新事件记录品牌、素材版本和位置，后续可分开比较。

基线标签 checkpoint/promotion-brand-refresh-20261216（3441bfa），素材提交 cc1b2c04410ddaa9c9aefda5e9e4eb48a823ee57，可见性修复 54dc1e5d03bc394ea3c57def311940a9e08c1ec2。

完整广告版本代码回退（会恢复旧素材与旧位置行为）：

```sh
git revert --no-edit 54dc1e5d03bc394ea3c57def311940a9e08c1ec2 cc1b2c04410ddaa9c9aefda5e9e4eb48a823ee57
```

每台主机的备份目录保存了 14 个广告文件的原版本及 Nginx 镜像。工具 rollback 仅还原这些广告文件，并检查没有后续广告版本覆盖；不会恢复 managed.conf，不影响文章、图片库、数据库、前 24 站和后续 50 站改版。日常调整素材应继续保留已验证的可见性修复。

## 素材与提示词文件

内置 imagegen 生成，生成后复制到当前项目，原始生成文件保留。WebP 只进行了质量 92 的格式编码。

- [印尼 PNG](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/id.png) · [WebP](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/id.webp)
- [菲律宾 PNG](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/ph.png) · [WebP](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/ph.webp)
- [孟加拉 PNG](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/bd.png) · [WebP](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/bd.webp)
- [巴西 PNG](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/br.png) · [WebP](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/br.webp)
- [完整提示词与参考图记录](C:/Users/22815/.codex/worktrees/promotion-refresh-20261216/pc/public/promotions-20261216/prompts-brand-refresh.json)
