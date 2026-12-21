"""Install a narrow overlay on the pinned edition image. Does not touch the CMS."""
from pathlib import Path
import json,hashlib
for line in Path('version.txt').read_text().splitlines():
    digest,path=line.split()
    assert hashlib.sha256(Path(path).read_bytes()).hexdigest()==digest,path
f=Path('server.py')
s=f.read_text()
old="if media and a.get('_cover') and not a.get('_feature'):art="
assert s.count(old)==1
f.write_text(s.replace(old,old.replace(':art='," and not a.get('_pt969'):art=")))
with Path('edition.py').open('a')as f:
    f.write("""
import batch
_previous_prepare=prepare
_previous_presentation=presentation
def prepare(p,data):
    _previous_prepare(p,data)
    batch.apply(p['domain'],data)
def presentation(markup):
    markup=_previous_presentation(markup)
    if 'class="pt969"' in markup:
        markup=markup.replace('</head>',batch.STYLE+'</head>',1)
    return markup
""")
