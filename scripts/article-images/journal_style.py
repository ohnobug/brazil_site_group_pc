from pathlib import Path
import hashlib,os,json
p=Path('/opt/brazil-site-group/releases/telamundo-journal-35590804772f/site')
css=b'.prose .reel-example{max-width:384px;margin:24px auto}.prose .reel-example img{width:100%;height:auto;object-fit:contain}.prose .reel-example figcaption{margin-top:9px;font-size:.9em;line-height:1.45}'
extra=p/'art-1229'/'layout.css'
def save(f,b):
 t=f.with_name('.'+f.name+'.artstyle')
 with t.open('xb') as file:file.write(b)
 t.chmod(0o644)
 os.replace(t,f)
if not extra.exists():save(extra,css)
assert extra.read_bytes()==css
for j in json.load(open('plan.json')):
 if j['stack']!='tel':continue
 f=p/j['path'][1:]
 prev=(Path('originals/tel')/f.name).read_bytes()
 before=prev.replace(b'</p><p><strong>N\xc3\xbamero do rolo',('</p>'+j['figure']+'<p><strong>Número do rolo').encode(),1)
 assert before!=prev
 link=b'<link rel="stylesheet" href="/revista.css">'
 assert before.count(link)==1
 revised=before.replace(link,link+b'<link rel="stylesheet" href="/art-1229/layout.css">')
 if f.read_bytes()==revised:continue
 assert f.read_bytes()==before
 save(f,revised)
 print(f.name,hashlib.sha256(revised).hexdigest())

