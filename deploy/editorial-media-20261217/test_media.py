import json, sys, os, tempfile, collections, importlib.util, re
from pathlib import Path
import editorial_media as art

def test_apps(reports):
    import xml.etree.ElementTree as ET
    for title,expected in [
        ('Wolf Gold e Ways of the Qilin','wolf_qilin'),
        ('Payment Checks and Transaction Records','payment'),
        ('Understanding Offer Conditions · Mutya Slots','offers'),
        ('Fortune Tiger’s Compact Layout','tiger'),
        ('পেমেন্ট যাচাই ও লেনদেনের রেকর্ড','payment'),
        ('Akses dan keamanan akun','account'),
        ('Resumo de março 2028','m032028'),
        ('About This Information Guide · Mutya Slots','guide')]:
        assert art.subject(title,'','')==expected,title
    for invalid in ['../assets','wolf-0-1.svg?','unknown-1-1.svg','wolf-6-2.svg','<script>.svg']:
        assert art.asset(art.CURRENT+invalid)[0]==404
    tally=collections.Counter()
    for edition, folder in [('lowtraffic','lowtraffic-editorial-20261216'),('lowtraffic50','lowtraffic-next50-20261216')]:
        src=Path('../../'+edition+'/frontend/server.py')
        spec=importlib.util.spec_from_file_location(edition,src)
        mod=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        mod.media=art
        os.environ['PREVIEW_DATA']=str(reports/folder/'preview-data.json')
        for host,p in mod.PROFILES.items():
            data=mod.content(p)
            page=mod.render(p,'/')[2].decode()
            assert 'class="type-art"' not in page and 'class="feature-art"' not in page,host
            assert page.count('class="story"')==page.count('class="cover"')
            tally['sites']+=1
            tally['cards']+=page.count('class="editorial-image card')
            covers=[a['_cover'] for a in data['articles'][:12] if a.get('_cover')]
            assert len(covers)==len(set(covers)),host
            for a in data['articles']:
                if a.get('_cover'):
                    assert art.asset(a['_cover'])[0]==200 and a['_cover'] in mod.card(a,data)
                    ET.fromstring(art.asset(a['_cover'])[2])
                    tally['illustrated']+=1
                if mod.image(a):
                    assert a.get('_cover') or mod.image(a).startswith('https://imagens.ebc.com.br/')
                    tally['kept']+=1
                    continue
                assert art.asset(a['_cover'])[0]==200
                tally['added']+=1
                assert a['_cover'] in mod.card(a,data)
            for a in data['articles'][:2]:
                s,_,raw=mod.render(p,mod.href(a))
                assert s==200 and (mod.image(a) or a['_cover'].encode() in raw),(host,a['title'])
    assert tally['sites']==74
    assert art.asset(art.PREFIX+'../server.py')[0]==404
    print(tally)
if __name__=='__main__':test_apps(Path(sys.argv[1]))
