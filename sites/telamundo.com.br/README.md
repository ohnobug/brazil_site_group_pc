# TelaMundo 独立图片编辑器

- 网址：https://telamundo.com.br/
- 站群管理器：选择「TelaMundo · 独立图片编辑器」，可管理启停、域名、Nginx 配置和统计；不启用文章/广告等内容模块。
- 系统：Patchy 1.45 官方浏览器发行包，发布日期 2026-12-01。原 miniPaint 源码和已验证镜像保留为独立回退基线。
- 界面默认巴西葡语，HTML `pt-BR`，时区 `America/Sao_Paulo`。
- 独立容器 `brazil-telamundo-editor`，Compose `/opt/brazil-apps/telamundo.com.br/compose.yaml`，不替换共享 API/Admin/PC 镜像。
- 本地图片在浏览器编辑；支持 PSD/PSB、文字、图层蒙版、调整图层与智能对象。浏览器版的内存和部分功能受限；OCR、外部滤镜库、打印等功能需桌面版。
- 上游 21 个文件的来源、版本、大小和 SHA-256 见 `patchy-manifest.json`。使用官方预编译 Wasm，未修改 Patchy 的 C++ 引擎；保留原作者 MIT、第三方、libheif 和模型许可。
- `statistics.js` 每次访问读取本站在站群管理器中的 Umami 绑定和自定义统计 JS，不重复计算缩放 iframe。默认统计尊重 Do Not Track，不附带查询参数及图片内容。
- 同源 `/_analytics/script.js` / `/_analytics/api/send` 通过现有私有 Docker 网络连接 `brazil-umami:3000`，使统计与 Wasm 的 COOP/COEP 隔离兼容。浏览器入口继续使用 HTTPS；代理仅转发这两个公开接口，不暴露管理接口。

## 构建与发布

在本目录运行 `node download-patchy.cjs <缓存目录>`、`node package-patchy.cjs <缓存目录>` 和 `node --test statistics.test.cjs`。
发布包只需带 `Dockerfile.patchy`、`nginx-patchy.conf`、`deploy-patchy.py` 和生成的 `patchy-release/`。
生产运行 `python3 deploy-patchy.py <完整源码 SHA>`；测试环境加 `--uat`，仅验证独立候选容器，不改变测试网关及对外域名。
随后在生产运行 `python3 configure-gateway.py`，为本站的独立上游启用 HTTP/1.1，确保共享网关后仍使用预压缩 Wasm 和资源文件。
候选容器检查通过后再替换本系统；失败恢复此前独立镜像。脚本只更新本站的系统说明与来源，保留域名、启停、语言、站点 ID、统计绑定和自定义 JS。
`download-bridge.js` 将缩放 iframe 的 Blob 下载交给同源顶层页面，文件不经过服务器。`app/`、`package-release.cjs`、`deploy.py`、`register-site.py` 为初始 miniPaint 版本的历史源码，升级后不再使用这些发布入口。

## 基线与回退

源代码使用专属分支 `site/telamundo-editor-ptbr`。Patchy 大改前基线为 `5ef11174d98a541ffbfda695b3874656ed642097`，已提前推送日期标签 `baseline/telamundo-before-patchy/20261202`。
发布前后的共享镜像与本站配置保存在服务器 `/opt/brazil-site-group/releases/telamundo-*.json`。
已有验证版本应优先只切换本系统的镜像，不回滚共享 API/Admin/PC。
升级前的已验证镜像为 `brazil-telamundo-editor:f732023af9231566c78561543f56a238d9306a4a`；只恢复本站 Compose 的该镜像并重建 editor，保留数据、统计和其他服务。
本任务本地化代码的精确 `git revert` 命令见发布报告；不回退其他站点提交，不执行数据回滚。
