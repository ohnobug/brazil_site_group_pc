# 印尼第三批 30 站上线记录

30 个域名已上线至 46.250.237.49，逐站分配未被两套现有环境使用的内容来源。正文和导航采用印尼语 id-ID，面向印度尼西亚读者，时区 Asia/Jakarta。每站拥有独立 Docker 前台容器，文章、分类、广告、发布和统计接入 46.250.237.49 原有统一后台、API 与数据库。

## 设计与内容

采用 Website Design 的 design-direction、page-design 规范重写：三类设计各 10 站，含不同配色、版式组合及 30 个站名与几何标识。深色专题使用轨道式首屏和框式卡片；暖色杂志使用衬线标题、纸张图形和开放式卡片；清爽目录采用分栏索引、方角与横向阅读列表。手机布局另作编排，卡片按实际数量填满可用行。

页面模板和 CSS 由新前台实现，站名和几何标识独立设计，未加载源站脚本。368 个去重内容页经翻译与地区编辑后，作为原生文章发布；源站的运营身份、巴西地区支付和促销承诺已调整为信息性说明。837 张采集图片作为参考资料保留来源与 SHA-256 台账。图片按站点保存在主机持久目录，单站只读挂载自己的文件夹，代码更新与恢复不会删除图片或正文。

## 验收

- CI 类型检查、构建及 119 项测试通过，部署镜像来自独立构建任务，DEPLOY=false。
- 本地首页 120 次、内页 120 次及 320px 窄屏 60 次检查通过；公网首页 60 次、内页 120 次检查通过。
- 公网 30 个主域名与 www、HTTPS、HTTP 跳转、368 个页面、338 条旧路径、搜索、404、robots/sitemap 通过；目标主机上 60 个主域名/www 的 TLS 握手也通过标准证书验证。
- 837 张图片在容器端逐张校验；30 个容器均 healthy、非 root、只读根文件系统、无主机端口发布，均固定自己的域名。
- 原有 55 个容器 ID 与镜像均保持不变；原有 44 个站点、214 个分类、528 篇文章及发布记录、44 个统计绑定通过逐记录摘要核对。45 个原有公网入口通过。
- 关键文字和按钮配色对比检查通过。既有证书续期定时器保持 enabled/active。

证据：[公网路径](public-verify.json)、[公网首页](browser-public.json)、[公网内页](browser-inner-public.json)、[原生发布与原记录保留](native-verify.json)、[容器验收](deploy-candidate.json)、[原容器保留](deploy-preserved.json)、[CI](ci-validation.json)、[来源与内容检查](regional-content-quality.json)、[图片台账](media-manifest.json)。

## 逐站映射

