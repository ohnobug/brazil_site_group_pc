"""Bind the first five owned domains and insert the second five. Preserve existing content."""
import copy
import json
import os
import sys
from sqlalchemy import func,insert,select,update
from app.storage import Database,sites,categories,articles,state
from app.schemas import Workspace,Site,Category,Article
from app.site_modules import check_module_changes

packet=json.load(sys.stdin);seed=packet['seed'];mapping=packet['mapping']
allowed={'bench_b2_brilho','bench_b2_lua','bench_b2_ritmo','bench_b2_trevo','bench_b2_viva'}
first={'bench_b1_nexo':'nexopg.com.br','bench_b1_arco':'arcopg.com.br','bench_b1_vela':'velapg.com.br','bench_b1_pulso':'pulsopg.com.br','bench_b1_brisa':'brisa777.com.br'}
if mapping!=first or {s['id'] for s in seed['sites']}!=allowed:raise ValueError('Unexpected site scope')
if any(s['enabled'] for s in seed['sites']) or len(seed['articles'])!=30 or len(seed['categories'])!=15:raise ValueError('Expected five disabled sites and thirty drafts')
if any(a['siteId'] not in allowed or a['status']!='draft' for a in seed['articles']):raise ValueError('Unexpected article scope')
database=Database(os.environ['DATABASE_URL']);models={'sites':Site,'categories':Category,'articles':Article};tables={'sites':sites,'categories':categories,'articles':articles}
with database.connect() as connection:
 revision=database.lock(connection)
 if revision!=packet['expectedRevision']:raise RuntimeError('WORKSPACE_REVISION_CHANGED')
 before=database.read(connection)['workspace'];desired=copy.deepcopy(before);bindings=[];additions={}
 for record in desired['sites']:
  if record['id'] not in first:continue
  target=first[record['id']]
  if record['domain']!=target and not record['domain'].endswith('-b1.test'):raise ValueError('Site was rebound outside this batch')
  old=record['domain'];record['domain']=target
  if '已绑定已购域名' not in record['notes']:record['notes']+=' 已绑定已购域名 '+target+'；待公网 NS 生效及上线核验。'
  record.update(Site.model_validate(record).model_dump());bindings.append({'id':record['id'],'before':old,'domain':target})
 if len(bindings)!=5:raise ValueError('First batch incomplete')
 for name,model in models.items():
  existing={row['id'] for row in before[name]};additions[name]=[model.model_validate(row).model_dump() for row in seed[name] if row['id'] not in existing];desired[name].extend(additions[name])
 Workspace.model_validate(desired);check_module_changes(before,desired)
 for record in desired['sites']:
  if record['id'] in first:connection.execute(update(sites).where(sites.c.id==record['id']).values(domain=record['domain'],data=record))
 for name,table in tables.items():
  ordinal=(connection.execute(select(func.max(table.c.ordinal))).scalar() or 0)+1
  for offset,row in enumerate(additions[name]):
   values={'id':row['id'],'ordinal':ordinal+offset,'data':row}
   if name=='sites':values.update(domain=row['domain'],enabled=row['enabled'])
   else:
    values['site_id']=row['siteId']
    if name=='articles':values['slug']=row['slug']
   connection.execute(insert(table).values(**values))
 connection.execute(update(state).where(state.c.id==1).values(revision=revision+1))
 after=database.read(connection)['workspace']
 for name,rows in before.items():
  if not isinstance(rows,list):continue
  after_by_id={row['id']:row for row in after[name]}
  for row in rows:
   current=after_by_id.get(row['id'])
   if name=='sites' and row['id'] in first:
    if {k:v for k,v in row.items() if k not in {'domain','notes'}}!={k:v for k,v in current.items() if k not in {'domain','notes'}}:raise RuntimeError('Unintended site change')
   elif current!=row:raise RuntimeError('Existing content changed; rolling back this transaction')
 result={'revisionBefore':revision,'revisionAfter':revision+1,'created':{name:len(rows) for name,rows in additions.items()},'bindings':bindings,'existingContentUnchanged':True,'sites':[s for s in after['sites'] if s['id'] in allowed|set(first)]}
print(json.dumps(result,ensure_ascii=False))
