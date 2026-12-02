# CineJogora 近期美国大片高清主视觉

2026-12-02（Asia/Shanghai）。用户要求更换首页背景封面，选择近期美国大片及高清横图。

## 影片与素材

选择已在片库公开的《蜘蛛侠：崭新之日》（2026），pt-BR 标题 `Homem-Aranha: Um Novo Dia`，slug `ruyi-83037`。Sony 官方页面确认该作 2026 年发行，已有数字发行；没有使用尚未上映作品充当已公开内容。

- 来源：[Sony 巴西影片官网](https://www.sonypictures.com.br/filmes/homem-aranha-um-novo-dia)、[Sony 美国影片官网](https://www.sonypictures.com/movies/spidermanbrandnewday)。
- 使用官方巴西发行素材：2572×1100 横图、1400×2100 葡语海报。保留原始 JPEG 字节，没有放大低清图或生成假海报。
- 素材保存到本站静态目录，不依赖访客热链。原始 URL、版权来源、尺寸、字节数和 SHA-256 见 [artwork.json](cinejogora-hero-hd-2026-12-02/artwork.json) 及 `sites/cinejogora.com/featured-artwork.json`。

## 页面与数据

横版背景在桌面左侧展示人物，右侧展示片名、简介和播放入口；手机先展示图片，再展示文字和按钮。分类按钮保持上一项已上线的自动换行。

主视觉优先使用管理员精选的美国影片横图，避免后续导入的竖版小封面重新被放大铺满；新影片仍可进入近期栏目及实时加载更多。

部署素材并验证线上 SHA-256 后，才对本片设置精选、排序和横图/海报 URL。使用精确 ID、站点及 revision 校验，只更新本片相关字段并增加管理审计；保留原文、简介、片源、分集和采集数据。修改前状态：[work-before.json](cinejogora-hero-hd-2026-12-02/work-before.json)。

## 验证

TypeScript 构建和 8 项 CineJogora 相关测试通过，含精选横图保持与新影片仍可发现的回归检查。沙盒在 375/768/1024/1440/1920px 验证图片原始尺寸、片名/链接匹配、手机排版和无横向溢出，已查看桌面与手机截图。[核验数据](cinejogora-hero-hd-2026-12-02/preview-verification.json)、[桌面](cinejogora-hero-hd-2026-12-02/preview-1920-hero.png)、[手机](cinejogora-hero-hd-2026-12-02/preview-375-top.png)。

## Git、发布与恢复

基线已推送：`baseline/cinejogora.com-hero-hd/20261202-195101`，提交 `d92bb4103cd653e0670ab94ff3a171b19185586f`。

素材独立提交 `414d7b2fce34068117ded77cbc4af567488bb37c`，默认保留。页面/选择逻辑的独立标签 `feature/cinejogora.com-hero-hd/20261202-195830`；精确代码和样式撤销命令：`git revert feature/cinejogora.com-hero-hd/20261202-195830`。

该撤销保留高清图、海报、电影、分集、文章、数据库和采集记录，不回滚影片资料。若需恢复原推荐或封面数据，须用户明确要求后，依据前后快照并核对最新 revision 单独处理。

发布仅更新 PC，部署前核对线上版本及祖先关系，并使用相同的已验证生产发布执行器，保留备份、生产锁、健康检查、公开站点检查与失败恢复。素材上线后才应用本片设置。由于新设置引用这些新素材，不能直接降级到缺少素材的旧镜像；代码回退应保留素材提交并基于最新版本定向重建，避免覆盖其他站点后续更新。

完成后追加生产结果。
