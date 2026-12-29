from boards import *
from pathlib import Path
import json
read=lambda name:Path(name).read_text(encoding='utf8')
scope=json.loads(read("scope.json"))
def build():
 rows={};unique=set();titles=set()
 for d,s in scope.items():
  if not s['add']:continue
  lang=s['locale'];g=s['stack']
  topics=list(range(8))
  random.Random(key(d)).shuffle(topics)
  arts=[]
  for i,k in enumerate((topics+[8])[:min(s['add'],9) if g!='pixel' else 8]):
   for salt in range(350):
    item=make(d,lang,k,salt)
    if item['body'] not in unique and (lang,item['title']) not in titles:break
   assert item['body'] not in unique and (lang,item['title']) not in titles,(d,k,item['title'])
   unique.add(item['body']);titles.add((lang,item['title']))
   item['id']='ex60_'+hashlib.sha256((d+'::'+item['slug']).encode()).hexdigest()[:18]
   item['topic']=k
   arts.append(item)
  if g=='pixel':
   for r in json.loads(read("pixel.json")):
    if r['id'].startswith('kw26'):continue
    parts=re.findall(r'<(p|h2)>(.*?)</\1>',r['body'],re.S)
    body=''.join('<'+tag+'>'+html.escape(html.unescape(re.sub(r'<[^>]*>','',p)))+'</'+tag+'>' for tag,p in parts if p and not re.search('href=|src=',p))
    assert len(body)>290,(r['title'],len(body))
    arts.append(dict(id=r['id'],title=r['title'],slug=r['slug'],summary=r['summary'],body=body,topic=-1))
  for j,a in enumerate(arts):
   assert re.fullmatch('[a-z0-9-]+',a['slug']),a['slug']
   path='/articles/'+a['slug']
   if g=='b100':path=('/jogos/' if lang=='pt-BR' else '/permainan/')+a['slug']+'/'
   if g in ('s200','tel'):path='/'+a['slug']+'.html'
   a['path']=path
  assert len(arts)==s['add'] and len({p['path'] for p in arts})==len(arts)
  rows[d]=dict(**s,items=arts)
 print('new',len(unique),'titles',len(titles),len(rows))
 Path('batch.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
if __name__=='__main__':build()
