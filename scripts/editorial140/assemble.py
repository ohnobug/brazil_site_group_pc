"""Check the localized drafts before building the narrowly scoped CMS change set."""
import csv, json, re, html, unicodedata, hashlib, sys, statistics
from datetime import datetime, timezone
from pathlib import Path
from collections import Counter, defaultdict

base=Path(__file__).resolve().parents[2]/'reports'
out=base/'editorial-140-2026-12-14'
old=base/'regional-140-2026-12-14'
def read(p):
    return json.loads(p.read_text(encoding='utf8'))
def save(k,x):
    (out/(k+'.json')).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def plain(s):
    return ' '.join(html.unescape(re.sub('<[^>]+>',' ',s)).split())
def norm(s):
    s=unicodedata.normalize('NFC',s).casefold()
    return ' '.join(''.join(c if unicodedata.category(c)[0] in 'LMN' else ' ' for c in s).split())
def shingles(s):
    words=norm(s).split()
    return {hash(tuple(words[i:i+5])) for i in range(len(words)-4)}
def rates(s):
    # Normalize Brazilian, Indonesian and Bengali digits and decimal separators.
    return {float(n) for n in re.findall(r'(?<![\d.,])(\d+(?:[.]\d+)?)\s*%',s.replace(',','.')) if 80<=float(n)<100}
def clean(t):
    return ' '.join(t.split())
def escape(t):
    return html.escape(clean(t))
def para(t):
    return '<p>'+escape(t)+'</p>'
def heading(t):
    return '<h2>'+escape(t)+'</h2>'

profiles=list(read(old/'profiles.json').values())
articles={a['id']:a for a in read(old/'seed.json')['articles']}
drafts=read(out/'drafts.json')
required={k for k,a in articles.items() if a['slug']!='home'}
assert set(drafts)<=required and len(required)==1771
repairs={};edits={};unique=defaultdict(dict);postings=defaultdict(list)
size={};old_overlap=[];longest=0;words=[];examples=[];nearest=0;images=0
for key,x in sorted(drafts.items()):
    a=articles[key]
    if a['language']=='fil-PH':
        for section in x['sections']:
            section['heading']=re.sub(r'\bPalamunti\b','Palamuti',section['heading'])
    parts=[x['opening']]+[s['body'] for s in x['sections']]
    body=' '.join(parts)
    if re.search(r'[\x00-\x08\x0b-\x1f\x7f-\x9f\ufffd]|0{5,}\d|Ã[¡-¿]|Â[¡-¿]|â€|ï¿½|\\u00',' '.join([x['title'],x['summary']]+parts+[t['heading'] for t in x['sections']])):
        repairs[key]='Corrupted text or control characters. Return clean, properly encoded native words.'
    def redo(reason):
        repairs[key]=reason+' Use a new angle. Previous headline to avoid: '+x['title']
    for field,v in [('title',x['title']),('summary',x['summary'])]+[('paragraph',t) for t in parts if len(t)>115]:
        token=norm(v)
        if token in unique[field]:
            redo('This '+field+' was already used in another article.')
        unique[field][token]=key
    if norm(a['title'])==norm(x['title']) or norm(x['summary'])==norm(a['summary']):
        redo('Rewrite the headline and synopsis as well.')
    if re.search(r'\bsweep na pahamak\b|nagkomento ito na|\b(?:lorem ipsum|undefined|as an ai|chatgpt)\b|(?:\b(?:\w+)\.)+(?:com|net|org|br|xyz)\b|[\u3400-\u9fff]|https?://|[<>]|\*\*|#{2}|\[[^]]+\]\(',json.dumps(x,ensure_ascii=False),re.I):
        redo('Remove awkward literal translations, placeholder text, domains, links, and any markup. Write fluent idiomatic prose.')
    vocabulary={'id-ID':r'\b(yang|dan|tidak|atau|untuk|ke|itu|bisa|ada|dari|ini)\b',
                'pt-BR':r'\b(o|de|a|que|e|para|se|um|na|em)\b',
                'fil-PH':r'\b(ang|at|na|sa|ng|hindi|mga|kung|ito)\b'}
    language=a['language']
    if language in vocabulary and len(re.findall(vocabulary[language],body,re.I))<8:
        redo('Check the language. Use ordinary native vocabulary in every section.')
    if re.search(r'[\u0400-\u04ff\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u0900-\u0963\uac00-\ud7af]',body) or (language!='bn-BD' and re.search(r'[\u0980-\u09ff]',body)):
        redo('Remove stray words in unrelated writing systems.')
    if a['language']=='bn-BD' and len(re.findall('[\u0980-\u09ff]',body))<len(body)*.40:
        redo('Use Bengali script throughout, except for proper names.')
    if len(set(norm(s['heading']) for s in x['sections']))!=len(x['sections']):
        redo('Use different, concrete section headings.')
    if rates(json.dumps(x,ensure_ascii=False)) - rates(a['title']+' '+a['summary']+' '+plain(a['body'])):
        redo('Remove unsupported percentages including invented numerical examples. Use a qualitative comparison without rates or percentages.')
    grams=shingles(body)
    prior=shingles(plain(a['body']))
    ratio=len(grams&prior)/max(1,len(grams))
    old_overlap.append(ratio)
    if ratio>.15:
        redo('Too much wording is retained from the old article. Recompose with an independent case study.')
    matches=Counter()
    for g in grams:
        matches.update(postings[g])
        postings[g].append(key)
    size[key]=len(grams)
    for other,n in matches.items():
        score=n/max(1,min(size[key],size[other]))
        nearest=max(nearest,score)
        if score>.25:
            redo('The text resembles another draft. Change the format, argument and example.')
    words.append(len(body.split()))
    srcs=list(dict.fromkeys(re.findall(r'<img src="([^"]+)"',a['body'])))
    assert all(re.fullmatch('/regional140/source/[a-z0-9-]+/[a-z0-9]+[.](?:webp|png)',u) for u in srcs)
    def figure(i):
        return '<figure><img src="'+srcs[i]+'" loading="lazy" alt="'+escape(x['title'])+'"></figure>'
    text=para(x['opening'])
    for n,section in enumerate(x['sections']):
        if n<len(srcs):
            text+=figure(n)
            images+=1
        text+=heading(section['heading'])+''.join(para(t) for t in section['body'].split('\n') if t.strip())
    edits[key]=dict(title=clean(x['title']),summary=clean(x['summary']),body=text)
