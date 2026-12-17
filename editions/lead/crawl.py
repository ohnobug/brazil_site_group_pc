"""Read pages only from the assigned gateway on loopback. Never follow an external redirect or submit a form."""
import json,collections,concurrent.futures,urllib.parse as url,ssl,http.client,socket,re,html,threading,time,gzip,base64
from html.parser import HTMLParser
from pathlib import Path
class Local(http.client.HTTPSConnection):
    def connect(self):
        self.sock=self._context.wrap_socket(socket.create_connection(('127.0.0.1',443),10),server_hostname=self.host)
def canon(h):return h.lower().rstrip('.').removeprefix('www.')
ctx=ssl.create_default_context()
cache=threading.local()
def fetch(d,p):
    for i in range(2):
        try:
            c=getattr(cache,'c',None)
            if not c or c.host!=d:
                if c:c.close()
                cache.c=c=Local(d,timeout=12,context=ctx)
            c.request('GET',p,headers={'Accept':'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.1','User-Agent':'SiteOwner-LinkReview/1.0','Accept-Encoding':'gzip'})
            r=c.getresponse();z=r.read(6000000)
            if len(z)>=6000000:c.close()
            if r.getheader('content-encoding')=='gzip':z=gzip.decompress(z)
            return r.status,r.getheader('content-type',''),r.getheader('location',''),z.decode('utf8','replace')
        except Exception as e:
            if getattr(cache,'c',None):cache.c.close()
            if i:return 0,'',type(e).__name__,''
class Parser(HTMLParser):
    def __init__(self,add):
        super().__init__();self.add=add;self.js=False
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if any(k in a for k in ('data-link','data-href','data-url','data-source')) or t in ('a','area','base','form','iframe','frame','object','embed','script','meta','link','button','input','img','source','video','audio'):
            if t=='meta':
                if str(a.get('http-equiv','')).lower()=='refresh':self.add('refresh',re.sub('^.*?url\\s*=\\s*','',a.get('content',''),flags=re.I))
            else:
                for k in ('href','xlink:href','action','formaction','src','data','data-href','data-url','data-link','data-source','poster'):
                    if a.get(k):self.add(t if k not in ('data-href','data-url','data-link','data-source','formaction')else k,a[k])
            if t=='script':self.js=True
        for k,v in attrs:
            if k.startswith('on') and v:self.add('inline',v)
    def handle_endtag(self,t):
        if t=='script':self.js=False
    def handle_data(self,s):
        if self.js and s:self.add('inline',s)
def cleanpath(u):
    p=url.quote(url.unquote(u.path or '/'),safe='/.-_~!$&()*+,;=:@')
    query=url.parse_qsl(u.query,keep_blank_values=True)
    if query:p+='?'+url.urlencode(query)
    return p
