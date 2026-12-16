# 四地区静态专刊

项目数据默认保存在 E:/brazil_site_group/reports/slots-200-20261216，下文记为 WORK。可以用 SLOTS_DATA 改路径。这个目录包含原始摘录、校验文件及本地路径，应当保留在内部。Git 只记录程序。基线为 checkpoint/slots200-20261216，指向 c0ced005427ce26caf53a851112ce25e66d556ea。此批新站无线上前版，本次没有改动已有站或服务器。

## 复现预览

使用 Python 3.12 和 requirements.txt。原始发布输入在 WORK/editorial-inputs-private.zip，解压到一个独立数据目录，指定 SLOTS_DATA。静态构建不调用模型。输出目录应当是空目录或仅包含此批站点的独立副本，不要覆盖其他发布。

    python build.py
    python shots.py
    python gallery.py
    python qa.py
    python test_gallery.py
    python package_sites.py
    python preview_server.py

浏览器测试使用安装在 Windows 默认位置的 Chrome。站点总览是 WORK/index.html，预览程序默认使用环境变量 SLOTS_DATA，若未设置则在预览程序同级找 index.html。随交付复制到 WORK 的 open-preview.cmd 提供本地 HTTP，可跨页面测试收藏。通过文件直接打开时浏览器可能按文件隔离收藏。QA 逐页检查链接、类名前缀、JSON-LD、规范网址、站点地图和图片。Chrome 检查 200 个首页，交互流程抽测 16 站各两档宽度。

## 编辑流程

inventory.py 从 SLOTS_SOURCE 指向的早期资料库和指定 CSV 分配游戏与语言。art.py 转 WebP 92。editor.py 和 review.py 生成并修订资料，polish.py 做词汇清理。compare.py 生成文章，proof.py 及 accept.py repair 筛查重试。accept.py freeze 是首次定稿操作，会覆盖同名稿件，不能对已经人工改过的目录直接重跑。headlines.py 为重复标题生成候选。originality.py 生成标题清单和 8 词片段交集报告，需要上一批 edited 和更早的 reviewed-drafts 目录。rewrite.py 从报告选择重合较多的稿件重新编辑，须在独立工作副本执行后重新跑比对与 QA。

片段比例统计每篇导语、分析和观察示例中连续八个词的不同片段，在整个对照库出现的比例。按空白和标点分词，保留孟加拉文字母附标。标题按大小写和标点归一化判断。共用导航、资料条目、图片和测色说明不计入。该检查不能判定事实准确、版权或索引状态。每个市场有独立的游戏组合清单，跨语言可有相同组合。文章内配色条来自原封面缩至 100 × 100 后的五色中位切分，亮度采用灰度阈值 128。

## 每周草稿

默认连接内网 Qwen4-35B-A3B。SLOTS_MODEL_URL 可指定模型服务根地址，SLOTS_WORKERS 可更改并发数。python weekly.py --plan-only 仅准备当周选题。python weekly.py 读取已有周计划，按站补缺，不跨语言混稿。重复执行不覆盖已有周稿。weekly/年-周号/review.json 标记待审或缺稿，drafts 内有两份来源网址。没有可用新组合时该站跳过，需要补充来源。编辑复核后才可将数据合并至独立的待发布版本并重新运行全量校验。没有自动发文。

schedule.ps1 不带参数只排题。带 -Enable 时注册当前 Windows 用户的周一 09:00 定时任务，使用本地时区，需登录用户并保留当前脚本路径和 Python 环境。当前未创建常驻任务。

## 部署边界

slots-200.zip 只包含 web 各域名独立目录、compose.yaml 和 servers.conf。入口只绑定本机 8216，按 Host 匹配，未知 Host 返回 404。www 定向到 HTTPS 根域。部署前核对已注册域名、图片和文字授权、源站 TLS、代理转发和统计配置，记录目标机现有镜像及路由，在隔离目录执行 docker compose run --rm magazines nginx -t。此处未运行容器。不要将整个 WORK 或私有输入包上传公开目录。网页、草稿与取证资料独立于源码回退。
