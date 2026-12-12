"""Preserve collected images outside code releases; each frontend mounts only its own folder."""
import hashlib,json,tarfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=root/'reports/indonesia-batch3-2026-12-12'
ledger=json.loads((folder/'provenance.json').read_text(encoding='utf-8'))
output=Path('E:/brazil_site_group/task-cache/indonesia-batch3-media-20261212.tar.gz')
with tarfile.open(output,'w:gz',compresslevel=1) as tar:
 for image in ledger['images']:
  path=root/'public'/image['src'].lstrip('/')
  assert path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==image['sha256']
  name=Path(image['src']).relative_to('/nusantara3/source')
  tar.add(path,arcname=name.as_posix(),recursive=False)
manifest={'images':ledger['images'],'archiveSha256':hashlib.sha256(output.read_bytes()).hexdigest(),'bytes':output.stat().st_size,'archive':output.name}
(folder/'media-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'images':len(ledger['images']),'archiveBytes':manifest['bytes'],'sha256':manifest['archiveSha256']}))
