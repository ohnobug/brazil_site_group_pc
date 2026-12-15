import os,sys,json,html,urllib.request,urllib.parse,threading,time,hashlib,random,colorsys,re,mimetypes
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from functools import lru_cache
B=Path(__file__).parent
O=Path('E:/brazil_site_group/reports/regional-100-2026-12-15')
local='KEY' not in os.environ
profiles=O/('sample' if '--sample' in sys.argv else 'profiles') if local else Path('/data')
key=os.getenv('KEY')
e=lambda s:html.escape(str(s),quote=True)
@lru_cache(None)
def profile(k):
 if not re.fullmatch('[a-z0-9]+',k):raise KeyError()
 return json.loads((profiles/(k+'.json')).read_text(encoding='utf-8'))
lock=threading.Lock()
cache=None;expires=0
def fetch(p):
 global cache,expires
 if local:return p['local']
 with lock:
  if time.monotonic()<expires:return cache
  try:
   req=urllib.request.Request('https://46.250.237.49/api/v1/public/site?domain='+p['domain'],headers={'User-Agent':'RegionalSiteFrontend/1.0','DNT':'1'})
   with urllib.request.urlopen(req,timeout=8) as resp: v=json.loads(resp.read(2500000))
   assert v['site']['domain']==p['domain'] and v['site']['id']==p['id'] and v['site']['language']==p['language']
   assert p['marker'] in {a['id'] for a in v['articles']}
   cache=v;expires=time.monotonic()+170+random.randrange(90)
  except Exception as ex:
   print('refresh',type(ex).__name__,flush=True)
   expires=time.monotonic()+45
   if not cache:cache=p['local']
  return cache
def theme(style):
 def col(l,s=0.58,offset=0):
  return '#'+''.join('%02x'%round(x*255) for x in colorsys.hls_to_rgb((style*.618034+offset)%1,l,s))
 dark=style%7 in [1,2,5]
 bg,ink,plate,accent,on=(col(.081,.31),col(.961,.19),col(.135,.27),col(.74,.94,.12),col(.065,.2)) if dark else (col(.962,.32),col(.113,.36),'#ffffff',col(.235,.80,.02),'white')
 fonts=['Georgia','Arial','Trebuchet MS','Arial Black','Georgia','Verdana','Arial','Times New Roman','Arial Black','Georgia']
 return f'--bg:{bg};--ink:{ink};--plate:{plate};--a:{accent};--on:{on};--r:{[0,17,6,24,2,12,0][style%7]}px;--font:{fonts[(style//10+style%10)%10]},Arial,sans-serif;--pop:{col(.65,.86,.38)};--cols:{3+style%3}'
