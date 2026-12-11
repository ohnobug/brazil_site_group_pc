# 印尼 30 站上线与设计改进记录

已部署至 46.250.237.49。每站使用独立 Docker 前台容器，可分别启停、更新和恢复；30 站共同接入[原有统一管理后台](https://46.250.237.49/brazil-admin/)、同一 API 和数据库。站点使用印尼语 id-ID，面向印度尼西亚读者，时区 Asia/Jakarta。

## 实际设计

参考 12 月 8 日采集的 DouPHP 设计学习资料，并使用 Website Design 规范重新实现。三类整站架构各 10 站，含十二种局部排版组合、十五组配色及三十个自绘品牌图形；不是三十套完全独立的模板。专题型、目录型和杂志型的导航、首屏、列表与详情结构存在实际差异，手机视图重新编排。[具体应用与边界](DOUPHP-DESIGN.md)。带旧品牌角标图片的展示处理及三站独立更新记录见[图片复核](ART-REVIEW.md)。

未引入内容源站或 DouPHP 的 CSS、JS、演示业务资料、虚构评价与经营数字。保留 513 个原生内容页、177 张源图片和完整来源台账；[设计来源核查](design-provenance.json)、[内容核查](regional-content-quality.json)、[全文与图片来源](provenance.json)。

## 验收

- 107 项单元及集成测试通过；Jenkins 构建、类型检查通过。
- 本地首页四种尺寸 120/120、列表与详情两种尺寸 120/120；公网首页 60/60、列表与详情 120/120。
- 公网 30 个 apex/www、HTTPS、HTTP 跳转、513 个页面、483 条旧路径、搜索、404、robots/sitemap 验证通过。
- 30 容器均 healthy，固定自己的域名、只读文件系统、非 root 运行且不发布主机端口；各自接入已有 API。177 张图片逐个校验 SHA-256，30 个独立统计绑定核对通过。
- 原有 14 个原生站身份和启用状态保留，原有 15 篇文章和发布记录、9 个分类、14 个统计绑定数量不变。原有 15 个公网入口（含独立应用）均返回 200。旧共享 PC 和 API 镜像未变；统一 Admin 仅增加印尼语选项。
- 重点文本颜色组合 270 项对比度通过；这不是完整 WCAG 审计。30 份 apex/www 证书已配置，沿用既有证书续期任务。

原始证据：[容器与完整正文](deploy-candidate.json)、[公网路径](public-verification.json)、[公网首页](browser-public.json)、[公网内页](browser-inner-public.json)、[保留旧系统](deploy-preserved.json)、[镜像与健康状态](deploy-snapshot.json)。

## 逐站映射

| 新域名 | 内容参考源 | 设计方向 | 页面 | 独立容器 |
| --- | --- | --- | ---: | --- |
| [arenjackpot.com](https://arenjackpot.com/) | bkbetbet.com.br | 专题型 Arcade | 18 | brazil-indo2-indo2-arenjackpot-1 |
| [bayupg.com](https://bayupg.com/) | 67betbet.com.br | 目录型 Catalog | 17 | brazil-indo2-indo2-bayupg-1 |
| [betangin.com](https://betangin.com/) | mgbetbet.com.br | 杂志型 Journal | 18 | brazil-indo2-indo2-betangin-1 |
| [betkenanga.com](https://betkenanga.com/) | 55ubet.com.br | 专题型 Arcade | 17 | brazil-indo2-indo2-betkenanga-1 |
| [betkencana.com](https://betkencana.com/) | vodkapg.com.br | 目录型 Catalog | 17 | brazil-indo2-indo2-betkencana-1 |
| [damarspin.com](https://damarspin.com/) | csc777.com.br | 杂志型 Journal | 18 | brazil-indo2-indo2-damarspin-1 |
| [danaupg.com](https://danaupg.com/) | 551xbet.com.br | 专题型 Arcade | 17 | brazil-indo2-indo2-danaupg-1 |
| [intanspin.com](https://intanspin.com/) | 122bet.com.br | 目录型 Catalog | 11 | brazil-indo2-indo2-intanspin-1 |
| [jatikasino.com](https://jatikasino.com/) | ceia777.com.br | 杂志型 Journal | 18 | brazil-indo2-indo2-jatikasino-1 |
| [jawapg.com](https://jawapg.com/) | 571betbet.com.br | 专题型 Arcade | 17 | brazil-indo2-indo2-jawapg-1 |
| [kasinorasi.com](https://kasinorasi.com/) | 5g5g.com.br | 目录型 Catalog | 17 | brazil-indo2-indo2-kasinorasi-1 |
| [kasturibet.com](https://kasturibet.com/) | sofa777.com.br | 杂志型 Journal | 18 | brazil-indo2-indo2-kasturibet-1 |
| [koinbanyu.com](https://koinbanyu.com/) | bet3333bet.com.br | 专题型 Arcade | 18 | brazil-indo2-indo2-koinbanyu-1 |
| [koinmeranti.com](https://koinmeranti.com/) | braqg.com.br | 目录型 Catalog | 18 | brazil-indo2-indo2-koinmeranti-1 |
| [koinrasi.com](https://koinrasi.com/) | e67.com.br | 杂志型 Journal | 18 | brazil-indo2-indo2-koinrasi-1 |
| [merakreel.com](https://merakreel.com/) | 27ff.com.br | 专题型 Arcade | 17 | brazil-indo2-indo2-merakreel-1 |
| [mustikareel.com](https://mustikareel.com/) | jjjbetbet.com.br | 目录型 Catalog | 18 | brazil-indo2-indo2-mustikareel-1 |
| [padireel.com](https://padireel.com/) | 3633betbet.com.br | 杂志型 Journal | 17 | brazil-indo2-indo2-padireel-1 |
| [pgcempaka.com](https://pgcempaka.com/) | flauta777.com.br | 专题型 Arcade | 18 | brazil-indo2-indo2-pgcempaka-1 |
| [pinangspin.com](https://pinangspin.com/) | 455luck.com.br | 目录型 Catalog | 17 | brazil-indo2-indo2-pinangspin-1 |
| [rasiwin.com](https://rasiwin.com/) | 65ok.com.br | 杂志型 Journal | 11 | brazil-indo2-indo2-rasiwin-1 |
| [reelcendana.com](https://reelcendana.com/) | hhbetbet.com.br | 专题型 Arcade | 18 | brazil-indo2-indo2-reelcendana-1 |
| [reelsagara.com](https://reelsagara.com/) | youpg.com.br | 目录型 Catalog | 18 | brazil-indo2-indo2-reelsagara-1 |
| [reelsalak.com](https://reelsalak.com/) | bakpg.com.br | 杂志型 Journal | 18 | brazil-indo2-indo2-reelsalak-1 |
| [rotanspin.com](https://rotanspin.com/) | 222hot.com.br | 专题型 Arcade | 17 | brazil-indo2-indo2-rotanspin-1 |
| [slotkenari.com](https://slotkenari.com/) | djbetbet.com.br | 目录型 Catalog | 17 | brazil-indo2-indo2-slotkenari-1 |
| [slotpurnama.com](https://slotpurnama.com/) | bsbetbet.com.br | 杂志型 Journal | 17 | brazil-indo2-indo2-slotpurnama-1 |
| [spinkemuning.com](https://spinkemuning.com/) | capa777.com.br | 专题型 Arcade | 18 | brazil-indo2-indo2-spinkemuning-1 |
| [spinmatoa.com](https://spinmatoa.com/) | cjc777.com.br | 目录型 Catalog | 18 | brazil-indo2-indo2-spinmatoa-1 |
| [tanahspin.com](https://tanahspin.com/) | pxxbet.com.br | 杂志型 Journal | 17 | brazil-indo2-indo2-tanahspin-1 |

## 版本与恢复

- 发布标签：`release/indonesia-batch2-20261211`，PC（350a2db）和 Admin 仓库分别推送。
- 27 站基准前台：`592239622509ff0ed0561d77022d474ed93071b7`；Intan Spin、Rasi Win、Pinang Spin 三站图片修正版：`350a2db124eca8d609c790a1d3eea2f987c8f1ef`；Admin：`93d54aa9b9d8bb6c09efbfed9cd155043fb09fcf`。
- 此次优化前已验证的前台：`81eecc8bdd8cc5094523f32aad205f5359114f25`；基础阅读恢复镜像：`69d6b0fcc27883ec25a84994c2d29d86406f2b3c`，已验证 30 站。
- 最初线上共享 PC：`1cf3576d8e40aad841244830c2bf79f201e0e0f2`；API：`ca2b8dad53a9b7d078c79420504de43dd5359e1a`，均保留。
- 初始检查点：`checkpoint/indonesia-batch2-20261211`；视觉优化前检查点：`checkpoint/indonesia-design-polish-20261211`；应用 DouPHP 前代码检查点：`checkpoint/indonesia-douphp-20261211`。
- 主机上线前备份：`/opt/brazil-site-group/backups/indonesia-batch2-20261211/20261211T074729Z`。完整旧网关配置作为前缀保留；备份环境文件只在主机保存，不复制到本报告。

仅撤销最近图片裁切修正的精确 Git 命令（PC 仓库）：

`git revert --no-edit 350a2db124eca8d609c790a1d3eea2f987c8f1ef`

撤销界面与验收脚本提交并保留独立运行入口、内容数据、源图与采集记录：

`git revert --no-edit 86eb14b76686c32ebb208edc9e479dd7a0c5e9ec 350a2db124eca8d609c790a1d3eea2f987c8f1ef 91a895e65f7b0d9ae3fcf90cae805c8f8f4fe7b9 592239622509ff0ed0561d77022d474ed93071b7 9c7274756e087fd2da5e709f5fe5cf913fd616a1 81eecc8bdd8cc5094523f32aad205f5359114f25`

线上恢复优先使用已验证的 81eecc8 镜像。只恢复 Aren Jackpot 的命令：

`python3 /opt/brazil-site-group/deploy/rollback-indonesia-batch2-20261211.py arenjackpot.com`

恢复脚本检查该站当前仍为本次发布版本，仅修改选中站的镜像并重建该服务；发现后续独立更新时停止，不覆盖它。脚本不写数据库、不删文章、图片或采集记录，不调整 API/Admin 和其他站点。本次没有执行回退。

## 单站日常操作

在主机 `/opt/brazil-site-group` 中重启一个站：

`docker compose --project-name brazil-indo2 --env-file images.indonesia-batch2.env -f compose.indonesia-batch2.yaml restart indo2-arenjackpot`

每站拥有单独的 `INDO2_<站名>_IMAGE` 变量。更新时只改目标变量，再用相同 Compose 参数执行 `up --no-deps -d --wait indo2-arenjackpot`。文章、分类、广告和统计继续通过统一后台管理。
