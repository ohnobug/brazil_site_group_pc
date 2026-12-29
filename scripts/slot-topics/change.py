from pathlib import Path
import json,sys,os,subprocess,concurrent.futures,hashlib,gzip,io,tarfile
from access60 import db,remote
root=Path('slots')
batch=json.loads((root/'corrected.json').read_text(encoding='utf8'))
dirs=['/opt/brazil-traffic-report/audits/expand60-1229/slots','','/opt/expand60-1229/slots']
pilot=['alunslot.com','talaslots.com','arcopg.com.br','pixeltelabr.com','arenjackpot.com','pgbokul.com','giroburiti.com','araraemjogo.com','kasinolaras.com']
def run(i,cmd):
 print(remote(i,'cd '+dirs[i]+' && '+cmd).decode(),flush=True)
def send(i,names):
 f=io.BytesIO()
 with tarfile.open(mode='w:gz',fileobj=f) as tar:
  for name in names:
   tar.add(root/name,arcname=Path(name).name)
 print(i,len(f.getvalue()),flush=True)
 dr=dirs[i]
 print(remote(i,f'umask 077; mkdir -p {dr} && cd {dr} && tar xzf - && chmod 600 *.py && echo ready',f.getvalue()).decode(),flush=True)
def quote(s):return 'convert(0x'+s.encode('utf8').hex()+' using utf8mb4)'
def write_db(i,canary,apply):
 dest=['main','pixel'] if i==0 else ['harbor','b100']
 items={a['id']:(d,a) for d,q in batch.items() if q['stack'] in dest and (d in pilot)==canary for a in q['items']}
 rows=db(i,"select a.id,s.domain,sha2(concat_ws(char(10),a.data->>'$.title',a.data->>'$.summary',a.data->>'$.body'),256),sha2(concat_ws(char(10),p.data->>'$.title',p.data->>'$.summary',p.data->>'$.body'),256),a.slug from articles a join published p on p.article_id=a.id and p.site_id=a.site_id and p.slug=a.slug join sites s on s.id=a.site_id where left(a.id,5)='ex60_';")
 current={r[0]:r[1:] for r in (l.split('\t') for l in rows.splitlines())}
 data=[]
 for id,(d,a) in items.items():
  domain,x,y,slug=current[id]
  assert domain==d and slug==a['slug'] and x==y and x in [a['before'],a['after']],(d,id)
  if x==a['after']:continue
  data.append("('"+id+"','"+x+"','"+a['after']+"',"+quote(json.dumps({k:a[k] for k in ['title','summary','body']},ensure_ascii=False)) +")")
 print(i,'items',len(items),'pending',len(data),'apply',apply,flush=True)
 if not data or not apply:return
 sql=["create temporary table changes(id varchar(100) primary key,prior char(64),later char(64),payload json);","create temporary table guard(ok int not null);","set @ts=date_format(utc_timestamp(6),'%Y-%m-%dT%H:%i:%s.%fZ');"]
 for start in range(0,len(data),100):
  block=data[start:start+100]
  sql.extend(['delete from changes;', 'insert into changes values '+','.join(block)+';','start transaction;'])
  for table,key in [('articles','id'),('published','article_id')]:
   calc="sha2(concat_ws(char(10),a.data->>'$.title',a.data->>'$.summary',a.data->>'$.body'),256)"
   sql.append(f"update {table} a join changes c on a.{key}=c.id set a.data=json_set(json_merge_patch(a.data,c.payload),'$.updatedAt',@ts) where {calc}=c.prior;")
   sql.append(f"insert into guard values(if(row_count()={len(block)},1,null));")
   sql.append(f"insert into guard select if(count(*)={len(block)},1,null) from {table} a join changes c on a.{key}=c.id where {calc}=c.later;")
  sql.append('commit;')
 sql.append('select sum(ok) from guard;')
 print(i,db(i,"\n".join(sql)),flush=True)
 write_db(i,canary,False)
def both(canary,apply):
 with concurrent.futures.ThreadPoolExecutor(2) as pool:
  jobs=[pool.submit(write_db,i,canary,apply) for i in [0,1]]
  for j in jobs:j.result()

