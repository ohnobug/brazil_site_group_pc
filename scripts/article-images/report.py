from pathlib import Path
from collections import Counter
import json,csv,shutil,hashlib
p=Path('slots/fill')
load=lambda n:json.loads((p/n).read_text(encoding='utf8'))
def read(name):return list(map(json.loads,(p/name).open(encoding='utf8')))
def export(name,columns,items):
 with (p/name).open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(columns);w.writerows(items)
plan=load('plan.json');public={q[0]:q for q in read('final-articles.jsonl')}
before={r[3]:r for r in list(csv.reader(open('slots/media/missing-pages.csv',encoding='utf-8-sig')))[1:]}
checks={(q['id'],q['mobile']):q for q in read('final.dom')}
assert len(plan)==len(before)==len(public)==410 and len(checks)==820
rows=[]
def dims(rec):
 assert rec['ok'] and not rec['bad'] and not rec['overflow'] and not rec['linked'] and abs(rec['iw']/rec['ih']-384/300)<0.01
 return str(rec['iw'])+' × '+str(rec['ih'])
(p/'thumbs').mkdir(exist_ok=True)
for a in plan:
 d=a['domain'];url='https://'+d+a['path'];old=before[url]
 id=a['id'];assert public[id][2]=='ok'
 f=Path(a['src']).name
 image=Path('../homepage-covers-20261217/media')/f
 assert hashlib.sha256(image.read_bytes()).hexdigest()==a['sha']
 shutil.copyfile(image,p/'thumbs'/f)
 rows.append([d,old[1],old[2],url,'https://'+d+a['src'],dims(checks[id,False]),dims(checks[id,True]),round(public[id][3]/1024,1),f])
rows.sort()
export('illustrated.csv',['站点','语言','文章','原网址','图片','电脑宽高 px','手机宽高 px','大小 KiB','素材'],rows)
prior={r[0]+r[1]:r[2] for f in ['prior-public.jsonl','priorbr-public.jsonl'] for r in read(f)}
origin={r[0]+r[1]:r for r in read('restored-origin.jsonl')}
result={r[0]+r[1]:r for f in ['restored-public.jsonl','after-public.jsonl'] for r in read(f)}
assert len(result)==len(origin)==len(prior)==4030
cd=load('checks.json')
old=[]
for k,v in sorted(result.items()):
 assert origin[k][2]==v[2]==200 and v[3]==cd[k]==origin[k][3]
 old.append([v[0],'https://'+k,404,prior[k],origin[k][2],v[2],v[4],v[3]])
