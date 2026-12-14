"""Check every regional HTTPS article and homepage without running analytics."""
from concurrent.futures import ThreadPoolExecutor
import time,html,json,sys,urllib.request,urllib.error,re,collections
packet=json.load(sys.stdin)
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def normalize(s):
    return ' '.join(html.unescape(re.sub(r'<[^>]*>',' ',s)).split())
def check(row):
    path,lang,expected,headline,source=row
    for attempt in range(3):
        try:
            req=urllib.request.Request(path,headers={'User-Agent':'RegionalPublishingCheck/1.0','DNT':'1','Cache-Control':'no-cache'})
            with opener.open(req,timeout=25) as res:
                assert res.status==200 and res.url==path,'URL'
                page=res.read().decode()
            assert 'lang="'+lang+'"' in page,'language'
            assert 'rel="canonical" href="'+path+'"' in page,'canonical'
            assert 'data-website-id="' in page,'analytics'
            assert '<h1>'+html.escape(headline)+'</h1>' in page,'headline'
            text=normalize(page.split('class="prose">',1)[-1])
            assert expected in text,'editorial text'
            if source:
                assert 'href="'+html.escape(source)+'"' in page,'attribution'
            return None
        except Exception as exc:
            error=str(exc)[:100]
            if attempt!=2:
                time.sleep(5+5*attempt)
    return [path,error]
with ThreadPoolExecutor(5) as pool:
    result=[r for r in pool.map(check,packet) if r]
print(json.dumps(dict(checked=len(packet),matched=len(packet)-len(result),failed=result)))
