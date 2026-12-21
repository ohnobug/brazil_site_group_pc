"""Package the edited texts for batch seven from the evidence directory. No model output is auto-published."""
from draft import *
from datetime import datetime,timezone
from plan import pin,load,P
root=Path(__file__).parent
stamp=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
payload={}
art.update(load(P/'art7.json'))
maps={'265': [182, 892], '279': [618, 208], '378': [350, 351], '481': [602, 114], '610': [805, 824], '637': [645, 534], '720': [297, 924], '727': [162, 436], '747': [516, 822], '794': [102, 374], '856': [101, 353], '886': [588, 637], '921': [714, 168], '940': [591, 820]}
seen=set()
shingles={}
def track(t,identifier):
 w=norm(t).split()
 grams=set(zip(*(w[i:]for i in range(10))))
 for k,s in shingles.items():
  assert not grams&s,(identifier,k,list(grams&s)[:2])
 shingles[identifier]=grams
for file in ['batch.json','second.json','third.json','fourth.json','fifth.json','sixth.json']:
 for rows in load(P/file).values():
  for x in rows.values():
   seen.update(r['sha']for r in x['art'])
   track(' '.join(body(x)),x['id'])
for n in [265,481,610,637,720,747,921,940,886,856,727,279,378,794]:
 j=dict(jobs[n],art=maps[str(n)])
 lines=Path('pt7-'+str(n)+'.txt').read_text('utf8').strip().splitlines()
 x=dict(titulo=lines[0],resumo=lines[1],secoes=[])
 for line in lines[2:]:
  if line.startswith('## '):x['secoes'].append(dict(h=line[3:],p=[]))
  elif line.strip():x['secoes'][-1]['p'].append(line.strip())
 why=issue(x,j)
 assert not why,(n,why)
 a=[art[str(k)] for k in j['art']]
 for q in a:
  assert q['sha'] not in seen and re.fullmatch(r'\d+\.webp',q['file'])
  seen.add(q['sha'])
 t=' '.join(body(x))
 assert t.index(a[0]['title'])<t.index(a[1]['title'])
 assert not any(c in t for c in ';<>#*')
 track(t,n)
 d=j['site']
 item=next(v for v in pin.values()if v['domain']==d)
 payload.setdefault(d,{})[j['path']]=dict(x,art=a,id=j['id'],guard=item['targets'][j['path']],modified=stamp,words=words(t),digest=hashlib.sha256(t.encode()).hexdigest())
 print(n,d,words(t),len(body(x)))
assert sum(map(len,payload.values()))==14
(root/'seventh.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n','utf8',newline='\n')
