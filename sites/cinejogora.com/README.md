# CineJogora：巴西葡语影视站

2026-12-02 已在 UAT 和生产完成部署、启用与核验。

- 网站：https://cinejogora.com/
- 后台：https://admin.brasilgiro.com/brazil-admin/ ，选择 CineJogora → 影视管理。
- 语言：巴西葡萄牙语 `pt-BR`；地区 BR；时区 `America/Sao_Paulo`。
- 站点 ID / Umami Website ID：`0f094558-7097-5bcf-8c0d-4be48a9ba847`。
- 模块：文章、广告、影视；模块在站点设置中单独选择。
- 对标：https://www.afhgrj.com/ ，仅作为内部参考和备注保存。

## 页面和管理

前台有首页、电影/剧集/动漫/综艺分类、搜索/题材/年份/排序/分页、作品详情、季集列表、原生或 YouTube 播放、上下集、收藏和按集续播、关于/隐私、robots/sitemap、广告位及全站 Umami。影视资料和季集独立存储，不使用文章正文代替剧集。

后台影视管理支持作品资料、封面、类别、作者/导演/演员、来源与许可、展示/推荐/排序；每部作品可管理季、集、播放源、字幕和上下架。影视 API 按站点/作品隔离，需登录和 CSRF，支持版本冲突保护。普通工作区 JSON 保存不会删除影视数据，完整备份需包含 MySQL 的 `media_works` 和 `media_episodes`。

初始内容为 17 部有出处记录的 Blender 开放电影/系列，18 个播放条目。资料与界面使用巴西葡语，原始片名和音轨按实际来源保留，不将原声影片标成葡语配音。图片、影片来源、许可在 `catalog.json` 和详情页保留。种子程序仅补缺失记录，保留管理员修改；后续采集源已改为如意资源，电影、剧集、动漫及综艺通过独立影视采集管线更新。

## 完整域名目录

- `src/cinejogora.com/`：按域名生效的服务端页面及公开 API 集成。
- `views/cinejogora.com/`：页面模板。
- `public/cinejogora.com/`：样式、脚本、图标和本地封面。
- `sites/cinejogora.com/catalog.json`：初始资料与素材来源记录。
- API 仓库 `app/cinejogora.com/catalog.json`、`app/seed_cinejogora.py`：部署种子。
- Admin 仓库 `src/components/MediaPanel.vue`、`src/api/screenMedia.ts`：独立影视与分集管理。

对标站持续返回 502/444，未取得可信当前页面，无法核验逐像素一致；已发布的是完整可用的巴西葡语影视门户，不是原站影视内容镜像。后续取得原站真实页面后可继续视觉对照。

## 发布和验证

API CI #48、Admin #33、PC #39 成功；生产 API/Admin 推广 #51 成功。最终核验时镜像：

```text
api   46.250.237.49:8443/brazil-site-group/brazil-site-group-api:7616397aac7b2f14d368ab5315dfa4d55c5f117f
admin 46.250.237.49:8443/brazil-site-group/brazil-site-group-admin:5494800fc15f584917394756b10b07a14b721737
pc    46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:10937a6ccfa1b67cc82473ebfbc6e3afa1fdb77f
```

PC 包含本任务 `ca9f85a`、`cf968ec` 及其他任务的后续更新，不能整体退回旧 PC 基线。API/Admin/PC/MySQL 健康；公开页面、图片、目录、播放数据、跨站隔离、Umami 绑定、全体已启用域名均通过核验；两个原生 MP4 源返回 206。真实浏览器流程在隔离环境完成，生产只读核验。

详细检查、截图、发布前后镜像和精确回退命令见 [验证与发布记录](../../reports/validation-fix-2026-12-02-154500.md)。原始证据在 [生产核验](../../reports/cinejogora.com/production-public.json)。

## 基线与恢复

大改前已推送三仓库日期标签 `baseline/cinejogora.com-complete/20261202-143929`。本任务使用隔离源码和临时 Git 索引，未混入其他任务未提交内容。发布前再次读取当前线上镜像，并在生产锁内保留未选中的服务。

优先在后台单独停用 CineJogora，保留数据和其他站点。代码撤回使用上述报告中的独立功能提交 `git revert`，保留图片与来源；若其他站点选用了影视模块，不整体降级共享 API/Admin。代码/样式回退保留文章、图片、数据库和采集记录，不执行数据回滚。

## 如意资源与 200 部电影

2026-12-02 已将采集源设为 https://www.ryzyw.com/ 的公开 JSON 接口，并新增每小时定时执行的影视采集计划，翻译和校验通过后直接发布。首批 200 部近期电影、封面和巴西葡语简介已经发布，其中 78 部有来源评分，未虚构热度数据。封面已缓存至 `public/cinejogora.com/images/ruyi/`，出处记录在 `ruyi-movies-200.json`。影视管理支持按电影、剧集、动漫、综艺筛选及独立分集管理。

该采集源替代原站采集任务；历史视觉对标信息保留。首批 Blender 作品没有删除。最新镜像、计划、数据证据与精确回退命令见 [如意采集与 200 部电影发布记录](../../reports/cinejogora-ruyi-2026-12-02.md)。


## 首页分区扩充（2026-12-02）

首页按推荐、最新添加、动作、喜剧、悬疑、动画、爱情、恐怖、剧情、奇幻、纪录片及更多发现展示真实公开片库。每区最多 16 部，桌面常规宽度为两行；手机不再隐藏后续海报。栏目优先选择此前未展示的作品，单区去重，空分类不显示。以当前 200 部片库核对为 12 个分区、192 个海报展示位、170 部不同作品。

首页最多读取前 3 页、每页 100 部供策展，完整片库仍由目录分页提供；所有新片、分类和公开状态随后台内容生效。页面保留现有广告插入点和 Umami。发布证据与回退范围见 [首页扩充记录](../../reports/cinejogora-home-expanded-2026-12-02.md)。
