# 首批 8 站：发布核验

实现提交 2435472b744a5eb7a919c410f59ee5293107a5f6，已推送。三台服务器部署完成，分别写入 15、23、27 个广告文件；Nginx 检查通过且顶层路由配置哈希未变。线上容器/镜像沿用发布前版本，逐机记录在备份 runtime-before.json 和部署结果中。

8 站各有独立广告组合，共 16 组两帧 GIF、16 张 WebP 92 静态回退，PC 1200×400、手机 640×640。每帧 1200ms。已用 34 个本地浏览器用例验证首页、文章、响应式图片、静态回退、事件采集及未入选站回退。

8 站 × 2 种视口共 16 项公网检查通过：页面 200、正确 GIF、正确国家/目标地址及 ch 参数、sponsored 属性、手机底栏关闭、无横向溢出。8 个无预览参数的正式首页也复核通过。另实测 sinagslots.com 继续使用原素材。没有点击线上广告，核验中阻断统计 POST。

完整站点清单见 RELEASE.md。原始生成提示词见 public/per-site-ads-20261216/generation-prompts.json，各站制作提示词与图片哈希见 sites/主机/域名/creative.json。此次按用户要求仅更新 8 站；剩余 607 站待下一批，没有继续全量生成。

## 恢复

先恢复线上广告文件：分别执行 node scripts/promotion-per-site-deploy.cjs rollback HOST，脚本先检查没有后续版本覆盖，再恢复本批广告 JS/CSS/注入配置；新图片保留以支持缓存，路由、文章、图片库、数据库和采集记录保留。

代码撤销精确命令如下，撤销本任务实现，并保留生成图片及制作记录：

```sh
git revert --no-commit 2435472b744a5eb7a919c410f59ee5293107a5f6
git restore --source=HEAD --staged --worktree public/per-site-ads-20261216
git commit -m "Revert first-eight ad code while preserving generated assets"
```

只撤销上述实现提交，不覆盖其他任务的提交。基线为 checkpoint/per-site-ad-design-20261216（887dd6be），已推送。验证说明的后续文档提交不必回退。

## GPU 恢复结果

用户批准的正常重启最终完成，boot ID 从 fc56d9e4-3067-4c52-8a1d-54b32ba8422c 变为 4c8d2bb8-f939-473f-9556-746347d249a6。A100 80GB 重新识别；Flux 容器 running/healthy，system_stats 和 queue 接口响应，队列为空；Qwen4 保持退出。造成故障时测试的参考图工作流未重跑，不能据此声称该流程已通过。

对照重启前 53 个容器检查镜像和运行/暂停态；恢复了一个未设自动重启且被重启中断的任务，以及原暂停状态。随后观测到缩略图任务和切片任务的暂停态又发生变化，因此未反复强制覆盖其后续状态。最终详细记录：E:/brazil_site_group/reports/per-site-ads-20261216/gpu-recovery-final.json；内网同名记录在 /home/alex/launch_models/large_models/checkpoints/promotion-flux-20261216。广告发布不依赖这台 GPU 服务。
