# Brazil Site Group PC

Nuxt 4 服务端渲染的站群前台。所有站点共用一个容器，通过网关保留的 `Host` 读取对应站点，仅展示已发布快照；未知或停用站点返回 404。

数据缓存在 Node 服务中按**域名**独立保存，TTL 60 秒，并发请求合并；过期后 API 失败不会返回无限期旧内容。浏览器和网关不叠加缓存 TTL。发布或下架后，前台最多约 60 秒更新。

```powershell
npm ci
npm run dev
npm run typecheck
npm test
npm run build
```

`NUXT_API_BASE` 是仅服务端可见的 API 地址。开发时 `NUXT_DEV_DOMAIN` 将 localhost 映射到一个测试站点；UAT 可通过 `NUXT_PREVIEW_HOST` 和 `NUXT_PREVIEW_DOMAIN` 显式配置单个预览 Host，其余站点按真实域名隔离。

Jenkinsfile 测试后构建镜像并推送 Harbor，按 Git SHA 部署 UAT。共享网关保留 Host 和 HTTPS 协议信息，新域名只需添加配置并经过校验后 reload，无需增加前台容器。


站点设置支持首页统计 JS（纯 JS 或 script 片段），仅首页首次挂载执行；广告位支持首页顶部/底部和文章顶部/底部，按站点隔离，可配置图片及链接或可信运营代码。脚本只在公开前台执行，后台表单不预执行代码。

Umami SDK 根据后端公开配置自动加载，按当前站点域名过滤、排除后台 iframe 并遵守 Do Not Track。站点间不共享统计 ID。开发模式关闭服务端内容缓存，生产 60 秒 TTL 保持不变。
