import base64,json,hashlib,sys
from pathlib import Path
out=Path(sys.argv[1])
assets=out/'media'
files=json.loads((out/'media.json').read_bytes())
assert all(hashlib.sha256((assets/(n+'.webp')).read_bytes()).hexdigest()==f['sha'] for n,f in files.items())
games=sorted([n[2:]for n in files if n.startswith('g-')],key=lambda g:(-len(g),g))
plans=json.loads(Path('layouts.json').read_bytes())
native=[d for d,x in plans.items() if x[1]=='native']
assert len(native)==12 and len(games)==59
css='\n'.join(Path('covers/'+n+'.css').read_text(encoding='utf8')for n in ['site','reading'])
js='\n'.join(Path('covers/'+n+'.js').read_text(encoding='utf8')for n in ['site','reading'])
samples=[base64.b64encode((assets/('32-'+str(n)+'.webp')).read_bytes()).decode()for n in (2,9,113,191,50,158,68,108,86,335,228,160)]
js=js.replace('__SAMPLES__',json.dumps(samples)).replace('__GAMES__',json.dumps(games)).replace('__NATIVE__',json.dumps(native))
version='covers-20261217-'+hashlib.sha256((js+css+json.dumps(files,sort_keys=True)).encode()).hexdigest()[:10]
(assets/'site.js').write_bytes(js.replace('__RELEASE__',version).encode())
(assets/'site.css').write_bytes(css.encode())
(out/'version.txt').write_text(version)
print(version,len(js),len(css))
