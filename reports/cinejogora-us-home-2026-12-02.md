# CineJogora 美国电影优先与动态加载

2026-12-02（Asia/Shanghai）。用户要求：美国电影靠前，访客界面不显示片库只有多少部，底部改为加载更多，并兼容后续持续采集。

## 实现

- 首屏和第一个分区优先美国电影及美国合拍作品，国家识别支持葡语、英语和常用缩写，不依据标题语言猜测。沿用后台推荐/排序，更新时间作为同优先级依据；主视觉优先非纪录片。
- 首页、目录页移除片库总数和总页数，底部按钮仅显示 pt-BR 的 `Carregar mais`，栏目也移除数量小字。
- `/inicio/mais?pagina=N` 从公开影视 API 实时分页返回海报字段和 nextPage，不包含总量。按钮按需追加电影，跳过当前页面已有作品；防重复提交、加载反馈、错误重试、超时、键盘焦点及空结果均处理。卡片通过 DOM API 和 textContent 构造，保留 URL/slug 校验。
- 首页初始策展在既有分页之外读取最新 100 条，避免新电影因旧目录排序和初始采样上限而缺席。后续加载不固定为当前预采集批次大小，所有公开电影均可继续分页读取。
- 此改动仅前台，保留后台、采集计划、公开状态、广告、统计绑定和全部影片/封面/分集。

## 验证

- TypeScript 构建通过。国家判断、美国合拍、非美国国家、小片库、分类、既有路径、增量接口字段和总数不外显均有自动检查；CI 全部 87 项测试通过。
- 沙盒 375/768/1024/1440px：美国分区首位，美国电影作为主视觉，无隐藏海报或横向溢出。当前主视觉为 Toy Story 5，属于实时选择结果，没有将片名写死。
- 浏览器验证加载失败后重试、追加去重；模拟仅在本地 fixture 增加新片和大量既有作品，使新美国电影位于第 300 条之后，确认加载更多和页面刷新后首屏均可取得。
- 访客文案无片库总数；目录只显示当前页，无总页数。测试数据仅在沙盒，没有写生产数据或统计。
- 证据：[浏览器核验](cinejogora-us-home-2026-12-02/preview-verification.json)、[桌面](cinejogora-us-home-2026-12-02/preview-1440-top.png)、[手机](cinejogora-us-home-2026-12-02/preview-375-top.png)、[加载按钮](cinejogora-us-home-2026-12-02/preview-1440-load-more.png)。

## 基线、发布与回退

修改前基线 `baseline/cinejogora.com-us-home/20261202-191221`，提交 `089e8a246b74d49ef291c055317ed021c720bb60`，已推送；当时线上版本见 [release-before.json](cinejogora-us-home-2026-12-02/release-before.json)。本次独立功能标签 `feature/cinejogora.com-us-home/20261202-192100`。

精确代码/样式回退命令：`git revert feature/cinejogora.com-us-home/20261202-192100`。只撤回此项前台改动，保留前次多分区首页及其他站点更新。默认保留电影、封面、分集、文章、数据库和采集记录。发布仅更新 PC，使用最新运行版本核对并保留其他服务；线上结果见下。


## 线上结果

- PC CI #46 SUCCESS，类型检查、构建和 87 项测试通过。生产 #58 SUCCESS，只选择 `pc`，发布前核对新镜像包含当时在线 PC 的完整历史；未退回其他站点版本。
- 新线上镜像 `46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:1a3608d83494423cd615b2a4ebb0c355e307a8f9`；发布前为 `46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:ebc263733b8c937589247c066d3f2d372ebb09c6`。API/Admin 当前版本记录在 [发布前](cinejogora-us-home-2026-12-02/promote-before.json)、[发布后](cinejogora-us-home-2026-12-02/production-after.json)，本次仅改变 PC 镜像。
- 真实线上桌面 1440px、手机 375px：主视觉为美国电影，首个分区为美国电影，访客界面不显示库存总数，底部为“Carregar mais”。没有隐藏海报、图片失败或横向溢出，Umami 绑定保留。
- 实际点击线上加载按钮，新增 20 部当前页未展示的真实电影，重复为 0；请求直接读取公开目录。没有注入线上测试内容，没有发送统计事件。
- 当前选择结果为 Toy Story 5，不是固定写入的片名。新采集发布内容经最新目录和增量分页读取，分类及美国优先策略实时生效。
- [线上浏览器结果](cinejogora-us-home-2026-12-02/production-verification.json)、[桌面首屏](cinejogora-us-home-2026-12-02/production-1440-top.png)、[手机首屏](cinejogora-us-home-2026-12-02/production-375-top.png)、[实际加载按钮](cinejogora-us-home-2026-12-02/production-1440-load-more.png)、[生产构建](cinejogora-us-home-2026-12-02/production-build.json)。

功能提交 `1a3608d83494423cd615b2a4ebb0c355e307a8f9`，精确回退命令仍为 `git revert feature/cinejogora.com-us-home/20261202-192100`。恢复线上前核对是否存在其他站点更新；优先使用已验证目标版本，但若有后续前台发布，应基于最新提交定向撤回本次功能重建，避免旧整包镜像覆盖其他任务。默认保留电影、封面、分集、文章、数据库及采集记录。
