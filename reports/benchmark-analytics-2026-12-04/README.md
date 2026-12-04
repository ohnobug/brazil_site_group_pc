# 十个新站统计接入记录

本次为 10 个新域名、10 个新站。原有站点不计入本次新增数量，原 15 个统计绑定保持一致。

已通过现有 API 的 Analytics.ensure 建立 10 个独立 Umami 网站并保存绑定；页面已通过公开内容配置取得正确 ID。后台 7 日概览十站全部返回正常，统计后台单点登录票据创建成功，票据及服务凭据未导出。

| 站点 | 域名 | Umami 网站 ID | 后台概览 | 公网访问 |
|---|---|---|---|---|
| Arco PG | arcopg.com.br | 573ce040-3943-5768-ae45-1665f7c42ce4 | 正常 | 待 NS 生效 |
| Brilho PG | brilhopg.com.br | 7d88933e-a6f0-5b6a-aa6d-5252ef014265 | 正常 | 待 NS 生效 |
| Brisa 777 | brisa777.com.br | b9219065-54f0-5c31-99b5-65d29b46922c | 正常 | 待 NS 生效 |
| Lua PG 777 | luapg777.com.br | 70904616-7923-501c-a2ce-f62de10c9546 | 正常 | 待 NS 生效 |
| Nexo PG | nexopg.com.br | ca8aa96d-513d-50d7-b2c6-3366f0993936 | 正常 | 待 NS 生效 |
| Pulso PG | pulsopg.com.br | f67bb4a0-1a34-5193-b5bc-cb0d36ba0baa | 正常 | 待 NS 生效 |
| Ritmo 777 | ritmo777.com.br | ebb625ea-c310-51cb-8524-ca7f3ee81a31 | 正常 | 待 NS 生效 |
| Trevo PG 777 | trevopg777.com.br | 8aa68efd-0a82-54e6-94c7-c9e824b2bc44 | 正常 | 待 NS 生效 |
| Vela PG | velapg.com.br | 99a7e486-9807-517d-b480-79bb22d1b393 | 正常 | 待 NS 生效 |
| Viva PG 777 | vivapg777.com.br | bf26ea04-a850-5a51-8c55-51173aeef049 | 正常 | 待 NS 生效 |

## 验证方法

生产 Nginx 按各真实 Host 读取首页、列表、文章、搜索共 40 页，均有一个正确的追踪配置。由于新域名公网 DNS 尚未生效，Playwright 将生产 HTML、JS 与静态资源按目标域名回放，并联网加载真实 Umami SDK。40 页各产生一条归属正确的页面事件；重复运行加载器不重复注入，Do Not Track 开启时不采集。全部事件在提交前拦截，测试未写入访问量。

公网访问检查与回放验证分开记录：截至 DNS 检查时间，新十域名仍未解析至生产服务器，不能将回放通过视为公网已可访问。实际访问量从正常访问产生后累计，不补造历史数据。

## 版本与数据保护

基线标签 checkpoint/benchmark-analytics-10sites-20261204 已提前推送，指向 235550833041cd8ed8dac0ea2652f42a71dc6d40。本次只补齐统计服务中的网站及 MySQL 绑定，不修改应用代码、样式或运行镜像。旧绑定保持不变；统计记录默认保留，删除或恢复统计数据需要用户明确要求。操作前私有备份位置见 link.json。

配置参考：[Umami 官方追踪器配置](https://docs.umami.is/docs/tracker-configuration)。
