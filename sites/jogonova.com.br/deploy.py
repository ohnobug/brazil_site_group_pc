"""Deploy this independent static site on an existing site-group Docker host."""
import argparse,json,subprocess,time,sys,re,socket,ssl,http.client,hashlib
from pathlib import Path
from datetime import datetime,timezone
parser=argparse.ArgumentParser();parser.add_argument('sha');parser.add_argument('--uat',action='store_true');args=parser.parse_args()
assert re.fullmatch('[0-9a-f]{40}',args.sha)
DOMAIN='jogonova.com.br';ROOT=Path('/opt/brazil-site-group');image='brazil-jogonova-english:'+args.sha
def run(command,**kwargs):return subprocess.run(command,text=True,check=True,**kwargs)
def output(command):return subprocess.check_output(command,text=True)
revision=output(['docker','image','inspect','--format','{{index .Config.Labels "org.opencontainers.image.revision"}}',image]).strip();assert revision==args.sha
network='brazil-platform' if args.uat else 'brazil-production'
app=Path('/opt/brazil-apps/jogonova.com.br');app.mkdir(parents=True,exist_ok=True)
compose=app/'compose.yaml';previous_compose=compose.read_text() if compose.exists() else None
container='brazil-jogonova-english'
config=f'''name: brazil-jogonova-english
services:
  english:
    image: {image}
    container_name: {container}
    restart: unless-stopped
    read_only: true
    tmpfs: [/var/cache/nginx, /var/run, /tmp]
    networks: [gateway]
'''+('    ports: ["127.0.0.1:18125:80"]\n' if args.uat else '')+f'''networks:
  gateway:
    external: true
    name: {network}
'''
def health():
 for _ in range(20):
  status=output(['docker','inspect','--format','{{.State.Health.Status}}',container]).strip()
  if status=='healthy':return status
  time.sleep(2)
 raise RuntimeError('English container failed health checks')
def deploy_container():
 compose.write_text(config);run(['docker','compose','-f',str(compose),'up','-d','--no-deps','english']);return health()
if args.uat:
 status=deploy_container();run(['docker','exec',container,'wget','-q','-O','/dev/null','http://127.0.0.1/letra/a/']);print(json.dumps({'environment':'uat','image':image,'health':status,'preview':'http://127.0.0.1:18125'}));raise SystemExit()
sys.path.insert(0,str(ROOT/'deploy'))
from production_runtime import exclusive,gateway,COMPOSE
from gateway import proxy
def api(code):return json.loads(output([*COMPOSE,'exec','-T','api','.venv/bin/python','-c',code]))
def site_read():return api("""import os,json
from sqlalchemy import select
from app.storage import Database,sites
db=Database(os.environ['DATABASE_URL'])
with db.connect() as c: row=c.execute(select(sites.c.data).where(sites.c.domain=='jogonova.com.br')).scalar_one_or_none()
print(json.dumps(row))
""")
def site_write(config,enabled=True):
 values=json.dumps({'enabled':enabled,'nginxConfig':config},ensure_ascii=True)
 return api("""import os,json,uuid
from sqlalchemy import select,insert,update,func
from app.storage import Database,sites,state
from app.schemas import Site
db=Database(os.environ['DATABASE_URL'])
with db.connect() as c:
 revision=db.lock(c)
 row=c.execute(select(sites.c.data).where(sites.c.domain=='jogonova.com.br')).scalar_one_or_none()
 if row and row.get('referenceUrl')!='https://basicenglishspeaking.com/3000-most-common-words/':raise RuntimeError('Domain claimed by another project; stop')
 if row is None:
  row=Site.model_validate({'id':str(uuid.uuid5(uuid.NAMESPACE_URL,'brazil-site-group:jogonova.com.br')),'name':'JogoNova Inglês','domain':'jogonova.com.br','language':'pt-BR','timezone':'America/Sao_Paulo','enabled':False,'description':'Inglês para brasileiros: vocabulário, significados em português, IPA e exercícios gratuitos.','notes':'Independent English learning site; collected 2888 entries plus 18 editorial essentials.','referenceUrl':'https://basicenglishspeaking.com/3000-most-common-words/','demo':False,'enabledModules':[]}).model_dump()
  ordinal=c.execute(select(func.max(sites.c.ordinal))).scalar_one()
  c.execute(insert(sites).values(id=row['id'],domain=row['domain'],enabled=False,ordinal=(ordinal or 0)+1,data=row))
 row=Site.model_validate({**row,**json.loads("""+repr(values)+""")}).model_dump()
 c.execute(update(sites).where(sites.c.id==row['id']).values(enabled=row['enabled'],data=row));c.execute(update(state).where(state.c.id==1).values(revision=revision+1))
print(json.dumps({k:row[k] for k in ['id','name','domain','enabled','referenceUrl']}))
""")
def nginx(tls=False):
 challenge='location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; try_files $uri =404; }'
 upstream='location / { '+proxy(container+':80')+' }'
 result='server { listen 80; server_name '+DOMAIN+'; '+challenge+' '+('location / { return 301 https://'+DOMAIN+'$request_uri; }' if tls else upstream)+' }\n'
 result+='server { listen 80; server_name www.'+DOMAIN+'; '+challenge+' location / { return 301 https://'+DOMAIN+'$request_uri; } }\n'
 if tls:
  cert='ssl_certificate /etc/letsencrypt/live/'+DOMAIN+'/fullchain.pem; ssl_certificate_key /etc/letsencrypt/live/'+DOMAIN+'/privkey.pem; ssl_protocols TLSv1.2 TLSv1.3;'
  result+='server { listen 443 ssl; server_name '+DOMAIN+'; '+cert+' '+upstream+' }\n'
  result+='server { listen 443 ssl; server_name www.'+DOMAIN+'; '+cert+' location / { return 301 https://'+DOMAIN+'$request_uri; } }\n'
 return result
