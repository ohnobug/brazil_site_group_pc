"""Read-only public and origin TLS checks; no synthetic analytics events."""
import concurrent.futures,http.client,json,socket,ssl,sys,urllib.request
from datetime import datetime,timezone
packet=json.load(sys.stdin)
context=ssl.create_default_context()
def request(url):
 req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; SiteGroup-Publication-Check/1.0)','DNT':'1'})
 with urllib.request.urlopen(req,context=context,timeout=35) as r:return r.status,r.geturl(),r.read().decode('utf-8')
def check(item):
 domain=item['domain'];profile=next((p for p in packet['profiles'] if p['domain']==domain),None);result={'domain':domain,'newSite':item['newSite']}
 try:
  status,url,body=request('https://'+domain+'/')
  assert status==200,'Homepage '+str(status)
  result['httpsStatus']=status
  if item['newSite']:
   assert '<html lang="'+profile['language']+'">' in body and 'data-website-id="'+packet['expectedIds'][domain]+'"' in body,'Missing regional content or analytics'
   assert ('For readers in the Philippines' if profile['country']=='PH' else 'বাংলাদেশের পাঠকদের জন্য') in body,'Regional audience missing'
   status,url,_=request('https://www.'+domain+'/')
   assert status==200 and url=='https://'+domain+'/','www canonical redirect failed: '+url
   result['wwwCanonicalRedirect']=True
   names={}
   for host in [domain,'www.'+domain]:
    with socket.create_connection(('216.128.173.106',443),timeout=12) as raw:
     with context.wrap_socket(raw,server_hostname=host) as secured:
      cert=secured.getpeercert();san=[v for k,v in cert['subjectAltName'] if k=='DNS']
      assert domain in san and 'www.'+domain in san
      secured.sendall(('HEAD / HTTP/1.1\r\nHost: '+host+'\r\nConnection: close\r\n\r\n').encode())
      response=http.client.HTTPResponse(secured);response.begin()
      assert response.status==(200 if host==domain else 301),'Origin HTTP response mismatch'
      names[host]={'tls':secured.version(),'notAfter':cert['notAfter'],'status':response.status}
   result['originTls']=names
  result['passed']=True
 except Exception as error:result.update(passed=False,error=str(error))
 print(json.dumps(result),flush=True);return result
items=[{'domain':s,'newSite':True} for s in packet['newDomains']]+[{'domain':s,'newSite':False} for s in packet['oldDomains']]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(check,items))
status,_,script=request('https://stats.brasilgiro.com/script.js')
result={'checkedAt':datetime.now(timezone.utc).isoformat(),'sites':len(results),'passed':sum(r['passed'] for r in results),'analyticsScriptAvailable':status==200 and len(script)>1000,'results':results}
print('RESULT_JSON='+json.dumps(result),flush=True)
raise SystemExit(0 if all(r['passed'] for r in results) and result['analyticsScriptAvailable'] else 1)
