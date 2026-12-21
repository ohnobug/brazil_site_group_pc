"""Build the service from the approved, pinned upstream frontend in the base image."""
from pathlib import Path
import hashlib, json

f = Path('/app/server.py')
assert hashlib.sha256(f.read_bytes()).hexdigest() == json.loads(Path('edition.json').read_bytes())['source']
s = f.read_text()
def change(old, new):
    global s
    assert s.count(old)==1, old
    s=s.replace(old,new)

change('import gzip,', 'import edition\nimport gzip,')
change("        cache[p['domain']]", "        edition.prepare(p,data)\n        cache[p['domain']]")
change("    return out.encode()", "    return edition.presentation(out).encode()")
change("    return hero+(", "    if d['_features']:hero=edition.heading(d)\n    return hero+(")
change("for v in dict.fromkeys(paths)", "for v in dict.fromkeys(edition.sitemap(d,paths))")
change("layout(p,d,d['site']['name']+' · '+ui['headline'],ui['intro'],home(p,d))",
       "layout(p,d,*edition.page_head(d,d['site']['name']+' · '+ui['headline'],ui['intro']),home(p,d))")
change("    a=next((a for a in d['articles'] if route==", "    a=next((a for a in d['_complete'] if route==")
change('        body=\'<nav class="breadcrumb"', '        related=edition.related(d,a,related)\n        prose=edition.detail(a,prose)\n        body=\'<nav class="breadcrumb"')
change("    if media and a.get('_cover'):art=", "    if media and a.get('_cover') and not a.get('_feature'):art=")

compile(s,str(f),'exec')
f.write_text(s)
