# 八站 SEO 策略与实施

## 策略选择

采用各站主题独立、以读者需求和原创价值为先的 SEO 策略。保留 SSR，保证同一页面向读者和爬虫提供相同内容。以实际可读内容、可访问导航、准确元数据和真实媒体提高搜索可理解性；不把批量翻译、跨站互链或虚构评分作为增长手段。

Google 说明，缺少新增价值的批量生成、抓取与翻译可能属于 scaled content abuse；AI 搜索仍依赖基础 SEO 和独特内容。参考：[垃圾内容政策](https://developers.google.com/search/docs/essentials/spam-policies)、[AI 搜索优化](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)、[Bing 站长指南](https://www.bing.com/webmasters/help/bing-webmaster-guidelines-30fba23a)。

## 已实施的技术规则

- 八站输出独立的 Organization / WebSite / WebPage JSON-LD 实体、规范 URL、巴西葡语标识和分享卡片。结构化数据不虚构作者、评分、营业信息或更新日期。
- 搜索页和个人列表继续 noindex，但 robots.txt 允许抓取这些页面，让爬虫能够读取 noindex；API 和健康检查不提交索引。
- Rota、Universo、Mapa 的外部报道摘要页保留正常访问与来源链接，设为 noindex，并从 sitemap 移除。完整后台文章仍可索引。
- 不再让没有匹配内容的财经分类返回全站文章；空分类不提交索引。Mapa 空分类也不列入 sitemap。
- Explora 的 GIF 列表、真实分类和详情页可以索引；第 2、3 页使用独立 canonical，第一页别名跳转到根路径；无效分页返回 404。搜索结果 noindex。
- GIF 详情输出真实 ImageObject，包括本地文件、预览、尺寸、描述和来源。不生成虚构许可或 engagement 指标。
- 为可索引页面允许 large image preview；使用本地媒体、明确尺寸与懒加载。GIF 首屏先加载静态 WebP 预览，由用户控制动画，减少带宽和运动干扰。

依据：[noindex 与 robots 的关系](https://developers.google.com/search/docs/crawling-indexing/block-indexing)、[canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)、[sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)、[结构化数据质量](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)。

## 内容与运营优先级

| 站点 | 后续内容工作 |
| --- | --- |
| Explora | 按巴西葡语真实搜索意图编写 GIF 标题、描述和情绪分类；持续整理有来源、可核验的素材与权利信息 |
| Central | 季番、作品介绍和原创观看/阅读指南；清楚区分编辑选择与用户行为数据 |
| Jogos | 葡语书目介绍、作者说明和阅读主题合集；不声称拥有未提供的完整译本 |
| Brasil | 可核验的车型资料、实际市场适用范围与原创比较；标明参考市场和报道日期 |
| Farol | 核验经营资格、优惠条件和更新时间；商业关系如实披露，不把广告当独立测评 |
| Rota | 发布有明确来源、作者或编辑责任的巴西经济报道；不把摘要包装为完整原创新闻 |
| Universo | 使用注明日期的真实赛果和原创篮球分析；不把静态快照描述为实时数据 |
| Mapa | 本地化的游戏指南、评测与实际体验；参考站摘要继续标明来源 |

## 验证与边界

新增 SEO HTTP 测试与 GIF 功能测试，全套 45 项通过；本地 TypeScript 和构建通过。元数据、canonical、索引规则、sitemap、GIF 文件和跨域隔离均有覆盖。

没有获得 Google Search Console / Bing Webmaster 的账号数据，因此未声称已提交 sitemap、完成外部 Rich Results Test 或获得排名提升。Core Web Vitals 的实际体验需在正式域名积累真实用户数据后观察，不能由本地截图或测试通过推断。
