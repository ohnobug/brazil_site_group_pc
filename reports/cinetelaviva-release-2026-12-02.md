# Cine Tela Viva 发布记录


## 源码与验收

- 功能提交：`295d8e51b91010cbf7337473fb3e40ad71287f59`，已推送 PC main。发布前已保留并发 PixelTela 入口。
- 精确源码回退：`git revert 295d8e51b91010cbf7337473fb3e40ad71287f59`。只撤销本任务功能，不撤销 PixelTela/CineJogora 或业务数据库。
- 合并最新源码后 TypeScript、构建和 81 项测试通过。
- 浏览器 375/768/1440px 无横向溢出、无失败图片；搜索重音归一化、菜单展开、Escape 关闭与焦点返回通过。截图及检查记录在 `reports/cinetelaviva/`。
- 站点 ID：`c085ed7c-3ef2-5b8f-bfe5-6c51631a74e6`。UAT/生产已登记，Umami 已独立关联。
- 生产内部 HTTP 登录连接被重置；使用经 Site 模型校验、持有 workspace revision 锁的内部部署脚本仅新增本域名一行并更新 revision，没有重写其他站点或内容。
- UAT 已启用供 Host 隔离验收；生产仍停用，避免 DNS 未就绪影响其他站点的发布检查。


## UAT 验收

- Jenkins PC #40 SUCCESS，镜像 `46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:295d8e51b91010cbf7337473fb3e40ad71287f59`。
- 通过容器 HTTP 原始 Host 请求验证了 36 个导航、资源和筛选地址；语言、品牌、canonical、统计 ID 正确，未知路径 404。
- CSS SHA-256：`3af1c159f71f56077c1972293a8056be4b1a7db00816834912ea3a853c492032`，与本地相同。
- 验收脚本最初使用 Node fetch 的 Host 头得到 404；改用 node:http 明确发送 Host 后通过。前台路由没有为此修改。

## 生产发布前再次确认

- 本任务发布前 PC 已由并发任务更新为 `10937a6ccfa1b67cc82473ebfbc6e3afa1fdb77f`（production #50 SUCCESS）。本次源码包含该任务，不使用早先的 `4ad93dd` 作为直接镜像恢复目标。
- API 仍为 `22ad04457bfd687865b7f53f64a74a1b64723533`；admin 仍为 `d9fc4db8d42ab552abd99e780826f6f1a41907c9`。
- 已触发本任务 production 队列 #356，参数 SERVICES=pc，明确指定已验证的 295d8e5 完整镜像。
