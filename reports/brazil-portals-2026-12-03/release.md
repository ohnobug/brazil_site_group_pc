# 发布与精确恢复

独立功能提交：`0f7472088d9f7c4c9277c5e20efa3570c27a4243`。开发前已推送 Git 基线与日期标签，见 `checkpoint.json`。

在本任务隔离工作区、最新源码上仅撤销双站功能的命令：

```powershell
git -C C:/Users/22815/.codex/worktrees/brazil-three-portals/photo-editor revert --no-commit 0f7472088d9f7c4c9277c5e20efa3570c27a4243
git -C C:/Users/22815/.codex/worktrees/brazil-three-portals/photo-editor restore --source=HEAD --staged --worktree -- public/jogopixelbr.com.br/images public/telaflixbrasil.com.br/images public/jogopixelbr.com.br/sources.json public/telaflixbrasil.com.br/sources.json
git -C C:/Users/22815/.codex/worktrees/brazil-three-portals/photo-editor commit -m "revert: remove dual portal code while retaining collected images"
```

如后续其他任务也修改了共享入口，在解决 `src/main.ts` 冲突时保留其他任务的注册，仅移除 `brazilPortalsMiddleware`。正常检查、构建并只推广 PC。上面的精确流程先撤销代码，再保留当前 HEAD 的图片目录和来源清单，不删除 MySQL 文章、运营图片、站点登记、广告、统计或采集记录。运营数据不回滚。

若仅需立即下线，在后台分别停用 `jogopixelbr.com.br` 和 `telaflixbrasil.com.br`，保留数据。不要整体恢复旧 PC 镜像，除非已确认后续没有其他站点的新发布；优先在最新版本上使用上述单提交回退。

## 发布结果

- 正式网址：https://jogopixelbr.com.br/ 、https://telaflixbrasil.com.br/ 。
- Jenkins PC #49 SUCCESS，完整 SHA `0f7472088d9f7c4c9277c5e20efa3570c27a4243`，92 项测试通过；同一不可变镜像已在 UAT 完成 14 条页面与资源检查。
- 生产发布记录：`/opt/brazil-site-group/releases/brazil-dual-portals-20261203T074416Z.json`。备份：`20261203T073952894927Z.sql.gz`，已完成，无数据恢复。
- 仅更新 PC 镜像。在生产推广锁内确认当前 PC 为目标提交祖先，然后使用现有 `deploy/release.py` 推广 CI/UAT 已验证镜像，健康检查失败自动恢复原 PC。
- 发布前发现其他任务已升级 API/Admin，因此保留锁内最新版本，而不是任务开始时的旧快照。

| 服务 | 本次发布后镜像 SHA |
| --- | --- |
| API（保留） | `702910f933d3233181fd05fb9bfe2f185a4d6283` |
| Admin（保留） | `08de014d49100e960524e4e56a87bddd9cf6f2d8` |
| PC（本次推广） | `0f7472088d9f7c4c9277c5e20efa3570c27a4243` |

两个站点单独启用，其他站点记录保持一致。网关通过既有导出、渲染、`nginx -t` 和 reload；只为两个新域名申请证书，到期日均为 2027-03-03，纳入既有自动续期。没有修改 Cloudflare 或注册商配置。

## 正式验证

- 15 个已启用站点的源站 HTTPS 首页，以及后台、API、统计健康接口均为 200；原有 13 站保留可用。
- 双站 38 条页面检查通过，包括搜索、分类、详情、政策、sitemap、robots 和预期未知路径 404。
- 26 个图片/样式/脚本/图标的内容 SHA-256 与已提交源码一致。文本以 Git blob 字节为准，避免 Windows 本地换行转换影响校验。
- 两个独立 Umami Website ID 在正式 HTML 中正确绑定。
- 本地 Windows 通过公网 Cloudflare 的 HTTPS GET，两站均为 200、`pt-BR` 且 canonical 正确，见 `public-local.json`。
- UAT 机房出口的公网探测收到 Cloudflare 403；同一出口对既有 Cine Tela Viva、JogoNova 在发布前也为 403。采用严格 SNI 与正式证书校验的源站检查，再加本地实际公网 GET 核对。没有更改 Cloudflare 访问规则，也不把机房探测的 403 误报为应用 200。

浏览器验收来自本地同一版本的真实模板和素材，完整通过 8 组宽度与用户浏览流程。生产只执行只读 HTTPS/资源校验，没有运行生产交互式 E2E，也未宣称生产逐像素对照参考站。

证据：`ci.json`、`uat-check.json`、`production-release.json`、`production-before.json`、`production-after.json`、`production-verification.json`、`public-local.json`、`browser.json` 与 `*-v2.png`。
