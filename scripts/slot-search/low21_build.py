"""Create reviewable, host + exact URI keyed response deltas from the two snapshots."""
import base64,hashlib,html,json,re,sys
from pathlib import Path
from lxml import html as H
from low21_inner import inner
import low21_media as media
HERE=Path(__file__).resolve().parent
read=lambda name:json.loads(Path(name).read_bytes())
scope=read(HERE/'low-uv-before-20261221.json')
extra=read(HERE/'low21-before-inner.json')
extra['extras'].update(media.pin['extras'])
sha=lambda b:hashlib.sha256(b).hexdigest()if b is not None else None
enc=lambda s:sha(s.encode())
def titles():
    rows={}
    for f in HERE.glob('low21*.txt'):
        for l in f.read_text('utf-8-sig').splitlines():
            key,q,ans=l.split('|')
            assert key not in rows and len(q)>8 and len(ans)>55
            rows[key]=(q,ans)
    assert len(rows)==len(set(r[0]for r in rows.values()))==len(set(r[1]for r in rows.values()))==150
    return rows
def home(d,p,s,b,copy):
    name=d.split('.')[0];q,ans=copy[name]
    edits=[]
    if p['host']=='new' and p['market']!='BR':
        a=re.search('<h1>.*?</h1>',s)[0]
        h=H.fromstring(b).xpath('string(//title)').split('|')[0].strip()
        assert h and a in b
        edits.append((a,'<h1>'+html.escape(h)+'</h1>'))
    # Use an existing section boundary. Legacy renderers replace the whole first section.
    anchor='<aside class="editorial-note">' if 'data-mk-selection=' in b else '</main>'
    if 'data-mk-selection=' not in b:
        for prefix in ('<section class="generic-articles">','<section class="topic-bar"','<section class="latest">','<nav class="topic-nav"','<nav class="p-topic-nav"','<section class="r-section"','<section class="editor-note"'):
            if s.count(prefix)==b.count(prefix)==1 and b.index(prefix)>b.index('</h1>'):
                anchor=prefix;break
    # One compact, visible worked example, inherited colours, no third-party calls.
    if p['host']=='new':anchor='<section class="essays">' if p['market']=='BR' else '<footer'
    style='display:block;box-sizing:border-box;max-width:min(100%,70rem);width:100%;margin:1.25rem auto;padding:.85rem 1.1rem;border-inline-start:3px solid currentColor;background:color-mix(in srgb,currentColor 5%,transparent);grid-column:1/-1;flex:1 1 100%;text-align:start;font:inherit;font-size:1rem;line-height:1.6;letter-spacing:normal;overflow-wrap:anywhere;text-transform:none'
    example='<div data-reading-example="21" lang="'+p['lang']+'" style="'+style+'"><strong style="display:block;font:inherit;font-size:1.09em;font-weight:700;color:inherit;margin-bottom:.2em">'+html.escape(q)+'</strong>'+html.escape(ans)+'</div>'
    edits.append((anchor,example+anchor))
    return edits
def change(s,b,edits):
    assert 0<len(edits)<=6
    t=b
    for old,new in edits:
        assert s.lower().count(old.lower())==b.count(old)==t.count(old)==1,old[:60]
        t=t.replace(old,new)
    assert t!=b
    return t
def build():
    copy=titles()
    pages={}
    for k in ('asia','br','new'):
        for d,r in read(k+'-baseline.json')['pages'].items():pages[d+'/']=r
    for i in range(3):
        pages.update({u:r for u,r in read('extras%d.json'%i).items()if u in extra['extras']})
    assert len(pages)==883
    out={}
    for u,r in pages.items():
        d,t=u.split('/',1);p=scope['scope'][d];k=p['host']
        s,b=r['origin'],r['live']
        assert [enc(s),enc(b)]==(extra['extras'][u] if t else scope['pin'][k]['pages'][d]),u
        e=(inner(u,s,b,p['market']) if u not in media.pin['extras'] else []) if t else home(d,p,s,b,copy)
        try:after=change(s,b,e) if e else b
        except Exception as err:raise ValueError(u)from err
        x=H.fromstring(after)
        assert x.get('lang')==p['lang'],u
        assert x.xpath('//link[@rel="canonical"]/@href')==H.fromstring(b).xpath('//link[@rel="canonical"]/@href')
        assert 'href="/carros?eletrico=1"'not in after and (not t or 'href="/noticias"' not in after),(u,'nav')
        if t and p['market']!='BR':
            for w in ['Voltar ao início','>Privacidade<','Elétricos','Maghanap sa site','>Filipino<','Todas as notícias','>Início<','fil-PH']:
                assert w not in after,(u,w)
        if t.startswith('articles/'):
            assert H.fromstring(b).xpath('//div[@class="prose"]//text()')==x.xpath('//div[@class="prose"]//text()')
        m=media.article(u,s,b) if t.startswith('articles/') else (media.cards(d,s,b) if not t else [])
        # Cache misses may already have replaced the archived body URLs with a placeholder.
        def render(text):
            for a,v in m:text=text.replace(a,v)
            if t.startswith('articles/'):
                assert not re.search(r'<img src="/(?:indonesia/|editorial/|images/editorial-fallback)',text),u
                assert '/images/editorial-fallback.svg' not in text,u
            return enc(text)
        hashes=sorted({render(after),render(media.fallback(after))}) if t.startswith('articles/') else [render(after)]
        out[u]=dict(k=k,market=p['market'],before=enc(media.fallback(b) if t.startswith('articles/') else b),after=hashes,edits=e+m)
    Path('changes.json').write_text(json.dumps(out,ensure_ascii=False),'utf8')
    print('pages',len(out),'deltas',sum(len(p['edits'])for p in out.values()))
    return out
if __name__=='__main__':build()