save('repairs',repairs)
summary=dict(required=len(required),received=len(drafts),missing=len(required-set(drafts)),repair=len(repairs),uniqueTitles=len(unique['title']),uniqueSummaries=len(unique['summary']),medianWords=statistics.median(words) if words else 0,minWords=min(words,default=0),maxOriginal5gramFraction=round(max(old_overlap,default=0),5),maxPair5gramOverlap=round(nearest,5),imagesInArticles=images)
print(json.dumps(summary))
if repairs or set(drafts)!=required:
    sys.exit(2)
lines=[]
for p in profiles:
    order=p['edition']['order']
    entries={v['id']:v for v in p['entries']}
    selected=sorted(order,key=lambda k:bool(entries[k].get('sharedText')))[:3]
    assert len(selected)==3 and len(set(selected))==3
    note=heading(p['ui']['intro'])
    for key in selected:
        url=entries[key]['path']
        assert re.fullmatch(r'/[a-zA-Z0-9/_-]+',url)
        note+='<h3><a href="'+escape(url)+'">'+escape(edits[key]['title'])+'</a></h3>'+para(edits[key]['summary'])
    edits[p['marker']]=dict(title=p['name'],summary=p['ui']['summary'],body=note)
    lines.append([p['domain'],p['country'],p['language'],len(entries)-1,1,'https://'+p['domain']+entries[selected[0]]['path'],edits[selected[0]]['title']])
assert set(edits)==set(articles) and len({a['body'] for a in edits.values()})==1911
stamp=datetime.now(timezone.utc).isoformat()
for item in edits.values():
    item['updatedAt']=stamp
save('edits',edits)
summary.update(homepages=140,siteCount=len(profiles),entries=len(edits),generatedAt=stamp,sha256=hashlib.sha256((out/'edits.json').read_bytes()).hexdigest())
save('quality',summary)
with (out/'sites.csv').open('w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f);w.writerow(['域名','地区','语言','文章数','首页数','抽查网址','新标题']);w.writerows(lines)