| 新域名 | 内容参考源 | 设计方向 | 页面 | 独立服务 |
| --- | --- | --- | ---: | --- |
| [reelkemuning.com](https://reelkemuning.com/) | riogame.com.br | 深色专题 Observatory | 12 | `indo3-reelkemuning` |
| [reelseroja.com](https://reelseroja.com/) | tt99.com.br | 暖色杂志 Botanical | 11 | `indo3-reelseroja` |
| [reeltambora.com](https://reeltambora.com/) | 36tbet.com.br | 清爽目录 Dispatch | 12 | `indo3-reeltambora` |
| [reelsamirana.com](https://reelsamirana.com/) | 6161bet.com.br | 深色专题 Observatory | 11 | `indo3-reelsamirana` |
| [reelsuralaya.com](https://reelsuralaya.com/) | gata777.com.br | 暖色杂志 Botanical | 11 | `indo3-reelsuralaya` |
| [reelmahitala.com](https://reelmahitala.com/) | ctc777.com.br | 清爽目录 Dispatch | 11 | `indo3-reelmahitala` |
| [spinsamirana.com](https://spinsamirana.com/) | 54999bet.com.br | 深色专题 Observatory | 12 | `indo3-spinsamirana` |
| [putarkemuning.com](https://putarkemuning.com/) | bz788.com.br | 暖色杂志 Botanical | 11 | `indo3-putarkemuning` |
| [putartambora.com](https://putartambora.com/) | 36t.com.br | 清爽目录 Dispatch | 12 | `indo3-putartambora` |
| [kasinoaksara.com](https://kasinoaksara.com/) | lnbet.com.br | 深色专题 Observatory | 12 | `indo3-kasinoaksara` |
| [kasinosembada.com](https://kasinosembada.com/) | 6ztop.com.br | 暖色杂志 Botanical | 12 | `indo3-kasinosembada` |
| [slotwirama.com](https://slotwirama.com/) | 77kkbet.com.br | 清爽目录 Dispatch | 11 | `indo3-slotwirama` |
| [slotprabaswara.com](https://slotprabaswara.com/) | q6q6.com.br | 深色专题 Observatory | 17 | `indo3-slotprabaswara` |
| [slotsembada.com](https://slotsembada.com/) | 6666tiger.com.br | 暖色杂志 Botanical | 11 | `indo3-slotsembada` |
| [koincempaka.com](https://koincempaka.com/) | bet160.com.br | 清爽目录 Dispatch | 11 | `indo3-koincempaka` |
| [koinseroja.com](https://koinseroja.com/) | 98brl.com.br | 深色专题 Observatory | 17 | `indo3-koinseroja` |
| [jackpotkenari.com](https://jackpotkenari.com/) | luck199.com.br | 暖色杂志 Botanical | 11 | `indo3-jackpotkenari` |
| [jackpottambora.com](https://jackpottambora.com/) | okjogo.com.br | 清爽目录 Dispatch | 11 | `indo3-jackpottambora` |
| [betkemuning.com](https://betkemuning.com/) | pggo.com.br | 深色专题 Observatory | 11 | `indo3-betkemuning` |
| [betseroja.com](https://betseroja.com/) | tela777.com.br | 暖色杂志 Botanical | 11 | `indo3-betseroja` |
| [nirmalaspin.com](https://nirmalaspin.com/) | 7fjogo.com.br | 清爽目录 Dispatch | 12 | `indo3-nirmalaspin` |
| [merantireel.com](https://merantireel.com/) | ebapg.com.br | 深色专题 Observatory | 11 | `indo3-merantireel` |
| [serojareel.com](https://serojareel.com/) | fcdog.com.br | 暖色杂志 Botanical | 11 | `indo3-serojareel` |
| [tarunareel.com](https://tarunareel.com/) | cuc777.com.br | 清爽目录 Dispatch | 17 | `indo3-tarunareel` |
| [nayakaspin.com](https://nayakaspin.com/) | 776bet.com.br | 深色专题 Observatory | 11 | `indo3-nayakaspin` |
| [pradanareel.com](https://pradanareel.com/) | 668e.com.br | 暖色杂志 Botanical | 17 | `indo3-pradanareel` |
| [embunreel.com](https://embunreel.com/) | 2216bet.com.br | 清爽目录 Dispatch | 12 | `indo3-embunreel` |
| [slotgemintang.com](https://slotgemintang.com/) | 48x.com.br | 深色专题 Observatory | 11 | `indo3-slotgemintang` |
| [kasinosemarak.com](https://kasinosemarak.com/) | bet7game.com.br | 暖色杂志 Botanical | 11 | `indo3-kasinosemarak` |
| [harimaureel.com](https://harimaureel.com/) | tftf.com.br | 清爽目录 Dispatch | 17 | `indo3-harimaureel` |

## 版本与恢复

大改前已推送检查点 `checkpoint/indonesia-batch3-20261212`（c88da0c）。实现提交 `5f6bbbcbb2993cce89dfc833c8dc7f37b693ca3e`，搜索框对比修正与前台发布版本 `02f09ce4a73023b6083bede391f186378d2eefa8`。发布标签为 `release/indonesia-batch3-20261212`。

线上镜像：`46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:02f09ce4a73023b6083bede391f186378d2eefa8`。

镜像 ID：`sha256:e997e5df02d1deeee516a72535654e760d173b595087b988c13dbcc510d9506e`。

原有管理服务镜像：

- brazil-site-group-admin-1: `46.250.237.49:8443/brazil-site-group/brazil-site-group-admin:95fe26adaff77d4e2b518854e49f19214beb822f`
- brazil-site-group-api-1: `46.250.237.49:8443/brazil-site-group/brazil-site-group-api:16c28988ed32217d829f2c021482d82d7a38bbcf`
- brazil-site-group-pc-1: `46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:1cf3576d8e40aad841244830c2bf79f201e0e0f2`

上线前主机检查点与发布资料位于 `/opt/brazil-site-group/backups/indonesia-batch3-20261212`。网关新增部分以独立批次标记追加，保留原配置前缀。持久图片位于 `/opt/brazil-site-group/media/indonesia-batch3-20261212`。

仅将一个新站切换到已验证的基础阅读视图：

```sh
python3 /opt/brazil-site-group/deploy/rollback-indonesia-batch3-20261212.py reelkemuning.com
```

恢复丰富视图时在同一命令末尾添加 `rich`。脚本只重建选中服务，检查其仍使用本次验证镜像，遇到后续独立发布时停止；保留文章、图片、数据库、统计绑定和采集记录。30 个基础阅读视图已在相同发布镜像验证，本次没有执行线上回退。

只撤销本次前台源码（不执行数据库或图片回滚）的精确 Git 命令：

```sh
git revert --no-edit 02f09ce4a73023b6083bede391f186378d2eefa8 5f6bbbcbb2993cce89dfc833c8dc7f37b693ca3e
```

此命令撤销新增的源码入口；线上恢复优先使用上方按单站切换视图的已验证方案。不要将无关项目或其他任务的发布一并回退。
