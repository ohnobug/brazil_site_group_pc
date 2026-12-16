"""Domain-pinned, read-only editorial frontend using the unified public API."""
import gzip,hashlib,html,json,math,os,re,threading,time,urllib.error,urllib.parse,urllib.request
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
ROOT=Path(__file__).parent
media=None
if (ROOT/'editorial_media.py').exists():
    import editorial_media as media
PROFILES=json.loads((ROOT/'profiles.json').read_text(encoding='utf8'))
LEGACY=json.loads((ROOT/'legacy.json').read_text(encoding='utf8'))
esc=lambda x:html.escape(str(x),quote=True)
plain=lambda x:html.unescape(re.sub('<[^>]+>',' ',x))
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
client=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
cache={};lock=threading.Lock()
def request(url,host=None):
    req=urllib.request.Request(url,headers={'User-Agent':'EditorialFrontend/1.0','Accept-Encoding':'identity',**({'Host':host} if host else {})})
    try:
        with client.open(req,timeout=12) as r:return r.status,dict(r.headers),r.read(15_000_000)
    except urllib.error.HTTPError as e:return e.code,dict(e.headers),e.read(2_000_000)
def content(p):
    with lock:
        value=cache.get(p['domain'])
        if value and time.monotonic()<value[0]:return value[1]
        if os.environ.get('PREVIEW_DATA'):
            n=json.loads(Path(os.environ['PREVIEW_DATA']).read_text(encoding='utf8'))
            data={'site':next(s['data'] for s in n['sites'] if s['id']==p['id']),'categories':[s['data'] for s in n['categories'] if s['site_id']==p['id']],'articles':[s['data'] for s in n['published'] if s['site_id']==p['id']]}
        else:
            status,_,raw=request(os.environ.get('API_BASE','http://api:8000')+'/v1/public/site?'+urllib.parse.urlencode({'domain':p['domain']}))
            if status!=200:raise RuntimeError('Public API unavailable')
            data=json.loads(raw)
        assert data['site']['id']==p['id'] and data['site']['domain']==p['domain']
        original=LEGACY[p['id']];known={e['id']:e for e in original['entries']}
        data['articles']=[a for a in data['articles'] if a['id']!=original['marker'] and known.get(a['id'],{}).get('kind')!='home']
        for a in data['articles']:
            entry=known.get(a['id']);a['_path']=entry['path'] if entry else '/articles/'+urllib.parse.quote(a['slug'],safe='')
            a['_noindex']=not entry['indexable'] if entry else False
        data['articles'].sort(key=lambda a:(a.get('publishedAt') or a.get('updatedAt') or ''),reverse=True)
        if media:media.assign(data['articles'],p,data['categories'])
        cache[p['domain']]=(time.monotonic()+45,data)
        return data
def href(a):return a.get('_path','/articles/'+urllib.parse.quote(a['slug'],safe=''))
def category(a,d):return next((c['name'] for c in d['categories'] if c['id']==a.get('categoryId')),'')
def image(a):
    m=re.search(r'<img\b[^>]*\bsrc=["\']([^"\']+)',a['body'],re.I)
    if m and m[1].startswith(('/','https://')):return m[1]
    return ''
def card(a,d,index=0):
    src=image(a)
    art=('<img src="'+esc(src)+'" alt="'+esc(a['title'])+'" loading="lazy" width="720" height="440">') if src else '<div class="type-art"><span>'+esc(category(a,d) or d['site']['name'])+'</span><b aria-hidden="true">'+esc(a['title'][:1])+'</b></div>'
    if media and a.get('_cover'):art=media.picture(a,image,'card')
    return '<article class="story"><a class="cover" href="'+esc(href(a))+'">'+art+'</a><div class="story-copy"><span class="eyebrow">'+esc(category(a,d))+'</span><h3><a href="'+esc(href(a))+'">'+esc(a['title'])+'</a></h3><p>'+esc((a.get('summary') or plain(a['body']))[:190])+'</p><a class="read" href="'+esc(href(a))+'">'+esc(d['_ui']['read'])+' <span aria-hidden="true">↗</span></a></div></article>'
