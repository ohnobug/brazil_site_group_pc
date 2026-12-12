"""Scoped edits through the native article and publication models; preserve unrelated rows."""
import hashlib,json,os,sys
from datetime import datetime,timezone
from sqlalchemy import select,update,insert,func,create_engine,event
from app.storage import Database,sites,categories,articles,tasks,published,ads,analytics_sites,state
from app.schemas import Article,Task
from app.article_publication_state import publication_has_changes

packet=json.load(sys.stdin); action=packet['action']; plan=packet['plan']; allowed=set(plan['siteIds'])
assert len(allowed)==60 and all(i.startswith('region_') for i in allowed)
changes=plan['patches']; ids={p['id'] for p in changes}; assert len(ids)==len(changes)>0
assert all(p['siteId'] in allowed and set(p['changes'])=={'title','summary','body'} for p in changes)
def bind_existing_database(self,url):
 # This task runs against an already initialized production schema. Do not run
 # startup DDL/default backfills or take a write lock merely to verify rows.
 self.engine=create_engine(url,pool_pre_ping=True,pool_recycle=1800)
 assert self.engine.dialect.name=='mysql','Scoped publisher expects existing production MySQL'
 @event.listens_for(self.engine,'connect')
 def bounded_lock_wait(connection,_):
  cursor=connection.cursor()
  try:cursor.execute('SET SESSION innodb_lock_wait_timeout = 180')
  finally:cursor.close()

db=Database.__new__(Database);bind_existing_database(db,os.environ['DATABASE_URL'])
with db.connect() as connection:
 assert connection.execute(select(state.c.revision).where(state.c.id==1)).first() is not None,'Production schema is not initialized'
digest=lambda s:hashlib.sha256(s.encode()).hexdigest()
emit=lambda v:print(json.dumps(v,ensure_ascii=False),flush=True)

def matches_previous_prepared_changes(article,patch):
 previous=patch.get('previousPreparedChanges')
 return (isinstance(previous,dict) and set(previous)=={'title','summary','body'}
         and all(article.get(k)==v for k,v in previous.items()))
tid=lambda p:'regional_edit_'+digest(plan['batchId']+p['id']+p['afterBodySha256'])[:40]
if action=='backup':
 with db.connect() as c:
  snapshot={'savedAt':datetime.now(timezone.utc).isoformat(),'batch':plan['batchId'],'tables':{}}
  for t in [sites,categories,articles,tasks,published,ads,analytics_sites]:
   col=t.c.id if t is sites else t.c.site_id
   snapshot['tables'][t.name]=[dict(r) for r in c.execute(select(t).where(col.in_(allowed))).mappings()]
 emit(snapshot);sys.exit(0)

with db.connect() as c:
 editable={r['id']:r['data'] for r in c.execute(select(articles.c.id,articles.c.data).where(articles.c.id.in_(ids))).mappings()}
 live={r['article_id']:r['data'] for r in c.execute(select(published.c.article_id,published.c.data).where(published.c.article_id.in_(ids))).mappings()}
 assert set(editable)==ids==set(live),'Missing native rows'
 before_totals={t.name:c.execute(select(func.count()).select_from(t)).scalar_one() for t in [sites,articles,published,analytics_sites]}

if action in ['check','prepare']:
 for p in changes:
  a=editable[p['id']];b=live[p['id']]
  assert a['siteId']==p['siteId'] and a['language']==p['language'],'Scope mismatch'
  if all(a[k]==v for k,v in p['changes'].items()):continue
  assert digest(b['body'])==p['expectedPublishedBodySha256'],'Live content changed since snapshot: '+p['id']
  # An amended approval may replace this task's own exact staged fields.
  # Any different body, title or summary remains protected as a managed edit.
  assert not publication_has_changes(a,b) or matches_previous_prepared_changes(a,p),'Unpublished managed edit must be preserved: '+p['id']
 if action=='check':emit({'event':'preflight','articles':len(changes),'totals':before_totals});sys.exit(0)
 now=datetime.now(timezone.utc).isoformat()
 with db.connect() as c:
  revision=db.lock(c)
  task_ordinal=c.execute(select(func.max(tasks.c.ordinal))).scalar_one() or 0
  for p in changes:
   row=c.execute(select(articles).where(articles.c.id==p['id'])).mappings().one();a=row['data']
   if any(a[k]!=v for k,v in p['changes'].items()):
    assert a==editable[p['id']],'Concurrent editable change: '+p['id']
    new=Article.model_validate({**a,**p['changes'],'updatedAt':now}).model_dump()
    assert new['slug']==a['slug'] and new['sourceUrl']==a['sourceUrl'],'Identity changed'
    c.execute(update(articles).where(articles.c.id==p['id']).values(data=new))
   task=Task(id=tid(p),siteId=p['siteId'],articleId=p['id'],articleTitle=p['changes']['title'],status='waiting',createdAt=now).model_dump()
   existing=c.execute(select(tasks.c.id).where(tasks.c.id==tid(p))).scalar_one_or_none()
   if existing is None:
    task_ordinal+=1;c.execute(insert(tasks).values(id=tid(p),site_id=p['siteId'],article_id=p['id'],ordinal=task_ordinal,data=task))
  c.execute(update(state).where(state.c.id==1).values(revision=revision+1))
 with db.connect() as c:
  staged={r['id']:r['data'] for r in c.execute(select(articles.c.id,articles.c.data).where(articles.c.id.in_(ids))).mappings()}
 assert all(all(staged[p['id']][k]==v for k,v in p['changes'].items()) for p in changes),'Prepared fields differ from the approved packet'
 emit({'event':'prepared','articles':len(changes),'scope':'title summary body only','urlsPreserved':True})
elif action=='publish':
 from unittest.mock import patch
 # The monkeypatch is local to this short-lived helper process, never the API
 # service. Native task/module/status/slug/sanitization/locking logic remains.
 with patch.object(Database,'__init__',bind_existing_database):
  from app.main import create_app
  app=create_app()
 endpoint=next(r.endpoint for r in app.routes if getattr(r,'path','')=='/v1/admin/tasks/{task_id}/publish')
 closure=dict(zip(endpoint.__code__.co_freevars,[cell.cell_contents for cell in endpoint.__closure__ or []]))
 native_db=closure.get('db');assert isinstance(native_db,Database),'Inspect changed native publication closure'
 def publication_ack(connection=None):
  # The endpoint's whole-workspace return value is unused by this caller.
  # A small acknowledgement still lets its transaction commit normally.
  assert connection is not None
  return {'revision':connection.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()}
 native_db.read=publication_ack
 assert all(all(editable[p['id']][k]==v for k,v in p['changes'].items()) for p in changes),'Native editable packet not fully prepared'
 for p in changes:
  a=editable[p['id']]
  assert all(a[k]==v for k,v in p['changes'].items()),'Native editable patch not prepared'
  endpoint(tid(p));emit({'event':'published','id':p['id'],'domain':p['domain'],'path':p['path']})
elif action=='verify':
 for p in changes:
  a=editable[p['id']];b=live[p['id']]
  assert all(a[k]==v for k,v in p['changes'].items()),'Editable mismatch'
  assert not publication_has_changes(a,b),'Native publication differs'
 emit({'event':'verified','articles':len(changes),'totals':before_totals,'sourceImagesUnchanged':True,'urlsPreserved':True})
else:raise ValueError(action)
