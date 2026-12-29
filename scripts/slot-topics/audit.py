from change import *
import csv,re,collections,math
from slotguide import digest
def check_content():
 prev=json.loads(Path('batch.json').read_text(encoding='utf8'))
 rows=[];errors=[];seen=set();shape=collections.Counter()
 for d,s in batch.items():
  lang=s['locale'];src=s['items'];assert len(src)==s['add']-(40 if d=='pixeltelabr.com' else 0)
  for a,o in zip(src,prev[d]['items']):
   assert digest(o)==a['before'] and digest(a)==a['after'] and a['path']==o['path'] and a['id']==o['id'] and a['id'].startswith('ex60_')
   assert a['title'] not in seen
   seen.add(a['title'])
   assert {'pt-BR':'caça-níque','es-MX':'tragamonedas','id-ID':'slot'}[lang] in a['title'].lower()
   assert not any(k in a['body'] for k in ['http:', 'https:', '<script', 'onclick=', 'href=', 'src='])
   tabs=[]
   for tab in re.findall('<tbody>(.*?)</tbody>',a['body']):
    m=[re.findall('<br>([A-Z])</td>',tr) for tr in re.findall('<tr>(.*?)</tr>',tab)]
    assert len(m) in (3,4,5) and all(len(x)==5 for x in m)
    tabs.append(m)
   m=tabs[0];t=a['topic'];shape[t]+=1
   c=collections.Counter(''.join(''.join(row) for row in m))
   if t==0:assert c['A']==5 and all(col.count('A')==1 for col in zip(*m))
   if t==1:assert c['W']==1 and c['S']==2 and c['A']==4
   if t==2:assert c['S']==3 and sum('S' in col for col in zip(*m))==2
   if t==3:
    counts=[col.count('A') for col in zip(*m) if 'A' in col]
    assert len(counts)>=3 and ' × '.join(map(str,counts))+' = '+str(math.prod(counts)) in a['body']
   if t==4:
    from collections import deque
    remaining={(i,j) for i,row in enumerate(m) for j,x in enumerate(row) if x=='A'}
    sizes=[]
    while remaining:
     queue=deque([remaining.pop()]);n=0
     while queue:
      i,j=queue.popleft();n+=1
      for q in ((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
       if q in remaining:queue.append(q);remaining.remove(q)
     sizes.append(n)
    assert sorted(sizes) in ([1,5],[1,6])
   if t==5:
    for first,nextcol in zip(zip(*m),zip(*tabs[1])):
     assert tuple(x for x in first if x!='A')==nextcol[first.count('A'):]
   if t==6:assert c['F']==1 and c['A'] in (3,4)
   if t==7:assert c['S']==3 and sum('S' in col for col in zip(*m))==3
   if t==8:assert list('BAAAA') in m
   rows.append([d,lang,a['title'],'https://'+d+a['path'],['赔付线','Wild 百搭','Scatter 触发','多路组合','成组消除','连消下落','倍数计算','免费旋转','判定方向'][t],a['id']])
 assert len(rows)==4535
 print('checked',len(rows),shape)
 with open(root/'slot-pages.csv','w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(['域名','语言','标题','页面网址','题型','内容编号']);w.writerows(rows)
def fetch():
 r=remote(0,'cd '+dirs[0]+' && tar czf - *.results')
 with tarfile.open(mode='r:gz',fileobj=io.BytesIO(r)) as arc:
  for m in arc:
   if re.fullmatch(r'[a-z0-9]+\.results',m.name):
    (root/m.name).write_bytes(arc.extractfile(m).read())
def tally():
 a={}
 for name in ['static','harbor','main','profiles','profiles2','profiles3','profiles4','retry','retry2','retry3']:
  p=root/(name+'.results')
  if not p.exists():continue
  rows=list(map(json.loads,p.read_text().splitlines()))
  print(name,len(rows),sum(r['ok'] for r in rows))
  for r in rows:a[r['domain']]=r
 bad=[d for d,r in a.items() if r['ok']!=len(batch[d]['items']) or r['errors'] or r['sm']<60 or r['missing']]
 print(len(a),sum(x['ok'] for x in a.values()),len(bad))
 for d in bad[:5]:print(d,a[d]['sm'],str(a[d]['errors'])[:125])
 return a,bad
if __name__=='__main__':
 import math
 check_content()

