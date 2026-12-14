"""Scoped native publication of the 140 authorized regional content sites."""
import hashlib,json,os,sys
from datetime import datetime,timezone
from sqlalchemy import func,insert,select,update
from app.storage import Database,sites,categories,articles,tasks,published,ads,analytics_sites,state
from app.schemas import Site,Category,Article,Task,Workspace

packet=json.load(sys.stdin);action=packet['action'];seed=packet['seed'];profiles=packet['profiles']
assert packet['translationComplete'] and packet['regionalAdaptationAuthorized']
assert len(seed['sites'])==140 and len(seed['articles'])==packet['expectedPages']
allowed={s['id'] for s in seed['sites']};domains={s['domain'] for s in seed['sites']}
assert len(allowed)==140 and len(domains)==140
assert all(s['id'].startswith('r140_') and (s['language']==profiles[s['id']]['language'] and s['timezone']==profiles[s['id']]['timezone']) for s in seed['sites'])
assert all(a['siteId'] in allowed and a['language']==profiles[a['siteId']]['language'] and a['id'].startswith(('r140_art_','r140_home_','r140_guide_')) for a in seed['articles'])
database=Database(os.environ['DATABASE_URL'])
canonical=lambda value:json.dumps(value,sort_keys=True,ensure_ascii=False,separators=(',',':'))
task_id=lambda a:'r140_pub_'+hashlib.sha256(canonical({k:a[k] for k in ['id','title','slug','body','summary','categoryId','language','sourceUrl']}).encode()).hexdigest()[:40]
emit=lambda value:print(json.dumps(value,ensure_ascii=False),flush=True)

with database.connect() as connection:
 existing_sites=[dict(r) for r in connection.execute(select(sites)).mappings()]
 totals={t.name:connection.execute(select(func.count()).select_from(t)).scalar_one() for t in [sites,categories,articles,tasks,published,analytics_sites]}
 if action=='backup':
  snapshot={'savedAt':datetime.now(timezone.utc).isoformat(),'totals':totals,'existingSiteIdentity':[{'id':s['id'],'domain':s['domain']} for s in existing_sites],'tables':{}}
  snapshot['existingDigests']={}
  for table in [sites,categories,articles,tasks,published,ads,analytics_sites]:
   column=table.c.id if table.name=='sites' else table.c.site_id
   pk=list(table.primary_key.columns)[0].name
   snapshot['existingDigests'][table.name]={str(r[pk]):hashlib.sha256(canonical(dict(r)).encode()).hexdigest() for r in connection.execute(select(table).where(column.not_in(allowed))).mappings()}
  for table in [sites,categories,articles,tasks,published,ads,analytics_sites]:
   column=table.c.id if table.name=='sites' else table.c.site_id
   snapshot['tables'][table.name]=[dict(r) for r in connection.execute(select(table).where(column.in_(allowed))).mappings()]
  emit(snapshot);sys.exit(0)
 if action=='check':
  emit({'event':'preflight','totals':totals,'sites':140,'articles':len(seed['articles']),'existingTargets':sum(s['domain'] in domains for s in existing_sites)});sys.exit(0)

