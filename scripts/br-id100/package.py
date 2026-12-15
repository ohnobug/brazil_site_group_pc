from pathlib import Path
from localize import localize
import json,sys,hashlib,html,re,csv
P=Path('E:/brazil_site_group/reports/regional-100-2026-12-15')
read=lambda f:json.loads((P/f).read_text(encoding='utf-8-sig'))
jobs=read('jobs.json')
partial='sample' in sys.argv
def save(name,d):
 f=P/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(d,ensure_ascii=False),encoding='utf-8')
titles=['Símbolos em foco','Caderno de jogos','Mecânicas em detalhe','Guia de recursos','Jogos em perspectiva','Dentro da rodada','Arquivo de jogos','Entre os rolos','Leituras em destaque','Por dentro dos jogos']
idt=['Sorotan simbol','Catatan permainan','Cara kerja fitur','Panduan istilah','Ragam permainan','Di balik putaran','Arsip permainan','Antara gulungan','Bacaan pilihan','Anatomi permainan']
esc=html.escape
seed=dict(sites=[],categories=[],articles=[],tasks=[],ads=[])
profiles={};missing=[];stats=[];bad=[]
for n,s in enumerate(jobs):
 k=s['key'];d=s['domain'];br=s['country']=='BR';sid='r100_'+k;lang=s['language'];name=s['name'];tz='America/Sao_Paulo' if br else 'Asia/Jakarta'
 style=(n*37)%100
 marker='r100_home_'+k
 p=profiles[sid]=dict(id=sid,key=k,name=name,domain=d,language=lang,timezone=tz,style=style,marker=marker,entries=[],reference=s['reference'],host=s['target'])
 subj=(titles if br else idt)[(style%10+style//10)%10]
 p['subj']=subj
 cat='r100_cat_'+k
 seed['categories'].append(dict(id=cat,siteId=sid,name=subj,slug='jogos' if br else 'permainan',description=subj))
 def add(id,slug,title,summary,body,source):
  seed['articles'].append(dict(id=id,siteId=sid,categoryId=cat,language=lang,title=title[:196].strip(),slug=slug,body=body.strip(),summary=summary[:980].strip(),sourceUrl=source,updatedAt='2026-12-15T10:00:00Z',status='ready'))
 articles=[]
 for i,g in enumerate(s['items']):
  fn='edited/'+k+'/'+g['k']+'.json'
  if not (P/fn).exists():
   missing.append(fn)
   if not partial: continue
   fn=next((P/'copy'/k).glob('*.json'))
  c=read(fn)
  if not partial and re.search(r'garante (lucro|ganho|vitória)|menjamin (kemenangan|keuntungan)|ganho garantido|pasti menang',str(c),re.I):
   bad.append(fn)
  if not br:
   for field in ['title','heading','lead','bridge']:c[field]=localize(c[field])
   c['paragraphs']=[localize(x) for x in c['paragraphs']]
  if not partial:assert c['source']==g['sourceHash'] and c['language']==lang
  clean=lambda a:re.sub(r'\s+',' ',a.replace('**','')).strip()
  title=clean(c['title']);lead=clean(c['lead']);slug=g['k'];aid='r100_art_'+k+'_'+hashlib.sha256(slug.encode()).hexdigest()[:13]
  img=slug+'.'+g['im'].split('.')[-1]
  title=(g['title']+' — '+title if g['title'].lower() not in title.lower() else title)
  nxt=s['items'][(i+1)%len(s['items'])]
  body='<h2>'+esc(clean(c['heading']))+'</h2>'+''.join('<p>'+esc(clean(x))+'</p>' for x in c['paragraphs'])
  body+='<h2>'+('Em contraste com ' if br else 'Dibandingkan dengan ')+esc(nxt['title'])+'</h2><p>'+esc(clean(c['bridge']))+'</p>'
  if not partial:
   text=title+' '+lead+' '+body
   if re.search(r'[\u0400-\u052f\u0900-\u09ff\u4e00-\u9fff]|(?:ficha técnica|jogador|rodadas grátis|como funciona|do jogo|em cada|jogos de|símbolos|prêmios)\b' if not br else r'[\u0400-\u052f\u0900-\u09ff\u4e00-\u9fff]|\b(permainan|putaran|dengan|adalah|pengali|gulungan|pemain|yang)\b',text,re.I):bad.append(fn)
  p['entries'].append(dict(id=aid,slug=slug,title=g['title'],img=img))
  add(aid,slug,title,lead,body,g['src']);articles.append(seed['articles'][-1])
 if len(articles)!=len(s['items']):continue
 first,second,third=[e['title'] for e in p['entries'][:3]]
 summary=(f'{subj} com {first}, {second} e {third}. Compare os símbolos e as regras de cada título.' if br else f'{subj} untuk {first}, {second}, dan {third}. Bandingkan simbol dan aturan tiap judul.')
 add(marker,'inicio' if br else 'beranda',name+' — '+subj,summary,''.join('<h2>'+esc(e['title'])+'</h2><p>'+esc(a['summary'])+'</p>' for e,a in zip(p['entries'][:3],articles[:3])),'https://'+s['reference']+'/')
 conf='server {\n    listen 80;\n    server_name '+d+';\n    location / { return 301 https://'+d+'$request_uri; }\n}\nserver {\n    listen 80;\n    server_name www.'+d+';\n    location / { return 301 https://'+d+'$request_uri; }\n}\n'
 seed['sites'].append(dict(id=sid,domain=d,name=name,language=lang,timezone=tz,enabled=True,description=summary,notes='BR-ID 100 · Docker 217.216.112.216 · '+s['reference'],referenceUrl='https://'+s['reference']+'/',demo=False,nginxConfig=conf,analyticsCode='',enabledModules=['articles','ads']))
 p['local']={'site':{'name':name,'id':sid,'domain':d},'articles':articles+[seed['articles'][-1]]}
 stats.append([s['country'],lang,d,name,s['target'],s['reference'],s['archivePages'],len(articles),style,'https://'+d+'/'])
save('missing.json',missing);save('flagged.json',bad)
print('articles',len(seed['articles']),'missing',len(missing),'flags',len(bad))
if not partial and (missing or bad):sys.exit(1)
for p in profiles.values():
 save(('sample/' if partial else 'profiles/')+p['key']+'.json',p)
 p.pop('local')
if not partial:
 from collections import Counter
 counts=Counter(a['title'] for a in seed['articles'])
 for article in seed['articles']:
  if counts[article['title']]>1:
   article['title']=article['title']+' · '+profiles[article['siteId']]['name']
 assert len(stats)==100 and len(seed['articles'])==1834 and len(set(a['id'] for a in seed['articles']))==1834
 save('profiles.json',profiles);save('seed.json',seed)
 with (P/'sites.csv').open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(['国家','语言','域名','站名','目标 IP','对标站','对标存档页数','本批游戏正文数','版式编号','首页']);w.writerows(stats)
 print('unique bodies',len(set(a['body'] for a in seed['articles'])))




