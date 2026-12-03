# 扩充版发布与回退

大改前已推送检查点 `baseline/brazil-portals-expansion/20261203`，提交 `ccda4b456e81137070f8c4745b5917cc3069a1fd`。

独立功能提交：`1cf3576d8e40aad841244830c2bf79f201e0e0f2`。当前版本只扩充现有双站，不新增第三个域名。

## 精确回退

在本任务隔离工作区、最新源码上执行以下流程，只撤销本次扩充并保留当前图片和出处清单：

```powershell
git -C C:/Users/22815/.codex/worktrees/brazil-three-portals/photo-editor revert --no-commit 1cf3576d8e40aad841244830c2bf79f201e0e0f2
git -C C:/Users/22815/.codex/worktrees/brazil-three-portals/photo-editor restore --source=HEAD --staged --worktree -- public/jogopixelbr.com.br/images public/telaflixbrasil.com.br/images public/jogopixelbr.com.br/sources.json public/telaflixbrasil.com.br/sources.json
git -C C:/Users/22815/.codex/worktrees/brazil-three-portals/photo-editor commit -m "revert: undo portal expansion while preserving collected images"
```

验证、构建后仅发布 PC。若同一模板或 JSON 后续有其他任务修改，解决冲突时只撤销本次扩充，不覆盖后续更新。文章、上传图、静态采集图、数据库、站点登记、广告、统计和采集记录均保留，不执行数据恢复。初版双站继续保留。

## 发布约束

使用 Jenkins 验证的不可变 SHA 镜像，先核验 UAT。生产推广锁内再次读取当前镜像，确认 PC 为目标源码祖先，只发布 PC；保留当时最新的 API/Admin。前台内容更新不涉及数据库结构或运营数据写入，可复用前次已成功完成并记录在发布日志中的数据库备份；如备份过期或缺失，重新完成备份后再发布。不会恢复数据库。

## 已完成发布

- Jenkins PC #50 SUCCESS，源码及部署镜像 SHA `1cf3576d8e40aad841244830c2bf79f201e0e0f2`，94 项测试通过。
- 同一镜像在 UAT 通过 88 条页面和 93 个静态资源检查，包含 31 个游戏详情、33 个项目详情、分页、有效分类、政策、未知路径 404 与完整资源字节校验。
- 生产发布记录：`/opt/brazil-site-group/releases/brazil-portals-expansion-20261203T083423Z.json`。原 PC `0f7472088d9f7c4c9277c5e20efa3570c27a4243` 已记录。
- 复用已完成并验证存在的备份 `20261203T073952894927Z.sql.gz`；本次没有数据写入、迁移或恢复。
- 锁内保留 API `702910f933d3233181fd05fb9bfe2f185a4d6283` 和 Admin `08de014d49100e960524e4e56a87bddd9cf6f2d8`。原有站点、图片编辑器、英语站等服务继续正常。
- 正式源站以有效证书和严格 SNI 检查 88 条页面及 93 个资源；全部资源内容与已提交 Git blob / 图片 SHA 一致。
- 本地通过公网 Cloudflare GET 两站均为 200、`pt-BR`、正确 canonical，且每页 24 项、总量分别 31 和 33，确认访问到扩充版。
- 15 个已启用站点的源站首页及后台/API/统计健康接口均为 200。UAT 机房出口仍对部分 Cloudflare 域名返回 403，该现象在发布前存在；没有改动用户的 Cloudflare 规则。

生产只做只读 HTTP 与资源校验。浏览器 8 组首页尺寸、另 8 组二级/分类布局、第二页、跨页收藏和真实图集检查在同版本本地模板完成；没有运行生产交互式 E2E。部分原站正文抓取受限的范围见 README 和 `source-boundaries.json`。

正式网址：https://jogopixelbr.com.br/ 、https://telaflixbrasil.com.br/ 。示例二级页：`/jogo/ronaldinho-spins`、`/projeto/betline#galeria-detalhe`。
