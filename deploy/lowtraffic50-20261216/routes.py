"""Merge only this release's 24 upstream changes into the CURRENT gateway file."""
import fcntl,hashlib,json,os,re,subprocess,sys
from pathlib import Path
ROOT=Path('/opt/brazil-site-group');FOLDER=ROOT/'lowtraffic50-20261216'
selection=json.loads((FOLDER/'selection.json').read_text())
domains={s['domain']:'lt50-'+s['domain'].split('.')[0]+'-r2' for s in selection['sites']}
original=json.loads((FOLDER/'upstreams-before.json').read_text())
path=ROOT/'nginx/managed.conf';edge=next(c['name'].lstrip('/') for c in json.loads((FOLDER/'runtime-before.json').read_text()) if c['name'].endswith('-nginx-1'))
mode=sys.argv[1] if len(sys.argv)>1 else 'apply'
def sections(text):
 for match in re.finditer(r'(?m)^server\s*\{',text):
  start=match.start();depth=0
  for i in range(text.find('{',start),len(text)):
   if text[i]=='{':depth+=1
   elif text[i]=='}':
    depth-=1
    if depth==0:yield start,i+1,text[start:i+1];break
with (ROOT/'nginx/promotions-20261216/keeper.lock').open('a') as lock:
 fcntl.flock(lock,fcntl.LOCK_EX)
 before=path.read_bytes();text=before.decode();edits=[];seen=set()
 for start,end,block in sections(text):
  match=re.search(r'\bserver_name\s+([^;]+);',block)
  if not match or match[1].strip() not in domains or not re.search(r'\blisten\s+443\s+ssl\b',block):continue
  domain=match[1].strip();seen.add(domain);current=re.search(r'set\s+\$upstream\s+([^;]+);',block)
  assert current and current[1] in [original[domain],domains[domain]+':8080'],'Unexpected upstream: '+domain
  target=original[domain] if mode=='rollback' else domains[domain]+':8080'
  updated=block[:current.start(1)]+target+block[current.end(1):]
  if updated!=block:edits.append((start,end,updated))
 assert seen==set(domains),'Missing target vhosts: '+str(set(domains)-seen)
 for start,end,updated in reversed(edits):text=text[:start]+updated+text[end:]
 after=text.encode()
 if after!=before:
  assert path.read_bytes()==before,'Concurrent gateway edit'
  backup=FOLDER/'managed-before.conf'
  if not backup.exists():backup.write_bytes(before);backup.chmod(0o600)
  temp=path.with_suffix('.lt16.tmp');temp.write_bytes(after);temp.chmod(path.stat().st_mode&0o777);os.replace(temp,path)
  try:
   subprocess.run(['docker','exec',edge,'nginx','-t'],capture_output=True,check=True)
   subprocess.run(['docker','exec',edge,'nginx','-s','reload'],capture_output=True,check=True)
  except Exception:
   if path.read_bytes()==after:
    temp.write_bytes(before);temp.chmod(path.stat().st_mode&0o777);os.replace(temp,path)
   raise
 print(json.dumps({'mode':mode,'matched':len(seen),'changed':len(edits),'sha256':hashlib.sha256(after).hexdigest()}))
