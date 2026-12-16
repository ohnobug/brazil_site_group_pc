# 新增垫底 50 站：改版与文章发布报告

已完成并上线 50 个站，每站新增 2 篇文章，共 100 篇。连同此前 24 个站，合计 74 站、148 篇新增文章。

筛选口径：2026-12-15 完整日报，排除已处理 24 站，在已启用文章、已有正式路由且发布早于统计日开始的站点中，按 PV、访问数、域名依次全局排序。入选 PV 为 29–113，刚上线尚无完整统计日的站点不作为零流量参与排名。

本批包括印尼 11、巴西 7、菲律宾 15、孟加拉 17 个。沿用现有部署：47 站在 216.128.173.106，3 站在 46.250.237.49；继续使用原有后台，每站新增独立 Docker 前端。

文章由内网 Qwen4-35B-A3B 生成并经过结构、语言、数值、正文重复度和来源复核。Rota dos Jogos 和 Universo Giro 的部分归档只有标题，新文采用财经新闻阅读、篮球资料核对等主题，不凭空补写市场结果或赛果；Cine Tela Viva 按现有综合资讯栏目的文化内容写作。两个没有分类的站点补了阅读与来源分类。

重做首页、栏目、文章阅读布局，保留原路径与收录限制。旧功能页和资源继续由原应用提供，以保留播放、搜索、球队等功能。原 2147 条文章、2147 条发布记录、348 个分类和50个站点资料均保持不变。新素材和可见性修复已由独立广告版本部署，本批前端继承该广告接入。

验证：50 个公网 Chrome 首页均为 200，手机无横向溢出，八篇新文完成浏览器检查；源站检查全部 100 篇新文；本地验证 2100 个旧文章路径，16 张响应式截图无损坏的已加载图片，站点地图保留 1972 个原有网址。50 个新容器及前 24 个容器均健康，路由定时器启用且幂等。

## 印度尼西亚

