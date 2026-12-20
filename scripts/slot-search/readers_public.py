"""Verify public HTML and retain original counts for all four markets."""
from readers_input import *
from readers_audit import get
from concurrent.futures import ThreadPoolExecutor
import csv,sys,time
from readers_followup import corrections
changes=corrections(load('release2.json'))
dns=load('dns.json')
allowed=dict(ID='https://s6w5.zh1-j9.com?ch=12135',PH='https://e1x3g6k1.com?ch=77419',BD='https://f3u7c7k8.com?ch=13925',BR='https://y6s7.z9z4l8s8.com?ch=24446')
def verify(u):
 d,path=u.split('/',1);p=changes.get(u,{});v=plan[d]
 r=v['r']
 status,b=get(d,'/'+path)
 base=dict(u=u,market=r,http=status,changed=int(bool(p)),lang='',title='',h1='',path=p.get('path')or'',issues=[])
 fail=base['issues']
 if status!=200:fail.append('http');return base
 x=H.fromstring(b)
 title=txt(x.xpath('//title')[0])if x.xpath('//title')else''
 heads=[txt(h) for h in x.xpath('//h1')]
 lang=x.get('lang','')
 base.update(lang=lang,title=title,h1=' | '.join(heads))
 if lang.split('-')[-1]!=r:fail.append('region')
 if x.xpath('//link[@rel="canonical"]/@href')!=['https://'+u]:fail.append('canonical')
 if 'noindex'in ' '.join(x.xpath('//meta[@name="robots"]/@content')).lower():fail.append('noindex')
 if not any(t in b for t in ('data-website-id','stats.brasilgiro.com','statistics.js')):fail.append('stats')
 urls={e for e in x.xpath('//a/@href') if e.startswith(('https://','http://','//'))}
 extras={url for url in urls if url!=allowed[r] and not url.startswith(('https://'+d+'/','https://www.'+d+'/'))}
 if extras:fail.append('outside')
 base['extra']=sorted(extras)
 if p:
  if p['title']!=title:fail.append('title')
  if heads!=[p['h']]:fail.append('h1')
  if p['lang']!=lang:fail.append('lang')
  if p.get('path'):
   if p['path']not in x.xpath('//main//a/@href'):fail.append('link')
   if x.xpath('//meta[@name="description"]/@content')!=[p['desc']]:fail.append('description')
   if not x.xpath('//meta[@name="reading-path"]/@data-action'):fail.append('marker')
  if p['group']!='auto' and ('Elétricos'in b or '/carros?'in b):fail.append('navigation')
  if 'data-country-promotion="'+r+'"'not in b:fail.append('market')
  if p['group']=='portal'and r=='PH'and 'Basahin ang artikulo'in b:fail.append('ph')
 return base

def main():
 file=Path('public.json')
 if 'retry'in sys.argv:
  records=load(file)
  urls=[u for u,p in records.items() if p['issues']]
 else:
  records={}
  urls=[u for u in changes if u not in raw] + list(raw)
  if 'priority'in sys.argv:urls=list(changes)
 for i in range(2):
  with ThreadPoolExecutor(10 if not i else 4)as pool:
   for v in pool.map(verify,urls):records[v['u']]=v
  file.write_text(json.dumps(records,ensure_ascii=False),encoding='utf8')
  urls=[u for u,v in records.items() if v['issues']]
  print('checked',len(records),'issues',len(urls),collections.Counter(issue for u in urls for issue in records[u]['issues']),urls[:6],flush=True)
  if not urls:break
  time.sleep(1)
 with open('四市场发布复检.csv','w',encoding='utf-8-sig',newline='')as f:
  w=csv.writer(f)
  w.writerow(['市场','地址','本轮修改','HTTP','语言','标题','一级标题','站内阅读入口','复检'])
  for d,v in sorted(plan.items()):
   if d+'/' not in records and d in dns and dns[d]['google'].get('status')==3:
    w.writerow([v['r'],'https://'+d+'/','否','','','','','','clientHold / NXDOMAIN'])
  for u,v in sorted(records.items()):
   w.writerow([v['market'],'https://'+u,'是'if v['changed']else'否',v['http'],v['lang'],v['title'],v['h1'],v['path'],','.join(v['issues'])or'通过'])
if __name__=='__main__':main()
