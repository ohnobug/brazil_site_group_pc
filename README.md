# Brazil Site Group PC

后续站群改版的设计学习记录见 [DouPHP 整站设计学习手册](reports/douphp-design-study-2026-12-08/DESIGN-LEARNING.md)。它记录 24 套模板的整页、栏目、详情和手机观察，并关联全部 154 个公开预览的递归归档。逐站设计应同时区分导航、主视觉、章节、列表、详情与手机布局，完整保留源内容和图片；不能把不同编号或配色作为布局不同的证明。TelaMundo 按用户要求保持原样。

巴西葡语双站：`jogopixelbr.com.br`（JogoPixel BR，参考 SlotCatalog 的游戏目录，31 项）与 `telaflixbrasil.com.br`（TelaFlix Brasil，参考 Behance 的创意作品画廊，33 项）。两站有 SSR 搜索/分类/分页/详情、浏览器本地收藏、后台文章/广告/独立 Umami 与独立 SEO。游戏二级页展示采集的结构与资源标签；作品二级页展示各自的视觉解读、署名和原作图片（新增 31 张详情图）。中间件为 `src/brazil-portals.ts`，采集快照为 `src/generated/portal-*.json`；模板和资源分别放在域名同名目录；共享部分在 `views/portal-shared` 与 `public/portals`。初版和扩充验证分别见 `reports/brazil-portals-2026-12-03`、`reports/brazil-portals-expansion-2026-12-03`。

NestJS 11 + Express + EJS 服务端渲染的站群前台。页面直接返回完整 HTML，没有 Vue/React/SPA 或客户端 hydration。所有站点共用一个容器，通过网关保留的 `Host` 读取对应站点；未知或停用站点返回 404。

域名模板：`exploraslots.com` 使用参考 WiffleGif 的独立巴西葡语 GIF 门户；`brasilgiro.com` 使用汽车门户首页；`centraldogiro.com` 使用独立动漫门户；`jogosradar.com` 使用图书门户；`faroldoslots.com.br` 使用独立对比门户；`rotadosjogos.com.br` 使用 InfoMoney 参考布局的经济新闻门户。`universogiro.com.br` 使用 NBA China 参考布局的巴西葡语篮球门户。`mapadosslots.com.br` 使用游侠网参考布局的巴西葡语游戏门户，缺失的外部广告区域由本地推荐内容补齐。其余域名保留通用文章页面。文章、分类、广告、统计继续从管理 API 的公开快照读取。独立模板的静态目录/编辑内容与管理后台新发布文章共同展示。

数据缓存在 Node 服务中按**域名**独立保存，TTL 60 秒，并发请求合并；过期后 API 失败不会返回无限期旧内容。浏览器和网关不叠加缓存 TTL。发布或下架后，前台最多约 60 秒更新。

```powershell
npm ci
# 根据 .env.example 设置 API_BASE、DEV_DOMAIN；开发默认端口 3000
npm run dev
npm run typecheck
npm test
npm run build
```

`API_BASE` 是仅服务端可见的 API 地址。开发时 `DEV_DOMAIN` 将 localhost 映射到测试站点，默认 `brasilgiro.com`；UAT 可通过 `PREVIEW_HOST` 和 `PREVIEW_DOMAIN` 显式配置单个预览 Host。`HOST` / `PORT` 控制监听地址。现有 Compose 的 `NUXT_API_BASE` / `NUXT_PREVIEW_HOST` / `NUXT_PREVIEW_DOMAIN` / `NITRO_HOST` / `NITRO_PORT` 作为兼容别名继续生效，生产无需重写环境文件。

`npm run dev` 加载本地 `.env` 并监听编译产物；修改 TypeScript 后运行 `npm run build`，Node 会自动重启服务。模板与静态资源直接从工作目录读取。使用 TypeScript 编译器保留 Nest 依赖注入所需的装饰器元数据。

Jenkinsfile 测试后构建镜像并推送 Harbor，按 Git SHA 部署 UAT。共享网关保留 Host 和 HTTPS 协议信息，新域名只需添加配置并经过校验后 reload，无需增加前台容器。


站点设置支持首页统计 JS（纯 JS 或 script 片段），仅首页首次挂载执行；广告位支持首页顶部/底部和文章顶部/底部，按站点隔离，可配置图片及链接或可信运营代码。脚本只在公开前台执行，后台表单不预执行代码。

