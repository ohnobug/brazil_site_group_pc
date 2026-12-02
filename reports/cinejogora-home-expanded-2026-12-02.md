# CineJogora 首页分区与电影密度

2026-12-02（Asia/Shanghai）。任务：扩充首页展示行数与模块，保留巴西葡语、黑绿品牌及现有公开片库。

## 最终实现

- 12 个分区：推荐、最新添加、动作、喜剧、悬疑、动画、爱情、恐怖、剧情、奇幻、纪录片、更多发现。空分类不显示；未来公开剧集会出现独立剧集分区。
- 每区 16 张海报，常规桌面 8 列两行；1024px 为 6 列，768px 为 4 列，375px 为 2 列，所有 16 张均可访问，不再通过 CSS 隐藏后续影片。
- 当前真实 200 部公开电影核验：192 个海报展示位，170 部不同作品。栏目内去重，跨栏目优先选择尚未出现的电影。
- 上方新增栏目快捷导航和完整片库入口，压缩首屏主视觉，去除每区重复装饰小字。全部新界面文案为 pt-BR。
- 首页读取最多 300 部公开作品用于分区，完整目录仍独立分页；没有更改片库数据、采集、后台模块、广告设置或统计绑定。

## 修改与验证

源文件：`src/cinejogora.com/index.ts`、`home-sections.ts`，首页和头部模板，本站 CSS，`tests/cinejogora-home.test.mjs`。仅 CineJogora 页面作用域。

- TypeScript 构建通过，全部 85 项测试通过。新增验证覆盖去重、最新内容分配、第一页之后的分类作品、空目录与小目录。
- 沙盒使用线上只读片库快照和本地真实图片，375/768/1024/1440px 均为 12 区、192 张海报，无横向溢出、无隐藏海报、无封面失败。
- 已验证首页请求第二页片库，栏目锚点、分类目录跳转、手机菜单；外部浏览器请求已阻止，不生成线上统计或测试业务数据。
- 截图：[桌面首屏](cinejogora-home-expanded-2026-12-02/preview-1440-top.png)、[动作分区两行](cinejogora-home-expanded-2026-12-02/preview-1440-action.png)、[手机首屏](cinejogora-home-expanded-2026-12-02/preview-375-top.png)。详情：[沙盒核验](cinejogora-home-expanded-2026-12-02/preview-verification.json)。

## Git 与发布保护

修改前已推送基线 `baseline/cinejogora.com-home-expanded/20261202-184304`，提交 `9ce515a796e234ee691fd0c7e380ba684ce9eb73`；当时线上版本见 [release-before.json](cinejogora-home-expanded-2026-12-02/release-before.json)。

本次独立功能标签 `feature/cinejogora.com-home-expanded/20261202-185047`。精确代码/样式回退命令：

```text
git revert feature/cinejogora.com-home-expanded/20261202-185047
```

只撤回本次首页代码与验证文档，不回退其他站点提交，不恢复旧镜像覆盖其他聊天的后续发布。回退保留全部电影、封面、文章、分集、数据库及采集记录；不执行数据回滚。

仅发布 PC，并在发布前核对当前线上镜像和目标版本祖先关系；API/Admin 由生产锁内保留实时版本。发布结果将在完成后追加。
