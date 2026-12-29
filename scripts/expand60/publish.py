from access60 import *
from datetime import datetime,timezone
from build import read
import re,collections,html,hashlib
batch=json.loads(read("batch.json"))
pilot=['arcopg.com.br','alunslot.com','kasinokilau.com','talaslots.com','putaremas.id','arenjackpot.com','betkemuning.com','giroburiti.com','pgbokul.com','araraemjogo.com','kasinolaras.com']
def make_path(d,s):return 'https://'+d+s
def quote(s):return "CONVERT(0x"+s.encode().hex()+" USING utf8mb4)" if s else "''"
def ops(i,mode,apply=False):
 sites={r[0]:r[1:] for r in (x.split('\t') for x in read('sites%d.tsv'%i).splitlines())}
 details={r[0]:r[1] for r in (x.split('\t') for x in read('detail%d.tsv'%i).splitlines()) if len(r)>=2}
 sql=[];ids=[];cache=[]
 for d,s in batch.items():
  g=s['stack']
  if g not in [['main','pixel'],['harbor','b100']][i]:continue
  if (mode=='pilot')!=(d in pilot):continue
  sid,en,locale,ordinal,num,kw,cat,language,sample,status,count=sites[d]
  assert en=='1' and s['locale'].startswith(language) and locale==language and (status=='ready' or (g=='pixel' and status=='published'))
  cat=next((c for c in details.get(d,'').split(',') if c.endswith(('_guide','_guides'))),'')
  if g=='b100':cat=''
  sql.append("START TRANSACTION;")
  sql.append("SET @s=(SELECT id FROM sites WHERE domain="+quote(d)+" AND id="+quote(sid)+" AND enabled=1 AND data->>'$.language'="+quote(language)+" FOR UPDATE);")
  sql.append("SELECT IF(COALESCE(MAX(ordinal),0)="+ordinal+",@s,NULL) INTO @ok FROM articles WHERE site_id=@s;")
  for j,a in enumerate(s['items']):
   if a['topic']<0:continue
   t=datetime.now(timezone.utc).isoformat(timespec="microseconds")
   if sample.endswith('Z'):t=t.replace('+00:00','Z')
   item={k:a[k] for k in ['id','slug','body','title','summary']}
   item.update(siteId=sid,status=status,language=language,categoryId=None if g=='pixel' else cat,sourceUrl=make_path(d,a['path']),updatedAt=t)
   js=lambda z:quote(json.dumps(z,ensure_ascii=False,separators=(',',':')))
   ord1=int(ordinal)+j+1
   prefix=quote(a['id'])+',@ok,'+quote(a['slug'])+','
   sql.append(f"INSERT INTO articles (id,site_id,slug,ordinal,data) VALUES ({prefix}{ord1},{js(item)});")
   sql.append("INSERT INTO published (article_id,site_id,slug,data) VALUES ("+prefix+js(dict(**item,publishedAt=t))+");")
   ids.append(a['id'])
   cache.append([d,a['id'],a['slug'],ord1,cat,t])
  sql.append('COMMIT;' if apply else 'ROLLBACK;')
 log=f"db-{i}-{mode}"
 Path(log+'.tsv').write_text(''.join('\t'.join(map(str,r))+'\n' for r in cache),encoding='utf8')
 print(log,len(ids),len(sql),apply,flush=True)
 if not apply:return
 sql.append("SELECT count(*),count(distinct article_id),sum(data->>'$.publishedAt' is not null) from published where article_id in ("+','.join("'"+id+"'" for id in ids)+");")
 print(log,db(i,"\n".join(sql)),flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(2) as pool:
  jobs=[pool.submit(ops,i,sys.argv[1],sys.argv[-1]=='apply') for i in [0,1]]
  for job in jobs:job.result()

