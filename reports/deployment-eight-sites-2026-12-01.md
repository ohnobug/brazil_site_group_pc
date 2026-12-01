# 八站视觉、SEO 与 Explora GIF 门户生产发布

## 发布结果

- Jenkins PC #13：SUCCESS；源码 `6ea82300dd768933bd7262655b783467ea10cccd`。
- Jenkins production #16：SUCCESS；仅推广 SERVICES=pc 的已验证 SHA 镜像。
- 正式网址：https://exploraslots.com/ 。其余七个既有正式域名同批生效。
- 生产 API 保持 `24732f08dbbecfe14ffbab646f887a88ec1b2f39`，admin 保持 `51d652dcf5b0ea54291b3a9c822b66cc0e8cbcfc`；部署后重新读取生产镜像记录确认。

## Explora 与翻译

参考 WiffleGif 的简洁导航、图片列表与标签浏览方式，使用独立的 Explora Slots 品牌。首批 30 个本地 GIF，包含 3 页列表、实际情绪分类、带重音葡语搜索、详情、相关图片、下载和来源。导航、标题、标签、说明、提示和政策页面均为巴西葡萄牙语；原 GIF 像素中的人物、作品及原字幕保留。

GIF 默认使用静态 WebP 预览，逐个或整页点击播放/暂停；只给可见图片加载动画。详情 ImageObject 使用实际媒体尺寸与来源，不虚构许可、评分、作者或访问量。

## Mapa 复核

完成原来未验收的手游信息条、评分标签、大作入口和侧栏按钮检查；整页截图定位并修复了边框增宽导致第三列换行，以及新闻列表固定高度造成的重叠。平板目录宽度和财经站 Flex 最小宽度也已修复。

## 验证

- 本地 TypeScript、构建和 45 项测试通过，Jenkins 再次通过相同检查。
- 八站 375/768/1024/1440px 共 32 组宽度检查；保存 1440px / 390px 截图与 Mapa 桌面整页图。
- 本地 sitemap 逐页审核 576 个 URL：HTTP、canonical 和索引状态一致，问题数为 0。
- UAT 八站身份、语言、canonical、CSS 内容和搜索 noindex 检查通过。
- 生产八站首页 200；样式内容与已验证本地版本一致；未知路径 404；搜索 noindex 与 robots 规则正常。
- 生产 30 个 GIF 与 30 个预览文件均 200，GIF Content-Length 与本地实际文件一致。第二页与详情 200。
- Rota、Universo、Mapa 外部摘要页继续可访问，但 noindex 且不列入 sitemap；后台完整文章保持可索引。

详细结果：`reports/design-refresh/production.json`、`uat.json`、`sitemap-audit.json`、`viewports.json`。

## 验证边界

视觉截图来自本地使用生产公开数据建立的预览，并已比对生产静态文件。生产发布完成后的内嵌浏览器截图重试超时，未生成生产截图，也未宣称完成生产逐像素对比。生产可用性和资源验证由真实 HTTPS 请求完成。未执行 Search Console 提交或现场 Core Web Vitals 评估；这些不能由本地测试推断。