scripturl=re.compile(r'''(?:location(?:\.href)?\s*=|(?:window\.)?open\s*\(|location\.(?:replace|assign)\s*\(|(?:\.href|\.action)\s*=)\s*['"\x60]([^'"\x60 \n<>]+)''',re.I)
urls=re.compile(r'''(?:https?:)?//[a-z0-9_-]+(?:\.[a-z0-9_-]+)+(?:[^\s'"<>\\\x60]*)''',re.I)
# Preserve dynamic targets in gallery attributes. Different selected photos use
# the same album and expose all source links in the thumbnail list.
def worker(d):
    start=time.monotonic();cache.prefix=None
    q=collections.deque(['/','/sitemap.xml']);seen=set(q);scanned=set()
    links=collections.Counter();examples={};fail=[];pages=0;assets=0;omitted=collections.Counter();nonhtml=0;redir=0
    def enqueue(p):
        if p not in seen and len(p)<900:
            seen.add(p);q.append(p)
    def add(t,v):
        nonlocal path
        if not v:return
        v=html.unescape(v.strip()).replace('\\/','/')
        if t=='inline' or v.lower().startswith('javascript:'):
            for match in scripturl.findall(v):add('js-target',match)
            for match in urls.findall(v):add('js-literal',match)
            return
        if v.startswith(('#','data:','mailto:','tel:','blob:','about:')):return
        try:
            u=url.urlsplit(url.urljoin('https://'+d+path,v.strip(' \'"')))
            h=canon(u.hostname or '')
            if not h or u.scheme not in ['https','http']:return
        except ValueError:return
        if h!=d:
            k=(t,h)
            links[k]+=1
            if k not in examples:examples[k]=[path[:350],u.scheme+'://'+u.netloc.split('@')[-1]+u.path[:230]+(('?'+u.query[:110])if h in allowed else '')]
        elif t in ('a','area','loc','redirect','refresh','script','js-target','data-href','data-url','data-link','iframe','base'):
            if d=='brasilgiro.com' and u.path.startswith('/fotos/') and 'imagem=' in u.query:
                u=u._replace(query=url.urlencode([(k,v) for k,v in url.parse_qsl(u.query)if k!='imagem']))
                omitted['albumVariants']+=1
            p=cleanpath(u)
            if re.search(r'(?i)\.(?:jpg|jpeg|avif|webp|gif|svg|png|ico|mp[34]|mov|zip|pdf|rar|wasm|css|woff2?|json|m4v|webm|txt|ogg|wav|apk|exe|docx?)($|\?)',p):return
            if re.search(r'(?i)(?:^|/)(?:admin|login/logout|logout|signout|delete|remove|unsubscribe|contact/send|api|cdn-cgi|wp-admin)(?:/|$|\?)',p):
                omitted['action']+=1;return
            if u.query and any(key.lower() in ['delete','remove','logout','signout','token','unsubscribe'] for key,val in url.parse_qsl(u.query)):
                omitted['action']+=1;return
            if len(url.parse_qsl(u.query))>3 or len(p)>750:
                omitted['parameters']+=1;return
            if p.startswith('/_country-promotion/') and not p.endswith('.js'):return
            enqueue(p)
    while q and len(scanned)<60000:
        path=q.popleft()
        if path in scanned:continue
        scanned.add(path)
        status,kind,loc,b=fetch(d,path)
        if status in (301,302,303,307,308):
            redir+=1;add('redirect',loc);continue
        if status!=200:
            if status==0 or status>=500:
                time.sleep(.25);status,kind,loc,b=fetch(d,path)
            if status!=200:
                fail.append([status,path[:280]]);continue
        if 'xml' in kind or path.endswith('.xml'):
            for v in re.findall(r'<loc>\s*([^<]+)\s*</loc>',b,re.I):add('loc',v)
        elif 'javascript' in kind or path.split('?')[0].endswith('.js'):
            assets+=1;add('inline',b)
        elif 'html' in kind:
            pages+=1
            try:
                if d in ('mapadosslots.com.br','brasilgiro.com'):
                    # Thousands of identical navigation elements. Cache the parsed markup
                    # for the identical part of the header within a single site.
                    cut=b.find('</header>')
                    if cut>0 and b[:cut]==getattr(cache,'prefix',None):
                        b=b[cut:]
                        for t,v in cache.consumed:add(t,v)
                    elif cut>0:
                        pairs=[]
                        Parser(lambda t,v:pairs.append((t,v))).feed(b[:cut])
                        cache.prefix=b[:cut]
                        cache.consumed=[(t,v) for t,v in pairs if not v.startswith('/')or v.startswith('//')]
                        for t,v in pairs:add(t,v)
                        b=b[cut:]
                Parser(add).feed(b)
            except Exception as e:fail.append(['parse',path[:280]])
        else:nonhtml+=1
    data=dict(domain=d,pages=pages,js=assets,nonhtml=nonhtml,redirects=redir,requests=len(scanned),pending=len(q),omitted=omitted,failed=fail[:120],failCount=len(fail),seconds=round(time.monotonic()-start,2),links=[[t,h,n,*examples[(t,h)]]for (t,h),n in links.items()])
    print(json.dumps(data,ensure_ascii=True),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:list(pool.map(worker,domains))
