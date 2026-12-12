"""Validate and install only the new batch's persistent read-only image files."""
import hashlib,json,os,re,sys,tarfile
from pathlib import Path
packet=json.load(sys.stdin);root=Path('/opt/brazil-site-group');archive=root/'backups/indonesia-batch3-20261212/media.tar.gz';base=root/'media/indonesia-batch3-20261212'
assert hashlib.sha256(archive.read_bytes()).hexdigest()==packet['media']['archiveSha256']
expected={Path(i['src']).relative_to('/nusantara3/source').as_posix():i for i in packet['media']['images']}
with tarfile.open(archive) as tar:
 members=tar.getmembers();assert len(members)==len(expected)
 for m in members:
  assert m.isfile() and m.name in expected and re.fullmatch(r'[a-z0-9]+/[a-f0-9]{20}\.[a-z0-9]+',m.name)
  target=(base/m.name).resolve();assert target.is_relative_to(base.resolve())
  data=tar.extractfile(m).read();assert len(data)==expected[m.name]['bytes'] and hashlib.sha256(data).hexdigest()==expected[m.name]['sha256']
  target.parent.mkdir(parents=True,exist_ok=True,mode=0o755)
  if target.exists():assert hashlib.sha256(target.read_bytes()).hexdigest()==expected[m.name]['sha256']
  else:target.write_bytes(data);target.chmod(0o644)
print(json.dumps({'event':'persistent-media-ready','files':len(expected),'sites':len(packet['profiles']),'archiveSha256':packet['media']['archiveSha256'],'base':str(base),'existingMediaChanged':False}))
