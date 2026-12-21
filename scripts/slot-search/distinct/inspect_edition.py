"""Exercise routes inside the isolated candidate with its actual read-only content."""
import os,json,re,hashlib,copy
import server as s
import edition as e

p=s.PROFILES[os.environ['SITE_DOMAIN']]
d=s.content(p)
assert d['_features'] and len(d['_complete'])==e.DATA['count']
assert len(d['articles'])==e.DATA['count']-len(e.DATA['archive'])
assert {a['_path'] for a in d['_complete'] if a.get('_archived')}==set(e.DATA['archive'])
def render(path):
    r=s.render(p,path)
    assert r[0]==200,(path,r[0])
    return r[2].decode()

home=render('/')
assert e.HEAD in home and 'data-website-id' in home
assert home.count('<h1>')==1 and all('href="'+t+'"' in home for t in e.PATHS)
xml=render('/sitemap.xml')
urls=set(re.findall(r'<loc>https://[^/]+([^<]+)',xml))
assert not urls & d['_hidden']
assert not set(e.DATA['archive']) & set(re.findall(r'href="([^"]+)"',home))
assert all(t in urls for t in e.PATHS)
aliases=0
for a in d['_complete']:
    alias='/articles/'+a['slug']
    t=a['_path']
    if alias!=t:
        r=s.render(p,alias)
        assert r[0]==301 and r[3]['Location']==t,(alias,t)
        aliases+=1
    assert (t in urls)==(not a.get('_noindex')),t
    if a.get('_archived'):
        page=render(t)
        assert 'noindex, follow' in page and 'Arquivo editorial' in page
    if a.get('_feature'):
        page=render(t)
        assert 'noindex' not in page and 'class="plate"' in page and 'data-website-id' in page
        assert 'Uma consulta ganha precisão' not in page and a['title'] in page
        assert 'href="https://'+p['domain']+t+'"' in page
assert 'ed-front' in home and '/sitemap.xml' in render('/robots.txt')
# A new CMS edit must remain visible without a redeployment.
draft={'articles':[dict(_path=t,body='<p>Nova revisão</p>',title='Nova revisão',slug=t[1:]) for t in [*e.PATHS,next(iter(e.DATA['archive']))]]}
e.prepare(p,draft)
assert not draft['_features'] and len(draft['articles'])==3
print(json.dumps(dict(sitemap=len(urls),aliases=aliases,archive=len(e.DATA['archive']),current=len(d['articles']),domain=p['domain'])))
