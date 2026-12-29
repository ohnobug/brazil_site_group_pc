import collections,csv,json,time,os,hashlib,datetime,sys
from pathlib import Path
here=Path(__file__).resolve().parent
base=here/'todo'
def atomic(p,v):
 t=p.with_suffix('.tmp-'+str(os.getpid()))
 t.write_text(v,'utf8')
 os.replace(t,p)
def record(d,step,evidence):
 p=base/'sites'/(d+'.json')
 j=json.loads(p.read_text('utf8'))
 assert j['domain']==d
 event={'time':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),'domain':d,'stage':step,'proof':evidence}
 with (base/'events.jsonl').open('a',encoding='utf8') as f:
  print(json.dumps(event,ensure_ascii=False),file=f,flush=True);os.fsync(f.fileno())
 j['status']=step;j['evidence'].append(event)
 atomic(p,json.dumps(j,ensure_ascii=False,indent=1))
def update():
 queue=json.loads((base/'queue.json').read_text('utf8'));assert len(set(queue))==len(queue)==600
 states=[json.loads((base/'sites'/(d+'.json')).read_text('utf8')) for d in queue]
 c=collections.Counter(x['status'] for x in states)
 lines=['# 600 站逐站处理清单','','本地目录为 E:/brazil_site_group/reports/expand60-20261229/full615/todo。每站的原始问题和后续验收记录保存在 sites/域名.json，更新先写 events.jsonl，再原子替换站点文件。','', '　'.join(f'{k} {n} 站' for k,n in c.items()),'', '「路径已复检」表示本轮路径修复完成。无正文图需要匹配对应语言及主题的已核实本地素材。带历史 404 的旧网址需要单独判定是否应恢复。','','[检查底稿](../out/index.html) · [逐页清单](../out/needs-image.csv) · [逐站清单](TODO.csv)','','## 站点顺序','']
 with (base/'TODO.tmp').open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(['序号','域名','市场','状态','内容页','初查无图','初查图片404','疑似空白','历史网址404','最近记录','记录文件'])
  for j in states:
   d=j['domain'];n=collections.Counter(j['stats']);st=j['status'];link='sites/'+d+'.json';done=st in ('路径已复检','本轮未发现缺图','正文已补图并复检')
   lines.append('- ['+('x' if done else ' ')+'] '+str(j['seq'])+'. ['+d+']('+link+') · '+j['region']+' · '+st+' · 初查无图 '+str(n['无正文图'])+' · 图片失效 '+str(n['图片失效'])+' · 疑似空白 '+str(n['疑似空白'])+' · 历史 404 '+str(n['bad']))
   w.writerow([j['seq'],d,j['region'],st,n['story'],n['无正文图'],n['图片失效'],n['疑似空白'],n['bad'],j['evidence'][-1]['time'] if j['evidence'] else '',link])
 os.replace(base/'TODO.tmp',base/'TODO.csv')
 atomic(base/'TODO.md','\n'.join(lines)+'\n')
 print(c,flush=True)
if __name__=='__main__':update()

