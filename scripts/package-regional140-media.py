import hashlib,json,tarfile
from pathlib import Path
root=Path(__file__).resolve().parents[1];folder=root/'reports/regional-140-2026-12-14';mapping=json.loads((folder/'mapping.json').read_text())['sites'];media=json.loads((folder/'media-manifest.json').read_text())['images'];results=[]
for host in ['46.250.237.49','216.128.173.106']:
 allowed={s['id']:s for s in mapping if s['host']==host};rows=[i for i in media if i['siteId'] in allowed];target=Path('E:/brazil_site_group/.codex-tmp')/('regional140-media-'+host+'.tar.gz')
 with tarfile.open(target,'w:gz',compresslevel=4) as archive:
  for image in rows:
   file=root/'public'/image['src'].lstrip('/');assert hashlib.sha256(file.read_bytes()).hexdigest()==image['sha256'];archive.add(file,arcname=allowed[image['siteId']]['key']+'/'+file.name,recursive=False)
 results.append({'host':host,'path':str(target),'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'images':len(rows),'sites':len(allowed)})
(folder/'media-packages.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