context=ssl.create_default_context()
class OriginHTTPS(http.client.HTTPSConnection):
 def connect(self):self.sock=context.wrap_socket(socket.create_connection(('216.128.173.106',443),timeout=20),server_hostname=self.host)
def get(path,host=DOMAIN):
 c=OriginHTTPS(host,timeout=20);c.request('GET',path);r=c.getresponse();result=(r.status,r.read(),dict(r.getheaders()));c.close();return result
def shared():return {k:v for k,v in (l.split('=',1) for l in (ROOT/'images.env').read_text().splitlines() if '=' in l) if k in ['API_IMAGE','ADMIN_IMAGE','PC_IMAGE']}
with exclusive('.jogonova-release.lock'):
 before=site_read()
 if before and before.get('referenceUrl')!='https://basicenglishspeaking.com/3000-most-common-words/':raise RuntimeError('Domain already assigned to a different project')
 record={'time':datetime.now(timezone.utc).isoformat(),'sha':args.sha,'image':image,'sharedImagesBefore':shared(),'previousSite':before,'previousCompose':previous_compose,'previousGatewaySha256':hashlib.sha256((ROOT/'nginx/managed.conf').read_bytes()).hexdigest()}
 record_path=ROOT/'releases'/('jogonova-english-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.json');record_path.parent.mkdir(exist_ok=True);record_path.write_text(json.dumps(record,ensure_ascii=False,indent=2))
 try:
  status=deploy_container();site_write(nginx(False));gateway()
  with exclusive('.certificates.lock'):
   run([*COMPOSE,'run','--rm','--no-deps','certbot','certonly','--webroot','-w','/var/www/certbot','--agree-tos','--register-unsafely-without-email','--non-interactive','--keep-until-expiring','--cert-name',DOMAIN,'-d',DOMAIN,'-d','www.'+DOMAIN],cwd=ROOT)
  site=site_write(nginx(True));gateway();time.sleep(2)
  checks=[]
  for url in ['/','/vocabulario/','/palavra/learn/','/palavra/water/','/palavra/i/','/buscar/?q=agua','/praticar/','/favoritos/','/pronuncia/','/sobre/','/privacidade/','/sitemap.xml','/assets/site.css','/assets/site.js','/dados/words.json']+['/letra/'+l+'/' for l in 'abcdefghijklmnopqrstuvwxyz']:
   code,body,headers=get(url);assert code==200,(url,code);checks.append({'path':url,'status':code,'bytes':len(body)})
   if url=='/':assert b'JogoNova' in body and b'2.906' in body
  assert get('/not-a-valid-learning-page/')[0]==404
  code,body,headers=get('/letra/a/?pagina=2','www.'+DOMAIN);assert code==301 and headers['Location']=='https://'+DOMAIN+'/letra/a/?pagina=2'
  record.update(status='deployed',health=status,site=site,checks=checks,sharedImagesAfter=shared(),releaseFile=str(record_path),cssSha256=hashlib.sha256(get('/assets/site.css')[1]).hexdigest())
 except Exception as error:
  site_write(before.get('nginxConfig','') if before else '',before['enabled'] if before else False);gateway()
  if previous_compose:
   compose.write_text(previous_compose);run(['docker','compose','-f',str(compose),'up','-d','--no-deps','english'])
  else:run(['docker','compose','-f',str(compose),'stop','english'])
  record.update(status='failed-and-restored',error=type(error).__name__);record_path.write_text(json.dumps(record,ensure_ascii=False,indent=2));raise
 record_path.write_text(json.dumps(record,ensure_ascii=False,indent=2));print(json.dumps(record,ensure_ascii=False))
