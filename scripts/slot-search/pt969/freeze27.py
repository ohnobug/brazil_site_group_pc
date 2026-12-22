"""Package reviewed, locally held copies only. Drafting does not approve publication."""
from draft import *
from datetime import datetime,timezone
from plan import pin,load,P
root=Path(__file__).parent
stamp=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
payload={}
book=load(P/'art27.json')
seen=set()
shingles={}
def track(t,identifier):
 w=norm(t).split()
 grams=set(zip(*(w[i:]for i in range(10))))
 for k,s in shingles.items():
  assert not grams&s,(identifier,k,list(grams&s)[:2])
 shingles[identifier]=grams
for file in ['batch.json','second.json','third.json','fourth.json','fifth.json','sixth.json','seventh.json','eighth.json','ninth.json','tenth.json','eleventh.json','twelfth.json','thirteenth.json','fourteenth.json','fifteenth.json','sixteenth.json','seventeenth.json','eighteenth.json','nineteenth.json','twentieth.json','twentyfirst.json','twentysecond.json','twentythird.json','twentyfourth.json','twentyfifth.json','twentysixth.json']:
 for rows in load(P/file).values():
  for x in rows.values():
   seen.update(r['sha']for r in x['art'])
   track(' '.join(body(x)),x['id'])
ids=sorted(int(f.stem[5:])for f in Path().glob("pt27-*.txt"))
assert set(ids)==set(map(int,book)) and len(ids)==len(book)
for n in ids:
 a=book[str(n)]
 keys=[f'pt27-{n}-{z}'for z in range(2)]
 art.update(zip(keys,a))
 j=dict(jobs[n],art=keys)
 lines=Path('pt27-'+str(n)+'.txt').read_text('utf8').strip().splitlines()
 x=dict(titulo=lines[0],resumo=lines[1],secoes=[])
 for line in lines[2:]:
  if line.startswith('## '):x['secoes'].append(dict(h=line[3:],p=[]))
  elif line.strip():x['secoes'][-1]['p'].append(line.strip())
 why=issue(x,j)
 assert not why,(n,why)
 for idx,q in enumerate(a):
  assert q['title'] in [art[str(z)]['title'] for z in jobs[n]['art']] and len({r['sha'] for r in a})==2
  if q.get('local'):
   assert q['file']==q['sha'][:20]+'.webp' and hashlib.sha256((P/'media8'/q['file']).read_bytes()).hexdigest()==q['sha']
  else:assert re.fullmatch(r'\d+\.webp',q['file'])
  assert q['title'] in ' '.join(x['secoes'][q['section']]['p'])
  assert q['file']==art[str(jobs[n]['art'][idx])]['file'] and hashlib.sha256(Path('b27',str(jobs[n]['art'][idx])+'.webp').read_bytes()).hexdigest()==q['sha']
  seen.add(q['sha'])
 t=' '.join(body(x))
 assert not any(c in t for c in ';<>#*')
 assert not j['games'] and (n>=700)
 assert [str(q['title']) for q in a]==[art[str(z)]['title'] for z in jobs[n]['art']]
 assert len({q['section'] for q in a})==2
 assert not re.search(r'\b(?:Ganesha|Bandito|Joker|Mahjong|certain|hypothética|missoes)\b',t,re.I),n
 track(t,n)
 d=j['site']
 item=next(v for v in pin.values()if v['domain']==d)
 payload.setdefault(d,{})[j['path']]=dict(x,art=a,id=j['id'],guard=item['targets'][j['path']],modified=stamp,words=words(t),digest=hashlib.sha256(t.encode()).hexdigest())
 print(n,d,words(t),len(body(x)))
assert sum(map(len,payload.values()))==len(ids)
(root/'twentyseventh.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n','utf8',newline='\n')
