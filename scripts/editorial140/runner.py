import os,subprocess,fcntl,sys,time
from pathlib import Path
root=Path('/opt/brazil-site-group');d=root/'backups/editorial140-20261214'
os.umask(0o077);d.mkdir(exist_ok=True)
packet=job['packet'];act=packet['action']
def emit(obj):print(json.dumps(obj,ensure_ascii=False),flush=True)
def read(p):
 if not p.exists():return []
 return [json.loads(line) for line in p.read_text().splitlines() if line.endswith('}')]
def cached():
 return {r['id']:r['result'] for r in read(d/'drafts.jsonl') if 'result' in r}
if act in ['status','sample','pull']:
 values=cached();info=read(d/'progress.jsonl')
 if act=='pull':print(base64.b64encode(gzip.compress(json.dumps(values,ensure_ascii=False).encode())).decode())
 elif act=='sample':
  for key in list(values)[:4]:emit({'id':key,'result':values[key]})
 else:emit({'count':len(values),'progress':info[-4:],'pid':(d/'pid').read_text() if (d/'pid').exists() else None})
 sys.exit()
draft=act in ['pilot','draft','retry','repair']
lock=(d/'writing.lock' if draft else root/'.release.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
if act=='backup' and (d/'original.json').exists():raise RuntimeError('Baseline already saved')
if act!='backup':
 packet['snapshot']=json.loads((d/'original.json').read_text())
if draft:
 packet['skip']=list(cached())
 if act=='pilot':packet['skip']=[]
 pid=os.fork()
 if pid:
  (d/'pid').write_text(str(pid));emit({'workerPid':pid,'mode':act,'previous':len(packet['skip'])});os._exit(0)
 os.setsid()
 for fd in [0,1,2]:os.dup2(os.open(str(d/'run.log'),os.O_RDWR|os.O_CREAT|os.O_APPEND,0o600),fd)
 (d/'worker.py').write_text(job['py'])
proc=subprocess.Popen(['docker','exec','-i','brazil-site-group-api-1','/app/.venv/bin/python','-u','-c',job['py']],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
proc.stdin.write(json.dumps(packet,ensure_ascii=False));proc.stdin.close()
for line in proc.stdout:
 r=json.loads(line)
 if draft:
  with (d/('drafts.jsonl' if 'result' in r else 'progress.jsonl')).open('a') as f:f.write(line)
 elif 'snapshot' in r:
  assert act=='backup'
  with (d/'original.json').open('x') as f:json.dump(r.pop('snapshot'),f,ensure_ascii=False)
  emit(r)
 else:emit(r)
status=proc.wait()
if draft:
 with (d/'progress.jsonl').open('a') as f:f.write(json.dumps({'stopped':time.time(),'exitCode':status})+'\n')
sys.exit(status)
