"""Self-contained offline overview from the actual browser captures."""
from pathlib import Path
import json,html,base64
here=Path(__file__).resolve().parents[1]/'reports/regional-140-2026-12-14'
out=Path('E:/brazil_site_group/reports/regional-140-2026-12-14')
out.mkdir(exist_ok=True)
read=lambda f:json.loads((here/f).read_text('utf8'))
data=read('designs.json')
esc=html.escape
groups={'ID':'印度尼西亚','PH':'菲律宾','BD':'孟加拉国','BR':'巴西'}
profiles={p['domain']:p for p in read('profiles.json').values()}
get=lambda domain,w:'data:image/jpeg;base64,'+base64.b64encode((here/'screenshots'/f'{domain}-{w}.jpg').read_bytes()).decode()
doc="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>四国站点 · 140 站设计预览</title>
<style>*{box-sizing:border-box}body{margin:0;background:#f4f3ee;color:#152d29;font:16px/1.65 system-ui,"Microsoft YaHei",sans-serif}main,header{max-width:1640px;margin:auto;padding:28px 4%}header{padding-bottom:0}h1{font-weight:650;font-size:clamp(32px,4vw,56px);letter-spacing:-.045em;line-height:1.2;margin:18px 0}p{margin:5px 0}header small{letter-spacing:.08em}nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;position:sticky;top:0;background:#f4f3ee;padding:16px 4%;border-bottom:1px solid #bccac2;z-index:2}button,input{padding:12px 18px;border:1px solid #80978d;background:none;border-radius:6px;font:inherit;cursor:pointer;color:inherit}input{background:white;cursor:text;max-width:100%}button[aria-pressed=true]{color:white;background:#18423a}#view{margin-left:auto}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,410px),1fr));gap:28px}article{background:white;border-radius:12px;overflow:hidden;align-self:start;border:1px solid #d9ded9}article footer{padding:20px}a{color:#18423a;text-underline-offset:4px;font-weight:650;font-size:21px}span{color:#465f56;font-size:14px}article button{padding:0;display:block;width:100%;border:none;border-radius:0;background:#e5e7de}img{display:block;max-width:100%;margin:auto}article img{width:100%;aspect-ratio:1.44}article img.phone{display:none}body.mobile article img.phone{display:block;aspect-ratio:auto;max-width:280px}body.mobile article img.wide{display:none}dialog{max-width:94vw;max-height:96vh;border:0;border-radius:10px;padding:12px;background:#fff}dialog::backdrop{background:#122925d9}dialog button{display:block;margin:0 0 10px auto}dialog img{max-height:80vh}#count{margin-left:8px}[hidden]{display:none!important}</style>
<header><small>2026.12.14　/　四国站点</small><h1>140 个网站的首屏</h1><p>本地浏览器实测截图 · 点击截图放大，点击域名打开公网。预览不代表实时可用性或搜索收录状态。</p></header>
<nav><button data-region="" aria-pressed="true">全部</button>"""
for k,v in groups.items():doc+=f'<button data-region="{k}" aria-pressed="false">{v} {sum(t["country"]==k for t in data)}</button>'
doc+='<input type="search" placeholder="按域名筛选" aria-label="按域名筛选"><span id="count">140 站</span><button id="view" aria-pressed="false">看手机版</button></nav><main>'
for k,v in groups.items():
 for t in data:
  if t['country']!=k:continue
  d=t['domain'];p=profiles[d]
  doc+=f'<article data-region="{k}" data-name="{d}"><button aria-label="放大 {d}"><img class="wide" loading="lazy" src="{get(d,1440)}" alt="{d} 桌面版"><img class="phone" loading="lazy" src="{get(d,390)}" alt="{d} 手机版"></button><footer><a href="https://{d}/" target="_blank" rel="noopener noreferrer">{d} ↗</a><p lang="{p["language"]}">{esc(t["headline"])}</p><span>{v} · {p["host"]} · {len(p["entries"])} 条内容</span></footer></article>'
doc+="""</main><dialog><button>关闭</button><img alt="首屏大图"></dialog><script>
let chosen='';const q=document.querySelector('input'),cards=[...document.querySelectorAll('article')],filters=[...document.querySelectorAll('nav [data-region]')],box=document.querySelector('dialog'),view=document.querySelector('#view');
function apply(){for(const c of cards)c.hidden=!!(chosen&&c.dataset.region!==chosen)||!c.dataset.name.includes(q.value.trim().toLowerCase());document.querySelector('#count').textContent=cards.filter(c=>!c.hidden).length+' 站';filters.forEach(b=>b.setAttribute('aria-pressed',String(chosen===b.dataset.region)))}
q.oninput=apply;filters.forEach(b=>b.onclick=()=>{chosen=b.dataset.region;apply()});
view.onclick=()=>{const on=document.body.classList.toggle('mobile');view.textContent=on?'看桌面版':'看手机版';view.setAttribute('aria-pressed',String(on))};
cards.forEach(c=>c.querySelector('button').onclick=()=>{box.querySelector('img').src=c.querySelector(document.body.classList.contains('mobile')?'.phone':'.wide').src;box.showModal()});box.querySelector('button').onclick=()=>box.close()
</script></html>"""
(out/'gallery.html').write_text(doc,'utf8')
print(out/'gallery.html',len(doc))