def render(p,v,path):
 br=p['language']=='pt-BR';t=lambda a,b:a if br else b
 name=p['name'];n=p['style'];kind=n%10;mode=n//10;lang=p['language'];d=p['domain']
 data={a['id']:a for a in v['articles'] if a['siteId']==p['id'] and a['language']==lang}
 arr=[g for g in p['entries'] if g['id'] in data];home=data[p['marker']]
 guide=t('Jogos','Permainan');alltext=t('Todos os jogos','Semua permainan');go=t('Ler análise','Baca ulasan');more=t('Continue lendo','Bacaan berikutnya');start=t('Início','Beranda');find=t('Buscar','Cari');topics=t('Comparar','Bandingkan');about=t('Sobre','Tentang');directory=t('/jogos/','/permainan/');pair=t('/comparar/','/bandingkan/');info=t('/sobre/','/tentang/');sub=p['subj'];prefix='https://'+d
 original=arr[:]
 mini={'goal','dice','mines','aviator','plinko','aviamasters','hi-lo'}
 arr.sort(key=lambda x:x['slug'] in mini)
 specials=p['specials']
 def url(g):return directory+g['slug']+'/'
 def spec(g):return t('/temas/','/topik/')+g['slug']+'/'
 def essays(gs):
  return '<section class="essays">'+''.join(f'<a href="{spec(x)}"><small>{e(x["label"])}</small><h3>{e(x["title"])}</h3><p>{e(x["lead"])}</p><b>{go} ↗</b></a>' for x in gs)+'</section>'
 def img(g):return f'<img alt="{e(g["title"])}" src="/art/{g["img"]}" width="380" height="380">'
 def line(g):return e(data[g['id']]['summary'])
 def topic(g):return e(data[g['id']]['title'].split(' — ',1)[-1])
 def card(g,cls='tile',ix=0):
  return f'<a class="{cls}" href="{url(g)}"><div class="photo">{img(g)}</div><div class="words"><small>{ix+1:02d} / {guide}</small><h3>{e(g["title"])}</h3><p>{topic(g)}</p></div></a>'
 def cards(seq,cls='tile'):return ''.join(card(g,cls,arr.index(g)) for g in seq)
 def feature(g):
  return f'<a class="feature" href="{url(g)}"><div class="photo">{img(g)}</div><div class="words"><small>{sub}</small><h2>{e(g["title"])}</h2><p>{line(g)}</p><b class="go">{go} &nbsp; ↗</b></div></a>'
 def label(x):return f'<div class="section"><h2>{e(x)}</h2><a href="{directory}">{alltext} ↗</a></div>'
 def stack(gs):return '<div class="stack">'+cards(gs,'row')+'</div>'
 def grid(gs):return '<div class="grid">'+cards(gs)+'</div>'
 def strip(gs):return '<div class="strip">'+cards(gs,'poster')+'</div>'
 def case(g):
  j=original[(original.index(g)+1)%len(original)]
  return f'<section class="case"><div class="duo">{img(g)}{img(j)}</div><div><small>{topics}</small><h2>{e(g["title"])} × {e(j["title"])}</h2>'+data[g['id']]['body'].split('</h2>')[-1]+f'<a class="go" href="{url(g)}">{go} ↗</a></div></section>'
 def mast():return f'<section class="intro"><small>{sub}</small><h1>{e(name)}</h1><p>{e(home["summary"])}</p></section>'
 def search():return f'<form role="search" action="{directory}"><input name="q" aria-label="{find}" placeholder="{t("Buscar jogo","Cari permainan")}" maxlength="80"><button>{find}</button></form>'
 nav=f'<nav><a href="/">{start}</a><a href="{directory}">{guide}</a><a href="{pair}">{topics}</a><a href="{info}">{about}</a></nav>'
 brand=f'<a href="/" class="logo"><i aria-hidden="true">{["◆","✦","◉","✺","◈","❖","✳","◩","✹","◒"][mode]}</i>{e(name)}</a>'
 top=f'<header>{brand}{nav}{search()}</header>'
 title=home['title'];desc=home['summary']
 if path=='/':
  lead=feature(arr[0]);side=stack(arr[1:4]);wall=strip(arr[1:6]);intro=mast()
  if kind==0: hero='<div class="split">'+lead+side+'</div>'
  elif kind==1:hero='<div class="cinema">'+lead+'</div>'+wall
  elif kind==2:hero='<div class="mozaic">'+cards(arr[:5],'cover')+'</div>'
  elif kind==3:hero='<div class="spread">'+intro+stack(arr[:4])+feature(arr[4])+'</div>'
  elif kind==4:hero='<div class="twin">'+lead+feature(arr[1])+'</div>'+strip(arr[2:7])
  elif kind==5:hero='<div class="rail">'+stack(arr[:5])+feature(arr[5])+'</div>'
  elif kind==6:hero=strip(arr[:5])+'<div class="folio">'+feature(arr[5])+intro+'</div>'
  elif kind==7:hero=case(arr[0])+'<div class="trio">'+cards(arr[1:4],'row')+'</div>'
  elif kind==8:hero='<div class="library">'+intro+grid(arr[:6])+'</div>'
  else:hero='<div class="ticker">'+''.join(f'<a href="{url(x)}">{e(x["title"])}</a>' for x in arr[:7])+'</div><div class="shelf">'+lead+cards(arr[1:3],'cover')+'</div>'
  if kind not in [3,6,8]:hero='<h1 class="sr">'+e(title)+'</h1>'+hero
  rest=arr[[4,6,5,5,7,6,6,4,6,3][kind]:]
  directoryblock=label(t('Mais análises','Ulasan lainnya'))+(grid(rest) if mode%3==0 else '<div class="list">'+cards(rest,'row')+'</div>' if mode%3==1 else '<div class="squares">'+cards(rest,'cover')+'</div>')
  compare=case(arr[-2]);digest='<details><summary>'+t('Notas da edição','Catatan redaksi')+'</summary>'+home['body']+'</details>'
  special=label(t('Especiais sobre slots','Topik pilihan seputar slot'))+essays(specials)
  main=hero+(special+directoryblock+compare if mode in [1,4,6,8] else directoryblock+special+compare)+digest
 elif path in [spec(z) for z in specials]:
  z=next(z for z in specials if spec(z)==path)
  title=z['title'];desc=z['lead']
  gs=[g for g in arr if g['slug'] in z['items']]
  main=f'<article class="report"><small>{e(z["label"])}</small><h1>{e(title)}</h1><p class="deck">{e(desc)}</p></article>'+strip(gs)+'<article class="report">'+''.join('<p>'+e(x)+'</p>' for x in z['paragraphs'])+'<blockquote>'+e(z['question'])+'</blockquote></article>'+essays([a for a in specials if a!=z])
 elif path==directory:
  title=alltext+' · '+name
  main=f'<h1>{alltext}</h1><div class="sort"><span id="num">{len(arr)}</span><button id="sort">A → Z</button></div><div id="catalog" class="{"list" if mode%2 else "grid"}">'+cards(arr,'row' if mode%2 else 'tile')+f'</div><p id="none" hidden>{t("Nenhum jogo encontrado. Tente outro título.","Tidak ada hasil. Coba judul lain.")}</p>'
 elif path==pair:
  title=topics+' · '+name;main='<h1>'+topics+'</h1>'+essays(specials)+''.join(case(g) for g in arr[::2])
 elif path==info:
  title=about+' · '+name
  a=t('Uma publicação independente para adultos sobre símbolos, temas e regras de jogos. Aqui não há cadastro de jogadores, depósitos ou apostas.','Situs bacaan independen untuk orang dewasa tentang simbol, tema, dan aturan permainan. Situs ini tidak menyediakan akun pemain, setoran, atau taruhan.')
  z=t('As descrições e imagens foram adaptadas de páginas arquivadas. As regras variam conforme a versão. Apostas envolvem risco de perda.','Ulasan dan gambar diadaptasi dari arsip halaman permainan. Aturan dapat berbeda menurut versi. Perjudian berisiko menimbulkan kerugian.')
  main=f'<article><h1>{about} {name}</h1><p>{a}</p><p>{z}</p><h2>{t("Referência editorial","Rujukan editorial")}</h2><p>{p["reference"]}</p><p>{t("Usamos o Umami para medir visitas e páginas acessadas.","Kami menggunakan Umami untuk mengukur kunjungan dan halaman yang dibaca.")}</p></article>'+label(sub)+grid(arr[:3])
 else:
  g=next((x for x in arr if path==url(x)),None)
  if not g:return None
  j=original.index(g);item=data[g['id']];title=item['title'];desc=item['summary'];related=(original+original)[j+1:j+5]
  main=f'<div class="crumb"><a href="{directory}">{alltext}</a> / {e(g["title"])}</div><div class="story"><div class="art">{img(g)}</div><article><small>{sub}</small><h1>{e(title)}</h1><p class="deck">{e(desc)}</p>{item["body"]}<a class="go" href="{url(related[0])}">{e(related[0]["title"])} →</a></article></div>'+label(more)+grid(related)
  main+=f'<nav class="prev"><a href="{url(original[j-1])}">← {e(original[j-1]["title"])}</a><a href="{url(related[0])}">{e(related[0]["title"])} →</a></nav>'+essays(sorted(specials,key=lambda x:g['slug'] not in x['items']))
 u=v['site'].get('umami');script=''
 if path not in ('/',info,directory,pair):
  meta={'@context':'https://schema.org','@type':'Article','headline':title,'inLanguage':lang,'description':desc,'mainEntityOfPage':prefix+path,'publisher':{'@type':'Organization','name':name}}
  main+='<script type="application/ld+json">'+json.dumps(meta,ensure_ascii=False).replace('<','\\u003c')+'</script>'
 if u and u['domain']==d and u['scriptUrl'].startswith('https://stats.brasilgiro.com/'):script=f'<script defer src="{e(u["scriptUrl"])}" data-website-id="{e(u["websiteId"])}" data-domains="{d}" data-do-not-track="true"></script>'
 return f'''<!doctype html><html lang="{lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)}</title><meta name="description" content="{e(desc[:158])}"><link rel="canonical" href="{prefix+path}"><link rel="stylesheet" href="/style.css">{script}<script defer src="/site.js"></script><body class="m{mode} k{kind} a{(kind+mode)%5}" style="{theme(n)}"><div class="wrap">{top}<main>{main}</main><footer>{brand}<span>18+ · {t("Conteúdo informativo","Informasi permainan")}</span>{nav}</footer></div></body></html>'''
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def send(self,code,content,ct='text/html; charset=utf-8'):
  if isinstance(content,str):content=content.encode()
  self.send_response(code);self.send_header('Content-Type',ct);self.send_header('Content-Length',str(len(content)));self.send_header('X-Content-Type-Options','nosniff');self.send_header('Cache-Control','public,max-age=86400' if ct.startswith('image/') else 'no-cache')
  self.end_headers()
  if self.command!='HEAD':self.wfile.write(content)
 def do_GET(self):
  host=self.headers.get('Host','').split(':')[0];path=urllib.parse.urlsplit(self.path).path
  try:
   if path=='/healthz':return self.send(200,'ok','text/plain')
   p=profile(host.split('.')[0] if local else key)
   if host!=p['domain']:return self.send(404,'404')
   if path in ['/site.js','/style.css']:return self.send(200,(B/path[1:]).read_bytes(),'text/css' if path.endswith('css') else 'application/javascript')
   if path.startswith('/art/') and path[5:] in [g['img'] for g in p['entries']]:
    img=(O/'media'/p['key'] if local else Path('/art'))/path[5:]
    return self.send(200,img.read_bytes(),mimetypes.guess_type(str(img))[0] or 'image/webp')
   base='https://'+host
   if path=='/robots.txt':return self.send(200,'User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n','text/plain')
   if path=='/sitemap.xml':
    dr,pair,info=('/jogos/','/comparar/','/sobre/') if p['language']=='pt-BR' else ('/permainan/','/bandingkan/','/tentang/')
    paths=['/',dr,pair,info]+[dr+g['slug']+'/' for g in p['entries']]
    paths+=[('/temas/' if p['language']=='pt-BR' else '/topik/')+z['slug']+'/' for z in p['specials']]
    return self.send(200,'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+base+x+'</loc></url>' for x in paths)+'</urlset>','application/xml')
   v=fetch(p)
   out=render(p,v,path)
   if out is None:return self.send(404,'404')
   self.send(200,out)
  except (FileNotFoundError,KeyError):self.send(404,'404')
 do_HEAD=do_GET
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1' if local else '0.0.0.0',4699 if local else 8080),Handler).serve_forever()

