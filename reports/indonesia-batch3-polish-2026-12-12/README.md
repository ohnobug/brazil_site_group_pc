# 印尼第三批 30 站美化发布 · 2026-12-12

30 个站已更新到 `46.250.237.49`，各站独立 Docker 容器，继续使用同一个管理后台、API 和数据库。此次只更新前端镜像。

三个示例：[Reel Kemuning](https://reelkemuning.com/)、[Reel Seroja](https://reelseroja.com/)、[Reel Tambora](https://reeltambora.com/)。分别采用深色阅读、浅色杂志、紧凑目录布局；30 站按现有品牌、配色和真实文章组成页面，并非 30 套完全不同的模板。

改动包括专题配图、真实文章摘要、分类计数与导航、清晰的搜索和移动端排版。后台修改站名后，页面品牌、标题及结构化数据同步更新。已发布正文、原路由、统计 ID 和各站只读图片目录保留。

## 已安装的 GitHub 设计技能

- [Huashu Design](https://github.com/alchaincyf/huashu-design)，master，技能元数据版本 3.5.0，安装到 `C:/Users/22815/.codex/skills/huashu-design`。
- [Design Slop](https://github.com/wpgaurav/design-slop)，main，安装到 `C:/Users/22815/.codex/skills/design-slop`。

二者均为本地 Codex 技能。生产站改版主要依据 Design Slop；Huashu 的适用范围明确排除生产 SEO 站，参考其视觉思路。此前已安装的 Website Design 插件保留。

## 验证记录

- Jenkins 独立构建任务成功，120/120 项测试通过，部署参数为 false；随后通过本次专用脚本更新 30 个容器。
- 本地浏览器 270/270 项检查通过：全部 30 站，320/390/1440 像素，首页、列表页、文章页。
- 公网浏览器 72/72 项检查通过：全部 30 站的手机和桌面首页，以及三种布局代表站的列表与文章页。使用正常证书验证，无页面脚本错误或横向溢出。
- 源站服务器验证 30 个健康容器、368 个完整发布页面、837 张原图哈希、新增 6 张 WebP 哈希、各站统计绑定和域名隔离，全部通过。
- 其余 57 个容器 ID/镜像保持不变。网关、Compose、主镜像配置保持不变。
- 数据库 74 个站、369 个分类、896 篇文章、896 条任务、896 条发布记录及 74 个统计绑定的全表哈希前后一致。

详细证据：[本地浏览器](browser-local.json)、[公网浏览器](browser-public.json)、[CI](ci-status.json)、[测试结果](ci-validation.json)、[发布清单](deployment-plan.json)、[服务器验收](deploy-verify.json)。实际网页截图保存在 `screenshots/`。

图片使用内置 image_gen 生成，原始 PNG 保留在本工作区 `image-originals/`，上线使用经过尺寸与编码优化的 WebP，共 207346 字节。[完整提示词与生成模式](image-prompts.json)、[尺寸、哈希及技能记录](assets.json)。

## 版本与回退

改版前已推送基线提交 `4db2871ce9600a3739a5ac2ee186ce84776e3089` 及标签 `checkpoint/indonesia-batch3-redesign-20261212`。

本次前端实现提交：`988659406efaa017f717b0e7dc3ce6bdb98d4c2a`。

当前镜像：`46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:988659406efaa017f717b0e7dc3ce6bdb98d4c2a`。

当前镜像 ID/仓库摘要：`sha256:affd5f1f57ab6050f065d595bf6ab6983c6bb1cd493c5e807a6ac7f3b3f93563`。

改版前验证过的镜像：`46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:02f09ce4a73023b6083bede391f186378d2eefa8`；摘要 `sha256:e997e5df02d1deeee516a72535654e760d173b595087b988c13dbcc510d9506e`。

精确撤销本次前端代码的命令（随后需要重新构建发布才影响线上）：

```sh
git revert 988659406efaa017f717b0e7dc3ce6bdb98d4c2a
```

线上优先复用上述已验证的旧镜像。服务器可逐站恢复，例如：

```sh
python3 /opt/brazil-site-group/deploy/rollback-indonesia-polish-20261212.py reelkemuning.com
```

将参数替换为本批域名即可，仅更新对应站的镜像变量和容器。脚本会验证旧镜像 ID，并拒绝覆盖其他后续版本。恢复不操作文章、持久化图片、数据库、采集记录或其他站点。原始生成图片亦保留。

服务器备份与发布清单：`/opt/brazil-site-group/backups/indonesia-batch3-polish-20261212/`。