planned_sites={s['id']:Site.model_validate(s).model_dump() for s in seed['sites']}
planned_categories={c['id']:Category.model_validate(c).model_dump() for c in seed['categories']}
planned_articles={a['id']:Article.model_validate(a).model_dump() for a in seed['articles']}
if action=='prepare':
 MAX_ARTICLES=next(m.max_length for m in Workspace.model_fields['articles'].metadata if hasattr(m,'max_length'))
 MAX_PUBLICATION_TASKS=next(m.max_length for m in Workspace.model_fields['tasks'].metadata if hasattr(m,'max_length'))
 with database.connect() as connection:
  revision=database.lock(connection)
  current={t.name:{r['id']:dict(r) for r in connection.execute(select(t).where((t.c.id if t.name=='sites' else t.c.site_id).in_(allowed))).mappings()} for t in [sites,categories,articles,tasks]}
  all_sites=list(connection.execute(select(sites)).mappings())
  for s in all_sites:
   if s['domain'] in domains:assert s['id'] in allowed,'Domain already belongs to another site: '+s['domain']
  for name,planned in [('sites',planned_sites),('categories',planned_categories),('articles',planned_articles)]:
   for key,record in planned.items():
    if key in current[name]:assert current[name][key]['data']==record,'Concurrent managed edit: '+key
  waiting=[]
  now=datetime.now(timezone.utc).isoformat()
  for a in planned_articles.values():
   tid=task_id(a)
   if tid in current['tasks']:assert current['tasks'][tid]['data']['status']!='cancelled','Publication cancelled: '+tid
   else:waiting.append(Task(id=tid,siteId=a['siteId'],articleId=a['id'],articleTitle=a['title'],status='waiting',createdAt=now).model_dump())
  for table,planned,limit in [(articles,planned_articles,MAX_ARTICLES),(tasks,{t['id']:t for t in waiting},MAX_PUBLICATION_TASKS)]:
   total=connection.execute(select(func.count()).select_from(table)).scalar_one()
   assert total+sum(k not in current[table.name] for k in planned)<=limit,'Native workspace capacity exceeded'
  Workspace.model_validate({'sites':list(planned_sites.values()),'categories':list(planned_categories.values()),'articles':list(planned_articles.values()),'tasks':[r['data'] for r in current['tasks'].values()]+waiting})
  additions={}
  for table,planned in [(sites,planned_sites),(categories,planned_categories),(articles,planned_articles),(tasks,{t['id']:t for t in waiting})]:
   ordinal=connection.execute(select(func.max(table.c.ordinal))).scalar_one()
   ordinal=ordinal if ordinal is not None else -1
   added=0
   for record in planned.values():
    if record['id'] in current[table.name]:continue
    ordinal+=1;values={'id':record['id'],'ordinal':ordinal,'data':record}
    if table is sites:values.update(domain=record['domain'],enabled=record['enabled'])
    else:values['site_id']=record['siteId']
    if table is articles:values['slug']=record['slug']
    if table is tasks:values['article_id']=record['articleId']
    connection.execute(insert(table).values(**values));added+=1
   additions[table.name]=added
  connection.execute(update(state).where(state.c.id==1).values(revision=revision+1))
 emit({'event':'prepared','added':additions,'revisionBefore':revision,'revisionAfter':revision+1})
elif action=='finalize':
 assert set(packet['publicReady'])==domains
 with database.connect() as connection:
  revision=database.lock(connection)
  complete={}
  for sid,s in planned_sites.items():
   p=profiles[sid];d=s['domain']
   current=connection.execute(select(sites.c.data).where(sites.c.id==sid)).scalar_one()
   config=f"""# Regional HTTPS and www canonicalization: {p['host']} /etc/nginx/conf.d/regional140.conf
server {{
    listen 80;
    server_name {d};
    location ^~ /.well-known/acme-challenge/ {{ root /var/www/certbot; try_files $uri =404; }}
    location / {{ return 301 https://{d}$request_uri; }}
}}
server {{
    listen 80;
    server_name www.{d};
    location ^~ /.well-known/acme-challenge/ {{ root /var/www/certbot; try_files $uri =404; }}
    location / {{ return 301 https://{d}$request_uri; }}
}}
"""
   final=Site.model_validate({**s,'description':p['ui']['summary'],'notes':s['notes'].replace('Regional140 staging','Regional140 HTTPS').replace('DNS registration pending.','DNS and HTTPS verified.'),'nginxConfig':config}).model_dump()
   assert current in (s,final),'Concurrent operator change: '+d
   if current!=final:connection.execute(update(sites).where(sites.c.id==sid).values(data=final))
   complete[d]=hashlib.sha256(canonical(final).encode()).hexdigest()
  connection.execute(update(state).where(state.c.id==1).values(revision=revision+1))
 emit({'event':'finalized','sites':len(complete),'revision':revision+1,'digests':complete})
elif action=='analytics':
 from app.analytics import Analytics
 import urllib.request
 opener=urllib.request.build_opener()
 opener.addheaders=[('User-Agent','Brazil-Site-Group-Admin/1.0 (Umami integration)')]
 urllib.request.install_opener(opener)
 adapter=Analytics(database);results=[]
 with database.connect() as connection:before=[dict(r) for r in connection.execute(select(analytics_sites)).mappings()]
 for s in planned_sites.values():
  binding=adapter.ensure(s)
  assert binding,'Analytics binding missing: '+s['domain']
  remote=adapter.call('/websites/'+binding['website_id']);assert remote['domain']==s['domain']
  overview=adapter.overview(s,7);assert overview['status']=='ok'
  results.append({'domain':s['domain'],'websiteId':binding['website_id'],'status':overview['status']})
  emit({'event':'analytics-ready','domain':s['domain']})
 with database.connect() as connection:after={r['site_id']:dict(r) for r in connection.execute(select(analytics_sites)).mappings()}
 assert all(after[r['site_id']]==r for r in before),'Existing analytics binding changed'
 assert len({r['websiteId'] for r in results})==140
 emit({'event':'analytics-complete','sites':results,'existingBindingsPreserved':True})
