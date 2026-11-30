# Rota 首页灰块排查

类型：UI。用户截图：顶部 1328×250 灰色横幅、首屏第三张小卡和右栏灰色卡片。生产首发代码为 67cc916。

## 证据与原因

生产 HTML 中有两张 `card-skeleton-xs` / `card-horizontal-skeleton` 广告骨架和 9 个空广告组件；截图中的灰色区域没有 img/src。真实图片资源检查通过不能发现这种没有图片节点的占位。

| 假设 | 检查 | 结果 |
| --- | --- | --- |
| 图片文件加载失败 | 对比截图位置的 DOM 与 img/src | 排除：该位置没有图片元素 |
| 原站广告占位留在静态模板 | 检查 Native、BILLBOARD、SUPER 等组件和脚本依赖 | 确认：原站广告 SDK 已移除，但占位仍保留 |

这是导入模板时未完成的终态处理，不是正常的永久加载状态。

## 修复

`scripts/rota_home_cleanup.py` 在导入时移除不能填充的原站空广告区，保留本站后台配置广告。两张卡片使用已本地化的 Axia、GPA 新闻图片、标题和对应有效链接；保留首屏卡片栅格与图片比例。移除空行情组件和菜单广告占位，取消已移除手机底部广告对应的额外留白；CSS 版本升为 v2。

`prepare-rota-reference.py` 调用相同清理函数，防止重新导入时复发。新增 HTTP 回归测试：拒绝广告骨架，要求两个替代卡片有可访问图片和内容链接，并验证后台广告仍可展示。

## 验证

回归测试在旧模板上失败；修复后通过。本地与 Jenkins typecheck 和完整 npm test 通过，27 项测试、0 失败。npm test 同时完成 TypeScript build。Jenkins PC #9、production #12 成功，生产部署测试 14 项通过。

生产代码 `5f5bd8d666444d8e669339b98ac056bd5e257817`，镜像摘要 `sha256:c00c8b6b3a3edfad75570afe793fa90a2c65fb19e1afaa77103daac29fbf2896`。UAT 和公网均确认：广告骨架及空原站广告组件为 0，替代卡片 2 张，72 个不同图片文件 HTTP 200、MIME 类型正确且能实际解码，3 个卡片相关链接均可访问。其余 7 站首页 SHA-256 与发布前完全一致。数据见 `reports/rota/placeholders-production.json`。

生产只更新 PC，API/admin 镜像保持原值。备份 `20261130T111234233872Z.sql.gz`，容器健康、Nginx 校验/reload 和公网 TLS 检查通过。

本轮未取得浏览器截图，不把 DOM 和资源验证表述为逐像素视觉验收。
