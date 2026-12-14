"""Issue an independent certificate per confirmed apex + www with the host's own certbot."""
import fcntl,json,subprocess,ssl,os,time
from pathlib import Path
folder=Path('/opt/brazil-site-group/backups/regional140-20261214')
lock=(folder/'certify.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
plan=json.loads((folder/'deployment-plan.json').read_text())
proof={r[0] for r in json.loads((folder/'dns-proof.json').read_text()) if r[1]}
mounts=json.loads(subprocess.check_output(['docker','inspect',next(k for k in plan['existingContainers'] if k.endswith('-nginx-1'))]))[0]['Mounts']
certs=Path(next(m['Source'] for m in mounts if m['Destination']=='/etc/letsencrypt'))
webroot=next(m['Name'] for m in mounts if m['Destination']=='/var/www/certbot')
def info(domain):
 cert=certs/'live'/domain/'fullchain.pem'
 if not cert.exists():return None
 data=ssl._ssl._test_decode_cert(str(cert))
 assert {domain,'www.'+domain}<={v for k,v in data['subjectAltName'] if k=='DNS'}
 return data['notAfter'] if ssl.cert_time_to_seconds(data['notAfter'])>time.time()+7*86400 else None
fails=0
for p in plan['profiles']:
 d=p['domain']
 assert {d,'www.'+d}<=proof
 until=info(d)
 if not until:
  cmd=['docker','run','--rm','-v',str(certs)+':/etc/letsencrypt','-v',webroot+':/var/www/certbot','certbot/certbot:v5.10.0','certonly','--webroot','-w','/var/www/certbot','--non-interactive','--keep-until-expiring','--cert-name',d,'-d',d,'-d','www.'+d]
  r=subprocess.run(cmd,capture_output=True,text=True,timeout=160)
  if r.returncode:
   fails+=1
   print(json.dumps({'domain':d,'ready':False,'error':(r.stdout+r.stderr)[-800:]}),flush=True)
   if fails>=2:break
   continue
  until=info(d)
 assert until
 print(json.dumps({'domain':d,'ready':True,'expires':until}),flush=True)
