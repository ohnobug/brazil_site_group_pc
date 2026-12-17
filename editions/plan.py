"""Allocate one explicit, editable layout recipe to each production hostname."""
import json, re, sys, hashlib, itertools
from pathlib import Path
from bs4 import BeautifulSoup
from collections import Counter
src = Path(sys.argv[1])/'html'
inventory=json.loads(Path('inventory.json').read_text(encoding='utf8'))
custom={'pgpawana.com':'fortune','pgkesumba.com':'studio','pglamuru.com':'atlas','merantireel.com':'counter','embunreel.com':'check'}
native={'brasilgiro.com':'motor','centraldogiro.com':'anime','cinejogora.com':'cinema',
'exploraslots.com':'reactions','faroldoslots.com.br':'review','jogonova.com.br':'language',
'jogopixelbr.com.br':'catalog','jogosradar.com':'books','mapadosslots.com.br':'news',
'telaflixbrasil.com.br':'portfolio','telamundo.com.br':'editor','pixeltelabr.com':'arcade'}
pools={
'compare':'duel podium strip feature panorama gallery dossier stack diptych',
'catalog':'gallery panorama cards stack strip podium feature portrait mosaic',
'text':'ledger broadsheet dispatch glossary journal contents brief spotlight library',
'illustrated':'panorama portrait mosaic feature gallery stack cards spotlight dossier',
'guide':'contents brief library glossary ledger journal dispatch spotlight broadsheet'}
patterns=list(itertools.product('bar mast rail center ribbon split'.split(),'rows tiles columns list shelf'.split(),'pair index menu compact'.split()))
plans={}
usage=Counter()
used=set()
def digest(s):return int(hashlib.sha256(s.encode()).hexdigest()[:12],16)
for host in sorted(inventory,key=digest):
    b=BeautifulSoup((src/(host+'.html')).read_text(encoding='utf8'),'html.parser')
    if host in native:
        plans[host]=[native[host],'native']
        continue
    assert b.header and b.main and b.h1 and b.main.select_one('a[href]'),host
    if b.body.has_attr('data-site') and b.main.select_one('[class$="-lead"]'):family='compare'
    elif b.select_one('header .logo') and b.main.select_one('.photo'):family='catalog'
    elif b.main.select_one('.cover-copy,.p-hero-copy') or 'masthead' in b.header.get('class',[]):family='text'
    elif b.main.select_one('a img'):family='illustrated'
    else:family='guide'
    count=len({a['href'] for a in b.main.select('a[href]:has(img)') if not a.find_parent('details')})
    if family=='illustrated' and count<3:family='guide'
    if family=='text' and re.search(r'Fortune (Rabbit|Tiger|Dragon)',b.main.get_text(' ',strip=True),re.I):family='guide'
    if host in custom:
        shape=custom[host]
        nav,body,phone={'fortune':('center','shelf','pair'),'studio':('mast','columns','index'),'atlas':('rail','tiles','compact'),'counter':('split','rows','menu'),'check':('bar','list','index')}[shape]
    else:
        options=pools[family].split()
        shape=min(options,key=lambda s:(usage[s],digest(host+s)))
        nav,body,phone=min((r for r in patterns if (shape,*r) not in used),
                       key=lambda r:(usage[shape,r[0],r[1]],usage[shape,r[0]],usage[shape,r[1]],usage[shape,r[2]],digest(host+str(r))))
    used.add((shape,nav,body,phone))
    for key in [shape,(shape,nav,body),(shape,nav),(shape,body),(shape,phone)]:usage[key]+=1
    theme=digest(host+'paper')%14
    plans[host]=[shape,nav,body,phone,theme,family]
assert len(used)+len(native)==len(plans)==615
for domain,extra in json.loads(Path('adjust.json').read_text()).items():plans[domain].append(extra)
Path('layouts.json').write_text('{\n'+',\n'.join('  '+json.dumps(k)+': '+json.dumps(v) for k,v in sorted(plans.items()))+'\n}\n',encoding='utf8')
print(Counter(v[0] for v in plans.values()), Counter(v[-1] for v in plans.values()))
