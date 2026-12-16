"""Validate the whole catalog in an isolated renderer, without publishing or sending events."""
import json
import os
import sys
import server
from collections import Counter

results = {}
for entry in json.load(sys.stdin):
    h = entry['SITE_DOMAIN']
    os.environ.update(entry)
    p = server.PROFILES[h]
    data = server.content(p)
    homepage = server.render(p,'/')[2].decode()
    assert 'class="type-art"' not in homepage and 'class="feature-art"' not in homepage, h
    assert 'class="editorial-image lead' in homepage, h
    assert 'class="story"' in homepage, h
    stats = Counter(cards=homepage.count('class="editorial-image card'))
    stats['lead'] = 1
    assets = set()
    for r in data['articles']:
        if r.get('_cover'):
            assert r['_cover'] in server.card(r,data)
            assets.add(r['_cover'])
        if server.image(r):
            assert r.get('_cover') or server.image(r).startswith('https://imagens.ebc.com.br/')
            stats['kept'] += 1
            continue
        assert r['_cover'] in server.card(r,data)
        assets.add(r['_cover'])
        stats['added'] += 1
        if stats['added'] < 3:
            doc=server.render(p,server.href(r))
            assert doc[0]==200 and r['_cover'].encode() in doc[2] and b'editorial-image detail' in doc[2],(h, r['id'],doc[0])
    for src in assets:
        code, mime, blob=server.media.asset(src)
        assert code==200 and mime.startswith('image/') and len(blob)>1000
    stats['unique'] = len(assets)
    results[h]=stats
    server.cache.clear()
print(json.dumps(results))
