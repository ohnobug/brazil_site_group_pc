# 印尼 30 域名 Cloudflare DNS 核验

核验时间：中国时间 2026/12/7 15:51:29。

用户提供的 30 个域名，根域名和 www 共 60 条 A 记录在本次预检时已经全部指向 `216.128.173.106`，因此没有重复创建，也没有更新或删除任何 Cloudflare DNS 记录。60 条记录均保留原有橙云代理，TTL 为 Auto。

26 个域名的 Cloudflare 状态为 active，公网 NS 和 A 记录均通过检查。代理记录公网返回 Cloudflare IP，已根据 Cloudflare 官方 IPv4 网段核验；源站 IP 由鉴权 DNS API 单独确认。参见 [Cloudflare 代理说明](https://developers.cloudflare.com/dns/proxy-status/)。

以下 4 个 .id 的 DNS 记录已正确配置，但注册局 RDAP 和公网仍显示旧的 share-dns 名称服务器，因此 Cloudflare 状态为 pending：

- `slotlentera.id`
- `spinseruni.id`
- `slotmentari.id`
- `koinpijar.id`

应在注册商把这四个域名的 NS 替换为：

```text
amy.ns.cloudflare.com
dale.ns.cloudflare.com
```

| 域名 | A 记录数（根域名 + www） | 目标 IPv4 | 公网状态 |
| --- | ---: | --- | --- |
| reelrimba.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| kasinopijar.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| embunspin.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| slotseruni.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| tirtareel.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| putarpermata.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| cerahspin.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| koinlentera.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| kasinoaruna.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| lenterareel.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| alunslot.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| kiranaspin.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| mahkotareel.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| kasinokilau.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| reelsenja.com | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| reelnusa.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| spinpermata.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| slotaruna.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| kasinosenja.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| mahkotaspin.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| reelceria.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| kilaujackpot.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| slotlentera.id | 2 | 216.128.173.106 | 等待注册商切换 NS |
| putarhoki.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| putaremas.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| jackpotrimba.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| spinseruni.id | 2 | 216.128.173.106 | 等待注册商切换 NS |
| reelpelangi.id | 2 | 216.128.173.106 | 已激活 / 公网通过 |
| slotmentari.id | 2 | 216.128.173.106 | 等待注册商切换 NS |
| koinpijar.id | 2 | 216.128.173.106 | 等待注册商切换 NS |

`baseline.json` 保存本次发现的目标记录快照；`plan.json` 显示需要执行的新增、更新和删除均为零；`verification.json` 保存 Cloudflare 与公网核验，`registry-nameservers.json` 为注册局查询。完整私有快照保存在 `C:\Users\22815\.codex\cloudflare-dns-backups\indonesia-30-20261207\before.json`。本次没有 DNS 变更，无需 DNS 回滚。

`scripts/cloudflare-indonesia-dns.cjs` 通过进程环境读取认证，不包含令牌。此次只执行 preflight 和 verify，没有执行 apply；未变更网站或发布镜像。
