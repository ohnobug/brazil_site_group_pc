from pathlib import Path
import json,hashlib,shutil,sys,subprocess,tarfile,collections,re
from localize import localize
P=Path('E:/brazil_site_group/reports/regional-100-2026-12-15')
base=Path(__file__).parent
read=lambda f:json.loads((P/f).read_text(encoding='utf-8'))
queue=read('topic-queue.json')
topics=collections.defaultdict(list)
tots=collections.Counter()
for job in queue:
 path='topics/'+job['key']+'/'+job['slug']+'.json'
 t=read(path)
 if t['language']=='id-ID':
  for f in ['title','lead','question']:t[f]=localize(t[f])
  t['paragraphs']=list(map(localize,t['paragraphs']))
 assert not re.search(r'[\u0900-\u09ff\u4e00-\u9fff]|https?:|<|ganho garantido|menjamin kemenangan|garante (ganho|lucro)',str(t),re.I),path
 topics[job['key']].append(t)
tids={x['domain']:x['websiteId'] for x in read('native-analytics.json')[-1]['sites']}
assert len(set(tids.values()))==100
published=read('native-verify.json')[-1];assert published['publishedArticles']==1834 and published['analyticsComplete']
articles={x['id']:x for x in read('seed.json')['articles']}
for key,ls in topics.items():
 p=read('profiles/'+key+'.json')
 assert len(ls)==3 and all(t['language']==p['language'] for t in ls)
 p['specials']=ls
 p['local']['articles']=[articles[x['id']] for x in p['local']['articles']]
 p['local']['site']['umami']={'domain':p['domain'],'websiteId':tids[p['domain']],'scriptUrl':'https://stats.brasilgiro.com/script.js'}
 tots[p['language']]+=len(p['entries'])+7
 (P/'profiles'/(key+'.json')).write_text(json.dumps(p,ensure_ascii=False),encoding='utf-8')
assert len(topics)==100
print(tots)
if '--pack' in sys.argv:
 rev=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
 (P/'revision').write_text(rev)
 assert not subprocess.check_output(['git','status','--porcelain','--','scripts/br-id100'])
 with tarfile.open(P/'release.tgz','w:gz') as tar:
  for f in ['Dockerfile','server.py','site.js','style.css']:tar.add(base/f,arcname='frontend/'+f)
  for f in ['profiles','revision','images.sha256','media/girosabia/sweet-bonanza.png']:tar.add(P/f,arcname=f)
  tar.add(base/'deploy.py',arcname='deploy.py')
 print(hashlib.sha256((P/'release.tgz').read_bytes()).hexdigest())
