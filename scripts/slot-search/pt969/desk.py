"""Read the public audit and draft queue. No candidate can self-approve or publish."""
from scale import *
from pathlib import Path
import psutil
from html import escape as esc
import unicodedata
def passed_note(txt):
 return bool(re.fullmatch(r'(?i)\s*(?:\*\*|__)?OK(?:\*\*|__)?[.!]?\s*',txt))
current_parts=set()
decisions=Path('six/report/decisions.json')
notes6=load(decisions)if decisions.exists()else {}
def assess(j,seen):
 status,n,title,note,x=assess_source(j,seen)
 decision=notes6.get(j['id'])
 if status=='待人工审读' and x and decision and hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True).encode()).hexdigest()==decision['sha']:
  msg='复审建议重写' if decision['decision']=='rejeitar' else '复审建议修改'
  return '待退修',n,title,msg+'。'+ ' / '.join(('全文' if num<0 else '第'+str(num+1)+'段')+' '+str(t) for num,t in decision['flags'])[:590],None
 return status,n,title,note,x
def assess_source(j,seen):
 k=j['id']
 if k in live:
  x=live[k];return '已上线',x['words'],x['titulo'],'已核实手机、电脑',None
 extra=R/'followup'/(k+'.json')
 if extra.exists():
  a=load(extra)
  if a.get('article'):
   x=a['article']
   hold=R/'hold'/(k+'.txt')
   ps={hashlib.sha256(norm(v).encode()).digest()for v in body(x)}
   if hold.exists() and hold.read_text('utf8').strip()!=a['source']:return '待退修',a['words'],x['titulo'],'已更新退修记录，需重新审核',None
   if not passed_note(a['review']) or issue(x,j) or ps&seen:
    return '待退修',a['words'],x['titulo'],issue(x,j) or ('跨站重复段落' if ps&seen else a['review']),None
   seen.update(ps)
   f=path(k,'approved')
   approved=f.exists() and load(f).get('sha256')==hashlib.sha256(extra.read_bytes()).hexdigest()
   return '已审待打包' if approved else '待人工审读',a['words'],x['titulo'],'已重写，须复核原退修意见。'+a['source'],x
 last=R/'reruns'/(k+'.json')
 if last.exists() and (R/'reruns'/(k+'-part.json')).exists() and load(last).get('words') and passed_note(load(last).get('note','')):
  if (R/'hold'/(k+'.txt')).exists():return '待退修',load(last)['words'],load(R/'reruns'/(k+'-part.json'))['titulo'],(R/'hold'/(k+'.txt')).read_text('utf8'),None
  x=load(R/'reruns'/(k+'-part.json'))
  ps={hashlib.sha256(norm(v).encode()).digest()for v in body(x)}
  if not issue(x,j)and not ps&seen:
   seen.update(ps)
   f=path(k,'approved')
   approved=f.exists() and load(f).get('sha256')==hashlib.sha256((R/'reruns'/(k+'-part.json')).read_bytes()).hexdigest()
   return '已审待打包' if approved else '待人工审读',load(last)['words'],x['titulo'],'复写通过初筛',x
 if last.exists() and load(last).get('words'):
  x=load(R/'reruns'/(k+'-part.json'))
  return '待退修',load(last)['words'],x['titulo'],load(last)['note'],None
 d=getdraft(k)
 if not d:
  if path(k+'-write','failed').exists():status='待重写'
  elif k in current_parts or (Path('parts')/(k+'-0.json')).exists()or path(k+'-0','parts').exists():status='半稿待补'
  else:status='待起草'
  return status,0,j['topic'],load(path(k+'-write','failed')).get('reason','') if status=='待重写' else '',None
 if not path(k,'review').exists():
  x=original(d)
  return '已起草待复核',words(' '.join(body(x))),x['titulo'],'需再次检查' if path(k+'-read','failed').exists() else '',None
 a=load(path(k,'review'));x=load(path(k,'revisions'));why=[z for z in a['flags'] if not passed_note(z)]
 txt=' '.join(body(x));digest=hashlib.sha256(txt.encode()).hexdigest()
 if (R/'hold'/(k+'.txt')).is_file():why.append((R/'hold'/(k+'.txt')).read_text('utf8'))
 if digest!=a['digest']:why.append('修改后须复核')
 if not why:
  ps={hashlib.sha256(norm(v).encode()).digest()for v in body(x)}
  if ps&seen:why.append('跨站重复段落')
  seen.update(ps)
 if why:return '待退修',a['words'],x['titulo'],' / '.join(why).replace('\n',' ')[:450],None
 approved=path(k,'approved')
 status='待人工审读'
 if approved.exists() and load(approved).get('sha256')==hashlib.sha256(path(k,'revisions').read_bytes()).hexdigest():
  status='已审待打包'
 return status,a['words'],x['titulo'],'',x
