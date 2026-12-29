from tracker import *
import csv
def refresh():
 queue=json.loads((base/'queue.json').read_text('utf8'))
 S={d:json.loads((base/'sites'/(d+'.json')).read_text('utf8')) for d in queue}
 statuses=collections.Counter(v['status'] for v in S.values())
 verified={d for d,v in S.items() if v['status'] in ('路径已复检','正文已补图并复检')}
 assert len(verified)==200
 o=here/'out'
 arts=list(csv.reader((o/'needs-image.csv').open(encoding='utf-8-sig')))
 with (base/'remaining.csv').open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(arts[0]);w.writerows(r for r in arts[1:] if r[0] not in verified)
 ui=json.loads((o/'ui.json').read_text('utf8'))
 for x in ui[0]:
  d=x[0];x.append(S[d]['status']);x.append(S[d]['seq']);x.append(len(S[d]['evidence']))
 ui[0].sort(key=lambda x:({'待补图':0,'待核旧址':1,'路径已复检':2,'本轮未发现缺图':3}.get(x[-3],0),x[-2]))
 tpl=(o/'template.html').read_text('utf8')
 t=tpl.replace('历史文章图片复检 · 600 站','600 站待办 · 处理进度').replace('图片复检　/','处理进度　/').replace('600 个站的历史文章配图','600 站逐站待办').replace('文章及游戏详情<strong>52,094</strong><small>按域名和最终路径去重','已修复并复检<strong>200 站</strong><small>2,400 页已更正资源路径').replace('没有正文图<strong class=red>4,053</strong><small>66 站 · 运行封面脚本后','等待补图<strong class=red>66 站</strong><small>4,053 页无图 · 另有 2 页疑似空白').replace('引用了失效图片<strong class=red>2,400</strong><small>200 站 · 均多拼一层 jogos','仅待核旧址<strong>12 站</strong><small>另有 3 个待补图站也有旧址异常').replace('疑似纯色图<strong>2</strong><small>1 站 · 3 处引用需人工确认','本轮未发现缺图<strong>322 站</strong><small>仅表示本轮图片检查范围')
 t=t.replace('266 个站有 6,455 页需要处理','下一批从 '+ui[0][0][0]+' 开始').replace('2,400 个错误图片地址对应的同站文件均能打开。清单保留了当前地址和正确路径候选，尚未改动线上页面。另有 37,681 页已有配图，7,958 页依赖脚本补图。','52,094 个内容页已检查。200 站的 2,400 个页面均已修正同站路径，公网访问、图片、脚本和样式已复检。@@FIX@@初查另有 7,958 页依赖脚本补出封面。')
 t=t.replace('href="','href="../out/').replace('<a href="../out/needs-image.csv">需处理页面 ↓</a>','<a href="remaining.csv">待补图与空白图 ↓</a><a href="TODO.csv">逐站待办 ↓</a><a href="TODO.md">复选清单 ↗</a><a href="../out/index.html">初查底稿 ↗</a>').replace('全部内容页 ↓','初查内容页 ↓').replace('逐站汇总 ↓','初查汇总 ↓')
 t=t.replace('<option value="p">需要处理</option>','<option value="p">所有待办</option><option value="ok">路径已复检</option><option value="na">本轮未发现缺图</option>').replace('失效图片</option>','初查失效图片</option>').replace('>需处理</th>','>状态</th>').replace('>失效</th>','>初查失效</th>').replace("f=='p'?r[5]+r[6]+r[7]:r[+f]","f=='p'?+r[14].startsWith('待'):f=='ok'?+(r[14]=='路径已复检'):f=='na'?+(r[14]=='本轮未发现缺图'):r[+f]")
 t=t.replace('r[1],r[4],r[5]+r[6]+r[7]','r[1],r[4],r[14]').replace('if(v&&i==2)','if(i==2&&v.startsWith("待"))').replace("r[4]+' 个内容页 · '+data.length+' 个需处理 · '","r[14]+' · '+r[4]+' 个内容页 · 初查 '+data.length+' 个问题 · '")
 t=t.replace("tag.textContent=st;","tag.textContent=r[14]=='路径已复检'?'已修复':st;").replace('同站可用路径','修正后路径')
 t=t.replace("$('items').replaceChildren();","$('items').replaceChildren();let rec=document.createElement('a');rec.href='sites/'+d+'.json';rec.textContent='查看该站完整记录 ↗';rec.target='_blank';$('items').append(rec);")
 t=t.replace('@@BROWSER@@','600 站的 1,177 个样本，共 2,354 次').replace('@@DATA@@',json.dumps(ui,ensure_ascii=False).replace('<','\\u003c'))
 check=(o/'verified.csv').exists()
 if check:t=t.replace('@@FIX@@','发布后已完成 4,800 次双端浏览器回放。').replace('<a href="remaining.csv">','<a href="../out/verified.csv">双端验收 ↓</a><a href="remaining.csv">')
 else:t=t.replace('@@FIX@@','')
 atomic(base/'index.html',t)
 print(statuses)
if __name__=='__main__':refresh()

