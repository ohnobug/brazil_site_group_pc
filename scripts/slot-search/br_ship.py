from access import remote
from sample import read
from pathlib import Path
import json,base64,sys,concurrent.futures,gzip,time,hashlib
def select(k,stage):
    data=[a for a in read('final.json')if a['host']==k]
    dd=sorted({a['d']for a in data})
    pilot={'girobacaba.com','reelcambara.com','brisa777.com.br','giroburiti.com','araraemjogo.com','ipeslots.com'}
    chosen=pilot|set(dd[:{1:0,2:len(dd)//2,3:len(dd)}[stage]])
    return [a for a in data if a['d']in chosen]
def run(k,action,stage):
    assert action in ['apply','rollback','verify']
    rows=select(k,stage)
    before=read(k+'-before.json')
    before['controls']=[]
    selected={(x['d'],x['u'])for x in rows}
    seen=set()
    for d,u,c,*rest in read(k+'-inventory.json'):
        if d not in seen and (d,u)not in selected and c=='200':
            seen.add(d);before['controls'].append((d,u))
    if k=='asia':before['controls']+= [('brasilgiro.com','/'),('cinejogora.com','/')]
    payload=base64.b64encode(gzip.compress(json.dumps([rows,before],ensure_ascii=False).encode())).decode()
    src=f'ACTION={action!r}\nSTAGE={stage}\nDATA={payload!r}\n'+Path(__file__).with_name('br_edge.py').read_text('utf-8-sig')
    result=json.loads(remote(k,src))
    Path(f'{k}-{stage}-{action}-{time.time_ns()}.json').write_text(json.dumps(result,ensure_ascii=False),'utf8')
    print(k,str(result)[:580],flush=True)
    assert result['ok']
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(2)as pool:list(pool.map(lambda k:run(k,sys.argv[1],int(sys.argv[2])),sys.argv[3:]or['asia','new']))
