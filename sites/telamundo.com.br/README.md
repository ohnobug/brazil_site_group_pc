# TelaMundo 独立图片编辑器

- 网址：https://telamundo.com.br/
- 站群管理器：选择「TelaMundo · 独立图片编辑器」，可管理启停、域名、Nginx 配置和统计；不启用文章/广告等内容模块。
- 系统：miniPaint 4.14.3；2026-12-02 核验 3,508 星，高于截图中其余三个项目。
- 界面默认巴西葡语，HTML `pt-BR`，时区 `America/Sao_Paulo`。
- 独立容器 `brazil-telamundo-editor`，Compose `/opt/brazil-apps/telamundo.com.br/compose.yaml`，不替换共享 API/Admin/PC 镜像。
- 本地图片在浏览器编辑；JSON 保存图层，支持 PNG/JPG/WebP 等导出。没有原生 PSD/PSB 读写能力。
- 上游来源、版本和星数见 `upstream.json`；原作者 MIT 许可及依赖许可保留。

## 构建与发布

在本目录运行 `npm ci --prefix app`、`npm run build --prefix app`、`node package-release.cjs`。
将 `Dockerfile`、`nginx.conf`、`deploy.py`、`release/` 作为同一包传至部署服务器。
生产运行 `python3 deploy.py <完整源码 SHA>`；测试环境加 `--uat`，仅验证独立容器，不改变测试网关及对外域名。
脚本仅操作独立容器和本域名的站点配置。站点由 `register-site.py` 单独登记，数据库按站点加锁修改。

## 基线与回退

源代码使用专属分支 `site/telamundo-editor-ptbr`；大改前基线为 `1dbf0e282080468791b1008b2d72cb469dfa22e2`，已推送日期标签 `baseline/telamundo-editor/20261202`。
发布前后的共享镜像与本站配置保存在服务器 `/opt/brazil-site-group/releases/telamundo-*.json`。
已有验证版本应优先只切换本系统的镜像，不回滚共享 API/Admin/PC。
首次发布需要下线时，在站群管理器停用本站后应用网关，保留容器、图片、站点、统计及其他数据库记录。
本任务本地化代码的精确 `git revert` 命令见发布报告；不回退其他站点提交，不执行数据回滚。