def layout(p,d,title,description,body,path='/',noindex=False,article=None):
    ui=p['ui'];site=d['site'];canonical='https://'+p['domain']+path
    nav=''.join('<a href="'+esc(link)+'">'+esc(label)+'</a>' for label,link in p.get('extraNav',[]))+''.join('<a href="/category/'+esc(c['slug'])+'">'+esc(c['name'])+'</a>' for c in d['categories'][:(1 if p.get('extraNav') else 4)])
    tracker='';u=site.get('umami')
    if u and u.get('domain')==p['domain']:tracker='<script defer src="'+esc(u['scriptUrl'])+'" data-website-id="'+esc(u['websiteId'])+'" data-domains="'+esc(p['domain'])+'" data-do-not-track="true"></script>'
    schema={'@context':'https://schema.org','@type':'Article' if article else 'WebSite','name':title,'url':canonical,'inLanguage':p['language']}
    if article:schema.update(headline=article['title'],dateModified=article['updatedAt'],datePublished=article.get('publishedAt',article['updatedAt']),mainEntityOfPage=canonical)
    out='<!doctype html><html lang="'+esc(p['language'])+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title[:120])+'</title><meta name="description" content="'+esc(description[:155])+'"><meta name="robots" content="'+('noindex, follow' if noindex else 'index, follow')+'"><link rel="canonical" href="'+esc(canonical)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description[:200])+'"><meta property="og:url" content="'+esc(canonical)+'"><meta name="theme-color" content="'+p['paper']+'"><link rel="stylesheet" href="/_editorial20261216/site.css?v=1"><script type="application/ld+json">'+json.dumps(schema,ensure_ascii=False).replace('<','\\u003c')+'</script>'+tracker+'</head><body class="layout-'+str(p['layout'])+'" data-editorial-release="20261216" style="--accent:'+p['accent']+';--paper:'+p['paper']+';--ink:'+p['ink']+';--wash:'+p['wash']+'"><a class="skip" href="#main">'+esc(ui['skip'])+'</a><div class="country-strip"><span>'+esc(ui['country'])+'</span><span>'+esc(ui['edition'])+'</span></div><header class="masthead"><a class="brand" href="/"><span class="brand-symbol" aria-hidden="true">'+esc(site['name'][:1])+'</span><span>'+esc(site['name'])+'</span></a><nav aria-label="'+esc(ui['menu'])+'"><a href="/library">'+esc(ui['all'])+'</a>'+nav+'</nav><form action="/search" class="search"><input name="q" type="search" aria-label="'+esc(ui['search'])+'" placeholder="'+esc(ui['search'])+'" maxlength="100"><button aria-label="'+esc(ui['search'])+'">⌕</button></form></header><main id="main">'+body+'</main><aside class="editorial-note"><strong>'+esc(ui['noteTitle'])+'</strong><p>'+esc(ui['note'])+'</p></aside><footer><a class="footer-brand" href="/">'+esc(site['name'])+'</a><p>'+esc(ui['country'])+' · '+esc(ui['edition'])+'</p><nav><a href="/library">'+esc(ui['all'])+'</a><a href="/sitemap.xml">Sitemap</a></nav></footer>'+site.get('analyticsCode','')+'</body></html>'
    if media:
        out=out.replace('site.css?v=1','site.css?v=20261217b',1)
        if article and article.get('_cover'):
            out=out.replace('</head>','<meta property="og:image" content="https://'+p['domain']+article['_cover']+'"></head>',1)
    return out.encode()
def home(p,d):
    ui=p['ui'];items=[a for a in d['articles'] if len(plain(a['body']).strip())>100];lead=items[0];rest=items[1:4]
    hero='<section class="hero"><div class="hero-copy"><span class="eyebrow">'+esc(ui['edition'])+'</span><h1>'+esc(ui['headline'])+'</h1><p>'+esc(ui['intro'])+'</p><a class="button" href="/library">'+esc(ui['browse'])+' <span aria-hidden="true">↗</span></a></div><div class="hero-feature"><span class="eyebrow">'+esc(ui['latest'])+'</span><h2><a href="'+href(lead)+'">'+esc(lead['title'])+'</a></h2><p>'+esc(lead.get('summary',''))+'</p><a class="read" href="'+href(lead)+'">'+esc(ui['read'])+' ↗</a><div class="feature-art" aria-hidden="true"><span>'+esc(d['site']['name'])+'</span><i></i><i></i><i></i></div></div></section>'
    if media:
        hero=re.sub(r'<div class="feature-art".*?</div>',lambda _:media.picture(lead,image,'lead'),hero,count=1)
    topics='<section class="topic-bar" aria-label="'+esc(ui['topics'])+'">'+''.join('<a href="/category/'+esc(c['slug'])+'"><span>'+esc(c['name'])+'</span><b aria-hidden="true">↗</b></a>' for c in d['categories'][:8])+'</section>'
    stories='<section class="latest"><div class="section-heading"><div><span class="eyebrow">'+esc(ui['latest'])+'</span><h2>'+esc(ui['reading'])+'</h2></div><a href="/library">'+esc(ui['all'])+' ↗</a></div><div class="story-grid">'+''.join(card(a,d,i) for i,a in enumerate(items[:12]))+'</div></section>'
    rail='<section class="reading-rail"><h2>'+esc(ui['more'])+'</h2>'+''.join('<a href="'+href(a)+'"><span>'+esc(category(a,d))+'</span><strong>'+esc(a['title'])+'</strong><b aria-hidden="true">↗</b></a>' for a in items[12:18])+'</section>'
    return hero+(topics+stories if p['layout']%2==0 else stories+topics)+rail
