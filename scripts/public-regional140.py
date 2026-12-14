"""Public HTTPS and redirect smoke checks for each registered site; exclude analytics events."""
import urllib.request,urllib.error,concurrent.futures,ssl,json,time,hashlib,html,os,sys
from pathlib import Path
packet=json.load(sys.stdin)
folder=Path('/opt/brazil-site-group/backups/regional140-20261214')
gateway=json.loads((folder/'gateway.json').read_text())
ready=set(gateway['readyDomains'])
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
client=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
def get(url):
 try:
  with client.open(urllib.request.Request(url,headers={'User-Agent':'RegionalPublishingCheck/1.0','DNT':'1','Cache-Control':'no-cache'}),timeout=25) as r:
   return r.status,r.headers,r.read()
 except urllib.error.HTTPError as e:return e.code,e.headers,b''
def check(p):
 d=p['domain'];home='https://'+d
 result={'domain':d,'passed':False,'staging':False,'tracker':False}
 for attempt in range(3):
  try:
   status,headers,raw=get(home+'/');s=raw.decode()
   assert status==200,('home',status)
   assert 'class="cover"' in s and '<h1>'+html.escape(p['ui']['intro'])+'</h1>' in s,'headline'
   assert 'lang="'+p['language']+'"' in s and 'rel="canonical" href="'+home+'/"' in s,'language/canonical'
   assert '<meta name="robots" content="noindex, follow">' in s or '<meta name="robots" content="index, follow">' in s,'robots'
   result['tracker']='data-website-id="' in s
   result['staging']='noindex, follow' in s
   assert result['staging']==('noindex' in headers.get('X-Robots-Tag','')),'robots-header'
   for prefix in ['http://'+d,'https://www.'+d,'http://www.'+d]:
    code,h,_=get(prefix+'/')
    assert code in [301,302,307,308] and h.get('Location') in [home+'/', 'https://www.'+d+'/'],(prefix,code,h.get('Location'))
    if prefix.startswith('https://'):assert h['Location']==home+'/', 'www'
   status,_,css=get(home+'/regional140/site.css?v=20261214-2')
   assert status==200 and hashlib.sha256(css).hexdigest()==packet['cssSha256'],('css',status)
   code,_,text=get(home+'/robots.txt')
   assert code==200 and (b'Disallow: /' in text if result['staging'] else (home+'/sitemap.xml').encode() in text),('robots.txt',code)
   code,_,xml=get(home+'/sitemap.xml')
   assert code==200 and ('<loc>'+home+'/</loc>').encode() in xml,('sitemap',code)
   duplicates=[] if packet['action']=='routing' else [a for a in p['entries'] if a.get('sharedText')]
   for a in duplicates:assert (home+a['path']+'</loc>').encode() not in xml,'Repeated page in sitemap'
   a=(duplicates or p['entries'][1:])[0]
   code,h,article=get(home+a['path'])
   assert code==200 and b'class="prose"' in article,('article',code)
   if duplicates:assert 'noindex' in h.get('X-Robots-Tag',''),'shared text missing noindex'
   result.update(passed=True,sharedOmitted=len(duplicates),language=p['language'])
   result.pop('error',None)
   return result
  except Exception as e:
   result['error']=str(e)[:160]
   if attempt<2:time.sleep(2)
 return result
profiles=[p for p in packet['profiles'].values() if p['domain'] in ready]
with concurrent.futures.ThreadPoolExecutor(5) as pool:rows=list(pool.map(check,profiles))
summary={'host':packet['host'],'tested':len(rows),'passed':sum(r['passed'] for r in rows),'staging':sum(r['staging'] for r in rows),'tracker':sum(r['tracker'] for r in rows),'results':rows}
print(json.dumps(summary),flush=True)
if not all(r['passed'] for r in rows):sys.exit(1)
