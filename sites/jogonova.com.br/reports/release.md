# JogoNova Inglês 发布记录

2026-12-02，Asia/Shanghai。正式网址：https://jogonova.com.br/ 。该域名在本次检查时不存在站群生产站点记录，公开 HTTPS 返回 520；本次为新站发布。

## 发布版本

- 改动前已推送基线：`baseline/jogonova-english/20261202`，提交 `771e063`；初始共享 PC 基线为 `92bd246f74e95cf762357537c7598758e68d921c`。
- 独立功能提交：`f8199b6c76df141525b9915f364936dff8728efb`，已推送，并合入远端 main；合并时保留了其他会话的新提交。
- 生产/UAT 独立镜像：`brazil-jogonova-english:f8199b6c76df141525b9915f364936dff8728efb`。
- 验证镜像 ID：`sha256:ec66531ee44a39e89c68279a1d55c35fdeffb01b0a613beb33aab9345a96598e`。从已推送提交的 Git archive 在 UAT 构建；生产加载同一个镜像包，没有二次重建。
- 容器：`brazil-jogonova-english`，healthy；独立 Compose `/opt/brazil-apps/jogonova.com.br/compose.yaml`，仅接入既有业务网关网络，无新增公网业务端口。
- 后台站点 ID：`15c1304f-8ace-5f0a-9106-65e8b382564f`；pt-BR / America/Sao_Paulo。后台可以单独启停站点；本版词表为版本化静态资料，不提供后台逐词编辑。
- 生产发布记录：`/opt/brazil-site-group/releases/jogonova-english-20261202T102340Z.json`。发布前独立站版本为空，其他站点配置不作恢复或覆盖。

## 共享线上版本

发布前在生产读取并记录以下实际版本，发布后再次读取一致。其他会话在本次制作期间已经更新 API/Admin，因此没有使用任务开始时的旧版本覆盖它们。

| 服务 | 本次发布前后相同的 SHA |
| --- | --- |
| API | `861d18c7eef70a7d625e580c1356dc662a720ad2` |
| Admin | `ad7434e2b7f1a1be5f047488d85e97c055ecaa86` |
| PC | `92bd246f74e95cf762357537c7598758e68d921c` |

## HTTPS 和验证

- apex / www 的 Let's Encrypt SAN 证书已签发，到期 2027-03-02；现有 `production-certificates.timer` 为 active。
- HTTP 强制 HTTPS；www 保留路径、参数并 301 到 apex；生产 nginx -t / reload 成功。
- 本地完整静态审计：3,168 HTML、3,164 sitemap 页面、104,825 个内部链接，错误 0。
- UAT 对全部 3,164 个 sitemap 地址发起真实 HTTP 请求，状态 200、pt-BR 与 canonical 一致；2,906 词目均含释义和 IPA。
- 生产以真实域名 SNI、CA/主机名校验直连源站，41 个代表页面/资源均为 200，未知地址 404。
- 生产公网正常浏览器 UA 的首页、A/Z 字母页、learn 词条、发音指南、练习页及词表 JSON 均 200；HTTP/www 正确跳转；未知地址 404。本地 Node 网络也确认首页、A 字母页、learn、练习均 200，HTTP/www 跳转正确。
- UAT、生产源站和公网 CSS SHA-256 一致：`f84741a29de5af881876e8ccb586ccbd9cc82ce6a30d2839aabe3f2c95cc93c3`。
- 真实浏览器本地检查：320/375/768/1024/1440px 六类页面共 30 组，无横向溢出；葡语搜索、收藏跨页保存、学习标记、揭示答案和完整十题测验通过。

验证边界：内嵌浏览器打开正式 HTTPS 站时两次超时，因此不宣称已取得生产浏览器截图；正式站可用性由系统证书校验的真实 HTTPS 请求验证。本机内嵌浏览器没有英语 TTS 语音，已验证对应葡语提示；不能据此声称已听到朗读。语音依赖访客浏览器所安装的英语声音。无 UA 的自动探测曾被 Cloudflare 返回 403，正常浏览器 UA 及本地 Node 请求通过。

## 精确回退

仅撤回本次站点源码的命令：

```sh
git revert f8199b6c76df141525b9915f364936dff8728efb
```

本次没有上一版独立英语站可复用。线上恢复到未发布状态，应在统一后台仅停用 `jogonova.com.br`，重新应用网关，然后停止该独立容器；不推广旧共享 PC 镜像。后续若已有这个独立站的已验证版本，优先恢复指定独立镜像。源包、版本化词表、采集来源记录和现存镜像保留用于恢复；不删除其他站点的文章、图片、数据库或采集记录，不执行数据回滚。

证据：同目录 `audit.json`、`visual-qa.json`、`uat-verified.json`、`production-verified.json`。
