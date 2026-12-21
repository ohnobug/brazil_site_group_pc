import batch,os,json,html,copy,re
import server as s,edition as e
site=os.environ['SITE_DOMAIN']
p=s.PROFILES[site]
d=s.content(p)
def render(path):
    r=s.render(p,path)
    assert r[0]==200,(path,r[0])
    return r[2].decode()
assert d['_features'] and len(d['_complete'])==e.DATA['count']
assert set(a['_path'] for a in d['_complete'] if a.get('_archived'))==set(e.DATA['archive'])
xml=render('/sitemap.xml')
urls=set(re.findall(r'<loc>https://[^/]+([^<]+)',xml))
assert not urls & d['_hidden']
assert 'ed-front' in render('/') and all('class="plate"' in render(t) for t in e.PATHS)
rows=batch.ITEMS[site]
assert {a['_path'] for a in d['articles'] if a.get('_pt969')}==set(rows)
for t,x in rows.items():
    a=d['_by_path'][t]
    h=render(t)
    assert t in urls and 'noindex' not in h and batch.STYLE in h
    assert h.count('data-website-id=')==1 and h.count('class="pt969"')==1
    for art in x['art']:
        if art.get('local'):
            f=batch.PICTURES[batch.picurl(art)]
            assert f.name==art['sha'][:20]+'.webp'
            assert __import__('hashlib').sha256(f.read_bytes()).hexdigest()==art['sha']
    assert s.image(a)==a['_cover'] and x['modified'] in h
    assert all(batch.picurl(art) in h for art in x['art'])
    assert batch.sha(' '.join(html.unescape(r) for r in re.findall('<p>(.*?)</p>',h.split('class="pt969"',1)[1].split('</article>',1)[0])))==x['digest']
    draft=dict(_by_path={t:dict(id=a['id'],body='Edição posterior',title='Nova revisão')})
    batch.apply(site,draft)
    assert draft['_by_path'][t]['body']=='Edição posterior'
    alias='/articles/'+a['slug']
    if alias!=t:
        r=s.render(p,alias)
        assert r[0]==301 and r[3]['Location']==t
print(json.dumps(dict(pages=len(rows),words=sum(x['words']for x in rows.values()),archive=len(e.DATA['archive']),urls=len(urls))))
