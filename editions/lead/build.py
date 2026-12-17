from pathlib import Path
import sys,json,hashlib,collections,urllib.parse,re
out=Path(sys.argv[1])
inv=json.loads(Path('inventory.json').read_bytes())
comp=set(Path(sys.argv[2]).read_text(encoding='utf-8-sig').lower().split())
def hit(h):return any('.'.join(h.split('.')[i:])in comp for i in range(len(h.split('.'))))
refs=set('agenciabrasil.ebc.com.br basicenglishspeaking.com bbc.com behance.net facebook.com gamblingcommission.gov.uk github.com gov.br infomoney.com.br instagram.com lps.infomoney.com.br myanimelist.net nba.com pages.nist.gov support.google.com t.me tiktok.com whatsapp.com wifflegif.com youtube.com ryzyw.com pcauto.com.cn auto.pcauto.com.cn price.pcauto.com.cn img.pcauto.com.cn car.pcauto.com.cn photo.pcauto.com.cn v.pcauto.com.cn m.pcauto.com.cn hj.pcauto.com.cn pcauto.pcvideo.com.cn'.split())
ads=set('s6w5.zh1-j9.com e1x3g6k1.com f3u7c7k8.com y6s7.z9z4l8s8.com'.split())
sources=set('hacksawgaming.com jiligames.com novomatic.com pgsoft.com playngo.com poki.com pragmaticplay.com slotcatalog.com slotstemple.com zamsino.com ali213.net m.ali213.net gl.ali213.net 0day.ali213.net patch.ali213.net down.ali213.net pic.ali213.net v.ali213.net ol.ali213.net in.ali213.net shop.ali213.hk g.ieeod0.com'.split())
assert not (comp&(refs|ads|set(inv)))
country={'菲律宾':'PH','印度尼西亚':'ID','巴西':'BR','孟加拉国':'BD'}
patterns={h:{c:set()for c in country.values()} for h in set(t['host'] for t in inv.values())}
rows={p.stem:json.loads(p.read_bytes()) for p in (out/'crawl').glob('*.json')}
for d,r in rows.items():
 for k,h,n,src,to in r['links']:
    if k!='a' or h in refs|ads:continue
    assert hit(h)or h in sources,(d,h)
    b=urllib.parse.urlsplit(to)
    assert re.fullmatch('[a-z0-9.-]+',b.hostname) and b.scheme=='https'
    patterns[inv[d]['host']][country[inv[d]['country']]].add(b.hostname)
for h in patterns:
 for c in patterns[h]:
    s=patterns[h][c]
    if h=='216.128.173.106'and c=='BR':s.update({'ali213.net'})
    if h=='216.128.173.106'and c=='BR':s.update('www.ali213.net'if u=='ali213.net'else u for u in sources if 'ali213.net' in u or u in ('shop.ali213.hk','g.ieeod0.com'))
    patterns[h][c]=sorted(s)
rules=json.dumps(patterns,sort_keys=True)
(out/'patterns.json').write_text(rules)
(out/'policy.json').write_text(json.dumps(dict(refs=sorted(refs),ads=sorted(ads),sources=sorted(sources),matched=sorted({h for r in rows.values()for _,h,*_ in r['links']if hit(h)}))))
js='\n'.join(Path('lead/'+a+'.js').read_text(encoding='utf8') for a in ('guard','front')).replace('__REFS__',json.dumps(sorted(refs)))
files={p.name:p.read_bytes()for p in Path('lead/assets').glob('*.webp')}
files['site.css']=Path('lead/site.css').read_bytes()
ver='lead-20261217-'+hashlib.sha256(js.encode()+b''.join(files[k]for k in sorted(files))+rules.encode()).hexdigest()[:10]
(out/'version.txt').write_text(ver)
files['site.js']=js.replace('__RELEASE__',ver).encode()
(out/'media').mkdir(exist_ok=True)
for k,b in files.items():(out/'media'/k).write_bytes(b)
print(ver,[(h,[len(s)for s in v.values()]) for h,v in patterns.items()])
