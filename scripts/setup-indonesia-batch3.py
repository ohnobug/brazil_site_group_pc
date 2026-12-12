"""Create separately scoped tools; never modify an earlier batch."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
def adapt(text):
    for old,new in [('batch2','batch3'),('nusantara2','nusantara3'),('indo2','indo3'),('2026-12-11','2026-12-12'),('20261211','20261212')]:
        text=text.replace(old,new)
    return text
for name in ['extract-indonesia-batch2.cjs','build-indonesia-batch2.cjs','localize-indonesia-batch2.py','configure-indonesia-batch2.cjs','indonesia-batch2-game-names.json','indonesia-batch2-overrides.json','indonesia-batch2-ui.json','indonesia-batch2-native-publication.py','verify-indonesia-batch2-public.py','qa-indonesia-batch2.cjs','qa-indonesia-batch2-inner.cjs','preview-indonesia-batch2.cjs']:
    text=adapt((root/'scripts'/name).read_text(encoding='utf-8'))
    if name=='indonesia-batch2-native-publication.py':
        text=text.replace("len(seed['articles'])==513","len(seed['articles'])==packet['expectedPages']").replace("'articles':513","'articles':len(seed['articles'])")
    (root/'scripts'/adapt(name)).write_text(text,encoding='utf-8')
for name in ['nusantara2.ts','nusantara2-site.ts']:
    text=adapt((root/'src'/name).read_text(encoding='utf-8'))
    if name=='nusantara2.ts':
        text=text.replace("const reviewedArtSites=new Set(['intanspin','rasiwin']);","const reviewedArtSites=new Set<string>();")
    (root/'src'/adapt(name)).write_text(text,encoding='utf-8')
cache={}
tmp=Path('E:/brazil_site_group/.codex-tmp')
for filename in ['indonesia-translation-cache-20261207.json','ph-bd-translation-cache-20261208.json','indonesia-batch2-translation-cache-20261211.json']:
    p=tmp/filename
    if p.exists():cache.update(json.loads(p.read_text(encoding='utf-8')))
(tmp/'indonesia-batch3-translation-cache-20261212.json').write_text(json.dumps(cache,ensure_ascii=False),encoding='utf-8')
print(json.dumps({'cachedSegments':len(cache)}))
