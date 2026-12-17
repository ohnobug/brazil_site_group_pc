"""Check public TLS, freshness, sources, canonical URLs, links, statistics and sitemap records."""
import subprocess,time,json,sys,concurrent.futures,html
from br_ship import select
from pathlib import Path
from lxml import html as H,etree
def tasks(stage):
    items=select('asia',stage)+select('new',stage)
    for d in sorted({v['d']for v in items}):
        own=[v for v in items if v['d']==d]
        yield d,'/',own
        for x in own:
            yield d,x['u'],[x]
            if x['new']:yield d,'/sitemap.xml',[x]
def check(t):
    d,u,own=t;url='https://'+d+u
    for n in range(3):
        err=[]
        try:
            p=subprocess.run(['curl.exe','--silent','--compressed','--proxy','http://127.0.0.1:7891','--max-time','18','-A','SiteOwner-LinkCheck/1.0','-w','\n%{http_code}',url],capture_output=True)
            s,_,status=p.stdout.decode('utf8','replace').rpartition('\n')
            if status!='200':err.append(status)
            elif u=='/sitemap.xml':
                locs=etree.fromstring(s.encode(),parser=etree.XMLParser(resolve_entities=False,no_network=True)).xpath('//*[local-name()="loc"]/text()')
                if locs.count('https://'+d+own[0]['u'])!=1:err.append('sitemap')
            else:
                o=H.fromstring(s);a=own[0]
                mark='indice' if u=='/' else ('novo' if a['new'] else 'ampliado')
                if len(o.xpath('//*[@data-guia-br="'+mark+'"]'))!=1:err.append('section')
                if u=='/':
                    if any(x['u']not in o.xpath('//*[@data-guia-br]//a/@href')for x in own):err.append('links')
                else:
                    if 'noindex' in s[:2400] or o.xpath('//link[@rel="canonical"]/@href')!=[url]:err.append('canonical')
                    if len(o.xpath('//h1'))!=1 or not o.xpath('//*[@data-guia-br]//a[starts-with(@href,"https://")]'):err.append('sources')
                    if a['anchor']not in o.text_content():err.append('text')
                    if s.count('data-website-id=')!=a['original']:err.append('stats')
                if s.count('data-country-promotion=')!=1:err.append('integration')
        except Exception as e:err.append(type(e).__name__)
        if not err:break
        time.sleep(1+n)
    return [url,err]
if __name__=='__main__':
    stage=int(sys.argv[1]); todo=list(tasks(stage))
    with concurrent.futures.ThreadPoolExecutor(10) as pool:result=list(pool.map(check,todo))
    Path(f'public-{stage}.json').write_text(json.dumps(result),'utf8')
    bad=[r for r in result if r[1]]
    print(len(result),len(bad),bad[:6],flush=True)
    assert not bad
