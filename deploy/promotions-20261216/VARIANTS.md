# 2026 年 12 月 16 日广告形式分组

在已有 615 站推广部署基础上，按规范化域名固定分配四种广告形式。使用 hostname 去掉 www 后的 32 位 31 倍散列，余数 0、1、2、3 分别对应两侧浮窗、动效横幅、页眉入口、文章插入。分组名单在 reports/promotions-20261216/variants.json。

| 形式 | 站点数 | 实际示例 |
|---|---|---|
| 两侧可关闭浮窗 | 118 | https://embunreel.com/ |
| 慢速扫光和边框动效 | 167 | https://bayupg.com/ |
| 右上角外部平台入口 | 161 | https://betkemuning.com/ |
| 正文内广告 | 169 | https://arenjackpot.com/permainan/muay-thai-champion |

原四国语言带字图片和推广地址继续使用。每站只使用分配到的形式，不叠加原来的所有广告位置。两侧浮窗仅在 1640px 及以上屏幕显示，并给正文预留两侧空间。两侧分别可关闭，会话中保留关闭状态。较窄屏幕改为正文横幅。动效是慢速扫光与边框明暗变化，悬停暂停，prefers-reduced-motion 下静止。平台入口明确标记外部平台，不索取当前站点账号。正文内广告优先放在第三个长段落后，首页或短页面放在内容区。

由同一组四个实际站点验证桌面与手机，检查分组、图片解码、左右浮窗、关闭状态、动效与减少动态效果、页眉入口、文章段落位置。先用浏览器本地替换脚本预览，再切换三台服务器，随后在真实线上重新检查通过。源码语法检查通过。相册预览为 reports/promotions-20261216/variants/index.html，截图和 checked.json 位于同目录。扫光动效应打开实站查看，静态截图只能展示某一帧。

脚本和样式查询参数更新为 v=variants2，以刷新已有缓存。源站按国家保留 sponsored nofollow noopener noreferrer 和 18+ 提示。JavaScript 用于展示分组，不能保证搜索收录。没有按爬虫或流量来源隐藏广告。

## 版本和回退

改动前标签 checkpoint/promotion-variants-20261216 已推送，对应 c6fd4a63。实现提交为 65396e2f、9ae81128、0a8ac95d，均已推送。代码回退命令为 `git revert --no-edit c6fd4a63..0a8ac95d`。后续如有本任务以外提交，先核对范围。

三台服务器保留原 Nginx 镜像和容器。每台主机在原网关目录父级的 backups/promotion-variants-20261216 保存旧 include、assets/site.js、assets/site.css 和 runtime.json，记录镜像 ID、容器 ID 及镜像标签。此次只更新广告资源和引用后热重载，未重建业务容器或修改文章、数据库。恢复时持有 promotions-20261216/keeper.lock，仅恢复这批保存的广告文件，经 nginx -t 后重载。维护脚本和站点路由无需整体回滚，保留后续内容与其他任务的配置。
