"""Create a separate editorial spec for each domain, preserving the existing CMS IDs."""
from pathlib import Path
import json, colorsys, hashlib, re, html
from collections import Counter
root=Path(__file__).resolve().parents[1]
out=root/'reports/regional-140-2026-12-14'
read=lambda name:json.loads((out/name).read_text('utf8'))
profiles=read('profiles.json')
seed=read('seed.json')
articles={a['id']:a for a in seed['articles']}
copy={k:(t,d) for k,t,d in [line.split('|') for line in (root/'scripts/regional140-covers.txt').read_text('utf8').splitlines() if line.strip()]}
assert len(copy)==len(profiles)==140
def rgb(h,l,s):
 return '#%02x%02x%02x'%tuple(round(n*255) for n in colorsys.hls_to_rgb((h%360)/360,l,s))
def lum(c):
 a=[int(c[i:i+2],16)/255 for i in (1,3,5)]
 return .05+sum(x*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for x,v in zip([.2126,.7152,.0722],a))
def ratio(a,b):return round(max(lum(a),lum(b))/min(lum(a),lum(b)),2)
def digest(a):
 return hashlib.sha256(re.sub(r'\s+', ' ',html.unescape(re.sub('<[^>]+>',' ',a['body']))).strip().casefold().encode()).hexdigest()
# Keep at most one representative URL per normalized body. Prioritize topic fit
# and cover the smaller libraries before assigning broadly shared guides.
def terms(s):return set(re.findall(r'[^\W_]{4,}',s.casefold()))
candidates={}
for sid,p in profiles.items():
 headline,deck=copy[p['key']]
 choices=[]
 for e in p['entries']:
  if e['kind'] in ('home','account','bonus','policy','payment'):continue
  a=articles[e['id']]
  if len(re.sub('<[^>]+>',' ',a['body']).strip())<380:continue
  t=terms(a['title'])
  fit=len(t&terms(headline))*8+len(t&terms(deck))*2+int(bool(e['image']))
  choices.append((fit,digest(a),e['id']))
 candidates[sid]=sorted(choices,reverse=True)
owners={}
def assign(sid,seen):
 for fit,h,article_id in candidates[sid]:
  if h in seen:continue
  seen.add(h)
  if h not in owners or assign(owners[h][0],seen):
   owners[h]=(sid,article_id);return True
 return False
for sid in sorted(candidates,key=lambda k:len(candidates[k])):assert assign(sid,set()),sid
all_bodies={}
for sid,choices in candidates.items():
 for fit,h,article_id in choices:all_bodies.setdefault(h,[]).append((fit,sid,article_id))
quantity=Counter(sid for sid,_ in owners.values())
for h,choices in sorted(all_bodies.items(),key=lambda x:len(x[1])):
 if h in owners:continue
 _,sid,aid=max(choices,key=lambda v:(v[0],-quantity[v[1]],v[2]))
 owners[h]=(sid,aid);quantity[sid]+=1
