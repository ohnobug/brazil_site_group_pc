"""Release only the independent editor, retaining the verified preceding image."""
import argparse,subprocess,json,time,sys,fcntl,urllib.request
from pathlib import Path
from datetime import datetime,timezone

p=argparse.ArgumentParser();p.add_argument('sha');p.add_argument('--uat',action='store_true');args=p.parse_args()
assert len(args.sha)==40 and all(c in '0123456789abcdef' for c in args.sha)
source=Path(__file__).resolve().parent;root=Path('/opt/brazil-site-group')
image='brazil-telamundo-patchy:'+args.sha
network='brazil-platform' if args.uat else 'brazil-production'
base=['docker','compose','--env-file',str(root/'images.env'),'-f',str(root/'compose.yaml')]
candidate='telamundo-patchy-check-'+args.sha[:12]
def run(cmd,**kw):return subprocess.run(cmd,check=True,text=True,**kw)
def api(code):return json.loads(subprocess.check_output([*base,'exec','-T','api','.venv/bin/python','-c',code],text=True))
def healthy(name):
 for attempt in range(20):
  status=subprocess.check_output(['docker','inspect','--format','{{.State.Health.Status}}',name],text=True).strip()
  if status=='healthy':return
  time.sleep(2)
 raise RuntimeError('Editor health check failed: '+name)
run(['docker','build','-f',str(source/'Dockerfile.patchy'),'--label','org.opencontainers.image.revision='+args.sha,'-t',image,str(source)])
run(['docker','run','-d','--name',candidate,'--network',network,'--read-only','--tmpfs','/var/cache/nginx','--tmpfs','/var/run','--tmpfs','/tmp',image])
try:
 healthy(candidate)
 run(['docker','exec',candidate,'nginx','-t'])
 for file in ['patchy.wasm','patchy.data','statistics.js','locale.js','onnxruntime-web-1.30.0/ort.wasm.min.mjs','ai-models/mobile_sam_image_encoder_int8.onnx']:
  run(['docker','exec',candidate,'wget','-q','-O','/dev/null','http://127.0.0.1/'+file])
 if args.uat:
  print(json.dumps({'status':'staged','image':image,'candidate':candidate,'health':'healthy','sharedGatewayUntouched':True}));sys.exit(0)
finally:
 if not args.uat:run(['docker','rm','-f',candidate])

app_root=Path('/opt/brazil-apps/telamundo.com.br');compose=app_root/'compose.yaml'
with (app_root/'.editor-release.lock').open('w') as lock:
 fcntl.flock(lock,fcntl.LOCK_EX)
 previous_compose=compose.read_text()
 previous_image=subprocess.check_output(['docker','inspect','--format','{{.Config.Image}}','brazil-telamundo-editor'],text=True).strip()
 if previous_image!='brazil-telamundo-editor:f732023af9231566c78561543f56a238d9306a4a' and previous_image!=image:
  raise RuntimeError('Unexpected editor release; retain concurrent work: '+previous_image)
 shared={k:v for k,v in (l.split('=',1) for l in (root/'images.env').read_text().splitlines() if '=' in l) if k in ['API_IMAGE','ADMIN_IMAGE','PC_IMAGE']}
 before=api("import os,json;from sqlalchemy import select;from app.storage import Database,sites;db=Database(os.environ['DATABASE_URL']);\nwith db.connect() as c: print(json.dumps(c.execute(select(sites.c.data).where(sites.c.domain=='telamundo.com.br')).scalar_one()))")
 assert before['enabled'] and before['language']=='pt-BR'
 record={'time':datetime.now(timezone.utc).isoformat(),'source':args.sha,'image':image,'previousImage':previous_image,'previousCompose':previous_compose,'sharedImagesBefore':shared,'previousSite':before}
 evidence=root/'releases'/('telamundo-patchy-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S')+'.json');evidence.write_text(json.dumps(record,ensure_ascii=False,indent=2))
 replacement=previous_compose.replace(previous_image,image)
 assert replacement!=previous_compose or previous_image==image
 try:
  compose.write_text(replacement)
  run(['docker','compose','-f',str(compose),'up','-d','--no-deps','editor'])
  healthy('brazil-telamundo-editor')
  sys.path.insert(0,str(root/'deploy'));from production_runtime import gateway
  gateway()
  for route in ['/', '/_analytics/script.js', '/_site/config']:
   with urllib.request.urlopen('https://telamundo.com.br'+route,timeout=30) as response:
    body=response.read()
    if route=='/':
     assert response.headers.get('Cross-Origin-Opener-Policy')=='same-origin'
     assert response.headers.get('Cross-Origin-Embedder-Policy')=='require-corp'
     assert 'Patchy 1.45' in body.decode('utf8')
    if route=='/_site/config':assert json.loads(body)['site']['umami']['websiteId']==before['id']
  code="""import os,json
from sqlalchemy import select,update
from app.storage import Database,sites,state
from app.schemas import Site
db=Database(os.environ['DATABASE_URL'])
with db.connect() as c:
 revision=db.lock(c)
 current=c.execute(select(sites.c.data).where(sites.c.domain=='telamundo.com.br')).scalar_one()
 current.update(referenceUrl='https://github.com/SethRobinson/Patchy',description='Editor de imagens em português brasileiro com PSD/PSB, texto, máscaras, camadas e objetos inteligentes. Baseado no Patchy 1.45.',notes='独立系统：Patchy 1.45 浏览器版。巴西葡语；原生 PSD/PSB、文字、蒙版和智能对象。独立容器 brazil-telamundo-editor；使用站群管理器的 Umami 绑定及自定义统计 JS。旧 miniPaint 镜像已保留，可独立回退。')
 current=Site.model_validate(current).model_dump()
 c.execute(update(sites).where(sites.c.id==current['id']).values(data=current))
 c.execute(update(state).where(state.c.id==1).values(revision=revision+1))
 print(json.dumps(current,ensure_ascii=False))
"""
  site=api(code)
 except Exception:
  compose.write_text(previous_compose);run(['docker','compose','-f',str(compose),'up','-d','--no-deps','editor']);healthy('brazil-telamundo-editor');raise
 record.update({'status':'deployed','site':site,'health':'healthy'});evidence.write_text(json.dumps(record,ensure_ascii=False,indent=2));print(json.dumps(record,ensure_ascii=False))
