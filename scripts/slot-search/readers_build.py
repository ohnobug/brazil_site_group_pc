"""Bind existing article paths to a reviewed homepage, without redirecting any traffic."""
import base64, hashlib, html
from paths20 import choose,portals,focus,topics
from readers_input import *
from readers_leads import games
from readers_align import adjust

version='local-readers-20261220'
conf='08-'+version+'.conf'
keys=('br','asia')
fields=('head','body','footer','extra','label','top')
sha=lambda b:hashlib.sha256(b).hexdigest()
esc=html.escape
links=load('linkdata.json')
here=Path(__file__).parent
js=(here/'readers_ui.js').read_text(encoding='utf8').replace('\r\n','\n')
words={
 'ID':['Baca panduan','Ke isi utama','Tautan','Kategori','Kaki halaman','Privasi','Peta situs','Kembali ke atas'],
 'PH':['Read the guide','Skip to content','Useful links','Categories','Footer','Privacy','Site map','Back to top'],
 'BR':['Ler o guia','Ir para o conteúdo','Links úteis','Categorias','Rodapé','Privacidade','Mapa do site','Voltar ao topo'],
 'BD':['নির্দেশিকা পড়ুন','মূল লেখায় যান','প্রয়োজনীয় লিংক','বিভাগ','পাদলেখ','গোপনীয়তা','সাইটম্যাপ','ওপরে ফিরুন']}
ph={'Edisyong Pilipinas':'Philippine edition','Pilipinas':'Philippines','Filipino':'English','Maghanap sa site':'Search','Maghanap ng gabay at artikulo':'Search guides and articles','Mga publikasyon':'All guides','Tungkol sa amin':'About us','MGA PUBLIKASYON':'GUIDES','Nilalamang editoryal para sa mga mambabasa sa Philippines.':'Independent reading guides for the Philippines.','>Lahat<':'>All<','Você está aqui':'Breadcrumb','Início':'Home','<a href="/noticias">Notícias</a>':'Guides'}
def localize(s,r,link):
    s=re.sub(r'<a href="/carros\?eletrico=1">.*?</a>',lambda _:'<a href="'+link+'">'+words[r][0]+'</a>' if link else '',s)
    for original,word in zip(words['BR'][1:],words[r][1:]):s=s.replace(original,word)
    if r=='PH':
        for old,new in ph.items():s=s.replace(old,new)
    return s

def head(s,lang,title,desc,brand,lead=None):
    s=s[:s.index('</head>')+7]
    if lang=='en-PH':s=s.replace('fil-PH','en-PH').replace('fil_PH','en_PH')
    if lead:
        s,n=re.subn(r'<title>.*?</title>',lambda _: '<title>'+esc(title)+'</title>',s,flags=re.S)
        assert n==1
        s=re.sub(r'(<meta (?:name|property)="(?:og:|twitter:)?(title|description)" content=")[^"]*"',lambda m:m[1]+esc(title if m[2]=='title' else desc)+'"',s)
        def ld(m):
            o=json.loads(m[2])
            for node in o.get('@graph',[o]):
                kind=node.get('@type')
                if kind not in ('WebSite','WebPage','CollectionPage'):continue
                node.update(inLanguage=lang,name=brand if kind=='WebSite'else title,description=desc)
                if 'headline'in node:node['headline']=lead[0]
            return m[1]+json.dumps(o,ensure_ascii=False).replace('<',r'\u003c')+'</script>'
        s=re.sub(r'(<script type="application/ld\+json">)(.*?)</script>',ld,s,flags=re.S)
        marker='<meta name="reading-path" content="'+esc(lead[1])+'" data-heading="'+esc(lead[0])+'">'
        action='Basahin ang gabay' if lang=='fil-PH' else words[lang[-2:]][0]
        marker=marker[:-1]+' data-action="'+action+'">'
        s=s.replace('</head>',marker+'<script>'+js+'</script></head>')
    return s

def portal(p,a,b,path,inner):
    r=p['region']
    stop='<span class="eyebrow">' if inner else '</nav><section class="generic-articles">'
    i=a.index('<div class="brazil-edition"')
    src=a[i:a.index(stop,a.index('<main'))]
    assert src in b
    dst=localize(src,r,None if inner else path)
    if not inner:
        dst=re.sub(r'<h1>.*?</h1><p>.*?</p>',lambda _:'<h1>'+esc(p['h'])+'</h1><p>'+esc(p['desc'])+'</p><a href="'+path+'">'+words[r][0]+' →</a>',dst)
        if r!='BR':
            suffix='beranda' if r=='ID' else 'home'
            stale=next((s for s in re.findall('<article>.*?</article>',a,re.S) if 'href="/articles/'+suffix+'"'in s),None)
            if stale:p['extra']=[stale,'<!-- Directory remains available at its original URL. -->']
    else:p['extra']=['<a class="text-link" href="/noticias">← Todas as notícias</a>','<a class="text-link" href="/">← All guides</a>']
    p['body']=[src,dst]
    if r!='BR':
        f=re.search(r'<footer class="site-footer">.*?</footer>',a,re.S)[0]
        p['footer']=[f,localize(f,r,None)]
        p['top']=['aria-label="Voltar ao topo"','aria-label="'+words[r][-1]+'"']
    if r=='PH' and not inner:p['label']=['>Basahin ang artikulo ↗</a>','>Read article ↗</a>']
    assert 'Elétricos' not in dst

