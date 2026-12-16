# Flux 广告与两帧 GIF，2026-12-16

本批沿用现有三台主机、615 个站的统一广告接入。新增首页中部、页尾、长文中段、文章末尾和桌面侧栏；手机滚动超过 650px 显示可关闭的底栏，会话内记住关闭。原页眉入口及少量站点的两侧/光效模式继续保留。实际位置依页面结构确定，正文至少 8 个长段落才插入中段。

素材由内网 Flux API http://192.168.204.206:8188 生成，模型 FLUX.2-klein-9B-fp8，四国三尺寸、两种构图，共 24 张原始 PNG。public/promotions-20261216/flux-manifest.json 保存逐图提示词、种子和任务 ID。文字由浏览器字体排版，包含品牌、当地语言标题、按钮和广告/年龄/外部平台说明。未加入收益承诺。

12 组 GIF，每组恰好 2 帧，每帧 1200ms，循环播放；横幅 1200×400、方图 640×640、竖图 480×640，约 195–384KB。保留 24 张 WebP quality=92，减少动态效果时使用静态 A 帧。手机底栏缩略图采用静态图。完整编码记录在 gif-manifest.json，制作脚本 scripts/flux-ad-gifs.py。

目的地保持原 ch 参数：ID K234.TOP / https://s6w5.zh1-j9.com?ch=12135；PH A45.APP / https://e1x3g6k1.com?ch=77419；BD 600VIP.COM / https://f3u7c7k8.com?ch=13925；BR H456.COM / https://y6s7.z9z4l8s8.com?ch=24446。所有广告保留 sponsored nofollow noopener noreferrer，不自动跳转。新增曝光、点击按具体广告位和素材记录，不对点击率或收录结果作保证。

用户要求的模型切换已完成：192.168.204.206 上 large_models-vllm-1（Qwen4）已停止，flux2-klein9b-comfyui 运行中，队列清空后占用约 24GB 显存。原始运行版本记录在 /home/alex/launch_models/large_models/checkpoints/promotion-flux-20261216/runtime-before.json。Flux 组件中的 Qwen3 文本编码器属于 Flux 流程。保留现有 unless-stopped 策略；需要恢复 Qwen4 时，先停止/卸载 Flux 释放显存，再 docker start large_models-vllm-1，两套模型不能按当前配置同时常驻。

## 检查与发布

基线标签 checkpoint/promotion-more-slots-20261216，提交 4b1dab67d3a9f5f0d1bc154febcb3108b6cdd054，已推送。改动位于隔离分支 codex/promotion-more-slots-20261216。原线上广告版本 54dc1e5d03bc394ea3c57def311940a9e08c1ec2。

40 个本地浏览器用例通过：四国、首页/文章、桌面/手机、三种旧模式、折叠区、事件记录、底栏关闭和静态回退。测试未发送真实统计点击。发布后公网抽查记录及逐主机文件哈希位于 E:/brazil_site_group/reports/promotion-more-slots-20261216。

发布脚本 scripts/promotion-more-deploy.cjs 每主机更新 46 个广告文件，不改业务镜像或网关路由。46.250.237.49 和 216.128.173.106 的备份目录为 /opt/brazil-site-group/backups/promotion-more-slots-20261216，217.216.112.216 为 /opt/br-id100/backups/promotion-more-slots-20261216。runtime-before.json 在写入前保存线上 Nginx 镜像、镜像 ID、容器 ID 和网关配置哈希。先 nginx -t，再热重载，并核对网关哈希不变。

线上回退：分别运行 node scripts/promotion-more-deploy.cjs rollback HOST（第三台需要临时连接凭据）。仅恢复本次广告 JS/CSS/8 个注入配置及本批既有素材；未替换的新增公开图片保留供缓存使用。脚本先核对线上哈希，没有后续广告版本才恢复。不会覆盖 managed.conf，不回退文章、文章图片、数据库、采集记录或其他改版。代码回退的精确提交号将在 VERIFIED.md 记录。

早先内置生图的四张 square 草稿及 prompts-more-slots.json 未采用，未加入本次提交或部署。发布的 PNG、WebP 与 GIF 均来自本批内网 Flux。