Umami SDK 根据后端公开配置自动加载，按当前站点域名过滤、排除后台 iframe 并遵守 Do Not Track。站点间不共享统计 ID。开发模式关闭服务端内容缓存，生产 60 秒 TTL 保持不变。

`src/main.ts` 创建共享 Nest 应用，安全响应头在域名专属中间件前注册；`src/content.service.ts` 管理域名解析、API 和有界缓存。`src/web.module.ts` 处理汽车站与通用站。专属模板位于 `views/central`、`views/jogos`，资源位于 `public` 对应命名空间。公共健康检查 `/healthz`，内容兼容接口 `/api/content`。

汽车首页参考 PCauto 2026-11-30 快照，资源来源见 `public/images/sources.json`，设计报告见 `reports/design-plan-2026-11-30-221500.md`。`scripts/prepare-reference-assets.py` 为离线维护工具，依赖 BeautifulSoup/Pillow；生产运行只依赖 npm 包。图像已压缩为 WebP。

`npm test` 先编译，再运行缓存与 HTTP 集成测试，包括无 JS HTML、全部首页内链、图片、搜索筛选、详情、跨域隔离、失效缓存、广告统计和站点专属模板。发布由 Jenkins 构建不可变 SHA 镜像并部署 UAT，生产只推广验证过的 PC 镜像，保留当前 API/admin 镜像。


Universo Giro 专属模板位于 `views/universo`，资源位于 `public/universo`，域名中间件为 `src/universo-giro.ts`。`/partidas` 避开现有图书站静态目录 `/jogos`；新闻、视频、球队与球员详情、搜索、robots/sitemap 均为 SSR。编辑参考内容与 2026-11-29 赛果是注明日期的静态快照，后台新发布文章继续从 API 读取；完整视频与报道链接到对应官方来源。资源来源见 `public/universo/sources.json`，离线更新脚本为 `scripts/prepare-universo-reference.py`。本轮没有完成浏览器逐像素截图验收，详见 `reports/universo-design-plan.md` 与验证报告。


Explora Slots 的 GIF 模板位于 `views/explora`，资源位于 `public/explora`，域名中间件为 `src/explora-gifs.ts`。首批 30 个真实 GIF 配有 pt-BR 标题、说明和情绪标签，本地 WebP 预览默认静止，用户可逐个或整页播放/暂停；分类、搜索、三页列表、详情、下载与来源说明均为独立页面。来源和文件校验值见 `public/explora/sources.json`；离线资源维护脚本为 `scripts/prepare-explora-gifs.py`。

2026-12-01 八站视觉优化采用 Website Design 的可读性、间距、对比和响应式指导，按主题分别调整；样式位于 `public/design/portals.css`，Explora 使用独立样式。设计和 SEO 策略见 `reports/design-refresh-2026-12-01.md`、`reports/seo-strategy-2026-12-01.md`。搜索页允许爬虫读取 noindex；Rota、Universo、Mapa 的外部报道摘要页不提交索引，完整后台文章保持可索引。GIF 分页有独立 canonical，详情使用 ImageObject。


BrasilGiro 的车型、新闻、视频和图库使用 `views/brasilgiro` 专属子页面与 `public/css/brasilgiro-pages.css`；`src/brasilgiro.ts` 适配已发布文章的分类、来源与首图，分类支持名称或 ID。车型筛选、新闻搜索与分页均为 SSR；车型图片入口为 `/fotos/:id`，视频详情为 `/videos/:slug`。PCauto 的新闻正文、封面、视频、图库与车型采集通过现有后台审核后展示，来源与配置边界见 API 仓库的 `docs/brasilgiro-collection.md`。


车型详情与图库使用独立高清 WebP（`public/images/models`），来源、尺寸及校验值在 `src/generated/brasilgiro-media.json`。离线维护脚本 `scripts/prepare-brasilgiro-details.py` 需要 Pillow，遵守图源 robots 与请求间隔。


Cine Tela Viva (`cinetelaviva.com.br`) 使用参考 BBC Brazil 专题的独立巴西葡语新闻列表。中间件 `src/cinetelaviva.ts`，模板 `views/cinetelaviva`，资源 `public/cinetelaviva`。支持后台文章、分类、葡语搜索、分页、选读来源、robots/sitemap 和独立 Umami。初始九条短摘要注明来源与日期，详情 noindex 且不提交 sitemap；后台完整文章正常索引。离线更新脚本 `scripts/prepare-cinetelaviva.py` 依赖 BeautifulSoup/Pillow，生产无需 Python。发布与回退记录见 `reports/cinetelaviva-2026-12-02.md`。
