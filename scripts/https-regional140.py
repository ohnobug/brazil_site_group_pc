"""Promote only verified domains, checking existing gateway ownership under its lock."""
import subprocess,os,json,hashlib,fcntl,ssl,time,urllib.request
from pathlib import Path
root=Path('/opt/brazil-site-group');folder=root/'backups/regional140-20261214'
os.umask(0o077)
lock=(root/'.gateway.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX)
plan=json.loads((folder/'deployment-plan.json').read_text())
assert plan['revision'] in ('25a48920ec5571e46af8007fd67d46d9b2e96c2e','6413d6aa21ef46008115c18c53b25997019ce1fa')
ng=next(k for k in plan['existingContainers'] if k.endswith('-nginx-1'))
containers=json.loads(subprocess.check_output(['docker','inspect',ng]+['brazil-r140-r140-'+p['key']+'-1' for p in plan['profiles']]))
certs=Path(next(m['Source'] for m in containers[0]['Mounts'] if m['Destination']=='/etc/letsencrypt'))
confirmed={r[0] for r in json.loads((folder/'dns-proof.json').read_text()) if r[1]}
owned=folder/'gateway-owned.conf'
target=root/'nginx/regional140.conf';managed=root/'nginx/managed.conf'
current=target.read_text() if target.exists() else ''
original=managed.read_text();remaining=original
begin='# BEGIN regional140-20261214\n';end='# END regional140-20261214\n'
if begin in original:
 assert original.count(begin)==original.count(end)==1
 expected=begin+owned.read_text()+end
 assert expected in original and not current
 remaining=original.replace(expected,'',1)
if plan['host']=='216.128.173.106':
 assert all(('server_name '+p['domain']+';') not in remaining for p in plan['profiles'])
else:
 for source in remaining.split('server {')[1:]:
  if 'listen 443' in source:assert not any('server_name '+p['domain']+';' in source for p in plan['profiles'])
if begin in current:
 assert current.count(begin)==current.count(end)==1
 first=current.index(begin);last=current.index(end,first)+len(end)
 assert current[first:last]==begin+owned.read_text()+end,'Newer gateway edit exists'
else:
 assert all('server_name '+p['domain']+';' not in current for p in plan['profiles'])
 first=last=len(current)
 assert current==''
acme='    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; try_files $uri =404; }'
blocks=[];ready=[];pending=[]
for c,p in zip(containers[1:],plan['profiles']):
 d=p['domain'];key=p['key'];assert c['Image'] in (plan['imageId'],'sha256:8f41fa09bb08abff2c9fb6b7147077983965b4bc920ef766d2226e0754460146') and c['Config']['Labels']['site-group.domain']==d
 assert {d,'www.'+d}<=confirmed
 pem=certs/'live'/d/'fullchain.pem'
 https=False
 if pem.is_file():
  data=ssl._ssl._test_decode_cert(str(pem))
  assert {d,'www.'+d}<={v for k,v in data['subjectAltName'] if k=='DNS'}
  assert ssl.cert_time_to_seconds(data['notAfter'])>time.time()+86400
  https=True
 (ready if https else pending).append(d)
 loc=f"""    location / {{
        resolver 127.0.0.11 valid=10s ipv6=off;
        set $r140_upstream r140-{key}:3000;
        proxy_pass http://$r140_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }}"""
 block=f'# BEGIN regional140-site {d}\n'
 if https:
  tls=f"""    listen 443 ssl;
    ssl_certificate /etc/letsencrypt/live/{d}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/{d}/privkey.pem;"""
  block+=f"""server {{
    listen 80;
    server_name {d} www.{d};
{acme}
    location / {{ return 301 https://{d}$request_uri; }}
}}
server {{
{tls}
    server_name www.{d};
    return 301 https://{d}$request_uri;
}}
server {{
{tls}
    server_name {d};
{loc}
}}
"""
 else:
  block+=f"""server {{
    listen 80;
    server_name {d};
{acme}
{loc}
}}
server {{
    listen 80;
    server_name www.{d};
{acme}
    location / {{ return 301 http://{d}$request_uri; }}
}}
"""
 if https and plan['host']=='46.250.237.49':
  # This gateway already provides HTTP redirect and ACME in its default server.
  # The CMS exporter can therefore own explicit port 80 records without conflicts.
  assert 'location ^~ /.well-known/acme-challenge/' in remaining[:800] and 'return 301 https://$host$request_uri;' in remaining[:800]
  block=block[:block.index('server {')]+block[block.index('server {\n    listen 443 ssl;'):]
 blocks.append(block+f'# END regional140-site {d}\n')
batch='\n'.join(blocks)
new=current[:first]+begin+batch+end+current[last:]
if new!=current:
 assert all(c['State']['Health']['Status']=='healthy' for c in containers[1:] if c['Config']['Labels']['site-group.domain'] in ready and c['Config']['Labels']['site-group.domain'] not in json.loads((folder/'gateway.json').read_text())['readyDomains']) if (folder/'gateway.json').exists() else all(c['State']['Health']['Status']=='healthy' for c in containers[1:])
 (folder/('gateway-snapshot-'+str(time.time_ns())+'.conf')).write_text(current)
 if remaining!=original:
  assert managed.read_text()==original
  (folder/'managed-before-split.conf').write_text(original)
  managed.write_text(remaining)
 target.write_text(new)
 try:
  subprocess.run(['docker','exec',ng,'nginx','-t'],check=True,capture_output=True)
  subprocess.run(['docker','exec',ng,'nginx','-s','reload'],check=True,capture_output=True)
 except subprocess.CalledProcessError as e:
  if target.read_text()==new:target.write_text(current)
  if remaining!=original and managed.read_text()==remaining:managed.write_text(original)
  print(e.stderr.decode()[-550:]);raise
 owned.write_text(batch)
helper=root/'deploy/rollback-regional140-20261214.py'
prior=helper.read_text()
if "target=root/'nginx/managed.conf'" in prior:
 assert "regional140-20261214" in prior
 helper.write_text(prior.replace("target=root/'nginx/managed.conf'","target=root/'nginx/regional140.conf'"))
result={'host':plan['host'],'certified':len(ready),'pending':len(pending),'readyDomains':ready,'pendingDomains':pending,'preservedOriginalGateway':managed.read_text()==(folder/'gateway-before.conf').read_text(),'sha256':hashlib.sha256(new.encode()).hexdigest()}
(folder/'gateway.json').write_text(json.dumps(result));print(json.dumps({k:v for k,v in result.items() if not k.endswith('Domains')}))
