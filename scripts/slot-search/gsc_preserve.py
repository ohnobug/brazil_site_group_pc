"""Keep the approved Google response independent of regenerated managed.conf."""
import json,base64,gzip,hashlib,sys,subprocess,re
from pathlib import Path
from gsc_publish import here,read,verification,domains,plan,remote
def create(k):
    name,content=verification()
    assert content==b'google-site-verification: '+name.encode()
    pin=read(here/'gsc-before-keep-20261219.json')[k]
    cfg=read('../country-discovery-20261219/'+k+'-pin.json')['files']
    managed=base64.b64decode(cfg['managed.conf']).decode()
    target={}
    for block in re.split(r'(?m)(?=^server\s*\{)',managed):
        if not re.search(r'listen 443\b',block)or '# country-promotion-server'not in block:continue
        host=re.search(r'\bserver_name\s+([^;]+);',block)[1].split()[0]
        if host not in domains or plan[host]['k']!=k:continue
        assert host not in target and re.fullmatch('[a-z0-9.-]+',host)
        inc='promotions-20261216/'+plan[host]['r']+('-server' if k=='asia'else '')+'.inc'
        assert '/'+inc+'; # country-promotion-server'in block
        target[host]=inc
    assert len(target)=={'asia':114,'br':60}[k]
    assert 'telamundo.com.br'not in target
    # The host, TLS scheme and single requested pathname must all match.
    out=['map "$scheme:$host:$uri" $gsc19_confirm {','    default 0;']
    out.extend('    "https:'+d+':/'+name+'" 1;'for d in sorted(target))
    out.append('}')
    extra=('\n# gsc-preserve-20261219\nif ($gsc19_confirm) { return 200 "'+content.decode()+'"; }\n')
    return dict(pin=pin,sites=sorted(target),inc=sorted(set(target.values())),name=name,text=content.decode(),conf='\n'.join(out)+'\n',extra=extra)
if __name__=='__main__':
    mode=sys.argv[1]
    assert mode in ('check','apply','verify','rollback')
    for k in sys.argv[2:]:
        assert k in ('asia','br')
        packet=base64.b64encode(gzip.compress(json.dumps(dict(mode=mode,**create(k))).encode())).decode()
        code=(here/'gsc_preserve_edge.py').read_text(encoding='utf8')
        data=json.loads(remote(k,'PACK='+repr(packet)+'\n'+code))
        data['revision']=subprocess.check_output(['git','rev-parse','HEAD'],cwd=here).decode().strip()
        Path(f'preserve-{k}-{mode}.json').write_text(json.dumps(data,indent=2))
        print(k,mode,data['verified'],'of',len(data['results']),flush=True)
