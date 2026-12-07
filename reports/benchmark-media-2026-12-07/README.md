# 十站源图替换记录

已按用户要求，十个站使用各自源站采集的图片，替换首页和文章卡片的通用插画。60 篇文章映射至 44 张原图，图片内容未经修改，sha256 校验与采集文件一致。

部分文章的源页面只有标识和图标，使用同一源站的游戏图片作为上下文配图，具体选择已记录在 provenance.json。源图自带的原站水印予以保留。

验证：98 项测试通过；十站在 375、768、1024、1440 宽度下的四十组页面检查通过，无溢出、破图、脚本错误或外部图片依赖。正式发布后另有公网复核记录。

基线标签：`checkpoint/benchmark-covers-20261207`；提交：`7ffa8a475875fcd34993d2aff33850713635f38e`。

图片及来源记录提交：`725a0e3`。显示逻辑提交：`1f2773196b1830089b27100749fa41b377f8f227`、`1b60a0347502f6cd39062da7acf42258a719e274`。

只回退显示逻辑，保留图片、来源记录、文章和数据库：

```powershell
git revert --no-edit 1b60a0347502f6cd39062da7acf42258a719e274 1f2773196b1830089b27100749fa41b377f8f227
```

线上恢复优先复用已验证的原 PC 镜像：`46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:18515e21e996dd3f49e790ce18831b19d07389a9`。恢复前须确认 PC 仍为本次发布版本；只恢复 PC，保留当前 API、管理后台、数据库、图片和采集记录。

当前 PC 镜像：`46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:1b60a0347502f6cd39062da7acf42258a719e274`。原生发布记录：`/opt/brazil-site-group/releases/20261207T020159052454Z.json`。

| 新站 | 对标源站 | 配图记录 |
|---|---|---:|
| nexopg.com.br | 2010b.com.br | 6 |
| arcopg.com.br | ir6.com.br | 6 |
| velapg.com.br | 1859bet.com.br | 6 |
| pulsopg.com.br | valeu777.com.br | 6 |
| brisa777.com.br | betef.com.br | 6 |
| brilhopg.com.br | 28bet.com.br | 6 |
| luapg777.com.br | 1994win.com.br | 6 |
| ritmo777.com.br | 3355win.com.br | 6 |
| trevopg777.com.br | 36slots.com.br | 6 |
| vivapg777.com.br | 777lily.com.br | 6 |