| 网站 | 昨日 PV | 服务器 | 新文章 |
|---|---:|---|---|
| [kilaujackpot.id](https://kilaujackpot.id) | 45 | 216.128.173.106 | [文章1](https://kilaujackpot.id/articles/editorial-ea7e9862d209) · [文章2](https://kilaujackpot.id/articles/editorial-3cdbe06fa9e4) |
| [jackpotrimba.id](https://jackpotrimba.id) | 45 | 216.128.173.106 | [文章1](https://jackpotrimba.id/articles/editorial-457dc0dae0b0) · [文章2](https://jackpotrimba.id/articles/editorial-2f6d10e93a19) |
| [mahkotaspin.id](https://mahkotaspin.id) | 46 | 216.128.173.106 | [文章1](https://mahkotaspin.id/articles/editorial-d2c19603db7a) · [文章2](https://mahkotaspin.id/articles/editorial-3710030ed1b8) |
| [koinpijar.id](https://koinpijar.id) | 46 | 216.128.173.106 | [文章1](https://koinpijar.id/articles/editorial-8464d5490e28) · [文章2](https://koinpijar.id/articles/editorial-ddd868013a1c) |
| [spinseruni.id](https://spinseruni.id) | 47 | 216.128.173.106 | [文章1](https://spinseruni.id/articles/editorial-607189cb9368) · [文章2](https://spinseruni.id/articles/editorial-73ed70dd15f3) |
| [reelpelangi.id](https://reelpelangi.id) | 49 | 216.128.173.106 | [文章1](https://reelpelangi.id/articles/editorial-b5ac8a4d5944) · [文章2](https://reelpelangi.id/articles/editorial-57c162c161a4) |
| [spinpermata.id](https://spinpermata.id) | 63 | 216.128.173.106 | [文章1](https://spinpermata.id/articles/editorial-9b4808a973e6) · [文章2](https://spinpermata.id/articles/editorial-b84c894fa61a) |
| [reelnusa.id](https://reelnusa.id) | 83 | 216.128.173.106 | [文章1](https://reelnusa.id/articles/editorial-20263f289185) · [文章2](https://reelnusa.id/articles/editorial-447b17c2b44e) |
| [koinseroja.com](https://koinseroja.com) | 107 | 46.250.237.49 | [文章1](https://koinseroja.com/articles/editorial-e9846c21dda0) · [文章2](https://koinseroja.com/articles/editorial-9ce31e4bcd01) |
| [pradanareel.com](https://pradanareel.com) | 109 | 46.250.237.49 | [文章1](https://pradanareel.com/articles/editorial-2982f67e4d94) · [文章2](https://pradanareel.com/articles/editorial-c6592ad1ec1f) |
| [reelmahitala.com](https://reelmahitala.com) | 111 | 46.250.237.49 | [文章1](https://reelmahitala.com/articles/editorial-6f58635c7b3b) · [文章2](https://reelmahitala.com/articles/editorial-7859881df62b) |

## 巴西

| 网站 | 昨日 PV | 服务器 | 新文章 |
|---|---:|---|---|
| [rotadosjogos.com.br](https://rotadosjogos.com.br) | 29 | 216.128.173.106 | [文章1](https://rotadosjogos.com.br/articles/editorial-233a4b581a88) · [文章2](https://rotadosjogos.com.br/articles/editorial-9f356aaa5321) |
| [pulsopg.com.br](https://pulsopg.com.br) | 59 | 216.128.173.106 | [文章1](https://pulsopg.com.br/articles/editorial-7d80291b2258) · [文章2](https://pulsopg.com.br/articles/editorial-c98ddb4ed256) |
| [luapg777.com.br](https://luapg777.com.br) | 64 | 216.128.173.106 | [文章1](https://luapg777.com.br/articles/editorial-9a1f32474822) · [文章2](https://luapg777.com.br/articles/editorial-9b93f5a6811d) |
| [ritmo777.com.br](https://ritmo777.com.br) | 64 | 216.128.173.106 | [文章1](https://ritmo777.com.br/articles/editorial-02b698b864f5) · [文章2](https://ritmo777.com.br/articles/editorial-e3ef909e1120) |
| [brilhopg.com.br](https://brilhopg.com.br) | 72 | 216.128.173.106 | [文章1](https://brilhopg.com.br/articles/editorial-bdcb41546410) · [文章2](https://brilhopg.com.br/articles/editorial-0363f5f83756) |
| [cinetelaviva.com.br](https://cinetelaviva.com.br) | 101 | 216.128.173.106 | [文章1](https://cinetelaviva.com.br/articles/editorial-2c5a3cfa9590) · [文章2](https://cinetelaviva.com.br/articles/editorial-673830c16318) |
| [universogiro.com.br](https://universogiro.com.br) | 104 | 216.128.173.106 | [文章1](https://universogiro.com.br/articles/editorial-1449c2563c36) · [文章2](https://universogiro.com.br/articles/editorial-14df0c01bdd7) |

## 菲律宾

| 网站 | 昨日 PV | 服务器 | 新文章 |
|---|---:|---|---|
| [ligayaslots.com](https://ligayaslots.com) | 78 | 216.128.173.106 | [文章1](https://ligayaslots.com/articles/editorial-528e3d5a58ca) · [文章2](https://ligayaslots.com/articles/editorial-01de89dc54a3) |
| [saganaslots.com](https://saganaslots.com) | 79 | 216.128.173.106 | [文章1](https://saganaslots.com/articles/editorial-695bf4f45a9b) · [文章2](https://saganaslots.com/articles/editorial-f5c5ca1e2c24) |
| [silakbobet.com](https://silakbobet.com) | 79 | 216.128.173.106 | [文章1](https://silakbobet.com/articles/editorial-c7344647ad8b) · [文章2](https://silakbobet.com/articles/editorial-4f5e47835386) |
| [cebuslots.com](https://cebuslots.com) | 80 | 216.128.173.106 | [文章1](https://cebuslots.com/articles/editorial-f2b58cd623b8) · [文章2](https://cebuslots.com/articles/editorial-6ebcb357fa11) |
| [kislapslots.com](https://kislapslots.com) | 80 | 216.128.173.106 | [文章1](https://kislapslots.com/articles/editorial-20f81b53fff1) · [文章2](https://kislapslots.com/articles/editorial-7a9e34bc81ba) |
| [pinasslots.com](https://pinasslots.com) | 83 | 216.128.173.106 | [文章1](https://pinasslots.com/articles/editorial-7afd4cc666dd) · [文章2](https://pinasslots.com/articles/editorial-2b923b9a4645) |
| [bituinslots.com](https://bituinslots.com) | 84 | 216.128.173.106 | [文章1](https://bituinslots.com/articles/editorial-762456386ca9) · [文章2](https://bituinslots.com/articles/editorial-4707383b1a7d) |
| [hiyasslots.com](https://hiyasslots.com) | 85 | 216.128.173.106 | [文章1](https://hiyasslots.com/articles/editorial-e4f834e32c61) · [文章2](https://hiyasslots.com/articles/editorial-05f06d1812ea) |
| [dilagslots.com](https://dilagslots.com) | 88 | 216.128.173.106 | [文章1](https://dilagslots.com/articles/editorial-a82efb12e68c) · [文章2](https://dilagslots.com/articles/editorial-b457d09cd841) |
| [sinagslots.com](https://sinagslots.com) | 90 | 216.128.173.106 | [文章1](https://sinagslots.com/articles/editorial-3869febef3ef) · [文章2](https://sinagslots.com/articles/editorial-8aca10486faf) |
| [talaslots.com](https://talaslots.com) | 94 | 216.128.173.106 | [文章1](https://talaslots.com/articles/editorial-5ba21aeaab9d) · [文章2](https://talaslots.com/articles/editorial-5904f28eb0c6) |
| [himigbet.com](https://himigbet.com) | 101 | 216.128.173.106 | [文章1](https://himigbet.com/articles/editorial-f7edda747990) · [文章2](https://himigbet.com/articles/editorial-e728a92ee56a) |
| [habagatbet.com](https://habagatbet.com) | 105 | 216.128.173.106 | [文章1](https://habagatbet.com/articles/editorial-e2bb9caad33c) · [文章2](https://habagatbet.com/articles/editorial-3f4a0f050c1a) |
| [hirangbet.com](https://hirangbet.com) | 107 | 216.128.173.106 | [文章1](https://hirangbet.com/articles/editorial-452a2acf4c3e) · [文章2](https://hirangbet.com/articles/editorial-64e59203926d) |
| [amihanbet.com](https://amihanbet.com) | 112 | 216.128.173.106 | [文章1](https://amihanbet.com/articles/editorial-f7a811860d9f) · [文章2](https://amihanbet.com/articles/editorial-bb4d194831be) |

## 孟加拉

| 网站 | 昨日 PV | 服务器 | 新文章 |
|---|---:|---|---|
| [rupalibet.com](https://rupalibet.com) | 79 | 216.128.173.106 | [文章1](https://rupalibet.com/articles/editorial-ccfa07fa76dc) · [文章2](https://rupalibet.com/articles/editorial-f171399eaf4a) |
| [rangpurslots.com](https://rangpurslots.com) | 80 | 216.128.173.106 | [文章1](https://rangpurslots.com/articles/editorial-8527b6e3f845) · [文章2](https://rangpurslots.com/articles/editorial-4c681c3a827b) |
| [bijoyslots.com](https://bijoyslots.com) | 81 | 216.128.173.106 | [文章1](https://bijoyslots.com/articles/editorial-23997c24db5a) · [文章2](https://bijoyslots.com/articles/editorial-e6944ba65cde) |
| [dhakaslots.com](https://dhakaslots.com) | 83 | 216.128.173.106 | [文章1](https://dhakaslots.com/articles/editorial-1844b6191b1c) · [文章2](https://dhakaslots.com/articles/editorial-503600707cc8) |
| [nodislots.com](https://nodislots.com) | 83 | 216.128.173.106 | [文章1](https://nodislots.com/articles/editorial-e62eea495ab4) · [文章2](https://nodislots.com/articles/editorial-bd5820f01bab) |
| [jhilikbet.com](https://jhilikbet.com) | 83 | 216.128.173.106 | [文章1](https://jhilikbet.com/articles/editorial-ba39651e183b) · [文章2](https://jhilikbet.com/articles/editorial-e8b9127bcf10) |
| [meghnaslots.com](https://meghnaslots.com) | 85 | 216.128.173.106 | [文章1](https://meghnaslots.com/articles/editorial-b0b95f4fd8fe) · [文章2](https://meghnaslots.com/articles/editorial-5713ca45e7b9) |
| [jochhonabet.com](https://jochhonabet.com) | 92 | 216.128.173.106 | [文章1](https://jochhonabet.com/articles/editorial-612678e1bb7b) · [文章2](https://jochhonabet.com/articles/editorial-84d0da3bcce7) |
| [padmaslots.com](https://padmaslots.com) | 93 | 216.128.173.106 | [文章1](https://padmaslots.com/articles/editorial-26aac3f54a64) · [文章2](https://padmaslots.com/articles/editorial-dc5ecf773fbc) |
| [rupshaslots.com](https://rupshaslots.com) | 95 | 216.128.173.106 | [文章1](https://rupshaslots.com/articles/editorial-9ecf8fa20b5d) · [文章2](https://rupshaslots.com/articles/editorial-19bc5cf29c13) |
| [chomokslots.com](https://chomokslots.com) | 95 | 216.128.173.106 | [文章1](https://chomokslots.com/articles/editorial-1c469ef7d457) · [文章2](https://chomokslots.com/articles/editorial-fa2423a5a4f9) |
| [shonarbet.com](https://shonarbet.com) | 98 | 216.128.173.106 | [文章1](https://shonarbet.com/articles/editorial-cde3dfdd5b2c) · [文章2](https://shonarbet.com/articles/editorial-2332afab7c9f) |
| [jamunaslots.com](https://jamunaslots.com) | 102 | 216.128.173.106 | [文章1](https://jamunaslots.com/articles/editorial-6f186319d2d9) · [文章2](https://jamunaslots.com/articles/editorial-2c5976da3085) |
| [sobujslots.com](https://sobujslots.com) | 104 | 216.128.173.106 | [文章1](https://sobujslots.com/articles/editorial-2307e3f157cb) · [文章2](https://sobujslots.com/articles/editorial-d73f0a6c6ca4) |
| [notunslots.com](https://notunslots.com) | 109 | 216.128.173.106 | [文章1](https://notunslots.com/articles/editorial-84f69c2cc097) · [文章2](https://notunslots.com/articles/editorial-a85ef9fbc8a7) |
| [shonaslots.com](https://shonaslots.com) | 110 | 216.128.173.106 | [文章1](https://shonaslots.com/articles/editorial-312f91fc15d4) · [文章2](https://shonaslots.com/articles/editorial-27f67dc40d77) |
| [jhinukbet.com](https://jhinukbet.com) | 113 | 216.128.173.106 | [文章1](https://jhinukbet.com/articles/editorial-8f76b5a1eb11) · [文章2](https://jhinukbet.com/articles/editorial-16ccea0f6aa8) |

## 版本与恢复

基线：checkpoint/lowtraffic-next50-20261216（8f95690）。实现提交 9db21282d22801834be7a153a2abd96c71d6a478。两台服务器镜像与原镜像身份见 verification-summary.json、runtime-before.json。

每台受影响主机可仅恢复本批上游；不恢复整个 managed.conf，不影响此前 24 站或广告新版本：

```sh
systemctl disable --now lowtraffic50-editorial-routes.timer
python3 /opt/brazil-site-group/lowtraffic50-20261216/routes.py rollback
```

这会复用一直保留的原应用，包括三站原有独立印尼应用。文章、图片、数据库和采集记录保持不变。精确的 Git 代码恢复命令另见 RECOVERY.md。
