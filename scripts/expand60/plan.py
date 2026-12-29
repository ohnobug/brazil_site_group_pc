import json,collections
from pathlib import Path
read=lambda name:Path(name).read_text(encoding='utf8')
prev=json.loads(read('../kw-expand-20261226/out/gen-report.json'))['per_site']
initial={x['domain']:x for x in map(json.loads,read('initial.jsonl').splitlines())}
dbs=[{r[0]:r[1:] for r in (x.split('\t') for x in read('sites%d.tsv'%i).splitlines())} for i in range(2)]
base=json.loads(read('baseline.json'))
def stack(d):
 if d=='telamundo.com.br':return 'tel'
 g=prev.get(d,{}).get('grp')
 if g=='unattributed':return 's200'
 if g=='cont-b100':return 'b100'
 return 'main' if d in dbs[0] else 'harbor' if d in dbs[1] else 'other'
if __name__=='__main__':
 print(len(initial),[d for d,x in initial.items() if x['issues']])
 print(collections.Counter((stack(d),prev.get(d,{}).get('grp')) for d,x in initial.items() if len(x['urls'])<60))
 print(sum(max(60-len(x['urls']),0) for x in initial.values()))
 for d,x in initial.items():
  n=len(x['urls'])
  if n<60 and (n!=base[d][-1] or d not in prev):
   print(d,stack(d),n,base[d][-1],(dbs[0].get(d) or dbs[1].get(d) or [''])[:6],x['urls'][:2])
 print([(d,len(x["urls"])) for d,x in initial.items() if d.endswith('.id')])
