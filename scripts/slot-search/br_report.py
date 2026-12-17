from br_ship import select,read,Path,json
from br_sources import refs
from lxml import html
from collections import Counter
import csv
def write(name,fields,rows):
 with Path(name+'.csv').open('w',encoding='utf-8-sig',newline='')as f:
  w=csv.writer(f)
  w.writerow(fields)
  for r in rows:w.writerow(["'"+x if isinstance(x,str)and x.startswith(('@','+','-','='))else x for x in r])
data=read('final.json')
public=dict(read('public-3.json'))
assert len(public)==363 and not any(public.values())
which={}
for stage in [1,2,3]:
 for k in ['asia','new']:
  for item in select(k,stage):which.setdefault(item['d'],stage)
rows=[]
for x in data:
 url='https://'+x['d']+x['u']
 assert url in public
 if x['new']:assert 'https://'+x['d']+'/sitemap.xml' in public
 obj=html.fromstring(x['content'])
 paras=obj.xpath('//article//p[not(@class or @style) and not(a)]') if x['new'] else obj.xpath('//p[not(@style)]')
 rows.append([x['d'],which[x['d']],'新文章' if x['new']else '扩写',x['w'],x['anchor'],url,'通过',sum(len(t.text_content().split()) for t in paras),*[refs[k][0]for k in x['refs']]])
print('pages',len(rows),len(set(x[0]for x in rows)),Counter(x[2]for x in rows))
print('body words',sum(x[7] for x in rows),min(x[7]for x in rows if x[2]=='新文章'),max(x[7]for x in rows if x[2]=='新文章'))
write('文章与来源',['域名','首次上线批次','类型','关联搜索词','新文章标题或新增小标题','页面','公网复核','新增正文词数（空格分词）','资料一','资料二'],sorted([x+[None]*(10-len(x))for x in rows],key=lambda r:(r[2]=='扩写',r[0])))
previous=read('../google-longtail-20261217/data.json')
count=Counter(r[3]for r in rows)
overview=[]
for index,label in [(1,'Google 主题联想'),(2,'Google 品牌联想'),(4,'竞站标题候选')]:
 for r in previous[index][5]:
  q=r[1]if index==2 else r[0]
  intent=r[2] if index in [1,2]else r[1]
  selected=[v for v in rows if v[3]==q]
  why='已按意图匹配' if selected else '竞品品牌词，未采用' if index==2 else '仅标题线索，未采用' if index==4 else '未作本轮主词'
  overview.append([label,q,intent,why,len(selected),sum(v[2]=='新文章' for v in selected),selected[0][5] if selected else ''])
assert sum(r[4]for r in overview)==len(rows)
write('逐词覆盖',['来源','葡语原词','中文意图','处理结果','对应文章数','其中新增','示例页面'],overview)
print('keywords',len(overview),len(count),count.most_common(6))
