# CineJogora 分类导航换行

用户指出分类按钮被横向滚动条遮挡，要求放不下时分两行显示。

仅调整本站 `.home-nav`：增加 `flex-wrap: wrap`，将横向滚动改为 `overflow: visible`，移除滚动条样式；样式版本递增至 v5。沿用原有按钮和原生栏目锚点。

沙盒在真实只读首页上拦截样式为修改版本，检查 320–1920px 共 11 个宽度：13 个按钮均完整显示，无分类栏或页面横向溢出，最小按钮高度 44px；桌面自然形成两行，手机按可用宽度继续换行；最后一个分类锚点可用。没有为此 CSS 调整新增单元测试。

证据：[桌面两行](cinejogora-nav-wrap-2026-12-02/preview-1448.png)、[手机](cinejogora-nav-wrap-2026-12-02/preview-375.png)、[核验数据](cinejogora-nav-wrap-2026-12-02/preview-verification.json)。遵循 Website Design 与响应式布局规范。

基线 `baseline/cinejogora.com-nav-wrap/20261202-193820`，提交 `b7aeb6d6ea75ff39045dccc1aa2bdbeb7242050a`，已推送。独立修复标签 `fix/cinejogora.com-nav-wrap/20261202-194112`；精确撤销命令：`git revert fix/cinejogora.com-nav-wrap/20261202-194112`。只撤销此导航样式与缓存版本，不回退其他站点代码，保留全部影片、图片、分集、文章、数据库及采集记录。

发布前核对在线镜像，使用 CI 验证后的不可变 PC 镜像；仅更新 PC，保留其余服务实时版本。完成后追加线上验证结果。

## 生产核验补记

修复已独立发布，线上 PC 版本 `d92bb4103cd653e0670ab94ff3a171b19185586f`。CI #47 通过，沿用生产备份、发布锁、健康和公开站点检查，仅更新 PC。线上 320–1920px 共 11 个宽度、13 个按钮均无横向溢出，桌面两行；见 [production-verification.json](cinejogora-nav-wrap-2026-12-02/production-verification.json)。后续首页焦点图后台配置继续保留该换行样式。
