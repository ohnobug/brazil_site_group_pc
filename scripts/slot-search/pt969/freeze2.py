"""Package the edited texts for batch two from the evidence directory. No model output is auto-published."""
from draft import *
from datetime import datetime,timezone
from plan import pin,load,P
root=Path(__file__).parent
stamp=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
payload={}
seen=set()
shingles={}
def track(t,identifier):
 w=norm(t).split()
 grams=set(zip(*(w[i:]for i in range(10))))
 for k,s in shingles.items():
  assert not grams&s,(identifier,k,list(grams&s)[:2])
 shingles[identifier]=grams
for rows in load(P/'batch.json').values():
 for x in rows.values():
  seen.update(r['sha']for r in x['art'])
  track(' '.join(body(x)),x['id'])
changes={
 '121':'Um homem de máscara segura uma pedra azul junto ao rosto. Outra pedra aparece no lugar do O em Diamond.',
 '307':'Um rosto de nariz vermelho e gola roxa aparece à esquerda de outra figura com cartola. A placa com o nome ocupa a parte de baixo.',
 '302':'Um panda de roupa azul aparece diante de uma sombrinha vermelha. O segundo panda veste vermelho e dourado.',
 '522':'Um motociclista de capacete aparece acima das letras inclinadas. Faixas coloridas seguem a direção da moto.',
 '217':'Moedas transbordam de um carrinho de madeira sobre trilhos. A entrada da mina aparece iluminada ao fundo.'
}
for key,alt in changes.items():art[key]['desc']=alt
for n in [8,9,36,79,127]:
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
 track(t,n)
 d=j['site']
 item=next(v for v in pin.values()if v['domain']==d)
 payload.setdefault(d,{})[j['path']]=dict(x,art=a,id=j['id'],guard=item['targets'][j['path']],modified=stamp,words=words(t),digest=hashlib.sha256(t.encode()).hexdigest())
 print(n,d,words(t),len(body(x)))
assert len(payload)==5
(root/'second.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n','utf8',newline='\n')