def build():
    out={}
    for u,a,b,x,h,k,r,c in work():
        if k not in keys or u not in links:continue
        name=u.split('.')[0]
        link=choose(u,x,h,c)
        assert link==links[u]['path'] and links[u]['code']==200 and links[u]['canonical']==['https://'+u[:-1]+link],u
        assert re.fullmatch('/[a-z0-9/-]+',link)and link in x.xpath('//main//a/@href'),u
        brand=next(t.strip() for t in x.xpath('(//header//a[@href="/"])[1]//text()') if len(t.strip())>=3)
        assert re.sub('[^a-z0-9]','',brand.lower())==name
        lang=x.get('lang')
        if name in portals and r=='PH':lang='en-PH'
        if name in portals:subject,desc=portals[name][1:]
        elif name in focus:subject,desc=focus[name][1:]
        elif name in topics:
            word,subject,desc=topics[name]
            assert word in txt(x.xpath('//*[@data-slot-reading]//a')[0])
        elif name in games:
            subject,desc=games[name]
            assert txt(h).lower() in subject.lower(),u
        elif name in adjust:subject,desc=adjust[name]
        elif c=='cover-copy':
            subject,desc=txt(h),txt(h.getnext())
            if subject in txt(x.xpath('//title')[0]) and desc==x.xpath('//meta[@name="description"]/@content')[0]:continue
        else:
            assert r=='ID'
            subject,desc=prev[u]['h'],prev[u]['desc']
        assert len(subject)<=90 and len(desc)<=235 and not re.search(r'R\$|https?://',subject+desc),u
        title=subject+' | '+brand
        p=dict(k=k,region=r,lang=lang,title=title,h=subject,desc=desc,path=link,group=c,old=txt(x.xpath('//title')[0]),oldh=txt(h),raw=sha(b.encode()))
        to=head(b,lang,title,desc,brand,(subject,link))
        p['head']=[a[:a.index('</head>')+7],to]
        assert re.findall('data-website-id="(.*?)"',to)==re.findall('data-website-id="(.*?)"',b[:b.index('</head>')+7])
        if name in portals:
            p['group']='portal'
            portal(p,a,b,link,False)
        elif c=='mk':
            src=re.search(r'<h1>.*?</h1><p>.*?</p>',b)[0]
            p['mk']=[src,'<h1>'+esc(subject)+'</h1><p>'+esc(desc)+'</p>']
        elif c!='cover-copy' or name in adjust:
            src=re.search(r'<h1>.*?</h1><p(?: class="deck")?>.*?</p>',a)[0]
            assert src in b
            to='<h1>'+esc(subject)+'</h1>'+re.search(r'<p[^>]*>',src)[0]+esc(desc)+'</p>'
            if c!='cover-copy':
                # Keep the original navigation choices and expose the featured article for non-JS readers.
                to+='<a href="'+link+'" class="reading-guide" style="display:inline-block;margin:0 1em .7em 0;text-decoration:underline">'+words[r][0]+' →</a>'
            p['body']=[src,to]
        out[u]=p
    for u,(a,b) in load('asia-inners.json').items():
        x=H.fromstring(b)
        assert plan[u.split('/')[0]]['r']=='PH'and x.get('lang')=='fil-PH' and 'https://'+u in b
        p=dict(k='asia',region='PH',lang='en-PH',title=txt(x.xpath('//title')[0]),h=txt(x.xpath('//h1')[0]),path=None,group='inner',raw=sha(b.encode()),head=[a[:a.index('</head>')+7],head(b,'en-PH',None,None,None)])
        portal(p,a,b,None,True)
        out[u]=p
        raw[u]=[a,b]
    for u,p in out.items():
        for f in fields:
            if f in p:assert raw[u][0].count(p[f][0])>=1 and (f=='label'or raw[u][0].count(p[f][0])==1),(u,f)
    return out
def maps(rows):
    def literal(v):
        assert not any(c in v for c in ('\r','\x00'))
        v=v.replace('\\','\\\\').replace("'","\\'").replace('\n','\\n').replace('$','$'+'{rd20_dollar}')
        assert len(v.encode())<3910
        return "'"+v+"'"
    out=['geo $rd20_dollar { default "$"; }']
    for field in fields:
        for i,side in enumerate('st'):
            name='$rd20_'+field[0]+side
            vals={u.replace('/',':/',1):p[field][i] for u,p in rows.items() if field in p}
            if not vals:
                out.append('map $host '+name+' { default "__rd20_unused_'+field+'__"; }')
                continue
            chunks={u:[v[j:j+850] for j in range(0,len(v),850)] for u,v in vals.items()}
            n=max(map(len,chunks.values()))
            for j in range(n):
                out.append('map "$host:$uri" '+name+str(j)+' {\n default "";')
                out.extend(" '"+u+"' "+literal(c[j])+";" for u,c in chunks.items() if j<len(c))
                out.append('}')
            parts=['$'+'{'+name[1:]+str(j)+'}' for j in range(n)]
            out.append('map "$host:$uri" '+name+' {\n default "__rd20_skip_'+field+'__";')
            out.extend(" '"+u+"' "+'"'+''.join(parts[:len(c)])+'";' for u,c in chunks.items())
            out.append('}')
    return ('\n'.join(out)+'\n').encode()

if __name__=='__main__':
    data=build()
    print(len(data),collections.Counter((v['k'],v['region'],v['group'])for v in data.values()))
    for k in keys:print(k,len(maps({u:p for u,p in data.items()if p['k']==k})))
    Path('changes.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
