# 低流量站改版与文章发布报告

日期：2026-12-16。首批完成 24 个已有站点，每个国家 6 个；每站新增 2 篇文章，共 48 篇。

筛选口径：2026-12-15 完整日报中，启用文章模块、已有至少两个非零观察日的站点，按国家分别取 PV 最低的 6 个；刚上线、尚无完整观察日的新站暂不参与这次排名。入选站昨日 PV 为 38–79。

内网模型：Qwen4-35B-A3B。依据各站已存文章生成新的解释、比较和阅读指南，经过结构、语言、数值、正文重复度检查，以及独立的一轮来源核对。原文和图片没有删除。

本次重做首页、文章列表、栏目和文章阅读布局，使用四种版式、六套配色及各站本地语言文案；提供目录、分页、关联阅读、移动布局。仍由原来的统一后台发布和管理，24 个前端分别使用 Docker 隔离。

原有文章沿用原地址和收录限制；重复的 /articles/ 地址跳转回原文。站点地图保留原有 1,448 个网址，并加入新文章。37 篇旧文在源站抽查了 canonical、noindex 和别名跳转；本地共验证 1,579 个旧文章地址。广告和统计在 24 站均保留。

## 印度尼西亚

| 网站 | 昨日 PV | 新文章 |
|---|---:|---|
| [kasinosenja.id](https://kasinosenja.id) | 41 | [文章 1](https://kasinosenja.id/articles/editorial-4210b93f3c6e) · [文章 2](https://kasinosenja.id/articles/editorial-89f9665b7756) |
| [putaremas.id](https://putaremas.id) | 41 | [文章 1](https://putaremas.id/articles/editorial-897f3445ce43) · [文章 2](https://putaremas.id/articles/editorial-f324a3f18bd5) |
| [reelceria.id](https://reelceria.id) | 41 | [文章 1](https://reelceria.id/articles/editorial-20263f289185) · [文章 2](https://reelceria.id/articles/editorial-447b17c2b44e) |
| [slotlentera.id](https://slotlentera.id) | 42 | [文章 1](https://slotlentera.id/articles/editorial-d2c19603db7a) · [文章 2](https://slotlentera.id/articles/editorial-bf6d81dd76d6) |
| [slotmentari.id](https://slotmentari.id) | 42 | [文章 1](https://slotmentari.id/articles/editorial-147b674fe402) · [文章 2](https://slotmentari.id/articles/editorial-af4ccd256d48) |
| [putarhoki.id](https://putarhoki.id) | 44 | [文章 1](https://putarhoki.id/articles/editorial-9ffe42d23e26) · [文章 2](https://putarhoki.id/articles/editorial-11dc5aa144c0) |

## 巴西

| 网站 | 昨日 PV | 新文章 |
|---|---:|---|
| [nexopg.com.br](https://nexopg.com.br) | 38 | [文章 1](https://nexopg.com.br/articles/editorial-95fa07f50109) · [文章 2](https://nexopg.com.br/articles/editorial-5a63208b7d47) |
| [trevopg777.com.br](https://trevopg777.com.br) | 41 | [文章 1](https://trevopg777.com.br/articles/editorial-b270bd1a6bcc) · [文章 2](https://trevopg777.com.br/articles/editorial-68df812de90b) |
| [arcopg.com.br](https://arcopg.com.br) | 42 | [文章 1](https://arcopg.com.br/articles/editorial-f3f22c5158c2) · [文章 2](https://arcopg.com.br/articles/editorial-008eb2f269e3) |
| [brisa777.com.br](https://brisa777.com.br) | 45 | [文章 1](https://brisa777.com.br/articles/editorial-8bf2bae0d853) · [文章 2](https://brisa777.com.br/articles/editorial-fe7e10687f72) |
| [vivapg777.com.br](https://vivapg777.com.br) | 51 | [文章 1](https://vivapg777.com.br/articles/editorial-d9cf72208900) · [文章 2](https://vivapg777.com.br/articles/editorial-7c7f6b14d62a) |
| [velapg.com.br](https://velapg.com.br) | 53 | [文章 1](https://velapg.com.br/articles/editorial-fb6eb14597d5) · [文章 2](https://velapg.com.br/articles/editorial-a162e4eee4ab) |

## 菲律宾

| 网站 | 昨日 PV | 新文章 |
|---|---:|---|
| [perlasslots.com](https://perlasslots.com) | 70 | [文章 1](https://perlasslots.com/articles/editorial-9378200a5d4b) · [文章 2](https://perlasslots.com/articles/editorial-92f2b759f6d6) |
| [alonslots.com](https://alonslots.com) | 74 | [文章 1](https://alonslots.com/articles/editorial-e17073cd356b) · [文章 2](https://alonslots.com/articles/editorial-d9d6a8ce1bff) |
| [mutyaslots.com](https://mutyaslots.com) | 75 | [文章 1](https://mutyaslots.com/articles/editorial-48ae71df96a1) · [文章 2](https://mutyaslots.com/articles/editorial-ea7b54e79de6) |
| [harayabet.com](https://harayabet.com) | 76 | [文章 1](https://harayabet.com/articles/editorial-b3051fd9b7f9) · [文章 2](https://harayabet.com/articles/editorial-499e4d5c0371) |
| [luzonslots.com](https://luzonslots.com) | 76 | [文章 1](https://luzonslots.com/articles/editorial-aef6a96f628f) · [文章 2](https://luzonslots.com/articles/editorial-cb077b92473c) |
| [davaoslots.com](https://davaoslots.com) | 77 | [文章 1](https://davaoslots.com/articles/editorial-c040fc7a111d) · [文章 2](https://davaoslots.com/articles/editorial-89b397f2dd01) |

## 孟加拉

| 网站 | 昨日 PV | 新文章 |
|---|---:|---|
| [khulnaslots.com](https://khulnaslots.com) | 71 | [文章 1](https://khulnaslots.com/articles/editorial-6c3aa681f3ca) · [文章 2](https://khulnaslots.com/articles/editorial-8014175d270b) |
| [akashslots.com](https://akashslots.com) | 75 | [文章 1](https://akashslots.com/articles/editorial-39e7b477bba1) · [文章 2](https://akashslots.com/articles/editorial-dd4c3a84c19e) |
| [shiulibet.com](https://shiulibet.com) | 76 | [文章 1](https://shiulibet.com/articles/editorial-fd92292dd835) · [文章 2](https://shiulibet.com/articles/editorial-8099bc0db8de) |
| [polashbet.com](https://polashbet.com) | 78 | [文章 1](https://polashbet.com/articles/editorial-af8155f855f7) · [文章 2](https://polashbet.com/articles/editorial-30e37e61b4c3) |
| [bokulbet.com](https://bokulbet.com) | 79 | [文章 1](https://bokulbet.com/articles/editorial-a08b91ef1af1) · [文章 2](https://bokulbet.com/articles/editorial-8db77e659470) |
| [fagunslots.com](https://fagunslots.com) | 79 | [文章 1](https://fagunslots.com/articles/editorial-c18e92533824) · [文章 2](https://fagunslots.com/articles/editorial-2dd15e6cee1d) |

## 版本与恢复

Git 基线：checkpoint/lowtraffic-editorial-20261216（51b6373e）及 checkpoint/lowtraffic-runtime-20261216（bae066aa），均已推送。

实现提交：ca7c7a9e；旧文章地址与收录策略修正：0cfa7a2f。

线上镜像：lowtraffic-editorial:0cfa7a2fe626；镜像 ID：sha256:040022757e4053e9ce2b1d17bb20a7d3d6e3f839df78e485a282b7efc7ce9455。原 pc、API、Nginx 镜像记录在 runtime-before.json，继续保留。

代码回退仅撤销本次实现，保留数据库和文章：

```sh
git revert --no-edit 0cfa7a2fe626b0ed914f40abdaca50ae8ae1be40 ca7c7a9e7c917e6db62df11da9c5b7899ce0a8c4
```

线上样式回退复用仍在运行且已验证的原 pc:3000 应用，只改这 24 个上游，不恢复整个 managed.conf：

```sh
systemctl disable --now lowtraffic-editorial-routes.timer
python3 /opt/brazil-site-group/lowtraffic-20261216/routes.py rollback
```

文章、图片、数据库和采集记录均不随样式回退删除。

## 最终验证

24 个站均通过公网真实 Chrome 检查，状态码均为 200，手机页面无横向溢出；四个国家各抽查一篇新文章的点击、目录、canonical 和广告。源站另外验证了全部 48 篇新文章。24 个统计脚本和国家广告均保留。

24 个新前端健康运行，路由维护定时器已启用且重复执行不产生改动；被替代的初版 24 个前端已停止以释放内存，镜像和恢复记录保留。统一后台确认原 24 个站、201 个分类、1,603 条文章及 1,603 条发布记录内容未变。