def render(p,path):
    d=content(p);d['_ui']=p['ui'];ui=p['ui'];parsed=urllib.parse.urlsplit(path);route=urllib.parse.unquote(parsed.path).rstrip('/') or '/';args=urllib.parse.parse_qs(parsed.query)
    if route=='/robots.txt':return 200,'text/plain; charset=utf-8',('User-agent: *\nAllow: /\nSitemap: https://'+p['domain']+'/sitemap.xml\n').encode()
    if route=='/sitemap.xml':
        paths=['/','/library']+['/category/'+c['slug'] for c in d['categories']]+[href(a) for a in d['articles'] if not a.get('_noindex')]
        try:
            status,_,raw=request(os.environ.get('LEGACY_BASE','http://pc:3000')+'/sitemap.xml',p['domain'])
            if status==200:paths += [urllib.parse.urlsplit(html.unescape(u)).path for u in re.findall(r'<loc>(.*?)</loc>',raw.decode()) if urllib.parse.urlsplit(html.unescape(u)).hostname==p['domain']]
        except Exception:pass
        xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+esc('https://'+p['domain']+v)+'</loc></url>' for v in dict.fromkeys(paths))+'</urlset>'
        return 200,'application/xml; charset=utf-8',xml.encode()
    if route=='/':return 200,'text/html; charset=utf-8',layout(p,d,d['site']['name']+' · '+ui['headline'],ui['intro'],home(p,d))
    a=next((a for a in d['articles'] if route==urllib.parse.unquote(href(a)).rstrip('/') or route=='/articles/'+a['slug']),None)
    if a:
        canonical_path=href(a)
        if route!=urllib.parse.unquote(canonical_path).rstrip('/'):
            return 301,'text/plain; charset=utf-8',b'Moved to the original article address',{'Location':canonical_path}
        toc=[]
        def heading(m):
            ident='section-'+str(len(toc)+1);toc.append('<a href="#'+ident+'">'+plain(m[1])+'</a>');return '<h2 id="'+ident+'">'+m[1]+'</h2>'
        article_body=re.sub(r'<(/?)h1\b',r'<\1h2',a['body'],flags=re.I)
        prose=re.sub(r'<h2\b[^>]*>(.*?)</h2>',heading,article_body,flags=re.S|re.I)
        if media and a.get('_cover') and not image(a):
            prose=media.picture(a,image,'detail')+prose
        related=[v for v in d['articles'] if v['id']!=a['id'] and v.get('categoryId')==a.get('categoryId')][:3]
        body='<nav class="breadcrumb"><a href="/">'+esc(d['site']['name'])+'</a><span>/</span><a href="/category/'+esc(next((c['slug'] for c in d['categories'] if c['id']==a.get('categoryId')),''))+'">'+esc(category(a,d))+'</a></nav><header class="article-heading"><span class="eyebrow">'+esc(category(a,d))+'</span><h1>'+esc(a['title'])+'</h1><p>'+esc(a.get('summary',''))+'</p><time datetime="'+esc(a['updatedAt'])+'">'+esc(a['updatedAt'][:10])+'</time></header><div class="reading-layout"><article class="prose">'+prose+'</article><aside class="toc"><h2>'+esc(ui['onPage'])+'</h2>'+''.join(toc)+'</aside></div><section class="latest related"><div class="section-heading"><h2>'+esc(ui['more'])+'</h2></div><div class="story-grid">'+''.join(card(v,d) for v in related)+'</div></section>'
        return 200,'text/html; charset=utf-8',layout(p,d,a['title']+' · '+d['site']['name'],a.get('summary',''),body,canonical_path,noindex=a.get('_noindex',False),article=a)
    if route in ['/library','/search','/guides','/games'] or route.startswith(('/category/','/topics/')):
        items=d['articles'];title=ui['all'];noindex=False
        if route.startswith(('/category/','/topics/')):
            c=next((c for c in d['categories'] if c['slug']==route.rsplit('/',1)[-1]),None)
            if c is None:return legacy(p,d,path)
            items=[a for a in items if a.get('categoryId')==c['id']];title=c['name']
        if route=='/search':
            q=(args.get('q') or [''])[0][:100];title=ui['search']+' · '+q;items=[a for a in items if q.casefold() in (a['title']+' '+a.get('summary','')).casefold()];noindex=True
        try:page=max(1,min(1000,int((args.get('page') or ['1'])[0])))
        except ValueError:page=1
        pages=math.ceil(len(items)/18);shown=items[(page-1)*18:page*18]
        body='<header class="library-heading"><span class="eyebrow">'+esc(d['site']['name'])+'</span><h1>'+esc(title)+'</h1><p>'+esc(ui['intro'])+'</p></header><div class="story-grid library-grid">'+''.join(card(a,d) for a in shown)+'</div><nav class="pagination">'+''.join('<a '+('aria-current="page" ' if n==page else '')+'href="'+esc(parsed.path+'?'+urllib.parse.urlencode({**{k:v[0] for k,v in args.items()},'page':n}))+'">'+str(n)+'</a>' for n in range(max(1,page-3),min(pages,page+3)+1))+'</nav>'
        return 200,'text/html; charset=utf-8',layout(p,d,title+' · '+d['site']['name'],ui['intro'],body,route,noindex or page>1)
    return legacy(p,d,path)
