# BrasilGiro NestJS SSR 发布记录

- 目标：https://brasilgiro.com/
- 最终运行源码：5ffc01b2675921a45dd5b1aa5aafd5dd3be708fe
- 公开前台：NestJS 11 + Express/EJS，无 Vue/React 客户端运行时。
- 巴西葡语汽车首页，源站结构/配色/图片参考 PCauto；车型目录 21 项、品牌 9 项、焦点内容 9 项。
- 搜索、筛选、车型与资讯详情为服务端页面；canonical、Open Graph、JSON-LD、robots/sitemap 已提供。
- 21 项本地自动检查通过，涵盖所有汽车首页内链/资源，其他站点域名模板、缓存失效/503、广告和统计。
- 原站图像本地化并压缩 WebP；文字覆盖与 SEO 内容使用葡语。照片内原有标识仍是原图的一部分。
- 浏览器检查被 Esc 中断，本轮未完成逐像素截图对比，不声称像素完全一致。
- UAT 首轮 PC #5 成功；8 个域名、35 个汽车首页资源和 5 组路由/SEO 检查通过。汽车首页 HTML 29,644 字节，没有中文文本。
- 最终共享版本增加各站手机修复、Central 榜单修复和 Farol 独立模板；Jenkins PC #6 / 生产 #10 均 SUCCESS。
- 生产镜像摘要：sha256:33bf626332c184c6bebf555f16b69df257d738c4237145a59e6166db7e1b5143。
- 发布前已生成数据库备份 20261130T103254632098Z.sql.gz；Nginx 校验/reload、容器健康、全部启用域名的 TLS 检查通过。
- 保留 API ae599f277ea55279f73690abee84ef6692c60a1f、admin 34f1be7ad6cca23404679c614c25aa033b4f7e9d；仅替换 PC。
- 生产推广固定当前线上 API/admin 镜像，仅替换 PC。

## 公网最终验证

生产 8 个业务域名首页均为 200 且站点身份正确，没有 Nuxt hydration 运行时。brasilgiro.com 的 35 个本地首页资源全部返回 200；车型品牌筛选、全文搜索、资讯详情 JSON-LD、robots、sitemap 五组检查通过。验证使用真实 HTTPS 请求与服务端 HTML，无浏览器 JavaScript 依赖。完整记录见 brasilgiro-http-2026-11-30.json。
