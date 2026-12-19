"""Run from the release evidence directory. Check, canary, then full. Rollback from either stage."""
import sys, subprocess, gzip, base64, json, re
from pathlib import Path
from access import remote
from discovery_build import load,sha,version,conf,keys,maps
here=Path(__file__).parent
pin=load(here/'country-baseline-20261219.json')
edits=load('changes.json')
def selected(rows,stage):
    if stage==0:return {}
    if stage==3:return rows
    if stage in (1,2):
        # Reconstruct the first production build for a byte-exact upgrade guard.
        rows={u:dict(p) for u,p in rows.items()}
        for u,p in rows.items():
            src,dst=p['body']
            if u.endswith('/') and src in ('</div>\n<footer','</p></details>','</h3></div></a></div></section>','</div>\n\n</main>'):
                start=dst.index('<section data-country-note=')
                note=dst[start:dst.index('</section>',start)+10]
                p['body']=['</footer>','</footer>'+note]
        if stage==2:return rows
    groups={}
    for u,p in rows.items():
        group=p['region'],u.split('/',1)[1].split('/')[0],'</head>'in p['head'][0]
        if group not in groups or len(rows[groups[group]]['body'][0])<len(p['body'][0]):groups[group]=u
    return {u:rows[u] for u in sorted(groups.values())}
def pack(k,rows,stage):
    base=load(k+'-pin.json')['files']
    files={conf:maps(selected(rows,stage))if stage else None}
    for r in sorted({p['region']for p in rows.values()}):
        name='promotions-20261216/'+r+'.inc'
        b=base64.b64decode(base[name])
        assert sha(b)==pin[k]['sha'][name]
        if stage:b+=b'\n# country-discovery-20261219\nsub_filter $cd19_hs $cd19_ht;\nsub_filter $cd19_bs $cd19_bt;\n'
        files[name]=b
    return files
def publish(k,mode,stage,rev):
    rows={u:p for u,p in edits.items() if p['k']==k}
    previous=stage if mode=='rollback' else stage-1
    dest=0 if mode=='rollback' else stage
    before={n:sha(b) if b else None for n,b in pack(k,rows,previous).items()}
    after={n:base64.b64encode(b).decode()if b else None for n,b in pack(k,rows,dest).items()}
    changed=selected(rows,previous if mode=='check' else dest)
    pages={}
    for u,p in rows.items():
        item={'raw':p['raw'],'changed':u in changed}
        if u in changed:
            item.update({s:p[s]for s in ('lang','region','title')})
            item.update({s:changed[u][s][1]for s in ('head','body')})
        pages[u]=item
    data=dict(pin=pin[k],mode=mode,stage=stage,before=before,after=after,version=version,pages=pages,revision=rev)
    packet=base64.b64encode(gzip.compress(json.dumps(data,ensure_ascii=False).encode(),3)).decode()
    code=(here/'discovery_edge.py').read_text(encoding='utf8')
    print(k,mode,stage,'changed',len(changed),'packet',len(packet),flush=True)
    response=remote(k,'PACKET='+repr(packet)+'\n'+code)
    result=json.loads(response)
    assert result['verified']==len(rows)
    Path(f'{k}-{mode}-{stage}.json').write_bytes(response)
    print(k,'verified',len(rows),flush=True)
if __name__=='__main__':
    mode=sys.argv[1]
    stage=int(sys.argv[2])
    assert stage in (1,2,3) and mode in ('check','apply','verify','rollback')
    revision=subprocess.check_output(['git','rev-parse','HEAD'],cwd=here).decode().strip()
    for k in sys.argv[3:] or keys:
        assert k in keys
        publish(k,mode,stage,revision)
