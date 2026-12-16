"""Read-only public HTTPS verification. Never execute ads or load the analytics client."""
from pathlib import Path
from sample import read,HOSTS
import subprocess,concurrent.futures,json,time,sys
def check(x):
    d,u=x['domain'],x['path']
    url='https://'+d+u
    status=''
    for n in range(3):
        p=subprocess.run(['curl.exe','--silent','--compressed','--max-time','18','--proxy','http://127.0.0.1:7891','-A','SiteOwner-LinkCheck/1.0','-w','\n%{http_code}',url],capture_output=True)
        text,_,status=p.stdout.decode('utf-8','replace').rpartition('\n')
        ok=status=='200' and text.count('data-slot-reading="1"')==1 and all(v in text for v in x['replace'].values()) and 'href="'+url+'"' in text[:5000] and 'data-country-promotion=' in text
        if ok:break
        time.sleep(1+n)
    return dict(url=url,ok=ok,status=status,panel=text.count('data-slot-reading="1"'),title=list(x['replace'].values())[0] in text,curl=p.returncode)
if __name__=='__main__':
    groups=[k for k in HOSTS if k in sys.argv]
    plan=sum([read(k+'-plan.json')for k in groups or HOSTS],[])
    if 'retry' in sys.argv or groups:
        previous={x['url']:x for x in read('public.json')}
        if 'retry' in sys.argv:
            plan=[x for x in plan if not previous['https://'+x['domain']+x['path']]['ok']]
    else:previous={}
    with concurrent.futures.ThreadPoolExecutor(12) as pool:
        for i,row in enumerate(pool.map(check,plan)):
            previous[row['url']]=row
            if i%100==99:print(i+1,len(plan),sum(not t['ok'] for t in previous.values()),flush=True)
    Path('public.json').write_text(json.dumps(list(previous.values())),'utf8')
    print(len(previous),sum(not r['ok'] for r in previous.values()))