export('restored.csv',['域名','旧页面现用图片','修复前源站','修复前公网','修复后源站','修复后公网','字节','SHA256'],old)
c=Counter(r[0] for r in rows);o=Counter(v[0] for v in old)
assert len(c)==52 and len(o)==70 and len(set(c)|set(o))==73
assert load('decoded.json')['errors']==[] and load('decoded.json')['decoded']==633
export('sites.csv',['域名','补图文章','恢复图片地址'],[[h,c[h],o[h]] for h in sorted(set(c)|set(o))])
page="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>文章配图复检 · 2026-12-29</title>
<style>*{box-sizing:border-box}body{color:#19364c;background:#f3f7fa;font:15px/1.65 system-ui,sans-serif;margin:0}main{max-width:1140px;margin:auto;padding:32px 18px}header{border-bottom:2px solid #126859;padding-bottom:18px}h1{margin:4px 0;font-size:clamp(24px,4vw,38px)}small,label{font-size:14px;color:#476177}b{color:#006953}nav{display:flex;gap:18px;flex-wrap:wrap;margin:12px 0}a{color:#095a88;text-decoration-thickness:1px;text-underline-offset:3px}button,select,input{color:inherit;background:white;padding:10px;border:1px solid #b6c5ce;border-radius:6px;font:inherit}input{flex:1;min-width:160px}#filters{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}article{display:flex;gap:17px;align-items:center;background:white;padding:15px;border-bottom:1px solid #d6e0ec;overflow-wrap:anywhere}article img{width:clamp(86px,19vw,155px);height:auto;aspect-ratio:384/300;border-radius:7px}article a{display:inline-block;font-weight:650;margin:4px 0}article div{min-width:0}article small{display:block}button{cursor:pointer;margin:14px 0;width:100%}button[hidden]{display:none}footer{margin:24px 0;font-size:14px}#count{margin:12px 0}#count,header small{font-weight:600;color:#006953}</style>
<main><header><small>2026 年 12 月 29 日　/　73 个站点</small><h1>文章配图发布与复检</h1>
<b>410 篇补图</b>　电脑和手机各复检 410 次，均通过。<br><b>4,030 个站内图片地址恢复</b>　70 个站点的源站和公网文件均一致。两批有 49 个站点重叠。
<nav><a href="illustrated.csv">逐篇明细</a><a href="restored.csv">旧图复测</a><a href="sites.csv">按站汇总</a></nav></header>
<div id="filters"><select id="kind" aria-label="范围"><option value="a">新补正文图</option><option value="b">恢复旧图地址</option></select><input type="search" id="query" placeholder="搜索域名、标题或地址" aria-label="搜索"><select id="lang" aria-label="语言"><option value="">全部语言</option><option>es-MX</option><option>pt-BR</option><option>id-ID</option></select></div><div id="count" aria-live="polite"></div>
<section id="results"></section><button id="next">继续显示</button>
<footer>专题使用站内图库中的 16 张示例图，同一站的本批页面不重复。预览采用本地素材副本，点击文章标题可打开线上原文。桌面按 1366 像素、手机按 390 像素，用公网 HTML、图片和对应脚本、样式在隔离浏览器中验证。旧图按域名和路径计数，包含正文、卡片及页面资源引用。源站修复前均为 404，公网当时有 1 个地址仍有可用缓存。检查范围为本批 410 篇及复查时发现的图片地址，未评审所有历史文章的图文相关度。</footer></main>
<script>
const a=__DATA__,b=__OLD__,$=id=>document.getElementById(id);
const node=(p,t,s)=>{const el=document.createElement(t);if(s)el.textContent=s;p.append(el);return el};
let matches=[],at=0;
function render(){
 const isNew=$('kind').value==='a',limit=Math.min(at+30,matches.length);
 for(;at<limit;at++){let row=matches[at],el=node($('results'),'article');
 if(isNew){let im=node(el,'img');im.src='thumbs/'+row[8];im.loading='lazy';im.alt='文章配图'}
 const box=node(el,'div');node(box,'small',row[0]+(isNew?' · '+row[1]:' · 原网址 200'));
 const link=node(box,'a',isNew?row[2]:row[1]);link.href=isNew?row[3]:row[1];link.target='_blank';link.rel='noreferrer noopener';
 node(box,'small',isNew?'电脑 '+row[5]+'　手机 '+row[6]+'　'+row[7]+' KiB':'源站与公网文件一致')}
 $('next').hidden=at===matches.length;
}
function update(){
 const isNew=$('kind').value==='a',q=$('query').value.trim().toLowerCase();$('lang').hidden=!isNew;
 matches=(isNew?a:b).filter(r=>(!isNew||!$('lang').value||r[1]===$('lang').value)&&r.join(' ').toLowerCase().includes(q));at=0;
 $('count').textContent=new Set(matches.map(x=>x[0])).size+' 个站点 · '+matches.length+(isNew?' 篇文章':' 个图片地址');$('results').replaceChildren();render()}
$('next').onclick=render;$('kind').onchange=update;$('lang').onchange=update;$('query').oninput=update;update()
</script></html>"""
enc=lambda data:json.dumps(data,ensure_ascii=False).replace('<',r'\u003c')
(p/'index.html').write_text(page.replace('__DATA__',enc(rows)).replace('__OLD__',enc([row[:2] for row in old])),encoding='utf8')
print(len(rows),len(old),len(list((p/'thumbs').glob('*.webp'))),len(set(c)&set(o)))

