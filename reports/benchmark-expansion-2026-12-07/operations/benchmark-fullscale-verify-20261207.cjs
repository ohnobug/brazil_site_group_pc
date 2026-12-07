const fs=require('node:fs'),{spawn}=require('node:child_process'),zlib=require('node:zlib');
const folder='reports/benchmark-expansion-2026-12-07/';
const plan=require(process.cwd()+'/'+folder+'plan.json'),provenance=require(process.cwd()+'/'+folder+'provenance.json'),profiles=require(process.cwd()+'/src/generated/benchmark-expansion.json');
const packet={sites:plan.map(s=>({siteId:s.siteId,key:s.key,domain:s.domain,reference:s.reference,marker:profiles[s.siteId].marker,entries:profiles[s.siteId].entries})),images:[...new Map(provenance.map(r=>[r.domain+r.src,{domain:r.domain,src:r.src,sha256:r.imageSha256}])).values()]};
const inner=`
import json,sys,os,urllib.request,urllib.parse,concurrent.futures,hashlib,html,re,time
from datetime import datetime,timezone
from sqlalchemy import select,func
from app.storage import Database,sites,articles,categories,published,tasks,analytics_sites
from app.analytics import Analytics
packet=json.load(sys.stdin);database=Database(os.environ['DATABASE_URL']);allowed={s['siteId'] for s in packet['sites']}
def read(url):
 for attempt in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; SourceScale-Verification/1.0)','DNT':'1'}),timeout=25) as r:return r.status,r.read(),r.url
  except Exception:
   if attempt==2:raise
   time.sleep(1)
def page(pair):
 s,e=pair;row={'domain':s['domain'],'path':e['path'],'id':e['id']}
 try:
  status,body,url=read('https://'+s['domain']+urllib.parse.quote(e['path'],safe='/'))
  text=body.decode();decoded=html.unescape(text)
  row.update(status=status,ptBR='lang="pt-BR"' in text,expanded=('data-benchmark="full-'+s['key']+'"') in text,canonical=('rel="canonical" href="https://'+s['domain']+e['path']+'"') in text,sourceImage=e['image'] in text if e['kind']!='home' else '/benchmarks/source/'+s['key']+'/' in text,tracker=text.count('id="site-tracker"')==1,titleMatches=e['title'] in decoded if e['kind']!='home' else True,genericImages=bool(re.search(r'<img[^>]+src="/benchmarks/(art|media)/',text)))
  row['passed']=status==200 and all(row[k] for k in ['ptBR','expanded','canonical','sourceImage','tracker','titleMatches']) and not row['genericImages']
 except Exception as ex:row.update(passed=False,error=str(ex))
 return row
def image(r):
 row={**r}
 try:
  status,body,url=read('https://'+r['domain']+r['src']);row.update(status=status,bytes=len(body),hashMatches=hashlib.sha256(body).hexdigest()==r['sha256']);row['passed']=status==200 and row['hashMatches']
 except Exception as ex:row.update(passed=False,error=str(ex))
 return row
pairs=[(s,e) for s in packet['sites'] for e in s['entries']]
pages=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
 for index,row in enumerate(pool.map(page,pairs),1):
  pages.append(row)
  if index%200==0:print(json.dumps({'event':'verifying-pages','checked':index,'total':len(pairs)}),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:images=list(pool.map(image,packet['images']))
adapter=Analytics(database);native=[];baseline=json.loads(os.environ['BENCHMARK_ORIGINAL'])
with database.connect() as connection:
 for s in packet['sites']:
  live=list(connection.execute(select(published).where(published.c.site_id==s['siteId'])).mappings());by={r['article_id']:r for r in live}
  binding=adapter.binding(s['siteId']);remote=adapter.call('/websites/'+binding['website_id']);overview=adapter.overview(next(connection.execute(select(sites.c.data).where(sites.c.id==s['siteId'])).scalars()),7)
  native.append({'domain':s['domain'],'mappedPublished':sum(e['id'] in by for e in s['entries']),'expectedMapped':len(s['entries']),'managedPublished':len(live),'markerPublished':s['marker'] in by,'analyticsLinked':bool(binding),'websiteId':binding['website_id'],'analyticsDomainMatches':remote['domain']==s['domain'],'analyticsOverview':overview['status'],'tracker':adapter.tracker(next(connection.execute(select(sites.c.data).where(sites.c.id==s['siteId'])).scalars()))})
 actual_bindings=[dict(r) for r in connection.execute(select(analytics_sites).where(analytics_sites.c.site_id.in_(allowed))).mappings()]
 totals={t.name:connection.execute(select(func.count()).select_from(t)).scalar_one() for t in [articles,tasks,published]}
 all_sites=list(connection.execute(select(sites.c.data)).scalars())
def root(s):
 row={'domain':s['domain']}
 try:
  status,body,url=read('https://'+s['domain']+'/');row.update(status=status,verifiedTLS=True,passed=status==200)
 except Exception as ex:row.update(passed=False,error=str(ex))
 return row
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:roots=list(pool.map(root,[s for s in all_sites if s['enabled']]))
sitemaps=[]
for s in packet['sites']:
 status,body,url=read('https://'+s['domain']+'/sitemap.xml');text=body.decode();paths=set(re.findall(r'<loc>(.*?)</loc>',text));missing=[e['path'] for e in s['entries'] if 'https://'+s['domain']+e['path'] not in paths];sitemaps.append({'domain':s['domain'],'urls':len(paths),'missingMappedPaths':missing,'passed':status==200 and not missing})
old_bindings=baseline['tables']['analytics_sites'];bindings_unchanged=sorted(actual_bindings,key=lambda r:r['site_id'])==sorted(old_bindings,key=lambda r:r['site_id'])
result={'checkedAt':datetime.now(timezone.utc).isoformat(),'pages':pages,'images':images,'native':native,'globalTotals':totals,'allEnabledRoots':roots,'sitemaps':sitemaps,'analyticsBindingsUnchanged':bindings_unchanged,'uniqueWebsiteIds':len({r['websiteId'] for r in native})}
result['passed']=all(r['passed'] for r in pages+images+roots+sitemaps) and all(r['mappedPublished']==r['expectedMapped'] and r['markerPublished'] and r['analyticsDomainMatches'] and r['analyticsOverview']=='ok' for r in native) and bindings_unchanged and result['uniqueWebsiteIds']==10
print('RESULT_JSON='+json.dumps(result),flush=True)
`;
const remote=`import os,json,base64,gzip,subprocess\nfrom pathlib import Path\nr=Path('/opt/brazil-site-group');code=base64.b64decode('${Buffer.from(inner).toString('base64')}').decode();packet=gzip.decompress(base64.b64decode('${zlib.gzipSync(Buffer.from(JSON.stringify(packet))).toString('base64')}')).decode()\noriginal=(r/'backups/benchmark-fullscale-20261207/20261207T022446Z/managed-content.json').read_text()\ncommand=['docker','compose','--env-file',str(r/'images.env'),'-f',str(r/'compose.yaml'),'exec','-T','-e','BENCHMARK_ORIGINAL='+original,'api','.venv/bin/python','-u','-c',code]\np=subprocess.Popen(command,stdin=subprocess.PIPE,text=True);p.communicate(packet);raise SystemExit(p.returncode)\n`;
// The scoped backup has articles as well as bindings; avoid environment argument limits.
const revised=remote.replace("original=(r/'backups/benchmark-fullscale-20261207/20261207T022446Z/managed-content.json').read_text()","original=json.dumps({'tables':{'analytics_sites':json.loads((r/'backups/benchmark-fullscale-20261207/20261207T022446Z/managed-content.json').read_text())['tables']['analytics_sites']}})");
const child=spawn('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{windowsHide:true,stdio:['pipe','pipe','pipe']});let output='',errors='';
child.stdout.on('data',d=>{output+=d;for(const line of d.toString().split('\n'))if(line.startsWith('{'))console.log(line)});child.stderr.on('data',d=>{errors+=d;process.stderr.write(d)});child.stdin.end(revised);
child.on('close',code=>{fs.writeFileSync(folder+'verification.log',errors+output.split('\n').filter(l=>!l.startsWith('RESULT_JSON=')).join('\n'));if(code!==0){process.exitCode=code||1;return;}const r=JSON.parse(output.split('\n').find(l=>l.startsWith('RESULT_JSON=')).slice(12));fs.writeFileSync(folder+'public-verification.json',JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({passed:r.passed,pages:r.pages.length,images:r.images.length,roots:r.allEnabledRoots.length,bindingsUnchanged:r.analyticsBindingsUnchanged,errors:[...r.pages,...r.images,...r.allEnabledRoots,...r.sitemaps].filter(r=>!r.passed)}));if(!r.passed)process.exitCode=1;});
