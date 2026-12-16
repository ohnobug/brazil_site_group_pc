import json, sys, os, tempfile, collections, importlib.util, re
from pathlib import Path
import editorial_media as art

def test_apps(reports):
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
            for a in data['articles']:
                if mod.image(a):
                    assert '_cover' not in a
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
