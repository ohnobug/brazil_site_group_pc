"""Read-only TLS, regional identity, routes and preserved-site checks through public DNS."""
import concurrent.futures,hashlib,html,json,re,sys,time,urllib.request,urllib.error
from datetime import datetime,timezone
packet=json.load(sys.stdin);profiles=packet['profiles']
def get(url):
 for attempt in range(3):
  try:
   request=urllib.request.Request(url,headers={'User-Agent':'SiteGroup-Public-Check/1.0','DNT':'1','Cache-Control':'no-cache'})
   with urllib.request.urlopen(request,timeout=45) as r:return r.status,r.read(),r.url,dict(r.headers)
  except urllib.error.HTTPError as e:
   if e.code not in [429,500,502,503,504]:return e.code,e.read(),e.url,dict(e.headers)
   if attempt==2:raise
  except Exception:
   if attempt==2:raise
  time.sleep(1+attempt)
def check_site(p):
 domain=p['domain'];base='https://'+domain;result={'domain':domain}
 status,raw,url,headers=get(base+'/');body=raw.decode();assert status==200
 assert 'lang="id-ID"' in body and 'Untuk pembaca di Indonesia' in body
 version='20261211-4' if p['key'] in ['intanspin','rasiwin','pinangspin'] else '20261211-3'
 assert 'r-family-'+['arcade','catalog','journal'][p['layout']%3] in body and 'site.css?v='+version in body
 assert 'https://'+domain+'/' in body and 'Asia/Jakarta' in body
 assert html.escape(p['name']) in body
 status,_,url,_=get('https://www.'+domain+'/');assert status==200 and url==base+'/'
 status,_,url,_=get('http://'+domain+'/');assert status==200 and url==base+'/'
 status,css,_,headers=get(base+'/nusantara2/site.css');assert status==200 and len(css)>10000 and 'text/css' in headers.get('Content-Type','')
 status,robots,_,_=get(base+'/robots.txt');assert status==200 and (base+'/sitemap.xml').encode() in robots
 status,sitemap,_,_=get(base+'/sitemap.xml');assert status==200 and b'<urlset' in sitemap and b'localhost' not in sitemap
 status,_,_,_=get(base+'/invalid-indonesia-batch2-page');assert status==404
 status,_,_,headers=get(base+'/search?q=game');assert status==200 and 'noindex' in headers.get('X-Robots-Tag','')
 for e in p['entries']:
  status,raw,url,headers=get(base+e['path']);body=raw.decode()
  assert status==200,(domain,e['path'],status)
  assert '<link rel="canonical" href="'+base+e['path']+'">' in body,(domain,e['path'],'canonical')
  assert e['title'] in html.unescape(body) or e['kind']=='home',(domain,e['path'],'title')
  if e['sourcePath']!=e['path']:
   status,_,url,_=get(base+e['sourcePath']);assert status==200 and url==base+e['path'],(domain,e['sourcePath'],'alias')
 result.update(pages=len(p['entries']),aliases=sum(e['sourcePath']!=e['path'] for e in p['entries']),tls=True,apexAndWww=True,language='id-ID',passed=True)
 print(json.dumps({'event':'public-site-verified',**result}),flush=True);return result
previous=packet.get('previous',{})
results=list(previous.get('results',[]));failures=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
 futures={pool.submit(check_site,p):p['domain'] for p in profiles}
 for future in concurrent.futures.as_completed(futures):
  try:results.append(future.result())
  except Exception as e:failures.append({'domain':futures[future],'error':repr(e)});print(json.dumps({'event':'public-site-failed',**failures[-1]}),flush=True)
existing=list(previous.get('existingSites',[]))
for site in packet['existing']:
 try:
  status,body,url,_=get('https://'+site['domain']+'/');assert status==200
  assert not any(p['name'].encode() in body for p in profiles)
  existing.append({'domain':site['domain'],'status':status,'passed':True,'separateApp':not site['enabled']})
 except Exception as e:existing.append({'domain':site['domain'],'passed':False,'error':repr(e)})
for domain in ([] if previous.get('existingSites') else ['jogonova.com.br']):
 try:
  status,_,_,_=get('https://'+domain+'/');existing.append({'domain':domain,'status':status,'passed':status==200,'separateApp':True})
 except Exception as e:existing.append({'domain':domain,'passed':False,'error':repr(e)})
result={'checkedAt':datetime.now(timezone.utc).isoformat(),'sites':len(results),'pages':sum(r['pages'] for r in results),'aliases':sum(r['aliases'] for r in results),'results':results,'failures':failures,'existingSites':existing,'passed':len(results)==30 and not failures and all(r['passed'] for r in existing)}
print(json.dumps({'event':'public-verification-complete',**result}),flush=True)
if not result['passed']:raise SystemExit(1)
