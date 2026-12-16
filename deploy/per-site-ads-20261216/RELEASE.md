# 首批 8 站：独立广告设计

用户最新要求“我怕token不够”“你先上一部分”，本次只发布 selected.json 的 8 站，共 16 组两帧 GIF（32 帧），PC 1200×400、手机 640×640，各自排版。WebP 92 静态回退。其余 607 站继续使用既有素材。

| 网站 | 国家 | 服务器 |
|---|---|---|
| koinseroja.com | 印尼 | 46.250.237.49 |
| perlasslots.com | 菲律宾 | 216.128.173.106 |
| khulnaslots.com | 孟加拉 | 216.128.173.106 |
| fichacarioca.com | 巴西 | 217.216.112.216 |
| agilaslots.com | 菲律宾 | 217.216.112.216 |
| agosslots.com | 菲律宾 | 217.216.112.216 |
| akashslots.com | 孟加拉 | 216.128.173.106 |
| akashslotsbd.com | 孟加拉 | 217.216.112.216 |

用户选定 A 游戏主视觉、B 游戏封面集合、C 游戏专题三种混用，各站分别设计；原话和样张方向在 direction-approved.md。未采用首轮纸板/黏土转轮的 23 站草稿。采用真实目标站 Logo、实际游戏封面和基于这些素材生成的高清游戏主视觉，逐站组合与排版。不是逐站都重新训练模型或声称每站有一张完全独立的原始 AI 插画。

四种语言：id-ID、fil-PH、bn-BD、pt-BR。文案在 copy.json，每站制作提示词在其 creative.json。品牌和游戏固有名称不翻译。印尼目标页本次重新核验已显示 K234.BET，首批印尼素材随实际 Logo 更新；渠道链接及 ch 参数不变。

当前生图模式为内置 image_gen。用户指定的内网 Flux 已完成早期素材生成，但参考图测试期间 A100 驱动失去设备，随后正常重启后 SSH 尚未恢复。用户回复“你自行先生成”后，已说明切换到可用生图能力继续。生成的 4 个主视觉、1 个孟加拉完整广告预览及全部提示词已保存 public/per-site-ads-20261216。其余实际封面和 Logo 的来源保存在 references/各国/sources.json。

公开投放的 16 组 GIF、16 张 WebP 和逐站制作记录在 public/per-site-ads-20261216/sites。每帧 1200ms。素材按已核验的游戏封面、构图、文字和版式组合制作；没有加入奖金、收益、评分或虚构背书。移动端图片通过 picture source 切换，减少动态效果时改用相应尺寸的 WebP。

## 发布与恢复

基线 checkpoint/per-site-ad-design-20261216，887dd6be 已推送；上一线上广告代码 fccdff2ba4167a7d96597949ccf9329cf0cedfa5。发布前脚本逐主机记录当前 Nginx 镜像、镜像 ID、容器 ID 与所有顶层网关 .conf 哈希。

脚本 scripts/promotion-per-site-deploy.cjs deploy HOST 上传当前主机入选站的 4 个图片文件、该主机 manifest、公共 JS/CSS 和 8 个广告注入配置。公共脚本仅对 manifest 列出的站启用新素材，其余沿用原逻辑。图片路径是独立的 per-site-v2-20261216 目录。nginx -t 后热重载，并核对原路由配置未改。

线上广告备份：两台旧主机 /opt/brazil-site-group/backups/per-site-v2-20261216，第三台 /opt/br-id100/backups/per-site-v2-20261216。回退运行同脚本 rollback HOST，只恢复该批广告文件，并先确认没有后续广告版本覆盖；保留新图片供缓存使用，不恢复整个网关、不回滚文章、文章图片、数据库、采集记录及其他任务版本。精确代码提交号和 git revert 命令在 VERIFIED.md 补充。

## 内网 GPU 恢复待办

192.168.204.206 的 A100 初次报 CUDA unknown error，nvidia-smi 无设备，PCI 仍可见 A100 直通设备。Flux 陷入重启，已停止。GPU 软复位未成功，驱动卸载等待未结束。用户明确允许整机正常重启；2026-12-16 14:30 UTC 通过 systemctl reboot 发出请求。SSH/Flux 尚未核验恢复，未使用强制断电。用户随后要求先继续生图，因此广告制作改走可用能力。

GPU 服务器重启前 53 个运行容器的镜像、状态、暂停状态和重启策略保存在 /home/alex/launch_models/large_models/checkpoints/promotion-flux-20261216/gpu-recovery-plan.json。恢复时核对 boot ID、A100、容器运行数；保留两个原暂停容器的暂停状态，并核对唯一无自动重启策略的 markproject-thumb-fill-5mb-20261216。Qwen4 按用户要求保持停止。GPU 恢复未完成，不能报告其他服务已恢复。

## 最终恢复状态

SSH 和 A100 最终恢复，Flux 容器和接口健康，Qwen4 保持停止。原始故障过程及恢复限制保留在上文，最终核验及逐容器检查详见 VERIFIED.md。首批 8 站发布已经完成，607 站待后续批次。
