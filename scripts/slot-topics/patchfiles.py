import json,hashlib,os,re,shutil,time,sys,subprocess,html,concurrent.futures
from pathlib import Path
from xml.etree import ElementTree as ET
here=Path.cwd()
backup=here/'originals'
batch=json.loads(Path('corrected.json').read_text())
platform,action=sys.argv[1:3]
apply=action=='apply'

from slotguide import digest
import sys
sys.path.insert(0,str(here.parent))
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
def restart(d):
 import urllib.request
 k=d.split('.')[0]
 name='b100-'+k
 f=Path('/opt/br-id100/profiles/'+k+'.json')
 assert (backup/str(f).lstrip('/')).is_file()
 subprocess.run(['docker','restart','-t','2',name],check=True,stdout=subprocess.DEVNULL,timeout=60)
 for i in range(12):
  try:
   cmd=['docker','exec',name,'python','-c',"""import urllib.request as u; print(u.urlopen(u.Request("http://127.0.0.1:8080/sitemap.xml",headers={"Host":"%s"}),timeout=5).read().count(b'<loc>'))"""%d]
   v=subprocess.run(cmd,capture_output=True,timeout=10)
   if v.stdout.strip()==b'60':return
  except:pass
  time.sleep(1)
 raise Exception(d+' failed postcheck '+str(v.stderr[-200:]))
previous=json.loads((here.parent/'batch.json').read_text())
baseline={f:h for f,h,_ in map(json.loads,(here.parent/('changes-'+platform+'.jsonl')).read_text().splitlines())}
def prior(f):
 old=f.read_bytes()
 if hashlib.sha256(old).hexdigest()==baseline[str(f)]:return old
 b=backup/str(f).lstrip('/')
 assert b.exists() and hashlib.sha256(b.read_bytes()).hexdigest()==baseline[str(f)],f
 return b.read_bytes()
def adapt(d):
 s=batch[d];arts=s['items'];lang=s['locale'];k=d.split('.')[0]
 pairs=list(zip(previous[d]['items'],arts))
 assert all(o['path']==a['path'] and o['id']==a['id'] and a['before']==digest(o) for o,a in pairs)
 if platform=='b100':
  f=Path('/opt/br-id100/profiles')/(k+'.json');old=prior(f);p=json.loads(old)
  entries={r['id']:r for r in p['entries']}
  local={r['id']:r for r in p['local']['articles']}
  for o,a in pairs:
   e=entries[a['id']];assert e['title']==o['title'] and e['slug']==o['slug']
   e['title']=a['title']
   if a['id'] in local:
    v=local[a['id']];assert digest(v)==a['before']
    v.update({field:a[field] for field in ['title','summary','body']})
  put(f,json.dumps(p,ensure_ascii=False,separators=(',',':')).encode(),old)
  return
 import shell60 as lib,journal60 as jt
 tel=platform=='tel'
 folder=Path(jt.SITE_DIR) if tel else Path(lib.MX_ROOT if lang=='es-MX' else lib.BRID_ROOT)/d
 idx=folder/'index.html';old=prior(idx);ix=old.decode()
 if tel:
  cat=folder/'catalogo.json';cat0=prior(cat);ca=json.loads(cat0)
  sample=(folder/jt.SAMPLE).read_text()
  jt.META_CAT='Interface'
  snippet='<span aria-hidden="true" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(125deg,#122442,#1d4b63);color:white;padding:1em .5em;letter-spacing:.2em;border-radius:14px;font-size:1.7rem">SYMBOLS</span>'
 else:
  info=lib.harvest(str(folder),lang,k);assert info
  orig,new={'es-MX':('Retos de tablero','Cómo funcionan las tragamonedas'),'id-ID':('Tantangan papan','Cara membaca mesin slot'),'pt-BR':('Desafios de tabuleiro','Como ler um caça-níquel')}[lang]
  assert orig in ix
  ix=ix.replace(orig,new,1)
 docs=[]
 for j,(o,a) in enumerate(pairs):
  f=folder/a['path'][1:];cache=prior(f)
  assert o['slug'] in cache.decode() and o['slug'] in ix
  if tel:
   page,err=jt.build_story(sample,a,arts[(j+1)%len(arts)]);assert not err,err
   block=re.search('<article class="card"[^>]*data-key="'+re.escape(o['slug'])+'".*?</article>',ix,re.S)
   assert block,(d,j)
   row=block[0].replace(html.escape(o['title'],quote=False),html.escape(a['title'],quote=False))
   row=row.replace('Estratégia','Interface')
   icons=['🍒 🍋 🍒','⭐ W ⭐','✦ ✦ ✦','🍋 🍇 🍇','🔔 🔔 🔔','🍒 🍒 🍋','🍀 ×2 🍀','✦ 🍒 ✦','🔔 ⭐ ⭐'][a['topic']]
   row=re.sub('<img [^>]+>',snippet.replace('SYMBOLS',icons),row,count=1)
   ix=ix.replace(block[0],row,1)
   page=re.sub('<figure>.*?</figure>','',page,count=1,flags=re.S)
   assert sum(e[0]==a['slug'] for e in ca)==1
   for e in ca:
    if e[0]==a['slug']:e[2]=a['title']
  else:
   prev=html.escape(o['title']);assert prev in ix
   ix=ix.replace(prev,html.escape(a['title']),1)
   page=lib.build_page(d,lang,info,a,arts[j+1:]+arts[:j])
   assert not lib.validate(page,d,a['slug'])
  assert '<table' in page and a['path'] in page and html.escape(a['title']) in page and a['body'] in page and html.escape(a['title']) in ix,(d,j)
  docs.append((f,page.encode(),cache))
 for f,x,oldpage in docs:put(f,x,oldpage)
 if tel:put(cat,json.dumps(ca,ensure_ascii=False).encode(),cat0)
 put(idx,ix.encode(),old)
targets=sys.argv[3:] or [d for d,s in batch.items() if s['stack']==platform]
if action=='restart':
 assert platform=='b100'
 with concurrent.futures.ThreadPoolExecutor(4) as pool:
  for j in range(0,len(targets),4):
   list(pool.map(restart,targets[j:j+4]))
   if j%12==0:print(j,flush=True)
else:
 for d in targets:
  assert batch[d]['stack']==platform
  adapt(d)
print(platform,action,len(targets))
