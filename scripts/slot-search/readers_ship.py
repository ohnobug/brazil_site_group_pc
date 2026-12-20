"""Run from the release evidence directory. Check, canary, then full. Rollback from either stage."""
import sys, subprocess, gzip, base64, json, re
from pathlib import Path
from access import remote
from readers_build import load,sha,version,conf,keys,maps,fields
here=Path(__file__).parent
pin=load(here/'readers-before-20261220.json')
from readers_followup import auto_config,corrections
edits=corrections(load('release2.json'))
def selected(rows,stage):
    if stage==0:return {}
    if stage>=3:return rows
    if stage==2:return {u:p for u,p in load("release2.json").items() if u in rows}
    rows={u:p for u,p in rows.items() if p["group"]!="auto"}
    groups={}
    for u,p in rows.items():
        group=p['region'],p['group'],'body'in p
        if group not in groups or len(rows[groups[group]]['head'][0])<len(p['head'][0]):groups[group]=u
    pilot=load('pilot.json')
    return {u:pilot[u] for u in sorted(groups.values())}
def pack(k,rows,stage):
    base=load(k+'-pin.json')['files']
    chosen=selected(rows,stage)
    files={conf:maps(chosen)if stage else None}
    if k=='asia':
        if stage>=3:files[conf]+=auto_config(stage)[0]
        name='05-home-selection-20261218.conf'
        data=base64.b64decode(base[name])
        assert sha(data)==pin[k]['sha'][name]
        lines=data.decode().splitlines(keepends=True)
        applied=set()
        for i,line in enumerate(lines):
            if 'data-mk-selection=' not in line or 'class="hero mk-title"' not in line:continue
            url=line.split("'")[1].replace(':/','/')
            if url not in chosen or 'mk' not in chosen[url]:continue
            src,dst=(v.replace("'","\\'")for v in chosen[url]['mk'])
            assert line.count(src)==1,url
            lines[i]=line.replace(src,dst)
            assert len(lines[i].encode())<3950
            applied.add(url)
        assert applied=={u for u,p in chosen.items() if 'mk' in p}
        files[name]=''.join(lines).encode()
    for r in sorted({p['region']for p in rows.values()}):
        name='promotions-20261216/'+r+'.inc'
        b=base64.b64decode(base[name])
        assert sha(b)==pin[k]['sha'][name]
        if stage:
            b+=b'\n# local-readers-20261220\n'
            for field in fields:
                letter=field[0]
                b+=f'sub_filter $rd20_{letter}s $rd20_{letter}t;\n'.encode()
        if stage>=3 and k=='asia' and r=='BR':b+=auto_config(stage)[1]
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
            p=changed[u]
            item.update({s:p[s]for s in ('lang','region','title','h','group','path')})
            if p['group']!='auto':item['headHash']=sha(p['head'][1].encode())
        pages[u]=item
    data=dict(pin=pin[k],mode=mode,stage=stage,before=before,after=after,version=version,pages=pages,revision=rev)
    packet=base64.b64encode(gzip.compress(json.dumps(data,ensure_ascii=False).encode(),3)).decode()
    code=(here/'readers_edge.py').read_text(encoding='utf8')
    print(k,mode,stage,'changed',len(changed),'packet',len(packet),flush=True)
    response=remote(k,'PACKET='+repr(packet)+'\n'+code)
    result=json.loads(response)
    assert result['verified']==len(rows)
    Path(f'{k}-{mode}-{stage}.json').write_bytes(response)
    print(k,'verified',len(rows),flush=True)
if __name__=='__main__':
    mode=sys.argv[1]
    stage=int(sys.argv[2])
    assert stage in (1,2,3,4) and mode in ('check','apply','verify','rollback')
    revision=subprocess.check_output(['git','rev-parse','HEAD'],cwd=here).decode().strip()
    for k in sys.argv[3:] or keys:
        assert k in keys
        publish(k,mode,stage,revision)
