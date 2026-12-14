import base64,http.cookiejar,json,ssl,urllib.parse,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
import sys
packet=json.load(sys.stdin);action=packet['action'];branch='codex/regional-140-20261214';job='brazil-site-group-regional140-20261214'
root=Path('/opt/brazil-cicd');values=json.loads((root/'secrets/bootstrap.json').read_text())
auth='Basic '+base64.b64encode(('admin:'+values['jenkins_password']).encode()).decode()
context=ssl.create_default_context(cafile=str(root/'certs/local/ip/fullchain.pem'));context.verify_flags|=ssl.VERIFY_X509_PARTIAL_CHAIN
client=urllib.request.build_opener(urllib.request.HTTPSHandler(context=context),urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
base='https://46.250.237.49/jenkins'
def call(route,data=None,headers=None):return client.open(urllib.request.Request(base+route,data=data,headers={'Authorization':auth,**(headers or {})}),timeout=45)
if action=='build':
 crumb=json.load(call('/crumbIssuer/api/json'));headers={crumb['crumbRequestField']:crumb['crumb']}
 config=ET.fromstring(call('/job/brazil-site-group-pc/config.xml').read());specs=config.findall('.//hudson.plugins.git.BranchSpec/name');assert len(specs)==1
 specs[0].text='*/'+branch;config.find('.//scriptPath').text='Jenkinsfile.regional140'
 triggers=config.find('triggers')
 if triggers is not None:triggers.clear()
 scm=config.find('.//scm');remote=scm.find('.//hudson.plugins.git.UserRemoteConfig');refspec=remote.find('refspec')
 if refspec is None:refspec=ET.SubElement(remote,'refspec')
 refspec.text='+refs/heads/'+branch+':refs/remotes/origin/'+branch
 extensions=scm.find('extensions')
 if extensions is None:extensions=ET.SubElement(scm,'extensions')
 for old in list(extensions):
  if old.tag=='hudson.plugins.git.extensions.impl.CloneOption':extensions.remove(old)
 clone=ET.SubElement(extensions,'hudson.plugins.git.extensions.impl.CloneOption')
 for k,v in [('shallow','true'),('noTags','true'),('depth','1'),('honorRefspec','true'),('timeout','10')]:ET.SubElement(clone,k).text=v
 existing={j['name'] for j in json.load(call('/api/json?tree=jobs[name]'))['jobs']}
 if job in existing:
  old=ET.fromstring(call('/job/'+job+'/config.xml').read());assert [s.text for s in old.findall('.//hudson.plugins.git.BranchSpec/name')]==['*/'+branch];assert old.find('.//scriptPath').text=='Jenkinsfile.regional140'
 else:call('/createItem?name='+job,ET.tostring(config,encoding='utf-8'),{**headers,'Content-Type':'application/xml'}).close()
 try:response=call('/job/'+job+'/buildWithParameters?DEPLOY=false',b'',headers)
 except urllib.error.HTTPError as e:
  if e.code!=400:raise
  response=call('/job/'+job+'/build?'+urllib.parse.urlencode({'json':json.dumps({'parameter':[{'name':'DEPLOY','value':False}]})}),b'',headers)
 print(json.dumps({'job':job,'queue':response.headers.get('Location'),'deploy':False}))
elif action=='status':print(json.dumps(json.load(call('/job/'+job+'/lastBuild/api/json?tree=number,building,result,url,duration,actions[parameters[name,value],lastBuiltRevision[SHA1]]'))))
elif action=='log':print('\n'.join(call('/job/'+job+'/lastBuild/consoleText').read().decode().splitlines()[-65:]))
elif action=='validation':
 text=call('/job/'+job+'/lastBuild/consoleText').read().decode();assert 'Ran 25 tests' in text and '\nOK\n' in text.replace('\r','').replace('] ','\n'), 'Inspect Python test log'
 print(json.dumps({'tests':25,'passed':25,'failed':0}))
else:raise ValueError('Unsupported action')
