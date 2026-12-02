"""Deploy just the independent TelaMundo app; run as root on its Docker host."""
import argparse,json,subprocess,time,sys,re
from pathlib import Path
from datetime import datetime,timezone

parser=argparse.ArgumentParser();parser.add_argument('sha');parser.add_argument('--uat',action='store_true');args=parser.parse_args()
assert re.fullmatch('[a-f0-9]{40}',args.sha)
root=Path('/opt/brazil-site-group');source=Path(__file__).resolve().parent
network='brazil-platform' if args.uat else 'brazil-production'
image='brazil-telamundo-editor:'+args.sha
compose=['docker','compose','--env-file',str(root/'images.env'),'-f',str(root/'compose.yaml')]
def run(cmd,**kw):return subprocess.run(cmd,text=True,check=True,**kw)
def api(code):return json.loads(subprocess.check_output([*compose,'exec','-T','api','.venv/bin/python','-c',code],text=True))
before=api("import json,os;from sqlalchemy import select;from app.storage import Database,sites;db=Database(os.environ['DATABASE_URL']);\nwith db.connect() as c: print(json.dumps(c.execute(select(sites.c.data).where(sites.c.domain=='telamundo.com.br')).scalar_one()))")
assert before['referenceUrl']=='https://github.com/viliusle/miniPaint'
images={k:v for k,v in (line.split('=',1) for line in (root/'images.env').read_text().splitlines() if '=' in line) if k in ('API_IMAGE','ADMIN_IMAGE','PC_IMAGE')}
record={'time':datetime.now(timezone.utc).isoformat(),'sha':args.sha,'sharedImagesBefore':images,'previousSite':before,'image':image}
release_dir=root/'releases';release_dir.mkdir(exist_ok=True)
record_path=release_dir/('telamundo-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S')+'.json');record_path.write_text(json.dumps(record,ensure_ascii=False,indent=2))
run(['docker','build','--label','org.opencontainers.image.revision='+args.sha,'-t',image,str(source)])
app_root=Path('/opt/brazil-apps/telamundo.com.br');app_root.mkdir(parents=True,exist_ok=True)
app_compose=app_root/'compose.yaml'
app_compose.write_text(f'''name: brazil-telamundo
services:
  editor:
    image: {image}
    container_name: brazil-telamundo-editor
    restart: unless-stopped
    read_only: true
    tmpfs: [/var/cache/nginx, /var/run, /tmp]
    networks: [gateway]
networks:
  gateway:
    external: true
    name: {network}
''')
run(['docker','compose','-f',str(app_compose),'up','-d','--no-deps','editor'])
for attempt in range(15):
 health=subprocess.check_output(['docker','inspect','--format','{{.State.Health.Status}}','brazil-telamundo-editor'],text=True).strip()
 if health=='healthy':break
 time.sleep(2)
else:raise RuntimeError('Editor container did not become healthy')
run(['docker','exec','brazil-telamundo-editor','wget','-q','-O','/dev/null','http://127.0.0.1/dist/bundle.js'])

def config(tls=False):
 proxy='''location / { resolver 127.0.0.11 valid=10s ipv6=off; set $editor brazil-telamundo-editor:80; proxy_pass http://$editor; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; }'''
 challenge='location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; try_files $uri =404; }'
 http='location / { return 301 https://telamundo.com.br$request_uri; }' if tls else proxy
 result='server { listen 80; server_name telamundo.com.br; '+challenge+' '+http+' }\n'
 if tls:result+='server { listen 443 ssl; server_name telamundo.com.br; ssl_certificate /etc/letsencrypt/live/telamundo.com.br/fullchain.pem; ssl_certificate_key /etc/letsencrypt/live/telamundo.com.br/privkey.pem; ssl_protocols TLSv1.2 TLSv1.3; '+proxy+' }\n'
 return result
def settings(enabled,nginx):
 values=json.dumps({'enabled':enabled,'nginxConfig':nginx})
 return api("""import json,os
from sqlalchemy import select,update
from app.storage import Database,sites,state
from app.schemas import Site
db=Database(os.environ['DATABASE_URL'])
with db.connect() as c:
 revision=db.lock(c)
 current=c.execute(select(sites.c.data).where(sites.c.domain=='telamundo.com.br')).scalar_one()
 assert current['referenceUrl']=='https://github.com/viliusle/miniPaint'
 current.update(json.loads("""+repr(values)+"""))
 current=Site.model_validate(current).model_dump()
 c.execute(update(sites).where(sites.c.id==current['id']).values(data=current,enabled=current['enabled']))
 c.execute(update(state).where(state.c.id==1).values(revision=revision+1))
 print(json.dumps(current))
""")
sys.path.insert(0,str(root/'deploy'))
if args.uat:
 from gateway import apply_config,render
 def gateway():
  import fcntl
  with (root/'.gateway.lock').open('w') as lock:
   fcntl.flock(lock,fcntl.LOCK_EX)
   manifest=json.loads(subprocess.check_output([*compose,'exec','-T','api','.venv/bin/python','-m','app.export_nginx'],text=True))['sites']
   apply_config(root,render(manifest,'46.250.237.49',Path('/opt/brazil-cicd/certs/local/live')))
else:
 from production_runtime import gateway
try:
 settings(True,config());gateway()
 if not args.uat:
  run([*compose,'run','--rm','--no-deps','certbot','certonly','--webroot','-w','/var/www/certbot','--non-interactive','--keep-until-expiring','-d','telamundo.com.br','--cert-name','telamundo.com.br'])
  site=settings(True,config(True));gateway()
 else:site=settings(True,config())
except Exception:
 settings(before['enabled'],before.get('nginxConfig',''));gateway();raise
record.update({'status':'deployed','health':health,'site':site,'sharedImagesAfter':{k:v for k,v in (line.split('=',1) for line in (root/'images.env').read_text().splitlines() if '=' in line) if k in images}})
record_path.write_text(json.dumps(record,ensure_ascii=False,indent=2));print(json.dumps(record,ensure_ascii=False))
