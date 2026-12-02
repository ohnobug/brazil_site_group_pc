"""Enable HTTP/1.1 only for the managed editor upstream so gzip stays available."""
import json,subprocess,sys
from pathlib import Path
root=Path('/opt/brazil-site-group')
base=['docker','compose','--env-file',str(root/'images.env'),'-f',str(root/'compose.yaml')]
code="""import os,json
from sqlalchemy import select,update
from app.storage import Database,sites,state
db=Database(os.environ['DATABASE_URL'])
with db.connect() as c:
 revision=db.lock(c)
 site=c.execute(select(sites.c.data).where(sites.c.domain=='telamundo.com.br')).scalar_one()
 before=site.get('nginxConfig','')
 if 'proxy_http_version 1.1;' not in before:
  assert 'proxy_pass http://$editor;' in before
  site['nginxConfig']=before.replace('proxy_pass http://$editor;','proxy_http_version 1.1; proxy_pass http://$editor;')
  c.execute(update(sites).where(sites.c.id==site['id']).values(data=site))
  c.execute(update(state).where(state.c.id==1).values(revision=revision+1))
 print(json.dumps({'domain':site['domain'],'previous':before,'current':site['nginxConfig']}))
"""
record=json.loads(subprocess.check_output([*base,'exec','-T','api','.venv/bin/python','-c',code],text=True))
sys.path.insert(0,str(root/'deploy'));from production_runtime import gateway
gateway();print(json.dumps(record))
