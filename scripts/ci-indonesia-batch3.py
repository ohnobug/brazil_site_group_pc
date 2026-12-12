"""Build-only isolated Jenkins job. Existing shared jobs and live releases stay unchanged."""
import base64,http.cookiejar,json,ssl,urllib.parse,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
import sys
packet=json.load(sys.stdin);action=packet['action'];branch='codex/indonesia-batch3-20261212';job='brazil-site-group-pc-indonesia-batch3-20261212'
root=Path('/opt/brazil-cicd');values=json.loads((root/'secrets/bootstrap.json').read_text())
auth='Basic '+base64.b64encode(('admin:'+values['jenkins_password']).encode()).decode()
context=ssl.create_default_context();context.load_verify_locations(cafile=str(root/'certs/local/ip/fullchain.pem'))
client=urllib.request.build_opener(urllib.request.HTTPSHandler(context=context),urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
base='https://46.250.237.49/jenkins'
def call(route,data=None,headers=None):
 return client.open(urllib.request.Request(base+route,data=data,headers={'Authorization':auth,**(headers or {})}),timeout=45)
if action=='build':
 crumb=json.load(call('/crumbIssuer/api/json'));headers={crumb['crumbRequestField']:crumb['crumb']}
 config=ET.fromstring(call('/job/brazil-site-group-pc/config.xml').read());specs=config.findall('.//hudson.plugins.git.BranchSpec/name')
 assert len(specs)==1
 specs[0].text='*/'+branch;config.find('.//scriptPath').text='Jenkinsfile.indonesia-batch3'
 triggers=config.find('triggers')
 if triggers is not None:triggers.clear()
 existing={j['name'] for j in json.load(call('/api/json?tree=jobs[name]'))['jobs']}
 if job in existing:
  old=ET.fromstring(call('/job/'+job+'/config.xml').read())
  assert [s.text for s in old.findall('.//hudson.plugins.git.BranchSpec/name')]==['*/'+branch]
  assert old.find('.//scriptPath').text=='Jenkinsfile.indonesia-batch3'
 else:call('/createItem?name='+job,ET.tostring(config,encoding='utf-8'),{**headers,'Content-Type':'application/xml'}).close()
 try:response=call('/job/'+job+'/buildWithParameters?DEPLOY=false',b'',headers)
 except urllib.error.HTTPError as e:
  if e.code!=400:raise
  response=call('/job/'+job+'/build?'+urllib.parse.urlencode({'json':json.dumps({'parameter':[{'name':'DEPLOY','value':False}]})}),b'',headers)
 print(json.dumps({'job':job,'queue':response.headers.get('Location'),'deploy':False}))
elif action=='status':
 print(json.dumps(json.load(call('/job/'+job+'/lastBuild/api/json?tree=number,building,result,url,duration,actions[parameters[name,value],lastBuiltRevision[SHA1]]'))))
elif action=='log':
 print('\n'.join(call('/job/'+job+'/lastBuild/consoleText').read().decode().splitlines()[-50:]))
elif action=='validation':
 import re,subprocess
 text=call('/job/'+job+'/lastBuild/consoleText').read().decode()
 totals={name:int(values[-1]) for name in ['tests','pass','fail'] if (values:=re.findall(r'(?:#|ℹ)\s+'+name+r'\s+(\d+)',text))}
 assert totals.get('tests')==119 and totals.get('pass')==119 and totals.get('fail')==0
 enabled=subprocess.run(['systemctl','is-enabled','brazil-certificates.timer'],capture_output=True,text=True)
 active=subprocess.run(['systemctl','is-active','brazil-certificates.timer'],capture_output=True,text=True)
 print(json.dumps({'ciTests':totals,'certificateRenewalEnabled':enabled.stdout.strip(),'certificateRenewalActive':active.stdout.strip()}))
else:raise ValueError('Unsupported action')