elif action=='publish':
 with database.connect() as connection:
  stored={r['id']:r['data'] for r in connection.execute(select(articles.c.id,articles.c.data).where(articles.c.id.in_(planned_articles))).mappings()}
  assert stored==planned_articles,'Content changed after preparation; preserve changes and stop'
 from app.main import create_app
 app=create_app();endpoint=next(r.endpoint for r in app.routes if getattr(r,'path','')=='/v1/admin/tasks/{task_id}/publish')
 closure=dict(zip(endpoint.__code__.co_freevars,[cell.cell_contents for cell in endpoint.__closure__]));publisher=closure['db'];original_read=publisher.read
 publisher.read=lambda connection=None:{'revision':connection.execute(select(state.c.revision).where(state.c.id==1)).scalar_one()} if connection is not None else original_read()
 markers={p['marker'] for p in profiles.values()};ordinary=[a for a in planned_articles.values() if a['id'] not in markers]
 try:
  for index,a in enumerate(ordinary,1):
   endpoint(task_id(a))
   if index%50==0:emit({'event':'publishing','published':index,'total':len(ordinary),'homesPublished':0})
  with database.connect() as connection:
   assert connection.execute(select(func.count()).select_from(published).where(published.c.article_id.in_([a['id'] for a in ordinary]))).scalar_one()==len(ordinary)
  for site_id,profile in profiles.items():
   endpoint(task_id(planned_articles[profile['marker']]));emit({'event':'site-ready','domain':planned_sites[site_id]['domain']})
 finally:publisher.read=original_read
 with database.connect() as connection:
  rows=[dict(r) for r in connection.execute(select(published).where(published.c.site_id.in_(allowed))).mappings()]
  assert len(rows)==packet['expectedPages']
 emit({'event':'published','articles':len(rows),'sites':140,'nativePublisherUsed':True,'databaseRollback':False,'perSite':[{'domain':s['domain'],'published':sum(r['site_id']==s['id'] for r in rows)} for s in planned_sites.values()]})
elif action in ('verify','verify-content'):
 from app.article_publication_state import publication_has_changes
 with database.connect() as connection:
  stored={r['id']:r['data'] for r in connection.execute(select(articles.c.id,articles.c.data).where(articles.c.site_id.in_(allowed))).mappings()}
  live={r['article_id']:r['data'] for r in connection.execute(select(published).where(published.c.site_id.in_(allowed))).mappings()}
  task_rows=list(connection.execute(select(tasks.c.data).where(tasks.c.site_id.in_(allowed))).scalars())
  bindings=list(connection.execute(select(analytics_sites).where(analytics_sites.c.site_id.in_(allowed))).mappings())
  all_site_data=list(connection.execute(select(sites.c.data)).scalars())
  existing_preserved={}
  for table in [sites,categories,articles,tasks,published,ads,analytics_sites]:
   column=table.c.id if table.name=='sites' else table.c.site_id;pk=list(table.primary_key.columns)[0].name
   current={str(r[pk]):hashlib.sha256(canonical(dict(r)).encode()).hexdigest() for r in connection.execute(select(table).where(column.not_in(allowed))).mappings()}
   assert current==packet['nativeBaseline']['existingDigests'][table.name],'An existing record changed: '+table.name
   existing_preserved[table.name]=len(current)
 assert stored==planned_articles,'Editable source translation changed'
 assert set(live)==set(planned_articles),'Published article set is incomplete'
 assert all(not publication_has_changes(a,live[key]) for key,a in planned_articles.items()),'Live body differs from native sanitized translation'
 assert len(task_rows)==packet['expectedPages'] and all(t['status']=='published' for t in task_rows)
 assert len(bindings)==len({b['website_id'] for b in bindings})
 if action=='verify':assert len(bindings)==140
 assert all('server_name www.'+s['domain']+';' in s['nginxConfig'] for s in all_site_data if s['id'] in allowed)
 Workspace.model_validate(database.read()['workspace'])
 emit({'event':action,'analyticsComplete':len(bindings)==140,'sites':140,'editableArticles':len(stored),'publishedArticles':len(live),'publishedTasks':len(task_rows),'uniqueAnalyticsBindings':len(bindings),'existingRecordsPreserved':existing_preserved,'allLiveBodiesMatchNativeSanitizedTranslation':True,'workspaceCapacityValid':True,'totals':totals,'perSite':[{'domain':s['domain'],'articles':sum(a['siteId']==s['id'] for a in live.values()),'analyticsWebsiteId':next((b['website_id'] for b in bindings if b['site_id']==s['id']),None)} for s in planned_sites.values()]})
else:raise ValueError('Unsupported action')
