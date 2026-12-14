"""Detached, resumable content-only translation runner. No credentials leave the API."""
import fcntl,json,os,subprocess,sys
from pathlib import Path
from datetime import datetime,timezone
os.umask(0o077)
root=Path('/opt/brazil-site-group');folder=root/'translation-work/regional140-20261214'
lock=(folder/'worker.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
packet=json.loads((folder/'segments.json').read_text());cache=dict(packet.get('cache',{}))
if (folder/'translations.jsonl').exists():
 for line in (folder/'translations.jsonl').read_text().splitlines():
  try:cache.update(json.loads(line).get('values',{}))
  except (ValueError,TypeError):pass
packet['cache']=cache
code=(folder/'worker.py').read_text()
process=subprocess.Popen(['docker','compose','--env-file',str(root/'images.env'),'-f',str(root/'compose.yaml'),'exec','-T','api','.venv/bin/python','-u','-c',code],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
(folder/'process.json').write_text(json.dumps({'runnerPid':os.getpid(),'composePid':process.pid,'startedAt':datetime.now(timezone.utc).isoformat(),'cached':len(cache)}))
process.stdin.write(json.dumps(packet,ensure_ascii=False));process.stdin.close()
with (folder/'translations.jsonl').open('a') as output,(folder/'progress.jsonl').open('a') as progress:
 for line in process.stdout:
  record=json.loads(line)
  if record.get('values'):output.write(json.dumps(record,ensure_ascii=False)+'\n');output.flush()
  clean={k:v for k,v in record.items() if k!='values'};clean['time']=datetime.now(timezone.utc).isoformat();progress.write(json.dumps(clean)+'\n');progress.flush()
errors=process.stderr.read();status=process.wait();(folder/'stderr.log').write_text(errors)
(folder/'result.json').write_text(json.dumps({'exitCode':status,'finishedAt':datetime.now(timezone.utc).isoformat()}))
raise SystemExit(status)
