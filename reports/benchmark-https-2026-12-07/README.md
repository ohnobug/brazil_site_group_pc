# 十站 HTTPS 修复记录

检查时间：2026-12-07T01:34:22.107259+00:00（UTC）。

原因：十个新域名 DNS 已生效，但尚未签发域名证书；HTTPS 返回只包含服务器 IP 的默认证书，导致名称不匹配。

修复：逐站签发正式域名证书并通过原生网关生成器加载。十站四十页 HTTPS 检查通过，原十五站检查通过，Chrome 十站公开首页检查通过。自动续期计时器 active。应用镜像与数据库未改动。

| 域名 | HTTPS | 浏览器 | 证书到期（UTC） |
|---|---|---|---|
| arcopg.com.br | 通过 | 通过 | Mar  7 00:33:49 2027 GMT |
| brisa777.com.br | 通过 | 通过 | Mar  7 00:34:20 2027 GMT |
| nexopg.com.br | 通过 | 通过 | Mar  7 00:33:40 2027 GMT |
| pulsopg.com.br | 通过 | 通过 | Mar  7 00:34:08 2027 GMT |
| velapg.com.br | 通过 | 通过 | Mar  7 00:33:58 2027 GMT |
| brilhopg.com.br | 通过 | 通过 | Mar  7 00:34:55 2027 GMT |
| luapg777.com.br | 通过 | 通过 | Mar  7 00:34:46 2027 GMT |
| ritmo777.com.br | 通过 | 通过 | Mar  7 00:34:34 2027 GMT |
| trevopg777.com.br | 通过 | 通过 | Mar  7 00:35:05 2027 GMT |
| vivapg777.com.br | 通过 | 通过 | Mar  7 00:33:30 2027 GMT |

服务器配置备份：`/opt/brazil-site-group/backups/benchmark-https-20261207/20261207T013152Z`。

线上镜像：
- `API_IMAGE=46.250.237.49:8443/brazil-site-group/brazil-site-group-api:ca2b8dad53a9b7d078c79420504de43dd5359e1a`
- `ADMIN_IMAGE=46.250.237.49:8443/brazil-site-group/brazil-site-group-admin:1411eb2c13c96a49120617c9eca23720e4368044`
- `PC_IMAGE=46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:18515e21e996dd3f49e790ce18831b19d07389a9`

证据：dns.json、https-audit.json、browser.json 和 VivaPG777 手机/桌面截图。浏览器未忽略证书错误，启用 DNT 避免诊断访问写入统计。
