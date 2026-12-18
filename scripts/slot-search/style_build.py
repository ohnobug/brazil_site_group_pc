from style_home import *
import sys
pilots=set('alonslots.com slotseruni.com alunslot.com akashslots.com bongoslots.com davaoslots.com koinpijar.id embunspin.com cinetelaviva.com.br brasilgiro.com merantireel.com pgmaningning.com pgpawana.com betkencana.com embunreel.com pglamuru.com pgkesumba.com agilaslots.com araraemjogo.com alokslots.com'.split())
separate=set('rotadosjogos.com.br jogonova.com.br cinejogora.com exploraslots.com centraldogiro.com jogosradar.com telaflixbrasil.com.br universogiro.com.br brasilgiro.com mapadosslots.com.br pixeltelabr.com cinetelaviva.com.br'.split())
mapfile='01-editions-20261217-62a8ba71eb.conf'
override='05-home-selection-20261218.conf'
styles={s:(base/('market-style.'+s)).read_bytes().replace(b'\r\n',b'\n')for s in ['js','css']}
pages=read('selected.json')
assert set(pages)==set(original) and len(theme)==614 and 'telamundo.com.br' not in theme
assert all(c=='200'for d,u,c in read('links.json'))
assets={n:(icons/n).read_bytes()for n in set(re.findall('VERSION/([a-z0-9-]+[.]webp)',str(pages)))}
version='market-20261218-'+sha(b''.join(styles.values())+b''.join(assets[n]for n in sorted(assets)))[:10]
def tags(d):
    url='/_country-promotion/'+version+'/'
    special=' data-special="1"' if d in separate else ''
    return '<link rel="stylesheet" href="'+url+'display.css"><script defer data-market-layout="'+theme[d]['r']+'"'+special+' src="'+url+'display.js"></script>'
def render(d):
    s=(out/'raw'/(d+'.html')).read_bytes().decode()
    if d in pages:s=s.replace(main_block(s),pages[d].replace('VERSION',version))
    return re.sub(r'(<script defer src="[^"]+/editions-20261217-[^"]+/'+re.escape(d)+r'\.js"></script>)',lambda m:m[0]+tags(d),s,1)
def batch(k,n):
    domains=[d for d,x in theme.items()if x['k']==k]
    ds=sorted([d for d in domains if d in pilots or n==3 or n==2 and domains.index(d)<len(domains)//2])
    orig={fn:base64.b64decode(data)for fn,data in read(k+'-initial.json')['files'].items()}
    changes={}
    lines=orig[mapfile].decode().splitlines(keepends=True)
    used=[]
    for i,line in enumerate(lines):
        x=re.match(r"  '([a-z0-9.-]+):/(?:index\.html)?' ",line)
        if not x or x[1]not in ds:continue
        d=x[1];mark='/'+d+'.js"></script>'
        assert line.count(mark)==1
        lines[i]=line.replace(mark,mark+tags(d))
        used.append(d)
    assert sorted(used)==sorted(ds*2)
    changes[mapfile]=''.join(lines).encode()
    media={'display.'+k:v for k,v in styles.items()}
    if k=='asia':
        pairs={d:(main_block(original[d]),pages[d].replace('VERSION',version))for d in ds if d in pages}
        changes[override]=maps(pairs)
        for c in ['ID','BD','PH']:
            f='promotions-20261216/'+c+'.inc'
            changes[f]=orig[f]+b'\nsub_filter $mk_src $mk_dst; # market-home-20261218\n'
        media.update(assets)
    return ds,changes,media
if __name__=='__main__':
    for k in ['asia','br','new']:
        for n in (1,2,3):
            ds,config,media=batch(k,n)
            print(k,n,len(ds),[len(x)for x in config.values()])
    for d in theme:
        assert render(d).count('data-market-layout=')==1,d
    print(version)
