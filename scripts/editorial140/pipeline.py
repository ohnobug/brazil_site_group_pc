"""One-shot supervisor. Resume from successful drafts; block publication on failed QA."""
import base64,datetime,fcntl,gzip,hashlib,json,os,subprocess,sys,time
from pathlib import Path
root=Path('/opt/brazil-site-group')
d=root/'backups/editorial140-20261214'
base=d/'review'
tools=base/'scripts/editorial140'
old=base/'reports/regional-140-2026-12-14'
out=base/'reports/editorial-140-2026-12-14'
os.umask(0o077)
def write(name,v):
    path=out/(name+'.json')
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
    os.replace(tmp,path)
def read(p):
    return json.loads(p.read_bytes())
def record(step,**details):
    value=dict(stage=step,time=datetime.datetime.now(datetime.timezone.utc).isoformat(),**details)
    write('stage',value)
    print(json.dumps(value),flush=True)
def lines(path):
    if not path.exists():return []
    return [json.loads(s) for s in path.read_text().split('\n') if s.endswith('}')]
def wait_writer():
    with (d/'writing.lock').open('a') as f:
        fcntl.flock(f,fcntl.LOCK_EX)
def run_job(action):
    packet={'action':action,'threads':3,'limit':0,'profiles':profiles}
    if action=='repair':
        packet['repairs']=read(out/'repairs.json')
    draft=action in ('retry','repair')
    if not draft:
        packet['edits']=read(out/'edits.json')
    job={'packet':packet,'py':(tools/('draft.py' if draft else 'cms.py')).read_text()}
    payload=base64.b64encode(gzip.compress(json.dumps(job,ensure_ascii=False).encode())).decode()
    script='import json,base64,gzip\njob=json.loads(gzip.decompress(base64.b64decode("'+payload+'")))\n'+(tools/'runner.py').read_text()
    result=subprocess.run([sys.executable,'-u','-'],input=script,text=True,stdout=subprocess.PIPE,check=True)
    records=[json.loads(s) for s in result.stdout.splitlines() if s.startswith('{')]
    write(action,records)
    if draft:
        time.sleep(4)
        wait_writer()
    return records

def check_articles():
    drafts={r['id']:r['result'] for r in lines(d/'drafts.jsonl') if 'result' in r}
    write('drafts',drafts)
    result=subprocess.run([sys.executable,str(tools/'assemble.py')],text=True,capture_output=True)
    if result.returncode not in (0,2):
        print(result.stderr[-750:],flush=True)
        raise RuntimeError('Assembly failed')
    return json.loads(result.stdout)

def review():
    record('collecting')
    wait_writer()
    previous=0
    for attempt in range(5):
        qa=check_articles()
        record('review',**qa)
        if not qa['missing']:break
        if attempt==4 or (qa['received']==previous and attempt>=2):
            raise RuntimeError('No further progress in writing')
        previous=qa['received']
        record('retry',attempt=attempt+1,**qa)
        run_job('retry')
    for attempt in range(4):
        if not qa['repair']:break
        record('repair',attempt=attempt+1,**qa)
        run_job('repair')
        qa=check_articles()
    assert not qa['missing'] and not qa['repair']
    assert read(out/'quality.json')['entries']==1911
    run_job('audit')
    record('reviewed',**qa)

def release():
    qa=read(out/'quality.json')
    assert qa['entries']==1911 and qa['repair']==0 and qa['missing']==0
    assert hashlib.sha256((out/'edits.json').read_bytes()).hexdigest()==qa['sha256']
    for step in ['audit','prepare','publish','verify']:
        record(step)
        run_job(step)
    assert read(out/'verify.json')[-1]['tasksPublished']==1911
    record('published')
    time.sleep(90)
    public_check()
def public_check():
    drafts=read(out/'drafts.json')
    edits=read(out/'edits.json')
    src=read(d/'original.json')['articles']
    urls=[]
    for p in profiles:
        entries={e['id']:e for e in p['entries']}
        first=sorted(p['edition']['order'],key=lambda k:bool(entries[k].get('sharedText')))[0]
        for key,entry in entries.items():
            home=key==p['marker']
            expected=edits[first]['summary'] if home else drafts[key]['opening']
            urls.append(['https://'+p['domain']+entry['path'],p['language'],' '.join(expected.split()),p['ui']['intro'] if home else edits[key]['title'],'' if home else src[key]['sourceUrl']])
    assert len(urls)==1911
    record('checking-public')
    result=json.loads(subprocess.check_output([sys.executable,str(tools/'public.py')],input=json.dumps(urls).encode()))
    write('public',result)
    assert result['matched']==1911
    record('verified',urls=result['matched'])

def main(command):
    global profiles
    lock=(base/'supervisor.lock').open('a')
    fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    profiles=list(read(old/'profiles.json').values())
    assert len(profiles)==140
    if command=='review':
        assert not (out/'prepare.json').exists()
        review()
    elif command=='release':
        release()
    elif command=='check':
        public_check()
    elif command=='trial':
        print(check_articles())
    else:raise ValueError('Unknown stage')
if __name__=='__main__':
    try:main(sys.argv[1])
    except Exception as exc:
        record('stopped',error=type(exc).__name__)
        raise
