"""Append-only, scoped publication using the existing administrative publisher."""
import hashlib,json,os,sys
from datetime import datetime,timezone
from sqlalchemy import select,insert,update,func
from app.storage import Database,sites,categories,articles,tasks,published,state
from app.schemas import Article,Task,Category,Workspace
packet=json.load(sys.stdin);action=packet['action'];planned=packet['articles'];allowed=packet['sites']
assert packet['batchTotalSites']==50 and 1<=len(allowed)<=50 and len(planned)==2*len(allowed)
new_categories={c['id']:Category.model_validate(c).model_dump() for c in packet.get('newCategories',[])}
assert all(c['siteId'] in allowed and c['id'].startswith('lt50_cat_') for c in new_categories.values())
assert all(a['id'].startswith('lt50_') and a['siteId'] in allowed for a in planned)
assert all(sum(a['siteId']==s for a in planned)==2 for s in allowed)
canonical=lambda v:json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':'))
digest=lambda v:hashlib.sha256(canonical(v).encode()).hexdigest()
db=Database(os.environ['DATABASE_URL'])
tid=lambda a:'lt50_pub_'+a['id']
with db.connect() as c:
 current_sites={r['id']:r['data'] for r in c.execute(select(sites).where(sites.c.id.in_(allowed))).mappings()}
 assert set(current_sites)==set(allowed)
 for a in planned:
  Article.model_validate(a)
  assert a['language']==current_sites[a['siteId']]['language']
  assert current_sites[a['siteId']]['enabled']
  category_site=c.execute(select(categories.c.site_id).where(categories.c.id==a['categoryId'])).scalar_one_or_none()
  assert (category_site or new_categories.get(a['categoryId'],{}).get('siteId'))==a['siteId']
 if action=='check':
  print(json.dumps({'sites':len(current_sites),'articles':len(planned),'totals':{t.name:c.execute(select(func.count()).select_from(t)).scalar_one() for t in [articles,tasks,published]},'limits':{name:next(m.max_length for m in Workspace.model_fields[name].metadata if hasattr(m,'max_length')) for name in ['articles','tasks']}}));sys.exit(0)
 if action=='prepare':
  revision=db.lock(c)
  for table,records in [(categories,list(new_categories.values())),(articles,planned),(tasks,[Task(id=tid(a),siteId=a['siteId'],articleId=a['id'],articleTitle=a['title'],status='waiting',createdAt=datetime.now(timezone.utc).isoformat()).model_dump() for a in planned])]:
   existing={r['id']:r['data'] for r in c.execute(select(table).where(table.c.id.in_([r['id'] for r in records]))).mappings()}
   limit=next(m.max_length for m in Workspace.model_fields[table.name].metadata if hasattr(m,'max_length'))
   assert c.execute(select(func.count()).select_from(table)).scalar_one()+len(records)-len(existing)<=limit
   ordinal=c.execute(select(func.max(table.c.ordinal))).scalar_one() or 0
   for record in records:
    if record['id'] in existing:
     if table in [articles,categories]:assert existing[record['id']]==record,'Concurrent managed edit'
     continue
    if table is articles:
     assert not c.execute(select(articles.c.id).where(articles.c.site_id==record['siteId'],articles.c.slug==record['slug'])).first(),'Slug collision'
    ordinal+=1;v={'id':record['id'],'ordinal':ordinal,'site_id':record['siteId'],'data':record}
    if table is articles:v['slug']=record['slug']
    elif table is tasks:v['article_id']=record['articleId']
    c.execute(insert(table).values(**v))
  c.execute(update(state).where(state.c.id==1).values(revision=revision+1))
  print(json.dumps({'event':'prepared','articles':len(planned),'revision':revision+1}))
if action=='publish':
 from app.main import create_app
 app=create_app();endpoint=next(r.endpoint for r in app.routes if getattr(r,'path','')=='/v1/admin/tasks/{task_id}/publish')
 closure=dict(zip(endpoint.__code__.co_freevars,[v.cell_contents for v in endpoint.__closure__]));publisher=closure['db'];original_read=publisher.read
 publisher.read=lambda connection=None:{'revision':connection.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()} if connection is not None else original_read()
 try:
  for a in planned:
   with db.connect() as c:assert c.execute(select(articles.c.data).where(articles.c.id==a['id'])).scalar_one()==a
   endpoint(tid(a));print(json.dumps({'event':'published','id':a['id']}),flush=True)
 finally:publisher.read=original_read
if action=='verify':
 with db.connect() as c:
  live={r['article_id']:r['data'] for r in c.execute(select(published).where(published.c.article_id.in_([a['id'] for a in planned]))).mappings()}
  assert len(live)==len(planned)
  assert all(c.execute(select(tasks.c.data).where(tasks.c.id==tid(a))).scalar_one()['status']=='published' for a in planned)
  from app.article_publication_state import publication_has_changes
  assert all(not publication_has_changes(a,live[a['id']]) for a in planned)
  preserved={}
  for table,pk in [(sites,'id'),(categories,'id'),(articles,'id'),(published,'article_id')]:
   before=packet['baseline'][table.name]
   ids=[r[pk] for r in before];rows={r[pk]:dict(r) for r in c.execute(select(table).where(getattr(table.c,pk).in_(ids))).mappings()}
   assert all(r[pk] in rows and digest(rows[r[pk]])==digest(r) for r in before),'Existing data changed: '+table.name
   preserved[table.name]=len(before)
 print(json.dumps({'event':'verified','newPublished':len(live),'existingRecordsUnchanged':preserved,'nativePublisherUsed':True,'dataDeleted':False}))