def atomic(file,txt):
 f=Path(file);tmp=f.with_suffix('.tmp'+str(os.getpid()))
 tmp.write_text(txt,'utf8',newline='')
 try:tmp.replace(f)
 except PermissionError:pass
def package(items):
 from batch import story
 signature=hashlib.sha256(json.dumps(items,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
 dest=R/'passed'/('reviewed-'+signature[:12]+'.json')
 if not items or dest.exists():return
 stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
 packet={}
 for k,x in items.items():
  j=lookup[k];d=j['site'];t=j['path'];txt=' '.join(body(x))
  assert k not in live and not issue(x,j) and gate(txt) and words(txt)>=1200
  info=next(v for v in pin.values()if v['domain']==d)
  row=dict(x,id=k,guard=info['targets'][t],art=[art[str(z)]for z in j['art']],words=words(txt),digest=hashlib.sha256(txt.encode()).hexdigest(),modified=stamp)
  assert story(row).count('<figure>')==2
  packet.setdefault(d,{})[t]=row
 save(dest,packet)
def report():
 refresh_public()
 current_parts.clear()
 current_parts.update(f.name[:12]for f in (R/'outlines').glob('*-0.json'))
 import io
 s=io.StringIO()
 w=csv.writer(s);w.writerow(['状态','站点','旧网址路径','正文词数','标题或选题','检查记录','编号'])
 seen={hashlib.sha256(norm(v).encode()).digest()for x in live.values()for v in body(x)}
 updated_art=load(P/'verified_art.json')
 counts=Counter();cards=[];reviews=[];candidates={};nwords=0
 latest={x['id']for rows in load(P/'twentyseventh.json').values() for x in rows.values()}
 for j in jobs:
  k=j['id'];d=j['site'];t=j['path']
  status,n,title,note,x=assess(j,seen)
  corrections=[art[str(i)]['title']for i in j['art'] if str(i) in updated_art]
  if corrections and status not in ('已上线','已审待打包','待起草'):
   note=('按新图注核对 '+', '.join(corrections)+'。'+note).strip()
  extra=R/'followup'/(k+'.json')
  if extra.exists() and load(extra).get('error') and status not in ('已上线','已审待打包'):
   note+=('。早期补写未通过 ' if path(k,'review').exists() else '。本次补写未通过 ')+load(extra)['error']
  counts[status]+=1
  w.writerow([("'"+v if isinstance(v,str) and v[:1]in('=','+','-','@')else v)for v in [status,d,t,n,title,note,k]])
  if status=='已上线':
   nwords+=n
   folder=next(f for f in ['public27','public26','public25','public24','public23','public22','public21','public20','public19','public18','public17','public16','public15','public14','public13','public12','public11','public10','public9','public8','public7','public6','public5','public4','public3','public2'] if verified_public(f,d,live[k]))
   prefix=folder+'/'+d.split('.')[0]+'-'+k+'-'
   cards.append((k in latest,f'<article><small>{esc(d)} · {n:,} 词</small><h3><a href="https://{d}{t}">{esc(title)}</a></h3><div class="view"><a href="{prefix}figure-1366.jpg"><img loading="lazy" src="{prefix}figure-1366.jpg" alt="电脑实拍"></a><a href="{prefix}figure-390.jpg"><img loading="lazy" src="{prefix}figure-390.jpg" alt="手机实拍"></a></div><p>查看首屏　<a href="{prefix}1366.jpg">电脑</a>　<a href="{prefix}390.jpg">手机</a></p></article>'))
  if status=='已审待打包':candidates[k]=x
  if x:
   reviews.append('<details><summary>'+esc(d+'　'+title+' · '+str(n)+' 词')+'</summary><p>'+esc(note)+'</p>'+''.join('<h3>'+esc(q['h'])+'</h3>'+''.join('<p>'+esc(p)+'</p>'for p in q['p'])for q in x['secoes'])+'</details>')
 assert sum(counts.values())==969
 atomic('969篇进度.csv','\ufeff'+s.getvalue())
 stamp=datetime.datetime.now().isoformat(timespec='seconds',sep=' ')
 full=sum(counts[q] for q in ['已上线','待退修','已起草待复核','待人工审读','已审待打包'])
 atomic('scaled/counts.json',json.dumps(dict(updated=stamp,complete_files=full,counts=counts),ensure_ascii=False))
 page='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>巴西图文 · 969 篇整改进度</title><style>
 body{max-width:1100px;margin:4% auto;background:#f3f6f6;font:16px/1.65 system-ui;color:#192f33;padding:0 4%}a{color:#075d5e;text-underline-offset:4px}header{padding:3%;background:#103e41;border-radius:14px;color:white}small{font-weight:650;letter-spacing:.04em}
 h1,h2,h3{line-height:1.3}header p{margin:0}article,details{background:white;padding:3%;margin:1em 0;border-radius:12px}.view{display:grid;grid-template-columns:3.2fr 1fr;gap:12px}img{width:100%}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin:15px 0}b{display:block;font-size:28px}section div{background:white;padding:.8em;border-radius:10px}article,details{overflow-wrap:anywhere}summary{cursor:pointer}details p{max-width:760px;margin:1em auto} @media(max-width:600px){.view{display:block}.view a+a img{width:70%;margin:16px 15%}}</style>'''
 page+=f'<header><small>PT-BR　/　5 个站点　/　{stamp} 本机时间</small><h1>巴西图文整改　{len(live)} / 969 已上线</h1><p>已有完整稿件文件 {full} 篇，含待退修和已上线内容。刷新查看最新快照。</p></header><section>'
 page+=''.join(f'<div>{q}<b>{counts[q]}</b></div>'for q in ('已上线','已审待打包','待人工审读','待退修','已起草待复核','半稿待补','待重写','待起草'))+'</section>'
 page+='<a href="969篇进度.csv">逐篇清单</a>　<a href="第二十七批发布及回退.md">版本记录</a>'
 if Path('第十批审核清单.csv').is_file():
  page+='　<a href="第十批审核清单.csv">第十批 7 篇复审</a>'
 page+=f'<h2>已上线 · {nwords:,} 个正文词，{len(live)*2} 张插图</h2><p>新批次排在前面。实拍拦截统计、外部脚本和广告请求。点击标题打开原网址，点击截图查看大图。</p>'+''.join(card for _,card in sorted(cards,key=lambda v:v[0],reverse=True))
 page+='<h2>待审阅的草稿</h2>'+(''.join(reviews) or '<p>暂无通过初检的候选稿。</p>')+'</html>'
 atomic('巴西图文进度.html',page)
 log.info('snapshot %s %s',full,dict(counts))
 package(candidates)
if __name__=='__main__':
 pid=int(Path('scale.pid').read_text().strip())
 while True:
  report()
  if '--once'in sys.argv:break
  try:alive=any('scale.py' in a for a in psutil.Process(pid).cmdline())
  except psutil.NoSuchProcess:alive=False
  try:retrying=any('revise_failed.py'in a for a in psutil.Process(int(Path('retry3.pid').read_text().strip())).cmdline())
  except psutil.NoSuchProcess:retrying=False
  try:editing=any('followup.py'in a for a in psutil.Process(int(Path('followup.pid').read_text().strip())).cmdline())
  except (psutil.NoSuchProcess,FileNotFoundError):editing=False
  try:restoring=any('resume_incomplete.py' in a for a in psutil.Process(int(Path('resume.pid').read_text().strip())).cmdline())
  except (psutil.NoSuchProcess,FileNotFoundError):restoring=False
  if not alive and not retrying and not editing and not restoring:break
  time.sleep(35)
