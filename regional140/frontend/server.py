"""Small, domain-pinned frontends backed by the existing unified publishing API."""
from __future__ import annotations
import gzip,hashlib,html,json,math,mimetypes,os,re,ssl,threading,time,unicodedata,urllib.error,urllib.parse,urllib.request
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer

ROOT=Path(__file__).resolve().parent
esc=lambda value:html.escape(str(value),quote=True)
json_safe=lambda value:json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
def normalized(text):return ''.join(c for c in unicodedata.normalize('NFKD',text).casefold() if not unicodedata.combining(c))
def plain(text):return html.unescape(re.sub('<[^>]+>',' ',text)).strip()
def snippet(article,limit=210):
    paragraphs=[plain(p) for p in re.findall(r'<p\b[^>]*>([\s\S]*?)</p>',article.get('body',''),re.I)]
    value=re.sub(r'\s+',' ',next((p for p in paragraphs if len(p)>65),article.get('summary',''))).strip()
    return value if len(value)<=limit else value[:limit].rsplit(' ',1)[0]+'…'

class ContentReader:
    def __init__(self,profile):self.profile=profile;self.lock=threading.Lock();self.value=None;self.until=0
    def read(self):
        with self.lock:
            if self.value is not None and time.monotonic()<self.until:return self.value
            base=os.environ.get('API_BASE','http://api:8000').rstrip('/')
            context=ssl.create_default_context()
            if base.startswith('https:') and os.environ.get('API_CA'):
                context.load_verify_locations(os.environ['API_CA'])
                context.verify_flags|=ssl.VERIFY_X509_PARTIAL_CHAIN
            url=base+'/v1/public/site?'+urllib.parse.urlencode({'domain':self.profile['domain']})
            client=urllib.request.build_opener(urllib.request.ProxyHandler({}),urllib.request.HTTPSHandler(context=context))
            request=urllib.request.Request(url,headers={'Accept':'application/json','DNT':'1','User-Agent':'RegionalSiteFrontend/1.0'})
            with client.open(request,timeout=10) as response:
                raw=response.read(5_000_001)
                if len(raw)>5_000_000:raise ValueError('Content response exceeds bound')
                data=json.loads(raw)
            if data.get('site',{}).get('id')!=self.profile['id'] or data['site'].get('domain')!=self.profile['domain']:raise ValueError('Pinned response mismatch')
            if not isinstance(data.get('articles'),list) or not isinstance(data.get('categories'),list):raise ValueError('Invalid public content')
            if not any(a['id']==self.profile['marker'] for a in data['articles']):raise ValueError('Publication incomplete')
            self.value=data;self.until=time.monotonic()+60
            return data

