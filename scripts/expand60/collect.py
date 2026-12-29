from access60 import *
from build import read,scope
import gzip,io,tarfile,collections
def pull_results():
 data=remote(0,'cd /opt/brazil-traffic-report/audits/expand60-1229 && tar czf - *.results untouched.jsonl un[2345].jsonl deployed*.txt')
 with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as t:
  for member in t:
   if member.name.endswith(('.results','.jsonl','.txt')) and '/' not in member.name:
    Path(member.name).write_bytes(t.extractfile(member).read())
def results():
 a={}
 for f in ['static','alt','harbor','harbor2','br100','br100b','main','main2','retry','retry2','retry3']:
  if Path(f+'.results').exists():
   for x in map(json.loads,read(f+'.results').splitlines()):
    a[x['domain']]=x
 for r in map(json.loads,read('untouched.jsonl').splitlines()):
  a[r['domain']]=dict(domain=r['domain'],sm=len(r['urls']),ok=0,errors=r['issues'],missing=[],expected=0)
 for name in ['un2','un3','un4','un5']:
  if Path(name+'.jsonl').exists():
   for r in map(json.loads,read(name+'.jsonl').splitlines()):
    d=r['domain']
    if d in a and not r['issues'] and not scope[d]['add']:
     a[d]=dict(domain=d,sm=len(r['urls']),ok=0,errors=[],missing=[],expected=0)
 return a
def bad(d,r):
 return r['errors'] or r['missing'] or r['sm']<60 or r['ok']!=scope[d]['add']
if __name__=='__main__':
 pull_results()
 a=results()
 print(len(a),sum(q['ok'] for q in a.values()),len(set(scope)-a.keys()),collections.Counter(x['sm'] for d,x in a.items() if scope[d]['add']))
 print('bad',len([d for d,x in a.items() if bad(d,x)]))
 for d,x in [(d,x) for d,x in a.items() if bad(d,x)][:10]:print(d,x['ok'],x['sm'],str(x['errors'])[:118],len(x['missing']))

