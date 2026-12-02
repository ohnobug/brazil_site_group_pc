# Cine Tela Viva 设计发布与接入

本文件记录首版与美化阶段；后续定时采集、正式镜像和内容扩充见同目录 pipeline-release.md。

## 已保存的版本

| 版本 | 提交 / 标签 | 用途 |
| --- | --- | --- |
| 初次基线 | f5b9ad9f87f94f46dacce7bd1eab099b16989b0f / baseline/cinetelaviva.com.br/20261202 | 新建站前基线，已推送 |
| 首版功能 | 295d8e51b91010cbf7337473fb3e40ad71287f59 | 新闻模板与后台文章接入，production #52 SUCCESS |
| 差异化基线 | 1cf786938877af4a209a13ebfc43aceb5dd55475 / baseline/cinetelaviva-redesign/20261202 | 第二轮美化前基线，已推送 |
| 差异化改版 | 2e203a782620d0b2be884170f372131f64236a44 | 独立品牌、深绿配色、头条结构、高清主图与移动端 |

仅撤销本轮美化的源码命令：`git revert 2e203a782620d0b2be884170f372131f64236a44`。

代码/样式回退不恢复数据库，也不删除文章、图片记录、采集任务或其他站点。线上回退首先读取当前生产版本：如果后续已发布其他 PC 功能，不直接推广旧共享镜像；从最新 main 撤销上述独立提交后重新验证发布。

## 域名与 HTTPS

- 正式网址：https://cinetelaviva.com.br/。
- 站点 ID：c085ed7c-3ef2-5b8f-bfe5-6c51631a74e6。
- 后台名称 Cine Tela Viva，pt-BR，America/Sao_Paulo，articles/ads，独立 Umami。
- 域名注册局 active，2026-12-02 注册；本次之前未被其他现有站点使用。注册记录不等于历史建站记录。
- DNS 后来改用 Cloudflare 名称服务器；源站 A 为 216.128.173.106。
- 已为 apex 和 www 签发 Let's Encrypt SAN 证书，到期 2027-03-02，沿用现有证书续期定时器。
- 生产站点已启用；自定义网关只涉及本域名，HTTP 强制 HTTPS，www 保留路径及参数并 301 到 apex；nginx -t 与 reload 均通过。
- UAT PC #41 SUCCESS，发布目标是已验证的完整镜像 2e203a782620d0b2be884170f372131f64236a44。

## 发布过程中的外部访问变化

production #53、#54 均在公共网址验收时遇到 HTTP 403，并自动恢复此前镜像 295d8e51b91010cbf7337473fb3e40ad71287f59。检查观察到 Cloudflare 地址、源站地址和不同 TLS/HTTP 结果；两次失败均未标记为 Jenkins 发布成功。

部署辅助脚本保留在 E:/brazil_site_group/.codex-tmp/cinetelaviva；UAT 对应 /tmp/codex-viva-*.py。不输出服务器环境文件或凭据。

## 最终源站发布

- 2026-12-02T08:39:41Z，使用现有 deploy/release.py 单独更新 PC，持有 .promotion.lock，并保留服务工具的容器健康失败自动回退。
- 目标 / 实际运行镜像：46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:2e203a782620d0b2be884170f372131f64236a44。
- 原生产 PC 镜像：295d8e51b91010cbf7337473fb3e40ad71287f59。
- 发布记录：生产 /opt/brazil-site-group/releases/20261202T083941743967Z.json。
- 使用真实域名 SNI、系统 CA 与主机名校验，直连源站 HTTPS 验证 32 个首页内链和静态资源，全为 200；未知地址 404，www 带路径及参数 301 到 apex，样式校验值与 UAT 相同。
- 生产实际 CSS SHA-256：e373e98c4027a001cf59ae24acfd1bbdbb57633233ca4d8ce810450f386f6353。
- API 实际运行仍为 7616397aac7b2f14d368ab5315dfa4d55c5f117f；admin 实际运行仍为 5494800fc15f584917394756b10b07a14b721737。三个容器 healthy，production-certificates.timer 为 active。
- 生产源站浏览器 1440/375px：无溢出、无失败图片；域名解析在浏览器测试中明确固定到源站，保留 TLS 验证，并拦截统计请求，避免测试数据污染流量统计。
- 从正常公网 IPv4 DNS 请求正式域名已返回 200 且为新版；公网 www 已返回带原路径及参数的 301。
- 验证限制：未宣称原始 Jenkins 公网探测已通过；不同网络、IPv6、通用自动探测仍出现过 403、TLS 或超时。后续生产发布需留意该检测路径，源站验收不等于全球 DNS/CDN 验收。

源站发布完成后，代码/样式回退仍使用上文精确 git revert 命令，从当前 main 生成新的验证镜像再发布。文章、数据库、图片记录、统计与采集不随样式回退。
