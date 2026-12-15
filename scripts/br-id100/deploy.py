import json,sys,subprocess,time,os,concurrent.futures as cf,re,ssl,urllib.request,hashlib
from pathlib import Path
P=Path('/opt/br-id100')
os.chdir(P)
cmd=lambda *args:subprocess.check_output(list(args),text=True).strip()
domains=Path('domains.txt').read_text().split()
assert len(set(domains))==len(domains)==100 and all(re.fullmatch('[a-z]+[.]com',d) for d in domains)
rev=Path('revision').read_text().strip()
assert re.fullmatch('[a-f0-9]{40}',rev)
image='brid100:'+rev
def build():
 for d in domains:
  cert=Path('certs/live/'+d+'/fullchain.pem')
  assert cert.is_file(),d
  for host in [d,'www.'+d]:assert 'does match' in cmd('openssl','x509','-in',str(cert),'-checkhost',host,'-noout')
  p=json.loads(Path('profiles/'+d[:-4]+'.json').read_text())
  assert p['domain']==d and len(p['entries'])>=8
 cmd('sha256sum','--quiet','-c','images.sha256')
 cmd('docker','build','--network=none','-t',image,'frontend')
 services={}
 for d in domains:
  k=d[:-4];name='b100-'+k
  services[name]=dict(image=image,container_name=name,environment={'KEY':k},restart='unless-stopped',read_only=True,mem_limit='82m',pids_limit=48,cap_drop=['ALL'],security_opt=['no-new-privileges:true'],logging={'driver':'json-file','options':{'max-size':'3m','max-file':'2'}},networks=['edgenet'],volumes=[f'{P}/media/{k}:/art:ro',f'{P}/profiles/{k}.json:/data/{k}.json:ro'])
 Path('compose.json').write_text(json.dumps(dict(name='brid100',services=services,networks={'edgenet':{'external':True,'name':'br-id100'}}),indent=2))
 subprocess.run(['docker','compose','-f','compose.json','--parallel','5','up','-d'],check=True)
 Path('image-id.txt').write_text(cmd('docker','image','inspect',image,'--format','{{.Id}}'))
def check(d):
 k=d[:-4]
 c=json.loads(cmd('docker','inspect','b100-'+k))[0]
 assert c['Image']==Path('image-id.txt').read_text() and c['State']['Running'] and c['HostConfig']['ReadonlyRootfs']
 ip=c['NetworkSettings']['Networks']['br-id100']['IPAddress']
 p=json.loads(Path('profiles/'+k+'.json').read_text())
 def fetch(path):
  req=urllib.request.Request('http://'+ip+':8080'+path,headers={'Host':d})
  return urllib.request.urlopen(req,timeout=25).read()
 home=fetch('/').decode()
 assert p['name'] in home and 'lang="'+p['language']+'"' in home and p['local']['site']['umami']['websiteId'] in home,d
 urls=re.findall('<loc>https://[^/]+(/.*?)</loc>',fetch('/sitemap.xml').decode())
 assert len(urls)==7+len(p['entries'])
 for url in urls[1:4]:
  assert '<h1' in fetch(url).decode()
 for url in urls[-3:]:assert '<article' in fetch(url).decode()
 for entry,url in zip(p['entries'],urls[4:]):
  article=fetch(url).decode()
  assert '<article>' in article and url.endswith('/'+entry['slug']+'/') and entry['img'] in article and len(fetch('/art/'+entry['img']))>1000
 return {'domain':d,'pages':len(urls),'image':c['Image'],'language':p['language'],'analytics':p['local']['site']['umami']['websiteId']}
def test():
 with cf.ThreadPoolExecutor(7) as pool:out=list(pool.map(check,domains))
 assert len(set(x['analytics'] for x in out))==100
 Path('checked.json').write_text(json.dumps(out));print(len(out),sum(x['pages'] for x in out))
def promote():
 checked=json.loads(Path('checked.json').read_text())
 assert len(checked)==100 and all(x['image']==Path('image-id.txt').read_text() for x in checked)
 conf='server_names_hash_bucket_size 128;\nresolver 127.0.0.11 valid=10s ipv6=off;\n'
 for d in domains:
  k=d[:-4]
  conf+=f'''server {{
  listen 80; server_name {d} www.{d};
  location ^~ /.well-known/acme-challenge/ {{ root /var/www; }}
  location / {{ if ($http_x_forwarded_proto != https) {{ return 301 https://{d}$request_uri; }}
   if ($host != {d}) {{ return 301 https://{d}$request_uri; }}
   set $backend b100-{k}:8080; proxy_pass http://$backend; proxy_set_header Host $host; }}
}}
server {{
 listen 443 ssl; server_name {d} www.{d};
 ssl_certificate /etc/letsencrypt/live/{d}/fullchain.pem;
 ssl_certificate_key /etc/letsencrypt/live/{d}/privkey.pem;
 location ^~ /.well-known/acme-challenge/ {{ root /var/www; }}
 location / {{
  if ($host != {d}) {{return 301 https://{d}$request_uri;}}
  set $backend b100-{k}:8080;
  proxy_pass http://$backend;
  proxy_set_header Host $host;
  add_header X-Content-Type-Options nosniff;
  add_header Referrer-Policy strict-origin-when-cross-origin;
 }}
}}
'''
 file=Path('conf/sites.conf')
 if file.exists() and file.read_text()!=conf:raise RuntimeError('check existing gateway first')
 file.write_text(conf)
 cmd('docker','exec','br-id100-edge','nginx','-t')
 cmd('docker','exec','br-id100-edge','nginx','-s','reload')
 print('promoted',rev)
def public(d):
 def request(host,path):
  cmd('curl','-fsS','--connect-timeout','8','--max-time','25','--resolve',host+':443:127.0.0.1','-o','/dev/null','https://'+host+path)
 request(d,'/');request('www.'+d,'/')
 p=json.loads(Path('profiles/'+d[:-4]+'.json').read_text())
 for i in range(3):
  try:
   root='https://'+d
   def get(url):return cmd('curl','-fsS','--max-time','25',url)
   html=get(root+'/')
   assert 'lang="'+p['language']+'"' in html and p['local']['site']['umami']['websiteId'] in html
   assert cmd('curl','-fsS','--max-time','20','-o','/dev/null','-w','%{redirect_url}','https://www.'+d+'/')==root+'/'
   assert len(re.findall('<loc>',get(root+'/sitemap.xml')))==len(p['entries'])+7
   assert 'Sitemap:' in get(root+'/robots.txt')
   return [d,True]
  except Exception as ex: reason=repr(ex);time.sleep(3)
 return [d,False,reason]
if __name__=='__main__':
 for a in sys.argv[1:]:
  if a=='public':
   with cf.ThreadPoolExecutor(8) as pool:results=list(pool.map(public,domains))
   Path('public.json').write_text(json.dumps(results));print('passed',sum(r[1] for r in results),[r for r in results if not r[1]][:10])
  else:dict(build=build,test=test,promote=promote)[a]()

