import json,hashlib,os,re,shutil,time,sys,subprocess,html,concurrent.futures
from pathlib import Path
from xml.etree import ElementTree as ET
here=Path.cwd()
backup=here/'originals'
batch=json.loads(Path('batch.json').read_text())
platform,action=sys.argv[1:3]
apply=action=='apply'
def put(f,data,prev=None):
 assert f.is_absolute()
 if f.exists() and f.read_bytes()==data:return
 if prev is None:assert not f.exists(),str(f)
 else:assert f.read_bytes()==prev,str(f)
 if not apply:return
 b=backup/str(f).lstrip('/')
 b.parent.mkdir(parents=True,exist_ok=True)
 if prev!=None:
  if not b.exists():shutil.copy2(f,b)
  assert b.read_bytes()==prev
 tmp=f.with_name('.'+f.name+'.tmp60')
 tmp.write_bytes(data)
 if prev is not None:shutil.copymode(f,tmp)
 else:tmp.chmod(0o644)
 os.replace(tmp,f)
 with open('changes-'+platform+'.jsonl','a') as log:print(json.dumps([str(f),hashlib.sha256(data).hexdigest(),prev is None]),file=log)
def profile(d,s):
 k=d.split('.')[0]
 folder=Path('/opt/br-id100')
 f=folder/'profiles'/(k+'.json')
 old=f.read_bytes()
 p=json.loads(old)
 assert p['domain']==d and p['language']==s['locale']
 imgs=list(dict.fromkeys(x['img'] for x in p['entries'] if (folder/'media'/k/x['img']).exists()))
 assert len(imgs)>=1
 existing={a['id'] for a in p['entries']}
 changes=[a for a in s['items'] if a['id'] not in existing]
 if not changes:return
 assert len(changes)==len(s['items']) and len(p['entries'])+len(p['specials'])+4==s['initial']
 for j,a in enumerate(changes):
  p['entries'].append(dict(id=a['id'],slug=a['slug'],title=a['title'],img=imgs[j%len(imgs)]))
  if 'local'in p and 'articles'in p['local']:
   p['local']['articles'].append(dict(id=a['id'],slug=a['slug'],title=a['title'],summary=a['summary'],body=a['body'],siteId=p['id'],language=s['locale'],sourceUrl='https://'+d+a['path']))
 assert len({z['slug'] for z in p['entries']})==len(p['entries'])
 assert len(p['entries'])+len(p['specials'])+4==60
 put(f,json.dumps(p,ensure_ascii=False,separators=(',',':')).encode(),old)
def static(d,s):
 import shell60 as lib
 import journal60 as jt
 lang=s['locale'];journal=s['stack']=='tel'
 folder=Path(jt.SITE_DIR) if journal else Path(lib.MX_ROOT if lang=='es-MX' else lib.BRID_ROOT)/d
 idx=folder/'index.html';sm=folder/'sitemap.xml'
 old=idx.read_bytes();xml=sm.read_bytes()
 t=old.decode();doc=xml.decode()
 arts=s['items']
 if all((folder/a['path'][1:]).exists() and a['path'] in doc and a['slug'] in t for a in arts):return
 assert len(set(x.text for x in ET.fromstring(xml).iterfind('.//{*}loc')))==s['initial'],(d,'sitemap',doc.count('<loc>'))
 if journal:
  sample=(folder/jt.SAMPLE).read_text()
  gi=t.index('id="guias"')
  card=re.search('<article class="card".*?</article>',t[gi:],re.S).group()
  catalog=folder/'catalogo.json';orig=catalog.read_bytes();cat=json.loads(orig)
  insert=t.index('<div class="grid">',gi)+len('<div class="grid">')
  links=''
 else:
  k=d.split('.')[0]
  info=lib.harvest(str(folder),lang,k)
  assert info,(d,'shell')
  pics=sorted(f for f in (folder/'media').glob('*.webp') if f.stat().st_size>1000)
  assert pics,(d,'media')
  insert=t.index('</main>')
  heading={'pt-BR':'Desafios de tabuleiro','es-MX':'Retos de tablero','id-ID':'Tantangan papan'}[lang]
  links=f'<section class="{k}-block" id="exercise60"><div class="{k}-section"><h2>{heading}</h2></div><ul style="display:grid;gap:.75rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));padding:0;list-style:none">'
 docs=[]
 for j,a in enumerate(arts):
  sib=arts[j+1:]+arts[:j]
  if journal:
   page,err=jt.build_story(sample,a,sib[0]);assert not err,err
   pic=['vale','colina','neve','cidade','pista','bola','vale','cidade'][j]
   page=page.replace('/neve.webp','/'+pic+'.webp')
   links+=jt.build_card(card,a).replace('/neve.webp','/'+pic+'.webp')
   cat.append([a['slug'],jt.META_GAME,a['title']])
  else:
   page=lib.build_page(d,lang,info,a,sib)
   assert not lib.validate(page,d,a['slug']),(d,lib.validate(page,d,a['slug']))
   pic=pics[j%len(pics)].name
   links+=f'<li><a style="display:flex;align-items:center;gap:.7rem" href="{a["slug"]}.html"><img src="media/{pic}" loading="lazy" alt="" width="56" height="56" style="width:56px;height:56px;border-radius:9px;object-fit:cover">{html.escape(a["title"])}</a></li>'
  assert '<table' in page and a['path'] in page and '<h1>' in page and 'noindex' not in page
  docs.append((folder/a['path'][1:],page.encode()))
  doc=doc.replace('</urlset>','<url><loc>https://'+d+a['path']+'</loc></url></urlset>',1)
 if not journal:links+='</ul></section>'
 assert len(set(x.text for x in ET.fromstring(doc).iterfind('.//{*}loc')))==60
 for f,x in docs:put(f,x)
 if journal:put(catalog,json.dumps(cat,ensure_ascii=False).encode(),orig)
 put(idx,(t[:insert]+links+t[insert:]).encode(),old)
 put(sm,doc.encode(),xml)
def restart(d):
 import urllib.request
 k=d.split('.')[0]
 name='b100-'+k
 f=Path('/opt/br-id100/profiles/'+k+'.json')
 assert (backup/str(f).lstrip('/')).is_file()
 subprocess.run(['docker','restart','-t','5',name],check=True,stdout=subprocess.DEVNULL,timeout=60)
 for i in range(12):
  try:
   cmd=['docker','exec',name,'python','-c',"""import urllib.request as u; print(u.urlopen(u.Request("http://127.0.0.1:8080/sitemap.xml",headers={"Host":"%s"}),timeout=5).read().count(b'<loc>'))"""%d]
   v=subprocess.run(cmd,capture_output=True,timeout=10)
   if v.stdout.strip()==b'60':return
  except:pass
  time.sleep(1)
 raise Exception(d+' failed postcheck '+str(v.stderr[-200:]))
targets=sys.argv[3:] or [d for d,s in batch.items() if s['stack']==platform]
if action=='restart':
 with concurrent.futures.ThreadPoolExecutor(3) as pool:
  for j in range(0,len(targets),3):
   list(pool.map(restart,targets[j:j+3]))
   if j%12==0:print(j,flush=True)
else:
 for d in targets:
  s=batch[d];assert s['stack']==platform
  (profile if platform=='b100' else static)(d,s)
print(platform,action,len(targets))