representatives={aid for _,aid in owners.values()}
assert len(representatives)==len(owners) and len(quantity)==140
summary=[];seen=set()
for i,p in enumerate(profiles.values()):
 key=p['key'];head,deck=copy[key];ui=p['ui'];country=p['country']
 ui.update(intro=head,summary=deck)
 ui['previous'],ui['count'],ui['games'],ui['audience']={
 'PH':['Nakaraan','artikulo','Mga laro','Para sa mga mambabasa sa Pilipinas'],
 'ID':['Sebelumnya','artikel','Permainan','Panduan permainan untuk pembaca Indonesia'],
 'BR':['Anterior','artigos','Jogos','Guias de jogos para leitores do Brasil'],
 'BD':['আগের পাতা','টি লেখা','গেম','বাংলাদেশের পাঠকদের জন্য গেম নির্দেশিকা']}[country]
 ui['searchHint']={'ID':'Cari di sini','BR':'Buscar no site','PH':'Maghanap','BD':'এখানে খুঁজুন'}[country]
 if country=='BR':ui['search']='Buscar'
 if country=='PH':ui['search']='Hanapin'
 entries=[e for e in p['entries'] if e['kind']!='home']
 words=lambda s:set(re.findall(r'[^\W_]{4,}',s.casefold()))
 for e in entries:
  a=articles[e['id']]
  e['sharedText']=e['id'] not in representatives
  e['indexReason']='representative' if not e['sharedText'] else ('duplicate' if digest(a) in owners else 'restricted-or-short')
  # Keep the source in the CMS. Shorten mechanical attribution in navigation labels.
  title=a['title'].replace(ui['reference'],p['name']).strip()
  e['label']=title if title!=a['title'] else ''
  e['seedTitle']=a['title']
 def score(e):
  a=articles[e['id']];t=a['title']
  return (len(words(t)&words(head))*6+len(words(t)&words(deck))*2+int(not e['sharedText'])*4+int(bool(e['image']))*2-5*int(bool(e['label']))-int(len(t)>80))
 ranked=sorted(entries,key=score,reverse=True)
 images=list(dict.fromkeys(e['image'] for e in ranked if e['image']))
 theme=('path' if i in [11,26,46,53,54,63,67,69,92,99,104,105,107,110,122,124] else 'phone' if i in [3,5,33,72,73,80,84,113,115] else 'studio' if i in [6,43,50,57,64,81,97,103,126,134] else 'book' if p['original'] else 'chart' if i in [10,17,52,60,98] else 'water' if 'bass' in articles[entries[0]['id']]['title'].lower() or 'ব্যালেন্সে' in articles[entries[0]['id']]['title'] else 'symbols')
 number=int(hashlib.sha256(key.encode()).hexdigest()[:12],16)
 variants={'book':[2,5,7],'phone':[3,5,2],'studio':[1,4,6],'path':[3,0,2,7],'chart':[0,5,2],'water':[4,6,0,1,3,7],'symbols':[0,1,2,3,4,5,6,7]}[theme]
 for j in range(1000):
  hero=variants[(number+j)%len(variants)];mast=(number//21+j//len(variants))%5
  stream=(number//199+j//(5*len(variants)))%5
  note=(number//1793+j//(25*len(variants)))%3
  sig=hero,mast,stream,note
  if sig not in seen:seen.add(sig);break
 else:raise ValueError('Layout collision')
 dark=hero in (0,4) or (hero==6 and i%2==0)
 hue=({'path':217,'water':175,'phone':260,'studio':30,'book':12,'chart':337,'symbols':i*137.508}[theme]+number%75-37)%360
 paper=rgb(hue,.097,.32) if dark else rgb(hue+27,.973,.32)
 ink=rgb(hue+22,.76,.75) if dark else rgb(hue,.30,.68)
 text=rgb(hue,.965,.26) if dark else rgb(hue,.13,.29)
 accent=rgb(hue+140,.73,.83) if dark else rgb(hue+155,.35,.72)
 onInk=paper if dark else '#ffffff'
 if not dark and ratio(ink,paper)<5:ink=rgb(hue,.23,.68)
 ratios=[ratio(ink,paper),ratio(text,paper),ratio(ink,onInk)]
 assert min(ratios)>=4.5,(key,ratios)
 p['theme']=dict(ink=ink,paper=paper,text=text,onInk=onInk,spot=accent)
 p['layout']=hero%6
 p['edition']=dict(hero=hero,mast=mast,stream=stream,note=note,motif=theme,mark=i+3,
  order=[e['id'] for e in ranked],face=(number//79)%4,
  shape=(number//3)%4,illustrated=False)
 summary.append(dict(domain=p['domain'],country=country,headline=head,description=deck,theme=p['theme'],ratios=ratios,
  **{k:v for k,v in p['edition'].items() if k!='order'},sitemapArticles=quantity[p['id']],duplicates=sum(e['indexReason']=='duplicate' for e in entries),otherExcluded=sum(e['indexReason']=='restricted-or-short' for e in entries)))
 (root/'regional140/profiles'/(p['domain']+'.json')).write_text(json.dumps(p,ensure_ascii=False,separators=(',',':')),'utf8')
assert len(set(s['headline'] for s in summary))==len(set(s['description'] for s in summary))==len(seen)==140
(out/'profiles.json').write_text(json.dumps(profiles,ensure_ascii=False,separators=(',',':')),'utf8')
(out/'designs.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),'utf8')
print('Designs:',len(seen),'Minimum contrast:',min(min(s['ratios']) for s in summary),'Representative articles:',len(owners),'Min:',min(quantity.values()),'Duplicates:',sum(s['duplicates'] for s in summary),'Other excluded:',sum(s['otherExcluded'] for s in summary))
