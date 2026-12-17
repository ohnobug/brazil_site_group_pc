# Check every article, including same-story aliases not listed in the sitemap.
from collections import Counter
import subprocess,json,re,html,urllib.parse as url
def host(v):
 try:return (url.urlsplit(html.unescape(v.strip())).hostname or '').lower().removeprefix('www.')
 except ValueError:return 'invalid'
def api(d):
 return json.loads(subprocess.check_output(['curl','--noproxy','*','--max-time','100','-fsS','--resolve',d+':443:127.0.0.1','https://'+d+'/api/content']))
for d in ['brasilgiro.com','mapadosslots.com.br']:
 data=api(d)
 urls=Counter();tags=Counter();examples={};scripts=0
 for a in data['articles']:
    src=a.get('sourceUrl','')
    if host(src):urls[host(src)]+=1
    b=a['body']
    if re.search(r'(?i)<script\b|on(?:click|submit)\s*=|(?:location|window\.open)\s*[.(=]|javascript:',b):scripts+=1
    for tag,raw in re.findall(r'''(?i)\b(href|action|formaction|data-href|data-url|data-link|src)\s*=\s*["']?([^"'\s<>]+)''',b):
        h=host(raw)
        if not h or h==d:continue
        tags[(tag,h)]+=1
        examples.setdefault((tag,h),a['slug'][:100])
 print(json.dumps(dict(domain=d,count=len(data['articles']),sources=urls,scripts=scripts,targets=[[t,h,n,examples[t,h]]for(t,h),n in tags.items()])),flush=True)
 del data
