"""Package the five signed-off texts from the evidence directory. No model output is auto-published."""
from draft import *
from datetime import datetime,timezone
from plan import pin
root=Path(__file__).parent
stamp=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
payload={}
seen=set()
shingles={}
for n in [0,1,10,19,21]:
 j=jobs[n]
 lines=Path('article-'+str(n)+'.txt').read_text('utf8').strip().splitlines()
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
 w=norm(t).split()
 grams=set(zip(*(w[i:]for i in range(10))))
 assert not any(grams&s for s in shingles.values())
 shingles[n]=grams
 d=j['site']
 item=next(v for v in pin.values()if v['domain']==d)
 payload[d]={j['path']:dict(x,art=a,id=j['id'],guard=item['targets'][j['path']],modified=stamp,words=words(t),digest=hashlib.sha256(t.encode()).hexdigest())}
 print(n,d,words(t),len(body(x)))
assert len(payload)==5
(root/'batch.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n','utf8',newline='\n')
