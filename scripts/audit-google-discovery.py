"""Public discovery checks. A Googlebot UA test does not prove a real Google crawl."""
import concurrent.futures,hashlib,json,re,ssl,sys,urllib.request,xml.etree.ElementTree as ET
from datetime import datetime,timezone
from html.parser import HTMLParser
packet=json.load(sys.stdin);context=ssl.create_default_context()
class Head(HTMLParser):
 def __init__(self):super().__init__();self.robots='';self.canonical='';self.language=''
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='html':self.language=a.get('lang','')
  if tag=='meta' and a.get('name','').lower()=='robots':self.robots=a.get('content','')
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href','')
def get(url,bot=False):
 ua='Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' if bot else 'Mozilla/5.0 (compatible; SiteGroup-Discovery-Audit/1.0)'
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':ua,'DNT':'1'}),context=context,timeout=25) as r:return r.status,{k.lower():v for k,v in r.headers.items()},r.read().decode('utf-8')
def stable_edge_html(html):
 # Cloudflare randomizes the XOR key for email obfuscation on each response.
 # Decode only that observed edge field; compare all remaining page HTML.
 def decode(match):
  value=bytes.fromhex(match.group(1));return 'data-decoded-email="'+bytes(v^value[0] for v in value[1:]).decode('utf-8')+'"'
 return re.sub(r'data-cfemail="([0-9a-fA-F]+)"',decode,html)
def audit(site):
 d=site['domain'];base='https://'+d;row={'domain':d,'phase':packet['phase'],'failures':[]}
 try:
  status,headers,body=get(base+'/');head=Head();head.feed(body)
  bot_status,_,bot_body=get(base+'/',True)
  assert status==bot_status==200
  assert stable_edge_html(body)==stable_edge_html(bot_body),'Human and simulated crawler received different content'
  assert head.language=='id' and head.canonical==base+'/'
  assert 'noindex' not in head.robots and 'noindex' not in headers.get('x-robots-tag','')
  _,_,robots=get(base+'/robots.txt',True)
  assert 'Sitemap: '+base+'/sitemap.xml' in robots and 'Disallow: /\n' not in robots
  _,_,xml=get(base+'/sitemap.xml',True)
  urls=[n.text for n in ET.fromstring(xml).findall('{http://www.sitemaps.org/schemas/sitemap/0.9}url/{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
  assert urls and len(urls)==len(set(urls)) and all(u.startswith(base+'/') for u in urls)
  row.update(homeStatus=status,simulatedGooglebotStatus=bot_status,sameHumanAndCrawlerContent=True,edgeNormalization='Cloudflare email XOR keys decoded before comparison',sitemapUrls=len(urls),robotsSitemapDeclared=True)
  if packet['phase']=='after':
   assert 'Disallow: /cari' not in robots
   for entry in site['entries']:
    assert (base+entry['path'] in urls)==entry['indexable'],'Sitemap eligibility mismatch: '+entry['path']
   for url in urls:
    status,headers,html=get(url,True);parsed=Head();parsed.feed(html)
    assert status==200 and parsed.canonical==url and 'noindex' not in parsed.robots and 'noindex' not in headers.get('x-robots-tag',''),'Invalid sitemap URL: '+url
   _,headers,html=get(base+'/cari?q=arsip',True);assert 'noindex' in headers.get('x-robots-tag','')
   status,headers,html=get(base+'/peta-situs',True);assert status==200 and 'noindex' in headers.get('x-robots-tag','')
   row['sitemapTargetsVerified']=len(urls)
  row['passed']=True
 except Exception as e:row.update(passed=False,error=str(e))
 print(json.dumps({k:v for k,v in row.items() if k not in ['failures']}),flush=True);return row
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:rows=list(pool.map(audit,packet['sites']))
result={'checkedAt':datetime.now(timezone.utc).isoformat(),'phase':packet['phase'],'sites':len(rows),'passed':sum(r['passed'] for r in rows),'method':'Public TLS, robots declaration, XML and simulated UA checks; no Search Console authorization and no proof of Google indexing','searchConsoleSubmitted':False,'googleIndexingConfirmed':False,'results':rows}
print('RESULT_JSON='+json.dumps(result),flush=True)
raise SystemExit(0 if result['passed']==len(rows) else 1)