def legacy(p,d,path):
    status,headers,raw=request(os.environ.get('LEGACY_BASE','http://pc:3000')+path,p['domain'])
    mime=headers.get('Content-Type',headers.get('content-type','application/octet-stream'))
    if status in [301,302,303,307,308]:return status,mime,raw,{'Location':headers.get('Location',headers.get('location','/'))}
    if p.get('preserveLegacy'):return status,mime,raw
    if 'text/html' in mime:
        text=raw.decode('utf8',errors='replace');main=re.search(r'<main\b[^>]*>([\s\S]*?)</main>',text,re.I)
        if main:
            title=re.search(r'<title>(.*?)</title>',text,re.I|re.S);body='<div class="legacy-content">'+main[1]+'</div>'
            return status,mime,layout(p,d,html.unescape(title[1]) if title else d['site']['name'],d['site'].get('description',''),body,urllib.parse.urlsplit(path).path,status!=200 or 'noindex' in text)
    return status,mime,raw
class Handler(BaseHTTPRequestHandler):
    def do_HEAD(self):self.do_GET()
    def do_GET(self):
        host=self.headers.get('Host','').split(':')[0].lower();p=PROFILES.get(os.environ.get('SITE_DOMAIN',host))
        if not p or (os.environ.get('SITE_DOMAIN') and host not in [p['domain'],'localhost','127.0.0.1']):self.send_error(421);return
        try:
            if self.path.split('?')[0]=='/_editorial20261216/site.css':status,mime,body=200,'text/css; charset=utf-8',(ROOT/'site.css').read_bytes()
            elif media and self.path.startswith(media.PREFIX):
                status,mime,body=media.asset(self.path.split('?')[0])
            elif self.path=='/healthz':status,mime,body=200,'text/plain',b'ok'
            else:
                result=render(p,self.path);status,mime,body=result[:3]
        except Exception as e:
            print(type(e).__name__+': '+str(e)[:160],flush=True);self.send_error(503);return
        headers={'Content-Type':mime,'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=0, s-maxage=45' if 'html' in mime else 'public, max-age=300'}
        if 'result' in locals() and len(result)>3:headers.update(result[3])
        if 'gzip' in self.headers.get('Accept-Encoding','') and len(body)>1600 and not mime.startswith('image/'):body=gzip.compress(body);headers['Content-Encoding']='gzip';headers['Vary']='Accept-Encoding'
        self.send_response(status)
        for k,v in headers.items():self.send_header(k,v)
        self.send_header('Content-Length',str(len(body)));self.end_headers()
        if self.command!='HEAD':self.wfile.write(body)
    def log_message(self,*args):pass
class Server(ThreadingHTTPServer):daemon_threads=True;request_queue_size=48
if __name__=='__main__':Server(('0.0.0.0',int(os.environ.get('PORT','8080'))),Handler).serve_forever()
