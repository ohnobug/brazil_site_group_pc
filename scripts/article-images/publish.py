"""Use ex60 snapshots in the 60-page report. One transaction per host, never edit titles or links."""
from pathlib import Path
import json,re,sys,hashlib,concurrent.futures,os
from access60 import db
p=Path('slots/fill')
items=json.load((p/'plan.json').open(encoding='utf8'))
pilot={next(a['id'] for a in items if a['domain']==d) for d in ['akashslots.com','embunreel.com','pixeltelabr.com','telamundo.com.br']}
stage=sys.argv[1]
assert stage in ('test','pilot','remaining','status')
def hx(s):return 'convert(0x'+s.encode('utf8').hex()+' using utf8mb4)'
def process(i):
 targets=[r for r in items if r['stack'] in (('main','pixel') if i==0 else ('harbor',)) and (stage in ('test','status') or (r['id'] in pilot)==(stage=='pilot'))]
 data=[]
 for r in targets:
  assert re.fullmatch('ex60_[a-f0-9]{18}',r['id'])
  data.append('('+','.join(hx(r[k]) for k in ('id','domain','slug','title','original','result','figure'))+')')
 sql=['set names utf8mb4;','create temporary table artpatch (uid varchar(100) primary key,host varchar(253),slug text,titlehash char(64),prior char(64),later char(64),pic text);','create temporary table verified (ok int not null);','insert into artpatch values '+','.join(data)+';','start transaction;']
 for table,col in [('articles','id'),('published','article_id')]:
  joins=f" {table} a join artpatch c on a.{col}=c.uid join sites s on a.site_id=s.id and s.domain=c.host "
  field="a.data->>'$.body'"
  same="a.slug=c.slug and sha2(a.data->>'$.title',256)=c.titlehash"
  revised=f"insert({field},locate('</p>',{field})+4,0,c.pic)"
  if stage=='status':
   sql.append(f"select '{table}',count(*),sum(sha2({field},256)=c.later),sum(sha2({field},256)=c.prior) from {joins} where {same};")
   continue
  condition=f"{same} and sha2({field},256)=c.prior and sha2({revised},256)=c.later"
  sql.append(f"insert into verified select if(count(*)={len(targets)},1,null) from {joins} where {condition};")
  if stage!='test':
   sql.append(f"update {joins} set a.data=json_set(a.data,'$.body',{revised},'$.updatedAt',date_format(utc_timestamp(6),'%Y-%m-%dT%H:%i:%s.%fZ')) where {condition};")
   sql.append(f"insert into verified values(if(row_count()={len(targets)},1,null));")
   sql.append(f"insert into verified select if(count(*)={len(targets)},1,null) from {joins} where {same} and sha2({field},256)=c.later;")
 sql+=['commit;','select sum(ok) from verified;']
 if not data:return
 output=db(i,'\n'.join(sql))
 print(i,stage,len(data),output,flush=True)
 (p/('result-'+stage+str(i)+'.txt')).write_text(output)
with concurrent.futures.ThreadPoolExecutor(2) as pool:
 list(pool.map(process,[0,1]))

