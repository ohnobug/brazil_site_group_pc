基线标签：`checkpoint/live-design-review-20261208`，已推送远端，对应提交 `ebdc24d`。

最终设计代码版本：`d7adbdc77d08f97153b48cccef26e51c13804add`。此次实现提交为 `366cd78665fca8a8766099ba7db896fdc2aebcc8`、`9ef1e990c6feefc3fd60cdf919b1a3497db50fa0`、`6968761204685522a15b1e9e04db22305e2301b3`、`a2bde9849f3e109555594964ff1b715d5fb26f74`、`d66a0187d0da8e239ade83dd35ed749cde2ffd98`、`d7adbdc77d08f97153b48cccef26e51c13804add`。收尾记录提交通过标签 `audit/live-design-review-20261208` 标识。

在干净工作区按以下精确命令回退本次代码与样式，不回退其他任务：

```powershell
git revert --no-edit audit/live-design-review-20261208 d7adbdc77d08f97153b48cccef26e51c13804add d66a0187d0da8e239ade83dd35ed749cde2ffd98 a2bde9849f3e109555594964ff1b715d5fb26f74 6968761204685522a15b1e9e04db22305e2301b3 9ef1e990c6feefc3fd60cdf919b1a3497db50fa0 366cd78665fca8a8766099ba7db896fdc2aebcc8
```

线上恢复优先复用已验证的改前 PC 镜像：

`46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:962e56373c67126290c895b612eed6c0e1d2c6dd`

通过生产版本管理器在发布锁内仅切换 PC；保留当时最新的 API 和 Admin 镜像。在切换前核对线上 PC 仍为本次版本，避免覆盖其他任务的新发布。首次发布记录见 `production-initial.json`；末次颜色及 CDN 修正见 `production.json`，含镜像摘要、范围备份位置和源内容校验。若仅回退末次颜色修正，可用已验证的中间 PC 版本 `a2bde9849f3e109555594964ff1b715d5fb26f74`。

此次不改文章、数据库、采集记录或图片。上述代码回退不会删除这些内容；数据回滚未获授权，也不需要执行。

仓库配额调整记录在 `registry-quota.json`。恢复代码无需调低配额或删除旧镜像；当前镜像占用可能已超过原 6 GiB 上限。
