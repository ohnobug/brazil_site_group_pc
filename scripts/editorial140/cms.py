import hashlib,json,os,sys,time,collections
from datetime import datetime,timezone
from sqlalchemy import create_engine,select,func,insert,update
from app.storage import sites,articles,published,tasks,analytics_sites,ads,categories,state
from app.schemas import Article,Task
packet=json.load(sys.stdin);action=packet['action']
profiles={p['id']:p for p in packet['profiles']};allowed=set(profiles)
ids={e['id'] for p in profiles.values() for e in p['entries']}
assert len(allowed)==140 and len(ids)==1911 and all(i.startswith('r140_') for i in ids)
emit=lambda obj: print(json.dumps(obj,ensure_ascii=False),flush=True)
digest=lambda obj:hashlib.sha256(json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
e=create_engine(os.environ['DATABASE_URL'])
def rows(c,t,col):
 return {r['id']:r['data'] for r in c.execute(select(col.label('id'),t.c.data).where(col.in_(ids))).mappings()}
def others(c):
 out={}
 for t in [sites,categories,ads,articles,published,tasks,analytics_sites]:
  key=list(t.primary_key.columns)[0]
  q=select(t).order_by(key)
  if t in (articles,published):q=q.where(key.not_in(ids))
  if t is tasks:q=q.where(~t.c.id.startswith('rev140_'))
  out[t.name]=digest([dict(r) for r in c.execute(q).mappings()])
 return out
if action=='backup':
 with e.connect() as c:
  original=rows(c,articles,articles.c.id);live=rows(c,published,published.c.article_id)
  seed={a['id']:Article.model_validate(a).model_dump() for a in packet['articles']}
  assert len(seed)==1911 and set(seed)==set(original)==set(live)==ids
  changed=[i for i in ids if seed[i]!=original[i]]
  assert not changed,('Concurrent changes',len(changed),changed[:5])
  assert all(original[i]['siteId'] in allowed and original[i]['slug']==live[i]['slug'] for i in ids)
  snapshot={'articles':original,'published':live,'preserve':others(c),'revision':c.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()}
  emit({'snapshot':snapshot,'sha256':digest(snapshot),'sites':len(allowed),'articles':len(original),'live':len(live),'revision':snapshot['revision'],'editsSinceRelease':len(changed),'time':datetime.now(timezone.utc).isoformat()})
 sys.exit()

from app.storage import Database
from app.schemas import Workspace
from app.article_publication_state import publication_has_changes
from contextlib import contextmanager

assert action in ('correct','prepare','publish','verify','audit')
snapshot=packet['snapshot']
assert digest(snapshot)=='846964c80d6a79607d283da101bfc174b97a84496dc3db59ee900a24f24f9b39'
original=snapshot['articles']
assert set(packet['edits'])==ids==set(original)
planned={}; queue={}
for key,patch in sorted(packet['edits'].items()):
 assert set(patch)=={'body','title','summary','updatedAt'}
 a=Article.model_validate({**original[key],**patch}).model_dump()
 assert a['body']!=original[key]['body'] and a['siteId'] in allowed and a['status']=='ready'
 planned[key]=a
 job_id='rev140_'+digest(a)[:40]
 queue[key]=Task(id=job_id,siteId=a['siteId'],articleId=key,articleTitle=a['title'],status='waiting',createdAt=a['updatedAt']).model_dump()
assert len({x['body'] for x in planned.values()})==len(planned)
db=Database(os.environ['DATABASE_URL'])
def ensure(condition,detail):
 if not condition:raise RuntimeError(detail)
def check(c,mode):
 active=rows(c,articles,articles.c.id)
 live=rows(c,published,published.c.article_id)
 done={t['articleId']:t for t in c.execute(select(tasks.c.data).where(tasks.c.id.in_([t['id'] for t in queue.values()]))).scalars()}
 ensure(set(active)==set(live)==ids,'article set changed')
 remaining=[]
 for key,a in planned.items():
  if key in done:
   task=done[key]
   ensure(task['status'] in ('published','waiting') and task=={**queue[key],'status':task['status']},'concurrent task change')
   ensure(active[key]==a,'concurrent edit '+key)
   if task['status']=='published':
    ensure(not publication_has_changes(a,live[key]),'published version differs '+key)
    continue
  else:
   ensure(active[key]==original[key] and mode in ('prepare','audit'),'revision mismatch '+key)
  ensure(live[key]==snapshot['published'][key],'concurrent publication '+key)
  remaining.append(key)
 active_sites=list(c.execute(select(sites.c.data).where(sites.c.id.in_(allowed))).scalars())
 assert len(active_sites)==140 and all(s['domain']==profiles[s['id']]['domain'] and s['enabled'] for s in active_sites)
 before=others(c)
 delta=[k for k in before if before[k]!=snapshot['preserve'][k]]
 emit({'checked':len(active),'tasks':len(done),'remaining':len(remaining),'otherTablesChangedSinceSnapshot':delta})
 return remaining,done

if action=='correct':
 from contextlib import contextmanager
 from app.main import create_app
 from app.schemas import Workspace
 from app.article_publication_state import publication_has_changes
 targets=['r140_art_giromangaba_5ce24276f8885a','r140_home_giromangaba']
 assert set(packet['previous'])==set(targets)
 endpoint=next(r.endpoint for r in create_app().routes if getattr(r,'path','')=='/v1/admin/tasks/{task_id}/publish')
 publisher=dict(zip(endpoint.__code__.co_freevars,[cell.cell_contents for cell in endpoint.__closure__]))['db']
 with db.connect() as c:
  revision=db.lock(c)
  current=rows(c,articles,articles.c.id);live=rows(c,published,published.c.article_id)
  ensure(set(current)==set(live)==ids,'changed site content')
  prior={k:Article.model_validate({**original[k],**packet['previous'][k]}).model_dump() for k in targets}
  assert current=={**planned,**prior}
  assert all(not publication_has_changes(v,live[k]) for k,v in current.items())
  before=others(c)
  count=c.execute(select(func.max(tasks.c.ordinal))).scalar_one()
  @contextmanager
  def transaction():
   yield c
  publisher.connect=transaction
  publisher.read=lambda connection=None:{'revision':connection.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()}
  for n,k in enumerate(targets,1):
   a=planned[k]
   assert a['siteId']=='r140_giromangaba'
   c.execute(update(articles).where(articles.c.id==k).values(data=a))
   task=queue[k]
   c.execute(insert(tasks).values(id=task['id'],site_id=a['siteId'],article_id=k,ordinal=count+n,data=task))
   endpoint(task['id'])
   assert c.execute(select(tasks.c.data).where(tasks.c.id==task['id'])).scalar_one()['status']=='published'
  after=rows(c,published,published.c.article_id)
  assert all(after[k]==live[k] for k in ids-set(targets))
  assert rows(c,articles,articles.c.id)==planned
  assert all(not publication_has_changes(v,after[k]) for k,v in planned.items())
  assert others(c)==before
  Workspace.model_validate(db.read(c)['workspace'])
  final_revision=c.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()
 emit({'event':'corrected','ids':targets,'unchanged':len(ids)-len(targets),'nativePublished':2,'previousRevision':revision,'revision':final_revision,'verified':len(after),'otherTablesPreserved':True})
 sys.exit()

if action=='audit' or action=='prepare':
 with db.connect() as c:
  revision=db.lock(c)
  waiting,done=check(c,action)
  missing=[k for k in waiting if k not in done]
  count=c.execute(select(func.count()).select_from(tasks)).scalar_one()
  assert count+len(missing)<=next(m.max_length for m in Workspace.model_fields['tasks'].metadata if hasattr(m,'max_length'))
  ensure(not list(c.execute(select(tasks.c.id).where(tasks.c.article_id.in_(ids),tasks.c.id.not_in([t['id'] for t in queue.values()]),tasks.c.data['status'].as_string()=='waiting'))),'other pending tasks')
  if action=='prepare' and missing:
   start=c.execute(select(func.max(tasks.c.ordinal))).scalar_one() or 0
   from sqlalchemy import bindparam
   c.execute(update(articles).where(articles.c.id==bindparam('target')).values(data=bindparam('value')),[dict(target=k,value=planned[k]) for k in missing])
   c.execute(insert(tasks),[dict(id=queue[k]['id'],site_id=planned[k]['siteId'],article_id=k,ordinal=start+n,data=queue[k]) for n,k in enumerate(missing,1)])
   c.execute(update(state).where(state.c.id==1).values(revision=revision+1))
   Workspace.model_validate(db.read(c)['workspace'])
  emit({'event':action,'before':revision,'scope':len(missing),'tasksBefore':count,'timestamp':datetime.now(timezone.utc).isoformat()})
elif action=='publish':
 from app.main import create_app
 with db.connect() as c:
  waiting,done=check(c,action)
 app=create_app()
 endpoint=next(r.endpoint for r in app.routes if getattr(r,'path','')=='/v1/admin/tasks/{task_id}/publish')
 closure=dict(zip(endpoint.__code__.co_freevars,[cell.cell_contents for cell in endpoint.__closure__]))
 publisher=closure['db']
 old_read=publisher.read;old_lock=publisher.lock
 def lock_current(c):
  revision=old_lock(c)
  ensure(c.execute(select(articles.c.data).where(articles.c.id==key)).scalar_one()==planned[key],'editor changed queued article '+key)
  ensure(c.execute(select(published.c.data).where(published.c.article_id==key)).scalar_one()==snapshot['published'][key],'live article changed '+key)
  ensure(c.execute(select(tasks.c.data).where(tasks.c.id==queue[key]['id'])).scalar_one()==queue[key],'queue changed '+key)
  return revision
 publisher.lock=lock_current
 publisher.read=lambda connection=None:{'revision':connection.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()} if connection is not None else old_read()
 try:
  for n,key in enumerate(sorted(waiting,key=lambda k:(planned[k]['slug']=='home',k)),1):
   endpoint(queue[key]['id'])
   if n<=4 or n%100==0 or n==len(waiting):
    with db.connect() as c:
     live=c.execute(select(published.c.data).where(published.c.article_id==key)).scalar_one()
     assert not publication_has_changes(planned[key],live)
    emit({'nativePublished':n,'totalQueued':len(waiting),'time':datetime.now(timezone.utc).isoformat()})
 finally:
  publisher.read=old_read;publisher.lock=old_lock
else:
 with db.connect() as c:
  waiting,done=check(c,action)
  assert not waiting and len(done)==1911
  Workspace.model_validate(db.read(c)['workspace'])
  current=c.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()
  emit({'event':'verified','sites':len(allowed),'articles':len(planned),'tasksPublished':len(done),'bodyMatches':True,'revision':current,'time':datetime.now(timezone.utc).isoformat()})
