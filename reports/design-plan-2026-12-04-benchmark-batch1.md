# 首批五站设计实施计划

页面为巴西葡语游戏与数字体验的内容门户，服务于浏览分类、阅读指南和搜索；新品牌及域名由管理后台持有。对标仅用于理解功能层次，所有 EJS、样式、插画和初始文章重新编写。

| 新站 | 对标 | 新设计 | 结构变化 |
|---|---|---|---|
| Nexo PG | https://2010b.com.br/ | directory，主色 #ff785a | 原生 SSR，独立首页区块、分类、搜索与文章页 |
| Arco PG | https://ir6.com.br/ | journal，主色 #216a57 | 原生 SSR，独立首页区块、分类、搜索与文章页 |
| Vela PG | https://1859bet.com.br/ | mobile，主色 #435ee8 | 原生 SSR，独立首页区块、分类、搜索与文章页 |
| Pulso PG | https://valeu777.com.br/ | library，主色 #8a3e66 | 原生 SSR，独立首页区块、分类、搜索与文章页 |
| Brisa 777 | https://betef.com.br/ | discovery，主色 #127e86 | 原生 SSR，独立首页区块、分类、搜索与文章页 |

- 复用：NestJS/Express/EJS、PublicContent、已发布文章、分类、广告与统计配置。
- 新增：五种首页、共享阅读布局、站点 ID 模板注册、原创 SVG 插画、首批草稿和对标台账。
- 文件：src/benchmark-sites.ts、src/generated/benchmark-batch1.json、views/benchmarks、public/benchmarks、tests/benchmark-sites.test.mjs。
- 状态：后台保存五个待域名站点和三十篇草稿；公开渲染仍只消费已发布快照。预览服务显式使用这批草稿，不更改线上公开规则。
- 响应式：375/768/1440px 检查，无横向溢出；触控入口至少44px，原生details、键盘焦点和SSR查询保持可用。
- 域名：模板按站点 ID 绑定，首次以 .test 占位，正式域名待用户注册完成后绑定。
- 验证：类型检查、项目测试、站点隔离、所有内链/静态资源、搜索/404、移动桌面截图。
- 回退：仅撤销本批代码提交，使用发布前记录的已验证 PC 镜像；保留文章、图片、数据库、采集记录及其他项目。
