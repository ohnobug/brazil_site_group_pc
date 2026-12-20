"""Keep the original image and source credit, and lead to the in-house Portuguese article."""
import re
from readers_input import H,raw,txt
from hashlib import sha256

def corrections(out):
    for name in ('embunreel','merantireel'):
        p=out[name+'.com/']
        # These interactive layouts mount separately from the standard article cards.
        extra="""<script>
(() => {
 const title=document.title;
 const desc=document.querySelector('meta[name="description"]');
 const content=desc.content;
 const guide=document.querySelector('meta[name="reading-path"]');
 document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
   const h=document.querySelector('main.er-home h1.er-title,main .ed-counter h1.ed-title');
   if (!h) return;
   document.title=title;
   desc.content=content;
   h.textContent=guide.dataset.heading;
   h.setAttribute('aria-label',guide.dataset.heading);
   h.title=guide.dataset.heading;
   const all=document.querySelector('main.er-home .er-heading .er-all');
   if (all && document.querySelector('main a.er-story[href="'+guide.content+'"]')) {
     const link=document.createElement('a');
     link.href=guide.content;
     link.textContent=h.textContent;
     link.style.cssText='color:inherit;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.14em';
     h.replaceChildren(link);
   }
 },0),{once:true});
})();
</script>"""
        p['head'][1]=p['head'][1].replace('</head>',extra+'</head>')
    u='brasilgiro.com/'
    a,b=raw[u]
    x=H.fromstring(b)
    src=re.search(r'<section class="video-section panel".*?</section>',a,re.S)[0]
    assert src in b
    links=H.fromstring(src).xpath('//article//h3/a/@href')
    assert links==['/articles/'+k for k in ['compactos-no-salao','marcas-tradicionais','xpeng-iron','byd-seal-08','yangwang-luxo']]
    dest=src[:src.index('<h2')]+'<h2 id="video-title">Carros e tecnologia</h2></div>'+src[src.index('<div class="video-grid">'):]
    for link in links:
        dest,n=re.subn(r'href="https://(?:hj\.pcauto\.com\.cn|pcauto\.pcvideo\.com\.cn)/[^"]+" target="_blank" rel="noopener noreferrer"', 'href="'+link+'"',dest,count=1)
        assert n==1
    dest=dest.replace('<span class="play-icon" aria-hidden="true">▷</span>','').replace('PCauto · em chinês ↗','Ler em português')
    assert 'https:'not in dest and dest.count('Ler em português')==5
    credit='<a href="https://www.pcauto.com.cn/" target="_blank" rel="noopener noreferrer">PCauto</a>'
    nav='<a class="nav-item " href="/videos"><span class="nav-icon">▷</span><span>Vídeos</span></a>'
    assert nav in a and credit in a
    out[u]=dict(k='asia',region='BR',lang='pt-BR',title=txt(x.xpath('//title')[0]),h=txt(x.xpath('//h1')[0]),group='auto',raw=sha256(b.encode()).hexdigest(),path=None,body=[src,dest],footer=[credit,'PCauto'],extra=[nav,'<a class="nav-item " href="#video-title"><span class="nav-icon">↘</span><span>Leituras</span></a>'])
    return out

def auto_config(stage):
    # Leave the existing promotional destination and all other domains unchanged.
    rules=[
        ('href="https://www.pcauto.com.cn/', 'data-credit="www.pcauto.com.cn/'),
        ('href="https://hj.pcauto.com.cn/', 'data-credit="hj.pcauto.com.cn/'),
        ('href="https://pcauto.pcvideo.com.cn/', 'data-credit="pcauto.pcvideo.com.cn/'),
        ('Assistir na PCauto (em chinês) ↗','Fonte em chinês · PCauto'),
        ('reportagem original da PCauto (em chinês) ↗','reportagem original da PCauto (em chinês)'),
    ]
    if stage>=4:
        rules.extend((a.replace('https://','http://'),b) for a,b in rules[:3])
    maps,filters=[],[]
    for i,(a,b) in enumerate(rules):
        var='$rd20_credit'+str(i)
        maps.append('map $host '+var+' { default "__rd20_not_auto__"; brasilgiro.com \''+a+"'; }")
        filters.append("sub_filter "+var+" '"+b+"';")
    return ('\n'.join(maps)+'\n').encode(), ('\n'.join(filters)+'\n').encode()
