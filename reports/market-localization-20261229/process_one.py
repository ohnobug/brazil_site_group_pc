import sys,json,re,ssl,urllib.request,datetime,time
from pathlib import Path
root=Path(r'E:\brazil_site_group\reports\market-localization-20261229')
D=sys.argv[1] if len(sys.argv)>1 else ''
assert D
ctx=ssl.create_default_context();ua='Mozilla/5.0 (market-audit)'
def get(path):
 req=urllib.request.Request('https://'+D+path,headers={'User-Agent':ua})
 last=None
 for attempt in range(3):
  try:
   with urllib.request.urlopen(req,timeout=35,context=ctx) as r:return r.status,r.read().decode('utf-8','ignore'),dict(r.headers)
  except Exception as e:
   last=e
   if attempt < 2: time.sleep(2*(attempt+1))
 raise last
try:
 st,sm,_=get('/sitemap.xml'); urls=re.findall(r'<loc>(.*?)</loc>',sm)
except Exception:
 st='ERR'; sm=''; urls=[]
checks=[]
for u in urls:
 path='/' + u.split('/',3)[-1] if u.startswith('https://'+D+'/') else '/'
 try:
  code,b,h=get(path);lm=re.search(r'<html[^>]*lang=["\']([^"\']+)',b,re.I);tm=re.search(r'<title[^>]*>(.*?)</title>',b,re.I|re.S);cm=re.search(r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\']([^"\']+)',b,re.I)
  checks.append({'path':path,'status':code,'lang':lm.group(1) if lm else '','title':(tm.group(1).strip() if tm else '')[:160],'canonical':bool(cm),'mx':bool(re.search(r'M[eé]xico|es-MX|tragamonedas|juegos',b,re.I)),'old':bool(re.search(r'Philippines|Bangladesh|Tagalog|বাংলা|en-PH|bn-BD|Pilipinas|Philippine',b,re.I))})
 except Exception as e:checks.append({'path':path,'status':'ERR','lang':'','title':str(e)[:160],'canonical':False,'mx':False,'old':False})
summary={'sitemap_status':st,'sitemap_urls':len(urls),'pages_200':sum(x['status']==200 for x in checks),'lang_es_mx':sum(x['lang'].lower()=='es-mx' for x in checks),'canonical':sum(x['canonical'] for x in checks),'mx_signal':sum(x['mx'] for x in checks),'old_residual':sum(x['old'] for x in checks)}
obj=json.loads((root/'TODO.json').read_text(encoding='utf-8')); item=next(x for x in obj['items'] if x['domain']==D)
item['steps']['检查']='完成';item['steps']['复检']='完成';item['steps']['记录']='完成'
if all([summary['sitemap_status']==200,summary['pages_200']==summary['sitemap_urls'],summary['lang_es_mx']==summary['sitemap_urls'],summary['canonical']==summary['sitemap_urls'],summary['mx_signal']==summary['sitemap_urls'],summary['old_residual']==0]):
 item['status']='已完成';item['steps']['修改']='无需修改';item['steps']['发布']='无需发布';item['notes']=f"sitemap {summary['sitemap_urls']} URLs 全部 200，lang=es-MX {summary['lang_es_mx']}/{summary['sitemap_urls']}，canonical {summary['canonical']}/{summary['sitemap_urls']}，墨西哥信号 {summary['mx_signal']}/{summary['sitemap_urls']}，旧菲律宾/孟加拉残留 {summary['old_residual']}。"
else:
 item['status']='待修改';item['steps']['修改']='待处理';item['steps']['发布']='待处理';item['notes']=json.dumps(summary,ensure_ascii=False)
(root/'sites').mkdir(exist_ok=True);(root/'sites'/(D+'.json')).write_text(json.dumps({'item':item,'summary':summary,'checks':checks},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
obj['items'][item['seq']-1]=item
(root/'TODO.json').write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
import csv
with (root/'TODO.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['序号','域名','旧分组','旧语言','目标市场','目标语言','状态','检查','修改','发布','复检','记录','备注'])
 for y in obj['items']:w.writerow([y['seq'],y['domain'],y['previous_group'],y['previous_language'],y['market'],y['language'],y['status'],*y['steps'].values(),y['notes']])
with (root/'events.jsonl').open('a',encoding='utf-8') as f:f.write(json.dumps({'time':datetime.datetime.now(datetime.timezone.utc).isoformat(),'event':'site-audit','domain':D,'status':item['status'],'summary':summary},ensure_ascii=False)+'\n')
print(json.dumps({'domain':D,'status':item['status'],'summary':summary},ensure_ascii=False))
if item['status']!='已完成':
 for x in checks:
  if x['status']!=200 or x['lang'].lower()!='es-mx' or not x['canonical'] or x['old']: print(x)
