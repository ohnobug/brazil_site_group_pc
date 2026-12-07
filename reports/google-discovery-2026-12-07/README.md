# Google 发现与抓取整改

用户要求 30 站配置 Google 发现入口，并整改发现的问题；用户选择不登录。当前没有 Search Console 正式提交，Google 收录状态未确认。

全部原文译稿、图片、数据库、采集记录保持原样。30站新增完整档案目录，robots 声明公开 sitemap；搜索/筛选与档案 noindex 可以被抓取读取，地图排除不希望索引的页面。1,021个源文页面中123个候选（30首页、93篇游戏资料），898页为完整可读档案。该筛选是本站策略，不是Google审核结果；30站的说明/隐私等真实页面另计入XML。

图文来源与档案日期、翻译属性、结构化数据已补齐。没有新增虚构经验、人物、评价、奖金、许可或游戏数据。品牌归一后的重复内容与单纯批量翻译仍涉及质量评估，技术整改不能保证Google收录。

核验：120项本地视口，1,021页完整正文，1,382张源图哈希，30站公网地图/规范地址/robots/模拟UA检查通过。普通访问与模拟UA经Cloudflare邮箱混淆字段解码后内容一致；初次按原始HTML比较导致的差异已查明，原始记录保留供复核。模拟UA不是Google实际抓取证明。

大改前Git标签 checkpoint/google-discovery-20261207 已推送，基线24b48b4。代码分支 codex/google-discovery-20261207；发布提交 962e56373c67126290c895b612eed6c0e1d2c6dd；镜像digest见 production.json。仅升级PC，API和管理端镜像保持原值。

发布前配置检查点：/opt/brazil-site-group/backups/google-discovery-20261207/20261207T102302Z。精确源码回退命令：git revert --no-edit 962e56373c67126290c895b612eed6c0e1d2c6dd。线上恢复优先复用已验证镜像 46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:d9fb760c4dd7060426d301bbab5949508328e04c，仅切换PC；文章、图片、数据库和采集数据保留。数据回滚需要另行明确要求。

官方依据：
- Google 技术要求：https://developers.google.com/search/docs/essentials/technical
- 站点地图与 robots 声明：https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- 匿名 ping 已停用：https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping
- 规模化内容与链接垃圾政策：https://developers.google.com/search/docs/essentials/spam-policies
- 以读者为先的内容：https://developers.google.com/search/docs/fundamentals/creating-helpful-content

原有1,021页来源对照报告位于 ../indonesia-portals-2026-12-07/index.html。本次报告记录最新搜索策略，旧报告反映当时发布版本。
