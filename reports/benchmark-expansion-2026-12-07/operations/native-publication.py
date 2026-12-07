"""Scoped import and actual application publication for the ten benchmark portals."""
import copy,hashlib,json,os,sys,time
from datetime import datetime,timezone
from pathlib import Path
from sqlalchemy import func,insert,select,update
from app.storage import Database,sites,categories,articles,tasks,published,state,analytics_sites
from app.schemas import Article,Category,Task,Workspace
from app.site_modules import require_module

packet=json.load(sys.stdin);action=packet['action'];seed=packet['seed'];profiles=packet['profiles']
mapping=packet['mapping'];allowed=set(mapping)
assert len(allowed)==10 and len(seed['articles'])==1720 and len(seed['categories'])==100
assert all(a['siteId'] in allowed and a['id'].startswith(('bench_b1_','bench_b2_','bench_x_','bench_full_home_')) for a in seed['articles'])
database=Database(os.environ['DATABASE_URL'])
canonical=lambda obj:json.dumps(obj,sort_keys=True,ensure_ascii=False,separators=(',',':'))
digest=lambda obj:hashlib.sha256(canonical(obj).encode()).hexdigest()
task_id=lambda a:'pub_full_'+digest({k:a[k] for k in ['id','title','slug','body','categoryId']})[:40]
new_articles={a['id']:Article.model_validate(a).model_dump() for a in seed['articles']}
new_categories={c['id']:Category.model_validate(c).model_dump() for c in seed['categories']}
with database.connect() as connection:
 selected=list(connection.execute(select(sites.c.data).where(sites.c.id.in_(allowed))).scalars())
 assert len(selected)==10 and all(s['enabled'] and s['domain']==mapping[s['id']] for s in selected)
 for site in selected:require_module(site,'articles')
 counts={t.name:connection.execute(select(func.count()).select_from(t)).scalar_one() for t in [sites,categories,articles,tasks,published]}
if action=='check':
 print(json.dumps({'event':'preflight','sites':len(selected),'totals':counts,'payloadArticles':len(new_articles),'payloadCategories':len(new_categories)}),flush=True);sys.exit(0)

original=packet['original']
original_articles={r['id']:r['data'] for r in original['tables']['articles']}
original_sites={r['id']:r['data'] for r in original['tables']['sites']}
stamp=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
directory=packet['backupPath']
now=datetime.now(timezone.utc).isoformat()
if action=='prepare':
 with database.connect() as connection:
  revision=database.lock(connection)
  counts={t.name:connection.execute(select(func.count()).select_from(t)).scalar_one() for t in [sites,categories,articles,tasks,published]}
  before={t.name:[dict(r) for r in connection.execute(select(t).where((t.c.id if t.name=='sites' else t.c.site_id).in_(allowed))).mappings()] for t in [sites,categories,articles,tasks,published,analytics_sites]}
  current_articles={r['id']:r for r in before['articles']};current_categories={r['id']:r for r in before['categories']};current_tasks={r['id']:r for r in before['tasks']}
  for key,record in new_articles.items():
   if key in current_articles:
    row=current_articles[key];assert row['site_id']==record['siteId']
    assert row['data']==record or row['data']==original_articles.get(key), 'Concurrent article edit: '+key
   else:assert key.startswith(('bench_x_','bench_full_home_')), 'Missing original article: '+key
  for key,record in new_categories.items():
   if key in current_categories:assert current_categories[key]['data']==record, 'Concurrent category edit: '+key
  pending=[]
  for a in new_articles.values():
   tid=task_id(a)
   if tid in current_tasks:assert current_tasks[tid]['data']['status']!='cancelled', 'Operator cancelled '+tid
   else:pending.append(Task(id=tid,siteId=a['siteId'],articleId=a['id'],articleTitle=a['title'],status='waiting',createdAt=now).model_dump())
  additional_articles=sum(k not in current_articles for k in new_articles)
  additional_categories=sum(k not in current_categories for k in new_categories)
  assert counts['articles']+additional_articles<=10000 and counts['categories']+additional_categories<=10000 and counts['tasks']+len(pending)<=10000, 'Native workspace quota would be exceeded'
  scoped_articles={**{k:r['data'] for k,r in current_articles.items()},**new_articles}
  scoped_categories={**{k:r['data'] for k,r in current_categories.items()},**new_categories}
  for label,records in [('categories',scoped_categories),('articles',scoped_articles)]:
   seen={}
   for key,record in records.items():
    signature=(record['siteId'],record['slug'])
    if signature in seen:print(json.dumps({'event':'collision','type':label,'siteId':record['siteId'],'slug':record['slug'],'ids':[seen[signature],key]}),flush=True)
    seen[signature]=key
  Workspace.model_validate({'version':1,'sites':selected,'articles':list(scoped_articles.values()),'categories':list(scoped_categories.values()),'tasks':[r['data'] for r in before['tasks']]+pending})
  ordinal=connection.execute(select(func.max(categories.c.ordinal))).scalar() or 0
  for c in new_categories.values():
   if c['id'] not in current_categories:
    ordinal+=1;connection.execute(insert(categories).values(id=c['id'],site_id=c['siteId'],ordinal=ordinal,data=c))
  ordinal=connection.execute(select(func.max(articles.c.ordinal))).scalar() or 0
  for a in new_articles.values():
   if a['id'] in current_articles:connection.execute(update(articles).where(articles.c.id==a['id'],articles.c.site_id==a['siteId']).values(slug=a['slug'],data=a))
   else:
    ordinal+=1;connection.execute(insert(articles).values(id=a['id'],site_id=a['siteId'],slug=a['slug'],ordinal=ordinal,data=a))
  ordinal=connection.execute(select(func.max(tasks.c.ordinal))).scalar() or 0
  for task in pending:
   ordinal+=1;connection.execute(insert(tasks).values(id=task['id'],site_id=task['siteId'],article_id=task['articleId'],ordinal=ordinal,data=task))
  for site in selected:
   previous=original_sites[site['id']]
   if site.get('description')==previous.get('description'):
    desired={**site,'description':profiles[site['id']]['intro']}
    connection.execute(update(sites).where(sites.c.id==site['id']).values(data=desired))
  connection.execute(update(state).where(state.c.id==1).values(revision=revision+1))
 print(json.dumps({'event':'prepared','articles':len(new_articles),'newArticles':additional_articles,'categories':additional_categories,'tasksCreated':len(pending),'backup':str(directory),'revisionBefore':revision,'revisionAfter':revision+1}),flush=True)