class Site:
    def __init__(self,profile,reader=None,media=None):
        self.p=profile;self.ui=profile['ui'];self.reader=reader or ContentReader(profile);self.media=Path(media or os.environ.get('MEDIA_ROOT','/app/media'))
    def href(self,path):return path
    def entries(self,data):
        known={e['id']:e for e in self.p['entries']};items=[]
        for article in data['articles']:
            entry={**known.get(article['id'],{}),**article}
            entry.setdefault('path','/articles/'+urllib.parse.quote(article.get('slug',''),safe=''))
            entry.setdefault('kind','guide');entry.setdefault('image','')
            if entry['id']==self.p['marker']:entry['path']='/';entry['kind']='home'
            items.append(entry)
        return items
    def picture(self,entry,lazy=True):
        src=entry.get('image','')
        if not src.startswith('/regional140/source/'+self.p['key']+'/'):return ''
        return f'<img src="{esc(src)}" alt="{esc(entry.get("gameName") or entry["title"])}" width="720" height="440" loading="{"lazy" if lazy else "eager"}" decoding="async">'
    def category(self,entry,data):return next((c['name'] for c in data['categories'] if c['id']==entry.get('categoryId')),self.ui['guide'])
    def link(self,entry,label=None):return f'<a href="{esc(entry["path"])}">{esc(label or entry["title"])}</a>'
    def card(self,entry,data,image=True):
        photo=self.picture(entry) if image and not self.p.get('edition') else ''
        return '<article class="story">'+(f'<a class="story-image" href="{esc(entry["path"])}">{photo}</a>' if photo else '')+f'<div class="story-copy"><p class="topic">{esc(self.category(entry,data))}</p><h3>{self.link(entry)}</h3><p>{esc(snippet(entry))}</p><a class="read" href="{esc(entry["path"])}">{esc(self.ui["read"])} <span aria-hidden="true">↗</span></a></div></article>'
    def advertisements(self,data,placement):
        output=[]
        for ad in sorted((a for a in data.get('ads',[]) if a.get('placement')==placement),key=lambda a:a.get('sortOrder',0)):
            if ad.get('kind')=='code':output.append(ad.get('code',''))
            elif ad.get('imageUrl'):
                url=ad.get('linkUrl','');image=f'<img src="{esc(ad["imageUrl"])}" alt="{esc(ad.get("name",""))}" loading="lazy">'
                output.append(f'<a href="{esc(url)}" rel="sponsored noopener">{image}</a>' if url else image)
        return '<aside class="ad-slot">'+''.join(output)+'</aside>' if output else ''
    def emblem(self):
        d=self.p.get('edition')
        if not d:return ''
        n=d['mark'];r=5+n%6;k=3+n%4
        glyph=int(hashlib.sha256(self.p['key'].encode()).hexdigest()[:4],16)
        shapes=''.join(f'<rect x="18" y="1" width="{k}" height="{r}" rx="{d["shape"]}" transform="rotate({a*360/(n%8+5)} 20 20)"/>' for a in range(n%8+5))
        if n%4==1:shapes=''.join(f'<path d="M{c*12+2} {32-h}v{h}h9V{32-h}Z"/>' for c,h in enumerate([13+glyph%12,29,12+n%10]))
        if n%4==2:shapes=''.join(f'<circle cx="{a*12+8}" cy="{b*12+8}" r="{3+(glyph>>(a*3+b))%3}"/>' for a in range(3) for b in range(3))
        if n%4==3:shapes=''.join(f'<path d="M20 1L{9+n%7} 13L20 20L28 13Z" transform="rotate({a*90} 20 20)"/>' for a in range(4))
        if n%4==0:shapes+=f'<circle cx="20" cy="20" r="{12-r/2}"/>'
        return f'<svg width="38" height="38" aria-hidden="true" viewBox="0 0 40 40" fill="currentColor">{shapes}</svg>'

    def plate(self,d):
        # Inline linework illustrates each editorial subject. No image generation service.
        n=d['mark'];theme=d['motif'];x=n%7
        def line(path,width=3,color='currentColor'):
            return f'<path d="{path}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>'
        def dot(a,b,r=5,c='currentColor'):
            return f'<circle cx="{a}" cy="{b}" r="{r}" fill="{c}"/>'
        def rect(a,b,w,h,r=6):
            return f'<rect x="{a}" y="{b}" width="{w}" height="{h}" rx="{r}" fill="none" stroke="currentColor" stroke-width="3"/>'
        spot='var(--spot)';drawing=''
        if theme=='path':
            drawing=''.join(dot(240+(2*j-i)*24,54+i*34,4) for i in range(7) for j in range(i+1))
            px=240;path='M240 20'
            for j in range(7):
                px+=24 if (n*31>>j)&1 else -24
                path+=f' L{px} {54+j*34}'
            drawing+=line(path,5,spot)+dot(px,287,10,spot)+''.join(line(f'M{48+j*48} 270v32') for j in range(9))
        elif theme=='chart':
            for j in range(6):drawing+=line(f'M55 {62+j*40}H424',.6)
            drawing+=line('M55 32V274H430',3)+line(f'M56 256 Q{272+x*8} 250 390 52',6,spot)+dot(390,52,11,spot)
        elif theme=='phone':
            drawing=rect(146,20,188,280,25)+rect(160,56,160,200)+line('M223 37h34M225 278h30',5)
            drawing+=dot(196,97,20,spot)+line('M230 92h60M230 104h40M180 145h120M180 164h90M180 183h107',5)+line('M180 227h62',13,spot)
            drawing+=''.join(line(f'M{126-j*15} {97-j*13}v{125+j*26} M{354+j*15} {97-j*13}v{125+j*26}',2) for j in range(3+x%3))
        elif theme=='water':
            for j in range(5):
                drawing+=line(f'M45 {200+j*17}'+('q24 -17 48 0t48 0'*4),2)
            drawing+=line('M112 133Q202 25 328 133Q202 232 112 133L54 88V178Z',5)+dot(281,128,7,spot)+line('M233 88Q190 132 233 175',4)
            drawing+=''.join(dot(358+j*21,99-(j%2)*37,4+(j+x)%8,spot) for j in range(3))
        elif theme=='book':
            drawing=line('M240 80Q155 34 46 63V248Q152 218 240 270Q328 218 434 248V63Q325 34 240 80V270',5)
            for j in range(6):drawing+=line(f'M78 {102+j*20}q70 -12 129 15 M274 {117+j*20}q59 -27 129 -15',2)
            drawing+=line(f'M{320+x*8} 58v79',16,spot)
        else:
            for i in range(3):
                for j in range(4):
                    a,b=117+j*82,78+i*82;shape=(j+i*(1+n%4)+n)%5
                    drawing+=rect(a-37,b-37,74,74,4+3*d['shape'])
                    if shape==0:drawing+=dot(a,b,22,spot)
                    elif shape==1:drawing+=line(f'M{a-22} {b}l22 -22 22 22 -22 22Z',4)
                    elif shape==2:drawing+=line(f'M{a-18} {b+19}l18 -38 18 38Z',4,spot)
                    elif shape==3:drawing+=line(f'M{a-18} {b-18}l36 36m-36 0l36 -36',6)
                    else:drawing+=dot(a,b,19)+dot(a,b,11,'var(--paper)')
        if theme in ('studio','symbols'):
            drawing=f'<g transform="rotate({(n%7-3)*2} 240 160)">{drawing}</g>'
        backdrop=''.join(dot(24+((j*167+31*n)%432),18+(43*j+29*n)%280,2+(n+j)%3,spot) for j in range(18))
        drawing=f'<g opacity=".24">{backdrop}</g>'+drawing
        return f'<svg class="plate" aria-hidden="true" viewBox="0 0 480 320">{drawing}</svg>'

    def edition_home(self,items,data):
        ui=self.ui;d=self.p['edition'];order={v:i for i,v in enumerate(d['order'])}
        stories=sorted((a for a in items if a['kind']!='home'),key=lambda a:order.get(a['id'],-1))
        if not stories:return '<h1>'+esc(ui['intro'])+'</h1><p>'+esc(ui['empty'])+'</p>'
        lead=stories[0];rest=stories[1:];art=self.plate(d)
        media=f'<a class="cover-art" href="{esc(lead["path"])}" aria-label="{esc(lead["title"])}">{art}</a>'
        copy=f'<div class="cover-copy"><p class="kicker">{esc(ui["audience"])}</p><h1>{esc(ui["intro"])}</h1><p class="deck">{esc(ui["summary"])}</p><a class="button" href="{esc(lead["path"])}">{esc(ui["read"])} <span aria-hidden="true">→</span></a></div>'
        def label(a):return (a.get('label') if a.get('title')==a.get('seedTitle') else '') or a['title']
        def title(a,limit=92):
            s=label(a)
            return s if len(s)<=limit else s[:limit].rsplit(' ',1)[0]+'…'
        def rail(rows):
            return '<div class="rail">'+''.join(f'<a href="{esc(a["path"])}"><span>{j+1:02}</span>{esc(title(a,72))}</a>' for j,a in enumerate(rows))+'</div>'
        def strip(rows,photos=False):
            used={lead.get('image')} if d['illustrated'] else set()
            cells=[]
            for j,a in enumerate(rows):
                photo=self.plate({**d,'motif':['phone','book','chart','path','water','symbols'][(j+d['mark'])%6],'mark':d['mark']+j+1}) if photos and d['stream']==2 else ''
                used.add(a.get('image'))
                caption=snippet(a,158)
                if ui['reference'].casefold() in caption.casefold() or len(caption)<30:caption=''
                cells.append(f'<article><a href="{esc(a["path"])}">'+(f'<div class="mini">{photo}</div>' if photo else '')+f'<div><small>{esc(self.category(a,data))}</small><h3>{esc(title(a))}</h3>'+(f'<p>{esc(caption)}</p>' if caption and (d['stream']!=3 or j==0) else '')+'</div></a></article>')
            return '<div class="stream">'+''.join(cells)+'</div>'
        hero=d['hero'];aside=''
        if hero in (1,2,6) and len(rest)>=5:
            aside=rail(rest[:3]);rest=rest[3:]
        if hero==2 and aside:media=''
        if hero==5:media='<div class="cover-art">'+art+'</div>'
        top=f'<section class="cover">{copy}{media}{aside}</section>'
        groups=[c for c in data['categories'] if any(a.get('categoryId')==c['id'] for a in stories)]
        topics='<nav class="topic-nav" aria-label="'+esc(ui['topics'])+'">'+''.join(f'<a href="/topics/{esc(c["slug"])}">{esc(c["name"])} <small>{sum(a.get("categoryId")==c["id"] for a in stories)}</small></a>' for c in groups)+'</nav>'
        # End each section on a full row, with remaining items in a compact index.
        count=[3,2,4,3,4][d['stream']]
        if len(rest)<count:count=len(rest)
        feature='<section class="feature"><header class="section-head"><h2>'+esc(ui['featured'])+'</h2><a href="/directory">'+esc(ui['all'])+' ↗</a></header>'+strip(rest[:count],d['stream'] in [1,2,4])+'</section>' if rest else ''
        index='<section class="index"><h2>'+esc(ui['library'])+'</h2>'+rail(rest[count:])+'</section>' if rest[count:] else ''
        note='<section class="editor-note"><h2>'+esc(ui["questions"])+'</h2>'+''.join(f'<details><summary>{esc(ui[q])}</summary><p>{esc(ui[a])}</p></details>' for q,a in [('faqAccount','faqAccountAnswer'),('faqAvailability','faqAvailabilityAnswer')])+'</section>'
        home=next((a for a in items if a['kind']=='home'),{})
        if home.get('body'):note+='<details class="cms"><summary>'+esc(ui['about'])+'</summary><div class="prose">'+home['body']+'</div></details>'
        row=[topics+feature+index+note,feature+topics+note+index,topics+index+feature+note][d['note']]
        return top+self.advertisements(data,'home_top')+row+self.advertisements(data,'home_bottom')

    def home(self,items,data):
        if self.p.get('edition'):return self.edition_home(items,data)
        ui=self.ui;articles=[a for a in items if a['kind']!='home'];featured=[a for a in articles if a['kind']=='game'] or articles
        hero=next((a for a in featured if a.get('image')),featured[0] if featured else None)
        title=ui['intro'];primary=hero['path'] if hero else '/guides';photo=self.picture(hero,False) if hero else ''
        art=f'<figure class="hero-art"><a href="{esc(primary)}">{photo}</a><figcaption>{self.link(hero)}</figcaption></figure>' if photo else '<div class="hero-index">'+''.join(f'<p>{self.link(a)}</p>' for a in articles[:4])+'</div>'
        out=f'<section class="hero"><div class="hero-copy"><p class="eyebrow">{esc(ui["audience"])}</p><h1>{esc(title)}</h1><p>{esc(ui["summary"])}</p><div class="hero-actions"><a class="button" href="{esc(primary)}">{esc(ui["read"])}</a><a href="/directory">{esc(ui["all"])}</a></div></div>{art}</section>'
        groups=[c for c in data['categories'] if any(a.get('categoryId')==c['id'] for a in articles)]
        out+='<nav class="topic-nav" aria-label="'+esc(ui['topics'])+'">'+''.join(f'<a href="/topics/{esc(c["slug"])}">{esc(c["name"])} <small>{sum(a.get("categoryId")==c["id"] for a in articles)}</small></a>' for c in groups)+'</nav>'
        out+=self.advertisements(data,'home_top')
        picks=[a for a in featured if not hero or a['id']!=hero['id']][:4]
        if picks:out+='<section class="section"><header class="section-head"><h2>'+esc(ui['featured'])+'</h2><a href="/games">'+esc(ui['games'])+' ↗</a></header><div class="picks">'+''.join(self.card(a,data,i<2) for i,a in enumerate(picks))+'</div></section>'
        guides=[a for a in articles if a['kind']!='game'][:6]
        if guides:out+='<section class="section"><header class="section-head"><h2>'+esc(ui['guides'])+'</h2><a href="/guides">'+esc(ui['all'])+' ↗</a></header><div class="reading-list">'+''.join(self.card(a,data,False) for a in guides)+'</div></section>'
        out+='<section class="section topics"><header class="section-head"><h2>'+esc(ui['topics'])+'</h2></header><div class="topic-columns">'
        for c in groups:
            matches=[a for a in articles if a.get('categoryId')==c['id']][:4]
            out+=f'<section><h3><a href="/topics/{esc(c["slug"])}">{esc(c["name"])}</a></h3><ul>'+''.join('<li>'+self.link(a)+'</li>' for a in matches)+'</ul></section>'
        out+='</div></section><section class="section library"><div><h2>'+esc(ui['library'])+'</h2><p>'+esc(ui['scope'])+'</p></div><div>'+''.join('<p>'+self.link(a)+'</p>' for a in articles[:6])+'</div></section>'
        out+='<section class="section questions"><h2>'+esc(ui['questions'])+'</h2><div>'+''.join(f'<details><summary>{esc(ui[q])}</summary><p>{esc(ui[a])}</p></details>' for q,a in [('faqAccount','faqAccountAnswer'),('faqAvailability','faqAvailabilityAnswer')])+'</div></section>'
        home=next((a for a in items if a['kind']=='home'),None)
        if home and home.get('body'):out+='<details class="section"><summary>'+esc(ui['about'])+'</summary><div class="prose">'+home['body']+'</div></details>'
        return out+self.advertisements(data,'home_bottom')
    def layout(self,title,description,body,data,path,kind='page',query='',status=200):
        p=self.p;ui=self.ui;site=data['site'];name=site['name'];canonical='https://'+p['domain']+path
        noindex=(bool(p.get('edition')) and path!='/' and kind!='article') or os.environ.get('PUBLIC_INDEXING','0')!='1' or kind=='shared' or path=='/search' or status!=200 or kind in ['account','bonus','payment','policy']
        schema={'@context':'https://schema.org','@type':'WebSite' if path=='/' else 'Article' if kind=='article' else 'WebPage','name':title,'url':canonical,'inLanguage':p['language'],'publisher':{'@type':'Organization','name':name,'url':'https://'+p['domain']+'/','areaServed':{'@type':'Country','name':p['countryName']}}}
        tracker='';umami=site.get('umami')
        if umami and umami.get('domain')==p['domain']:tracker=f'<script defer src="{esc(umami["scriptUrl"])}" data-website-id="{esc(umami["websiteId"])}" data-domains="{esc(p["domain"])}" data-do-not-track="true"></script>'
        palette=p['theme'];style=';'.join(f'--{k}:{v}' for k,v in palette.items())
        nav=''.join(f'<a href="{url}"'+(' aria-current="page"' if path==url else '')+'>'+esc(ui[key])+'</a>' for key,url in [('home','/'),('games','/games'),('guides','/guides'),('about','/about')])
        footer=''.join(f'<a href="{url}">{esc(ui[key])}</a>' for key,url in [('about','/about'),('privacy','/privacy'),('safer','/safer-play'),('directory','/directory')])
        d=p.get('edition',{})
        editions=' '.join(f'{k}-{d[k]}' for k in ['hero','mast','face','stream','note','shape'] if k in d)
        if d and not any(a.get('kind') in ('game','collection') for a in p['entries']):
            nav=nav.replace('href="/games"','href="/directory"').replace('>'+esc(ui['games'])+'</a>','>'+esc(ui['directory'])+'</a>')
        output=f'''<!doctype html><html lang="{esc(p['language'])}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(title)}</title><meta name="description" content="{esc(description[:155])}"><meta name="robots" content="{'noindex, follow' if noindex else 'index, follow'}"><link rel="canonical" href="{esc(canonical)}"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description[:200])}"><meta property="og:url" content="{esc(canonical)}"><meta property="og:locale" content="{esc(p['language'].replace('-','_'))}"><meta name="geo.region" content="{esc(p['country'])}"><meta name="theme-color" content="{esc(palette['paper'])}"><link rel="stylesheet" href="/regional140/site.css?v=20261214-2"><script type="application/ld+json">{json_safe(schema)}</script>{tracker}</head><body class="family-{int(p['layout'])} {editions}" style="{esc(style)}"><a class="skip" href="#main">{esc(ui['all'])}</a><div class="market"><span>{esc(p['countryLocal'])}</span><span>{esc(p['languageName'])} · {esc(p['timezone'])}</span></div><header class="site-header"><a class="brand" href="/">{self.emblem()}{esc(name)}</a><nav aria-label="{esc(ui['directory'])}">{nav}</nav><form class="search" action="/search" method="get"><input type="search" name="q" aria-label="{esc(ui['searchHint'])}" placeholder="{esc(ui['searchHint'])}" value="{esc(query)}" maxlength="200"><button>{esc(ui['search'])}</button></form></header><main id="main" class="main">{body}</main><aside class="care"><strong>{esc(ui['safer'])}</strong><p>{esc(ui['care'])}</p></aside><footer class="footer"><div><a class="footer-brand" href="/">{esc(name)}</a><p>{esc(ui['scope'])}</p><small>{esc(p['countryLocal'])} · {esc(p['languageName'])} · {esc(p['timezone'])}</small></div><nav aria-label="{esc(ui['about'])}">{footer}</nav></footer>{site.get('analyticsCode','') if path=='/' else ''}</body></html>'''
        return status,{'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex, follow' if noindex else 'index, follow'},output.encode()
    def response(self,method,host,target):
        p=self.p;parsed=urllib.parse.urlsplit(target);path=urllib.parse.unquote(parsed.path);host=host.lower().split(':')[0]
        if path=='/healthz' and method in ['GET','HEAD']:return 200,{'Content-Type':'application/json'},json_safe({'status':'ok','domain':p['domain']}).encode()
        if host not in [p['domain'],'www.'+p['domain']]:return 421,{'Content-Type':'text/plain'},b'Domain mismatch'
        if method not in ['GET','HEAD']:return 405,{'Allow':'GET, HEAD'},b''
        if host.startswith('www.'):return 301,{'Location':'https://'+p['domain']+parsed.path+('?' + parsed.query if parsed.query else '')},b''
        if path=='/regional140/site.css':return 200,{'Content-Type':'text/css; charset=utf-8'},(ROOT/'site.css').read_bytes()
        media_prefix='/regional140/source/'+p['key']+'/'
        if path.startswith('/regional140/source/'):
            if not path.startswith(media_prefix):return 404,{},b''
            filename=path[len(media_prefix):]
            if not re.fullmatch(r'[a-f0-9]{20}\.(?:png|jpe?g|webp|gif|avif)',filename):return 404,{},b''
            file=self.media/filename
            if not file.is_file():return 404,{},b''
            return 200,{'Content-Type':mimetypes.guess_type(filename)[0] or 'application/octet-stream','Cache-Control':'public, max-age=86400'},file.read_bytes()
        if path.startswith(('/api/','/v1/','/regional140/')):return 404,{},b''
        if path=='/robots.txt':return 200,{'Content-Type':'text/plain; charset=utf-8'},(('User-agent: *\nAllow: /\nSitemap: https://'+p['domain']+'/sitemap.xml\n') if os.environ.get('PUBLIC_INDEXING','0')=='1' else 'User-agent: *\nDisallow: /\n').encode()
        try:data=self.reader.read()
        except Exception:return 503,{'Retry-After':'60','Content-Type':'text/plain; charset=utf-8','X-Robots-Tag':'noindex'},self.ui['unavailable'].encode()
        items=self.entries(data);articles=[a for a in items if a['kind']!='home'];ui=self.ui;name=data['site']['name']
        aliases={e.get('sourcePath'):e['path'] for e in p['entries'] if e.get('sourcePath') and e.get('path')}
        aliases.update({'/index.html':'/'})
        if path in aliases and aliases[path]!=path:return 301,{'Location':aliases[path]},b''
        if path=='/sitemap.xml':
            paths=(['/'] if p.get('edition') else ['/','/about','/privacy','/safer-play','/games','/guides'])+[a['path'] for a in articles if not a.get('sharedText') and a['kind'] not in ['account','bonus','payment','policy']]
            return 200,{'Content-Type':'application/xml; charset=utf-8'},('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+esc('https://'+p['domain']+path)+'</loc></url>' for path in dict.fromkeys(paths))+'</urlset>').encode()
        if path=='/':return self.layout(name+' · '+ui['intro'],ui['summary'] if p.get('edition') else data['site'].get('description',ui['summary']),self.home(items,data),data,path)
        info={'/about':('about','aboutBody'),'/privacy':('privacy','privacyBody'),'/safer-play':('safer','care')}
        if path in info:
            title,copy=info[path];body='<article class="info"><h1>'+esc(ui[title])+'</h1><p>'+esc(ui[copy])+'</p><p>'+esc(ui['scope'])+'</p><a class="button" href="/">'+esc(ui['home'])+'</a></article>'
            return self.layout(ui[title]+' · '+name,ui[copy],body,data,path)
        article=next((a for a in articles if a['path']==path),None)
        if article:
            related=[a for a in articles if a['id']!=article['id'] and a.get('categoryId')==article.get('categoryId')][:4]
            for_game=article['kind'] in ['game','collection']
            destination='/games' if for_game else '/guides'
            section_name=ui['games'] if for_game else ui['guides']
            abstract=article.get('summary','').rstrip('…').strip()
            intro=plain(article.get('body','')).lstrip()
            lead_html='<p>'+esc(article.get('summary',''))+'</p>' if abstract and not intro.startswith(abstract) else ''
            body=f'<nav class="breadcrumb"><a href="/">{esc(ui["home"])}</a><span>/</span><a href="{destination}">{esc(section_name)}</a></nav><div class="article-layout"><article><header class="article-head"><p class="topic">{esc(self.category(article,data))}</p><h1>{esc(article["title"])}</h1>{lead_html}</header>'+self.advertisements(data,'article_top')+'<div class="prose">'+article['body']+'</div>'+self.advertisements(data,'article_bottom')
            source=article.get('sourceUrl','')
            if source.startswith(('http://','https://')):body+=f'<aside class="reference"><strong>{esc(ui["reference"])}</strong><p>{esc(ui["sourceNote"])}</p><a href="{esc(source)}" target="_blank" rel="nofollow noopener noreferrer">{esc(urllib.parse.urlsplit(source).hostname)}</a></aside>'
            body+='</article><aside class="sidebar"><h2>'+esc(ui['topics'])+'</h2>'+''.join(f'<a href="/topics/{esc(c["slug"])}">{esc(c["name"])}</a>' for c in data['categories'])+'<p>'+esc(ui['care'])+'</p></aside></div>'
            if related:body+='<section class="section"><h2>'+esc(ui['related'])+'</h2><div class="related">'+''.join(self.card(a,data) for a in related)+'</div></section>'
            return self.layout(article['title']+' · '+name,article.get('summary',''),body,data,path,'shared' if article.get('sharedText') else 'article' if article['kind'] not in ['account','bonus','payment','policy'] else article['kind'])
        queries=urllib.parse.parse_qs(parsed.query,max_num_fields=20);query=(queries.get('q') or [''])[0][:200];heading=ui['all'];matches=articles
        if path=='/games':heading=ui['games'];matches=[a for a in articles if a['kind'] in ['game','collection']]
        elif path=='/guides':heading=ui['guides'];matches=[a for a in articles if a['kind']!='game']
        elif path=='/search':heading=ui['results'];matches=[a for a in articles if normalized(query) in normalized(a['title']+' '+a.get('summary','')+' '+plain(a['body']))]
        elif path.startswith('/topics/'):
            category=next((c for c in data['categories'] if path=='/topics/'+c['slug']),None)
            if category:heading=category['name'];matches=[a for a in articles if a.get('categoryId')==category['id']]
            else:return self.not_found(data,path)
        elif path!='/directory':return self.not_found(data,path)
        try:page=int((queries.get('page') or ['1'])[0])
        except ValueError:return self.not_found(data,path)
        pages=max(1,math.ceil(len(matches)/18))
        if page<1 or page>pages:return self.not_found(data,path)
        body='<header class="list-head"><h1>'+esc(heading)+'</h1><p>'+esc(query)+' <span>'+str(len(matches))+' '+esc(ui['count'])+'</span></p></header><div class="list-stories">'+(''.join(self.card(a,data,False) for a in matches[(page-1)*18:page*18]) if matches else '<p class="empty">'+esc(ui['empty'])+'</p>')+'</div>'
        if pages>1:
            body+='<nav class="pagination">'
            for n,label in [(page-1,'previous'),(page+1,'next')]:
                if 1<=n<=pages:body+='<a href="'+esc(path+'?'+urllib.parse.urlencode({'page':n,**({'q':query} if query else {})}))+'">'+esc(ui[label])+'</a>'
            body+='</nav>'
        return self.layout(heading+' · '+name,ui['summary'],body,data,path,query=query)
    def not_found(self,data,path):return self.layout(self.ui['missing'],self.ui['missing'],'<section class="info"><h1>'+esc(self.ui['missing'])+'</h1><a class="button" href="/">'+esc(self.ui['home'])+'</a></section>',data,path,status=404)

class BoundedServer(ThreadingHTTPServer):
    daemon_threads=True
    def __init__(self,*args,**kwargs):self.slots=threading.BoundedSemaphore(16);super().__init__(*args,**kwargs)
    def process_request(self,request,address):
        self.slots.acquire()
        try:super().process_request(request,address)
        except Exception:self.slots.release();raise
    def process_request_thread(self,request,address):
        try:super().process_request_thread(request,address)
        finally:self.slots.release()

def handler(site):
    class Handler(BaseHTTPRequestHandler):
        server_version='SiteFrontend';sys_version=''
        def handle_request(self):
            try:status,headers,body=site.response(self.command,self.headers.get('Host',''),self.path)
            except (ValueError,UnicodeError):status,headers,body=400,{},b'Bad request'
            except Exception:status,headers,body=503,{'Retry-After':'60'},b'Temporarily unavailable'
            if 'gzip' in self.headers.get('Accept-Encoding','') and len(body)>1500:body=gzip.compress(body,compresslevel=5);headers['Content-Encoding']='gzip';headers['Vary']='Accept-Encoding'
            self.send_response(status)
            for k,v in {'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',**headers,'Content-Length':str(len(body))}.items():self.send_header(k,v)
            self.end_headers()
            if self.command!='HEAD':
                try:self.wfile.write(body)
                except (BrokenPipeError,ConnectionResetError):pass
        do_GET=do_HEAD=do_POST=do_PUT=do_DELETE=do_PATCH=do_OPTIONS=handle_request
        def log_message(self,fmt,*args):pass
    return Handler

if __name__=='__main__':
    domain=os.environ.get('SITE_DOMAIN','')
    if not re.fullmatch(r'[a-z0-9-]+\.com',domain):raise SystemExit('A configured SITE_DOMAIN is required')
    profile=json.loads((ROOT/'profiles'/(domain+'.json')).read_text(encoding='utf-8'))
    if profile['domain']!=domain:raise SystemExit('Profile domain mismatch')
    BoundedServer((os.environ.get('HOST','0.0.0.0'),int(os.environ.get('PORT','3000'))),handler(Site(profile))).serve_forever()
