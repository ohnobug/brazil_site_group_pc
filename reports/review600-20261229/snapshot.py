import os,json,hashlib,re,sys,subprocess
from pathlib import Path
from urllib.parse import urlsplit
dlist,dmx=json.load(sys.stdin)
manifest={}
for name in ['slots200-mx20261223','slots200-6e46ab55']:
 c=json.loads(subprocess.check_output(['docker','inspect',name]))[0]
 folder=next(t['Source'] for t in c['Mounts'] if t['Destination']=='/srv/web')
 manifest[name]={'id':c['Id'],'image':c['Image'],'folder':folder,'state':c['State']['Status'],'sites':{}}
for d,urls in dlist.items():
 found=[x for x in manifest.values() if Path(x['folder'],d).is_dir() and ('release-mxes-' in x['folder'])==(d in dmx)]
 assert len(found)==1,(d,len(found))
 m=found[0];f=Path(m['folder'])/d
 files={}
 for u in urls:
  assert re.fullmatch(r'/jogos/[a-zA-Z0-9-]+/',u),u
  p=f/u[1:]/'index.html'
  b=p.read_bytes()
  assert p.resolve().is_relative_to(f) and b'../media/' in b
  files[u]=hashlib.sha256(b).hexdigest()
 m['sites'][d]=files
print(json.dumps(manifest))

