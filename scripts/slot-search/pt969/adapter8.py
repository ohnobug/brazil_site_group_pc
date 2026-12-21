"""Add a fixed, per-site lookup for local WebP illustrations on the pinned service."""
from pathlib import Path
s=Path('server.py')
old="            elif self.path=='/healthz':"
hook="""            elif self.path.startswith('/_pt969-images/'):
                key=self.path.split('?',1)[0]
                if key not in edition.batch.PICTURES:
                    self.send_error(404)
                    return
                status,mime,body=200,'image/webp',edition.batch.PICTURES[key].read_bytes()
"""
t=s.read_text('utf8')
assert t.count(old)==1
t=t.replace(old,hook+old)
compile(t,'server.py','exec')
Path('/tmp/pt969-server.py').write_text(t,'utf8')
