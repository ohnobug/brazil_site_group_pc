"""Path-scoped local reading notes, built from reviewed origin and upstream snapshots."""
import base64, hashlib, html, json, re
from pathlib import Path
from lxml import html as H
from discovery_home import home, seen
from discovery_text import brief, FOREIGN

load=lambda p:json.loads(Path(p).read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
version='country-discovery-20261219'
conf='06-'+version+'.conf'
keys=('asia','br','new')
tips={
 'PH':'An example from another country does not establish availability in the Philippines. Check the country and date stated in the original document.',
 'ID':'Untuk pembaca Indonesia, periksa tanggal dan wilayah dokumen. Contoh dari luar negeri tidak memastikan layanan itu tersedia di Indonesia.',
 'BD':'বাংলাদেশ থেকে পড়লে উৎসের তারিখ ও দেশ আগে দেখুন। অন্য দেশের কোনো উদাহরণ থেকে বাংলাদেশে সেবাটি চালু আছে কি না জানা যায় না।'}
def fragment(s,tag):
    return re.search('<'+tag+r'\b[^>]*>.*?</'+tag+'>',s,re.S)[0]
def head(s):
    start=s.index('<meta name="viewport"')
    stop=s.index('</head>')+7 if '</head>' in s else s.index('<link rel="stylesheet"',start)
    return s[start:stop]
def meta(s,title,p,lang,brand):
    esc=html.escape
    s,n=re.subn(r'<title>.*?</title>',lambda _: '<title>'+esc(title)+'</title>',s,flags=re.S)
    assert n==1
    def attr(m):
        return m[1]+esc(title if m[2]=='title' else p)+'"'
    s=re.sub(r'(<meta (?:name|property)="(?:og:|twitter:)?(title|description)" content=")[^"]*"',attr,s)
    def ld(m):
        o=json.loads(m[2])
        o['inLanguage']=lang
        if o.get('@type')=='WebSite':o['name']=brand
        elif 'name'in o:o['name']=title
        if 'headline'in o:o['headline']=title.rsplit(' | ',1)[0]
        o['description']=p
        return m[1]+json.dumps(o,ensure_ascii=False).replace('<',r'\u003c')+'</script>'
    return re.sub(r'(<script type="application/ld\+json">)(.*?)</script>',ld,s,flags=re.S)
def content(node):
    return ' '.join(node.text_content().split())
def advice(t,h,p,x):
    choices=[content(j) for j in x.xpath('.//article//h2')]
    short=[q for q in choices if 10<=len(q)<=73 and not FOREIGN.search(q)
        and not re.search(r'(?i)\.com|[a-z]\d|\d[a-z]|[a-z]\.[a-z]|https:|bonus|daftar|jackpot|bônus|claim|বোনাস|অফার|login|\$|%',q)]
    if not short or not t['u'].startswith(('/guides/','/mobile/','/games/','/articles/')):return p
    q=next((w for w in short if re.search(r'(?i)verif|check|limit|edition|version|example|যাচাই|সংস্করণ|উদাহরণ',w)),short[0])
    if q.casefold() in h.casefold():return p
    return p+{'BD':f' আরও পড়ুন “{q}” অংশে।','PH':f' See “{q}” below.','ID':f' Lihat bagian “{q}” di bawah.'}[t['r']]
def body(t,x,h,p,byurl):
    h1=x.find('.//h1')
    intro=h1.getnext()
    assert intro.tag=='p' and not len(intro) and not len(h1)
    h1.text=h
    h1.set('data-reading-note','19')
    intro.text=advice(t,h,p,x)
    r=t['r']
    for item in x.xpath('.//*[@class="story-copy"]'):
        a=item.find('h3/a')
        if a is None:continue
        summary=item.find('p')
        k=t['d']+a.get('href','')
        old=content(a)
        if k in byurl:
            a.text,copy=byurl[k]
        elif FOREIGN.search(content(item)):
            copy=tips[r]
            if FOREIGN.search(old):
                a.text={'ID':'Catatan sumber','PH':'Source example','BD':'উৎসের উদাহরণ'}[r]+' · '+h
        else:continue
        if summary is not None and not len(summary):summary.text=copy
        for img in item.getparent().xpath('.//img'):
            if img.get('alt')==old:img.set('alt',a.text)
    for el in x.xpath('./aside[@class="i-source-note"]|.//header/p[@class="i-source-note"]'):
        x.append(el)
    entries=x.xpath('.//article[not(@class="story")]')
    if entries:
        entry=entries[0]
        sub=entry.find('div[@class="r-prose"]')
        if sub is not None:entry=sub
        label=H.Element('p',style='padding:.65em .9em;border-inline-start:3px solid currentColor;font-size:.92em;line-height:1.55')
        label.text=tips[r]
        entry.insert(0,label)
    return H.tostring(x,encoding='unicode',method='html')
def homepage(s,h,p,lang):
    f=re.search(r'<footer\b[^>]*>',s)[0]
    return ('<section data-country-note="19" lang="'+lang+'" style="display:block;box-sizing:border-box;grid-column:1/-1;width:min(92%,68rem);margin:1.2rem auto;padding:1rem 0;border-top:1px solid currentColor;text-align:start;overflow-wrap:anywhere">'
      '<h2 style="font:inherit;font-weight:700;line-height:1.3;margin:0 0 .5rem;color:inherit;font-size:1.28rem">'+html.escape(h)+'</h2>'
      '<p style="font:inherit;color:inherit;line-height:1.6;margin:0;max-width:74ch">'+html.escape(p)+'</p></section>'+f)
def build():
    rep=Path.cwd().parent
    us=rep/'us-local-20261219'
    path=us/'asian-check.json'
    assert sha(path.read_bytes())=='755b57028b0c9d54bb11a30f122b433f1666c4face454b00471d75935fb4d260'
    v=load(path)[:344]
    plan=load(rep/'market-20261218/plan.json')
    raw={u:q for k in keys for u,q in load(k+'-raw.json').items()}
    seen.clear()
    homes={d+'/':home(d,plan[d]) for d in sorted(plan) if d+'/'in raw}
    inner={t['d']+t['u']:t for t in v}
    byurl={u:brief(i,t)for i,(u,t)in enumerate(inner.items())}
    titles=load(us/'titles.json')
    check=[(i['iso'],homes.get(i['d']+'/',[i['key']])[0].casefold().strip()) for i in titles]
    assert len(set(check))==len(titles)==614
    assert len(homes)==168 and len(inner)==344
    edits={}
    for url in sorted(set(homes)|set(inner)):
        a,b=raw[url]
        d,path=url.split('/',1)
        assert re.fullmatch(r'[a-z0-9.-]+/[a-z0-9/-]*',url) and d!='telamundo.com.br'
        m=plan[d]
        r,lang=m['r'],m['iso']
        if not path:
            h,p,brand=homes[url]
            source=re.search(r'<footer\b[^>]*>',a)[0]
            target=homepage(b,h,p,lang)
            # Existing regional reading indexes consume the opening footer token.
            # Use an independent anchor, preserving all earlier inserts.
            if m['k']=='asia' or (m['k']=='new' and r=='BR'):
                note=target[:-len(source)]
                source='</p></aside>' if '</p></aside>' in a else '</footer>'
                target=source+note
                if source=='</footer>':
                    if r=='ID':
                        # The existing main replacement consumes </main> and the next
                        # filter uses <footer. Keep its full reading panel in between.
                        source='</div>\n<footer'
                        panel=b.split('</main></div>\n',1)[1].split('<footer',1)[0]
                        assert panel.startswith('<section data-slot-reading=') and '<script'not in panel
                        target='</div>\n'+note+panel+'<footer'
                    else:
                        source={'girodoce.com':'</p></details>',
                                'slotsdebossa.com':'</h3></div></a></div></section>',
                                'faroldoslots.com.br':'</div>\n\n</main>'}[d]
                        assert source in b
                        target=source+note
        else:
            t=inner[url]
            brand=html.unescape(m['title']).split(' | ')[-1].split(' · ')[-1]
            h,p=byurl[url]
            assert t['r']==r and not FOREIGN.search(h+' '+p),(url,h)
            x=H.fromstring(fragment(b,'main'))
            links=x.xpath('.//a/@href')
            images=x.xpath('.//img/@src')
            source=fragment(a,'main')
            target=body(t,x,h,p,byurl)
            y=H.fromstring(target)
            assert sorted(links)==sorted(y.xpath('.//a/@href')) and all(l.startswith(('/','#'))and not l.startswith('//') for l in links)
            assert sorted(images)==sorted(y.xpath('.//img/@src'))
        title=h+' | '+brand
        to=meta(head(b),title,p,lang,brand)
        assert 'https://'+url+'"' in to and html.escape(p) in to and head(a) in a,url
        assert all(a.count(j)==1 for j in [head(a),source])
        assert re.findall(r'data-website-id="(.*?)"',head(b))==re.findall(r'data-website-id="(.*?)"',to)
        edits[url]=dict(k=m['k'],region=r,lang=lang,title=title,desc=p,h=h,
            old=html.unescape(fragment(b,'title')[7:-8]),raw=sha(b.encode()),head=[head(a),to],body=[source,target])
    return edits
def maps(rows):
    def literal(v):
        assert not any(c in v for c in ('\r','\x00'))
        v=v.replace('\\','\\\\').replace("'","\\'").replace('\n','\\n').replace('$','$'+'{cd19_dollar}')
        assert len(v.encode())<3910
        return "'"+v+"'"
    out=['geo $cd19_dollar { default "$"; }']
    for field in ('head','body'):
        for i,side in enumerate('st'):
            name='$cd19_'+field[0]+side
            vals={u.replace('/',':/',1):p[field][i] for u,p in rows.items()}
            chunks={u:[v[j:j+850] for j in range(0,len(v),850)] for u,v in vals.items()}
            n=max(map(len,chunks.values()))
            for j in range(n):
                out.append('map "$host:$uri" '+name+str(j)+' {\n default "";')
                out.extend(" '"+u+"' "+literal(c[j])+";" for u,c in chunks.items() if j<len(c))
                out.append('}')
            parts=['$'+'{'+name[1:]+str(j)+'}' for j in range(n)]
            out.append('map "$host:$uri" '+name+' {\n default "__cd19_skip_'+field+'__";')
            out.extend(" '"+u+"' "+'"'+''.join(parts[:len(c)])+'";' for u,c in chunks.items())
            out.append('}')
    return ('\n'.join(out)+'\n').encode()
if __name__=='__main__':
    edits=build()
    Path('changes.json').write_text(json.dumps(edits,ensure_ascii=False),encoding='utf8')
    for k in keys:
        rows={u:p for u,p in edits.items() if p['k']==k}
        print(k,len(rows),len(maps(rows)))
    print('domains',len({u.split('/')[0] for u in edits}))
