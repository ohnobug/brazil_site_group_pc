"""Private browser and handover tables. Keep outside the public directory."""

from build import *

countries = ["巴西", "印度尼西亚", "菲律宾", "孟加拉国"]
layouts = "叠放封面|主稿与侧栏|对称双海报|编号目录|横幅专栏|居中画廊|九宫格图鉴|深色拼贴|错位拼图|全幅封面|左侧索引|四格画册|三栏报纸|跨栏叠图|纵向双刊|单封面专题|横向双刊|横向索引|双栏长摘要|十二格图墙".split(
    "|"
)


def csvout(name, rows):
    with (WORK / name).open("w", encoding="utf-8-sig", newline="") as fp:
        csv.writer(fp).writerows(rows)


def gallery():
    sites = load(WORK / "ready.json")
    games = load(WORK / "inventory.json")
    records = [
        [
            "市场",
            "语言",
            "品牌",
            "域名",
            "目标解析IP（待注册）",
            "首页",
            "导航",
            "主题",
            "正文",
            "CSS 前缀",
            "文章数",
            "预览路径",
        ]
    ]
    articles = [
        [
            "市场",
            "语言",
            "域名",
            "标题",
            "本地文章路径",
            "源资料一",
            "源资料二",
            "分析与导语词数（按空格）",
        ]
    ]
    cards = []
    for s in sites:
        e = Edition(s, games, WORK / "web")
        l = e.layout
        market = countries[s["i"] // 50]
        url = "web/" + s["domain"] + "/"
        key = s["key"]
        records.append(
            [
                market,
                s["lang"],
                e.name,
                s["domain"],
                s["ip"],
                layouts[l],
                e.mast + 1,
                e.skin + 1,
                e.article + 1,
                key + "-",
                len(s["pairs"]),
                url + "index.html",
            ]
        )
        for p, d in e.articles:
            articles.append(
                [
                    market,
                    e.lang,
                    s["domain"],
                    d["title"],
                    url + e.url(p),
                    games[p[0]]["src"],
                    games[p[1]]["src"],
                    len(" ".join(d[v] for v in ("lead", "analysis", "check")).split()),
                ]
            )
        cards.append(f"""<article data-country="{market}" data-layout="{l}" data-key="{key}" data-search="{s["domain"]} {e.lang} {market} {e.name}">
  <a href="{url}index.html" target="_blank" rel="noopener"><div><img loading="lazy" src="shots/{key}-1360.jpg" alt="{e.name} 首页"></div>
  <h2>{s["domain"]} <span>↗</span></h2></a><p>{market} · {e.lang}　{layouts[l]}　{len(e.articles)} 篇</p>
  <footer><a href="{url + e.url(e.articles[0][0])}" target="_blank">首篇文章</a><a href="{url + e.tool}" target="_blank">对比工具</a><a href="shots/{key}-390.jpg" target="_blank">手机截图</a></footer></article>""")
    csvout("sites-200.csv", records)
    csvout("content-index.csv", articles)
    html = (
        """<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>四地站点预览 · 200 站</title>
<style>*{box-sizing:border-box}body{background:#f3f4f0;color:#182623;font:15px/1.65 system-ui,"Microsoft Yahei",sans-serif;margin:0}header,nav,main{padding:24px 4vw}header{background:#142f29;color:white;padding-block:36px}header b{font-size:13px;letter-spacing:.1em;color:#addec2}h1{font-size:clamp(24px,4vw,46px);margin:6px 0}p{margin:5px 0;color:#50615b}header p{color:#c5dfd7}a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}nav{position:sticky;top:0;background:#f3f4f0f7;display:flex;flex-wrap:wrap;gap:10px;align-items:center;z-index:2;border-bottom:1px solid #ced5cd}button,select,input{font:inherit;background:white;border:1px solid #bbc7be;padding:7px 13px;border-radius:6px;min-width:0}button{background:#185745;color:white;cursor:pointer}nav b{margin-left:auto}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,375px),1fr));gap:36px 24px}article{min-width:0}article div{background:#dce3dc;overflow:hidden;aspect-ratio:1360/930;border:1px solid #d5ddd6;border-radius:10px}img{width:100%;height:100%;object-fit:contain}h2{font:650 19px system-ui;margin:12px 0 0}span{float:right;color:#306d52}footer{display:flex;gap:20px;color:#175945;font-size:14px}main.mobile{grid-template-columns:repeat(auto-fill,minmax(min(100%,218px),1fr))}.mobile article div{aspect-ratio:390/850}.mobile h2{font-size:16px}@media(max-width:650px){nav{padding-block:12px}input{width:100%}nav b{font-size:13px}button,select{font-size:13px;padding:6px}}[hidden]{display:none}</style>
<header><b>本地预览　/　域名待注册</b><h1>四地游戏设计专刊</h1><p>200 个网站　·　3,000 篇对比　·　20 种首页结构</p><p>点首页进入网站。可按市场、版式筛选，或切换手机截图。</p></header>
<nav><input type="search" placeholder="输入域名、站名或语言" aria-label="筛选站点"><select id="region" aria-label="市场"><option value="">全部市场</option>"""
        + "".join(f"<option>{m}</option>" for m in countries)
        + """</select><select id="layout" aria-label="版式"><option value="">全部版式</option>"""
        + "".join(f'<option value="{i}">{n}</option>' for i, n in enumerate(layouts))
        + """</select><button>切换到手机</button><b id="total">200 站</b></nav><main>"""
        + "".join(cards)
        + """</main>
<script>const q=s=>document.querySelector(s),cards=[...document.querySelectorAll('article')],region=q('#region'),layout=q('#layout'),box=q('input');
function filter(){let n=0;for(const a of cards){const d=a.dataset;a.hidden=!!((region.value&&region.value!==d.country)||(layout.value&&layout.value!==d.layout)||!d.search.toLowerCase().includes(box.value.trim().toLowerCase()));if(!a.hidden)n++}q('#total').textContent=n+' 站'}
region.onchange=layout.onchange=box.oninput=filter;filter();q('button').onclick=()=>{let mobile=q('main').classList.toggle('mobile');q('button').textContent=mobile?'切换到桌面':'切换到手机';for(const a of cards)a.querySelector('img').src='shots/'+a.dataset.key+'-'+(mobile?390:1360)+'.jpg'}
</script></html>"""
    )
    textfile(WORK / "index.html", html)


if __name__ == "__main__":
    gallery()
