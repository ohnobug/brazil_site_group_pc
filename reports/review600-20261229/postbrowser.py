from resources import *
import csv,os,shutil
jobs=collections.defaultdict(list)
for row in list(csv.reader(open('out/articles.csv',encoding='utf-8-sig')))[1:]:
 if row[4]=='图片失效':jobs[row[0]].append(urlsplit(row[3]).path)
assert len(jobs)==200
Path('review').mkdir(exist_ok=True)
def one(d):
 s=session(d);lst=[]
 for u in jobs[d]:
  f=Path('review')/(key(d+u)+'.gz')
  if not f.exists():
   for i in range(3):
    try:
     st,b,p,ct,h=req(s,d,u,False)
     assert st==200 and b'src="/media/' in b and b'../media/' not in b and b'src="/app.js"' in b
     f.write_bytes(gzip.compress(b,compresslevel=1));break
    except Exception as e:time.sleep(.8+i*1.3)
  if f.exists():lst.append([d,u,key(d+u),'fixed'])
 print(d,len(lst),flush=True)
 return lst
with cf.ThreadPoolExecutor(20) as pool:
 done=list(pool.map(one,jobs))
out=sum(done,[])
print('total',len(out),flush=True)
json.dump(out,open('web/fixed.json','w'))

