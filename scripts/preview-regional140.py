"""Loopback-only preview of the real renderer and staged native content."""
import importlib.util,json,http.cookies,urllib.parse
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];FOLDER=ROOT/'reports/regional-140-2026-12-14'
spec=importlib.util.spec_from_file_location('frontend',ROOT/'regional140/frontend/server.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
seed=json.loads((FOLDER/'seed.json').read_text(encoding='utf-8'));profiles=json.loads((FOLDER/'profiles.json').read_text(encoding='utf-8'))
class Reader:
    def __init__(self,p):
        self.data={'site':next(s for s in seed['sites'] if s['id']==p['id']),'categories':[c for c in seed['categories'] if c['siteId']==p['id']],'articles':[a for a in seed['articles'] if a['siteId']==p['id']],'ads':[]}
    def read(self):return self.data
sites={p['domain']:m.Site(p,Reader(p),ROOT/'public/regional140/source'/p['key']) for p in profiles.values()}
class Handler(m.BaseHTTPRequestHandler):
    def do_GET(self):
        parsed=urllib.parse.urlsplit(self.path);args=urllib.parse.parse_qs(parsed.query);domain=self.headers.get('Host','').split(':')[0];cookie=None
        if domain in ['127.0.0.1','localhost']:
            cookie=http.cookies.SimpleCookie();cookie.load(self.headers.get('Cookie',''));candidate=(args.get('site') or [''])[0]
            if candidate in sites:domain=candidate;cookie['previewSite']=candidate;cookie['previewSite']['path']='/'
            elif 'previewSite' in cookie and cookie['previewSite'].value in sites:domain=cookie['previewSite'].value
            else:
                body=('<!doctype html><html><meta charset="utf-8"><title>140 个站点预览</title><style>body{font:17px/1.8 system-ui;max-width:1000px;margin:40px auto;padding:0 20px}ul{columns:3}li{break-inside:avoid;margin:8px 0}a{color:#245740}</style><h1>140 个站点预览</h1><p>本地预览 · 原生后台数据结构 · 域名注册前不开放搜索收录</p>'+''.join('<h2>'+label+'</h2><ul>'+''.join('<li><a href="/?site='+p['domain']+'">'+p['domain']+'</a></li>' for p in profiles.values() if p['country']==country)+'</ul>' for country,label in [('ID','印尼 · 50'),('BR','巴西 · 30'),('PH','菲律宾 · 30'),('BD','孟加拉 · 30')])+'</html>').encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body);return
        site=sites.get(domain)
        if not site:self.send_error(421);return
        target=parsed.path+('?' + urllib.parse.urlencode({k:v[0] for k,v in args.items() if k!='site'}) if any(k!='site' for k in args) else '')
        try:status,headers,body=site.response('GET',domain,target)
        except Exception:self.send_error(503);return
        self.send_response(status)
        for k,v in {'Content-Type':'text/plain; charset=utf-8','Content-Length':str(len(body)),**headers}.items():self.send_header(k,v)
        if cookie and 'previewSite' in cookie:self.send_header('Set-Cookie',cookie['previewSite'].OutputString())
        self.end_headers();self.wfile.write(body)
    def log_message(self,*args):pass
print('140-site preview: http://127.0.0.1:3343/',flush=True)
m.BoundedServer(('127.0.0.1',3343),Handler).serve_forever()
