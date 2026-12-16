"""Reconcile all public probes against the 615-site list. Run from the release archive."""
from pathlib import Path
from sample import read,HOSTS
from ship import PILOT
import json,csv,hashlib,collections,html,re,openpyxl
reg={'ID':'印尼','BD':'孟加拉国','BR':'巴西','PH':'菲律宾'}
sources={k:read(k+'-homes.json') for k in HOSTS}
plans={k:read(k+'-plan.json') for k in HOSTS}
public={v['url']:v for v in read('public.json')}
keys=list(openpyxl.load_workbook('keywords.xlsx',read_only=True).active.iter_rows(min_row=6,min_col=2,max_col=6,values_only=True))
lookup={x[0]:x[1] for x in keys}
count=collections.Counter()
sites=[];rows=[]
for k in HOSTS:
    raw=plans[k]
    verify=read(k+'-3-verify.json')
    assert verify['ok'] and verify['changed']==len(raw) and all(t[3] for t in read(k+'-browser.json'))
    skip=read(k+'-skip.json')
    ds=sorted(set(v['domain']for v in raw)-PILOT)
    for d,(a,_,h,*other) in sources[k].items():
        lang=re.search(r'<html[^>]+lang="([^"]+)"',h)[1]
        targets=[x for x in raw if x['domain']==d]
        status=skip[d] if d in skip else ('仅首页' if len(targets)==1 else '首页和内页')
        stage='' if not targets else (1 if d in PILOT else 2 if d in ds[:40] else 3)
        sites.append([reg[a],d,lang,status,stage,len(targets)])
        for t in targets:
            addr='https://'+d+t['path']
            check=public[addr]
            assert check['ok'] and check['status']=='200'
            count[t['keyword']]+=1
            rows.append([reg[a],lang,stage,status,'首页' if t['path']=='/' else '内页',addr,t['keyword'],lookup[t['keyword']],t['old'],t['title'],t['desc'],check['status']])
sites.append(['巴西','telamundo.com.br','', '按要求排除','',0])
assert len(sites)==len(set(r[1]for r in sites))==615
assert len(rows)==len(public)==len(set(x[9]for x in rows))==len(set(x[10]for x in rows))==1494
def export(name,head,data):
    with open(name+'.csv','w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f);w.writerow(head)
        for r in data:w.writerow(["'"+x if isinstance(x,str) and x.startswith(('=','+','-','@')) else x for x in r])
export('页面优化明细','市场 语言 批次 站点范围 页面类型 网址 对应词组（按主题） 中文释义 原标题 上线标题 上线摘要 公网状态'.split(),sorted(rows))
export('站群范围','市场 域名 语言 处理结果 批次 上线页数'.split(),sorted(sites))
export('关键词覆盖','市场 语言 词组 中文释义 类别 主匹配页数 状态'.split(),[[a,l,w,z,c,count[w],'已匹配' if count[w] else '本轮未作主词'] for w,z,a,l,c in keys])
print(len(sites),len(rows),len(count),collections.Counter(x[3]for x in sites),collections.Counter(x[2]for x in rows))
for f in Path('.').glob('*-plan.json'):print(f,hashlib.sha256(f.read_bytes()).hexdigest())
