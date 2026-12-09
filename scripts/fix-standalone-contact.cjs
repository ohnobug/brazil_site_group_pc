const fs=require('fs'),{spawnSync}=require('child_process');
const code=String.raw`import contextlib,hashlib,json,os,re,subprocess,sys
from pathlib import Path
os.umask(0o077);sys.path.insert(0,'/opt/brazil-site-group/deploy')
import production_runtime as runtime
from gateway import apply_config,render
folder=runtime.ROOT/'backups/site-messages-20261209';domains=['jogonova.com.br','telamundo.com.br']
native="""import json,os,sys\nfrom sqlalchemy import select,update\nfrom app.storage import Database,sites,state\nfrom app.schemas import Site\np=json.load(sys.stdin);db=Database(os.environ['DATABASE_URL'])\nwith db.connect() as c:\n if p['action']=='read':\n  rows=[dict(r) for r in c.execute(select(sites).where(sites.c.domain.in_(p['domains']))).mappings()]\n  print(json.dumps(rows));raise SystemExit(0)\n revision=db.lock(c)\n for item in p['changes']:\n  row=c.execute(select(sites).where(sites.c.domain==item['domain']).with_for_update()).mappings().one();data=dict(row['data'])\n  assert data.get('nginxConfig','')==item['expected'],'Concurrent routing change: '+item['domain']\n  data['nginxConfig']=item['config'];Site.model_validate(data)\n  c.execute(update(sites).where(sites.c.id==row['id']).values(data=data))\n c.execute(update(state).where(state.c.id==1).values(revision=revision+1))\nprint(json.dumps({'updated':len(p['changes'])}))\n"""
def api(packet):
 p=subprocess.run(['docker','exec','-i','brazil-site-group-production-api-1','.venv/bin/python','-c',native],input=json.dumps(packet),capture_output=True,text=True)
 if p.returncode:raise RuntimeError(p.stderr or p.stdout)
 return json.loads(p.stdout)
def proxy(target,var):
 return 'resolver 127.0.0.11 valid=10s ipv6=off; set $'+var+' '+target+'; proxy_http_version 1.1; proxy_pass http://$'+var+'; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme;'
def decorate(cfg,domain):
 if '# Site message routes 20261209' in cfg:
  return re.sub(r'location = /sobre-patchy\.html \{[^\n]*\}\n','',cfg) if domain=='telamundo.com.br' else cfg
 assert cfg.count('location / { resolver')==1,'Unexpected custom config: '+domain
 shared=proxy('pc:3000','reader_contact_pc')
 routes='\n# Site message routes 20261209\n'+'\n'.join('location = '+path+' { '+shared+' }' for path in ['/contact','/contact/send','/contact.css'])+'\n'
 if domain=='jogonova.com.br':
  assert 'brazil-jogonova-english:80' in cfg
  extra='proxy_set_header Accept-Encoding ""; sub_filter \'</footer>\' \'<p><a href="/contact">Contato / correções</a></p></footer>\'; '
  return cfg.replace('location / { resolver',routes+'location / { '+extra+'resolver',1)
 assert 'brazil-telamundo-editor:80' in cfg
 return cfg.replace('location / { resolver',routes+'location / { resolver',1)
with runtime.exclusive('.promotion.lock'),runtime.exclusive('.gateway.lock'):
 rows=api({'action':'read','domains':domains});assert len(rows)==2
 before=folder/'standalone-routing-before.json'
 if not before.exists():before.write_text(json.dumps(rows))
 managed=folder/'standalone-managed-before.conf'
 if not managed.exists():managed.write_text((runtime.ROOT/'nginx/managed.conf').read_text())
 changes=[{'domain':row['domain'],'expected':row['data'].get('nginxConfig',''),'config':decorate(row['data'].get('nginxConfig',''),row['domain'])} for row in rows]
 changes=[p for p in changes if p['config']!=p['expected']]
 if changes:
  api({'action':'write','changes':changes})
  try:apply_config(runtime.ROOT,render(runtime.manifest(),'admin.brasilgiro.com',runtime.ROOT/'certs/live',production=True))
  except BaseException:
   api({'action':'write','changes':[{'domain':p['domain'],'expected':p['config'],'config':p['expected']} for p in changes]});raise
print(json.dumps({'domains':domains,'changed':len(changes),'routes':['/contact','/contact/send','/contact.css'],'jogonovaEntry':'footer','telamundoEntry':'direct /contact page and admin link; editor UI unchanged','telamundoEditorInterfaceChanged':False,'originalUpstreamsPreserved':True,'articlesAndMessagesModified':False,'checkpoint':str(before)}))
`;
const r=spawnSync('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-'],{input:code,encoding:'utf8',windowsHide:true,timeout:60000});if(r.status!==0)throw Error(r.stderr||r.stdout);const lines=r.stdout.trim().split('\n'),result=JSON.parse(lines.at(-1));fs.writeFileSync('reports/site-messages-2026-12-09/standalone-routing.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