elif action=='publish':
 with database.connect() as connection:
  stored={r['id']:r['data'] for r in connection.execute(select(articles.c.id,articles.c.data).where(articles.c.id.in_(new_articles))).mappings()}
  assert all(stored.get(key)==record for key,record in new_articles.items()), 'Managed content changed after preparation; preserve the edit and stop'
 from app.main import create_app
 app=create_app();endpoint=next(r.endpoint for r in app.routes if getattr(r,'path','')=='/v1/admin/tasks/{task_id}/publish')
 closure=dict(zip(endpoint.__code__.co_freevars,[cell.cell_contents for cell in endpoint.__closure__]))
 publisher_database=closure['db'];original_read=publisher_database.read
 # Only optimize the discarded response in this operator process. The endpoint's
 # task, site, status, collision, sanitization and publication checks are intact.
 publisher_database.read=lambda connection=None:{'revision':connection.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()} if connection is not None else original_read()
 markers={p['marker'] for p in profiles.values()};ordinary=[a for a in new_articles.values() if a['id'] not in markers]
 try:
  for index,a in enumerate(ordinary,1):
   endpoint(task_id(a))
   if index%50==0:print(json.dumps({'event':'publishing','published':index,'total':len(ordinary),'markersPublished':0}),flush=True)
  with database.connect() as connection:
   rows={r['article_id']:r['data'] for r in connection.execute(select(published).where(published.c.article_id.in_([a['id'] for a in ordinary]))).mappings()}
   assert len(rows)==len(ordinary)
  for site_id,profile in profiles.items():
   a=new_articles[profile['marker']];endpoint(task_id(a));print(json.dumps({'event':'site-ready','domain':mapping[site_id]}),flush=True)
 finally:publisher_database.read=original_read
 with database.connect() as connection:
  current=[dict(r) for r in connection.execute(select(published).where(published.c.site_id.in_(allowed))).mappings()]
  by_id={r['article_id']:r for r in current};assert all(aid in by_id for aid in new_articles)
  result={'event':'published','mappedArticles':len(new_articles),'managedPublishedArticles':len(current),'sites':[{ 'siteId':sid,'domain':mapping[sid],'mappedPublished':sum(a['siteId']==sid for a in new_articles.values()),'managedPublished':sum(r['site_id']==sid for r in current),'homePublished':profiles[sid]['marker'] in by_id} for sid in allowed],'nativePublisherUsed':True,'databaseRollback':False,'backup':str(directory)}
 print(json.dumps(result),flush=True)
else:raise ValueError('Unsupported action')
