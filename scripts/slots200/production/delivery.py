import json, csv, datetime, hashlib, html
from pathlib import Path
from collections import Counter

p = Path.cwd()
read = lambda f: json.loads(Path(f).read_text("utf-8-sig"))
items = read("public.json")
cf = {r["domain"]: r for r in read("central-cf.json")["new"]}
seen = read("stats.json")
admin = {r["domain"]: r for r in read("native-verify.json")[-1]["perSite"]}
market = {
    s["域名"]: s["市场"]
    for s in csv.DictReader(
        Path("../domains-200-ip.csv").read_text("utf-8-sig").splitlines()
    )
}
assert len(market) == 200 and set(market) == set(cf) == set(seen) == set(admin) == set(
    r["domain"] for r in items
)
assert all(r[1] for r in read("routes.json")) and len(read("routes.json")) == 400
assert (
    hashlib.sha256(Path("active.conf").read_bytes()).hexdigest()
    == Path("active.sha256").read_text().strip()
)
rows = []
links = []
for row in items:
    d = row["domain"]
    a = admin[d]
    c = cf[d]
    m = market[d]
    assert (
        row["ok"]
        and row["root"] == row["article"] == row["www"] == row["http"] == 200
        and row["map"] == 19
    )
    assert (
        seen[d] == row["umami"] == a["analyticsWebsiteId"]
        and a["articles"] == 15
        and c["siteId"] == "s200_" + d[:-4]
        and c["status"] == "ok"
        and c["ipMode"] == "valid-html-v1"
    )
    assert (
        row["lang"]
        == {
            "巴西": "pt-BR",
            "印度尼西亚": "id-ID",
            "菲律宾": "en-PH",
            "孟加拉国": "bn-BD",
        }[m]
    )
    rows.append(
        [
            m,
            row["lang"],
            d,
            "https://" + d + "/",
            row["page"],
            200,
            200,
            200,
            19,
            15,
            c["siteId"],
            seen[d],
            c["status"],
            c["ipMode"],
            m,
        ]
    )
    links.append(
        f'<tr data-market="{m}"><td>{m}</td><td><a href="https://{d}/" target="_blank">{d} ↗</a></td><td>{row["lang"]}</td><td><a href="{row["page"]}" target="_blank">抽检文章</a></td><td><a href="https://{d}/sitemap.xml" target="_blank">19 个网址</a></td><td>已绑定</td><td>正常</td></tr>'
    )
with open("live-200.csv", "w", encoding="utf-8-sig", newline="") as f:
    w = csv.writer(f)
    w.writerow(
        [
            "市场",
            "语言",
            "域名",
            "首页",
            "抽检文章",
            "首页 HTTPS",
            "www 最终状态",
            "HTTP 跳转后状态",
            "站点地图链接数",
            "后台发布文章数",
            "后台站点 ID",
            "Umami ID",
            "Cloudflare 状态",
            "有效 IP 口径",
            "群报表分组",
        ]
    )
    w.writerows(rows)
imgs = read("today-preview/report-manifest.json")["images"]
album = "".join(
    '<a href="today-preview/' + e["file"] + '">' + html.escape(e["title"]) + "</a>"
    for e in imgs
)
page = (
    """<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>200 站上线核查 · 12 月 16 日</title>
<style>body{font:16px/1.7 system-ui,sans-serif;color:#163129;margin:0 auto;width:min(1100px,92%);padding:35px 0}nav{display:flex;flex-wrap:wrap;gap:10px 18px}h1{line-height:1.25}h2{font-size:20px;margin-top:32px}a{color:#075d52;text-underline-offset:4px}table{width:100%;border-collapse:collapse;white-space:nowrap}div{overflow:auto}td,th{text-align:left;padding:12px;border-bottom:1px solid #d2e2de}th{background:#e1eee9}select,input{padding:8px;margin:8px;border-radius:6px;border:1px solid #b1c9c1;font:inherit;max-width:85%}small{color:#576e66}tr:hover{background:#f3f8f6}</style>
<small>2026 年 12 月 16 日　·　北京时区　·　上线核查快照</small><h1>200 个站点已上线</h1>
<p>3,000 篇已发布　·　200 个独立 Umami 绑定　·　200 站已纳入 Cloudflare 和群报表</p>
<h2>今日群报表预览</h2><small>15:48:43 截止，覆盖全部 615 站。首图展示 IP 和 PV，其余图按 IP 统计。排名图仅展示入榜站点。</small><nav>"""
    + album
    + """</nav><h2>新增站点</h2><nav><select aria-label="市场"><option value="">所有市场</option><option>巴西</option><option>印度尼西亚</option><option>菲律宾</option><option>孟加拉国</option></select><input placeholder="搜索域名" type="search"><p id="num"></p><p><a href="live-200.csv">下载核查表</a></p></nav><div><table><thead><tr><th>市场</th><th>HTTPS 首页</th><th>语言</th><th>文章</th><th>站点地图</th><th>Umami</th><th>Cloudflare</th></tr></thead><tbody>"""
    + "".join(links)
    + """</tbody></table></div>
<script>const select=document.querySelector('select'),search=document.querySelector('input');function show(){let n=0;for (const row of document.querySelectorAll('tbody tr')){row.hidden=!!((select.value&&row.dataset.market!==select.value)||!row.innerText.toLowerCase().includes(search.value.toLowerCase().trim()));if(!row.hidden)n++}document.querySelector('#num').textContent=n+' 站'}select.onchange=search.oninput=show;show()</script></html>"""
)
Path("live.html").write_text(
    page.replace("row.innerText", "row.textContent"), encoding="utf8"
)
print(len(rows), len(imgs), Counter(r[0] for r in rows))
