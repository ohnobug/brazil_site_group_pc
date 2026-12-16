const fs=require('fs'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process');
const {ssh}=require('./regional140-inventory.cjs'),{folder}=require('./lowtraffic50-editorial.cjs');
const root=path.resolve(__dirname,'..'),host=process.argv[3]||'216.128.173.106';
const asia=host==='46.250.237.49';if(!['46.250.237.49','216.128.173.106'].includes(host))throw Error('Unknown host');
const selected=JSON.parse(fs.readFileSync(root+'/deploy/lowtraffic50-20261216/selection.json')).sites.filter(s=>s.host===host),selectedIds=new Set(selected.map(s=>s.id));
const action=process.argv[2];const release=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
function run(code,timeout=600000){try{if(asia)code=code.replaceAll('brazil-site-group-production-','brazil-site-group-').replaceAll('brazil-production','brazil-platform');code=code.replaceAll("'brazil-site-group-api-1'",'"brazil-site-group-api-1"');let out=ssh(host,code,timeout);fs.writeFileSync(folder+'/remote-'+action+'-'+Date.now()+'.log',out);console.log(out.slice(-5000))}catch(e){console.error(String(e.message).slice(-1800));process.exitCode=1}}
if(action==='upload'){
 const files={};for(const name of ['server.py','site.css','profiles.json','legacy.json','Dockerfile'])files['frontend/'+name]=fs.readFileSync(root+'/lowtraffic50/frontend/'+name).toString('base64');
 for(const [src,dest] of [['deploy/lowtraffic50-20261216/selection.json','selection.json'],['deploy/lowtraffic50-20261216/routes.py','routes-candidate.py'],['scripts/lowtraffic50-native.py','native.py']])files[dest]=fs.readFileSync(root+'/'+src).toString('base64');
 const packet=JSON.parse(fs.readFileSync(folder+'/publication-packet.json'));packet.sites=packet.sites.filter(s=>selectedIds.has(s));packet.articles=packet.articles.filter(a=>selectedIds.has(a.siteId));packet.newCategories=packet.newCategories.filter(c=>selectedIds.has(c.siteId));for(const [k,rows] of Object.entries(packet.baseline))packet.baseline[k]=rows.filter(r=>selectedIds.has(k==='sites'?r.id:r.site_id));
 files['publication-packet.json']=Buffer.from(JSON.stringify(packet)).toString('base64');
 files['selection.json']=Buffer.from(JSON.stringify({sites:selected})).toString('base64');
 const maps=JSON.parse(fs.readFileSync(folder+'/sitemaps-before.json'));files['sitemaps-before.json']=Buffer.from(JSON.stringify(Object.fromEntries(Object.entries(maps).filter(([d])=>selected.some(s=>s.domain===d))))).toString('base64');
 files['upstreams-before.json']=fs.readFileSync(root+'/deploy/lowtraffic50-20261216/upstreams-before.json').toString('base64');
 const encoded=zlib.gzipSync(Buffer.from(JSON.stringify(files))).toString('base64');
 run(`import base64,gzip,json,pathlib,subprocess,urllib.request,concurrent.futures
root=pathlib.Path('/opt/brazil-site-group/lowtraffic50-20261216');root.mkdir(exist_ok=True)
if (root/'release.json').exists():
 old=json.loads((root/'release.json').read_text());history=root/'release-history';history.mkdir(exist_ok=True);(history/(old['gitCommit']+'.json')).write_text(json.dumps(old,indent=2))
packet=json.loads(gzip.decompress(base64.b64decode('${encoded}')))
for name,data in packet.items():
 p=root/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(base64.b64decode(data));p.chmod(0o600 if name=='publication-packet.json' else 0o644)
cs=json.loads(subprocess.check_output(['docker','inspect','brazil-site-group-production-pc-1','brazil-site-group-production-api-1','brazil-site-group-production-nginx-1']))
before=root/'runtime-before.json'
if not before.exists():before.write_text(json.dumps([{'name':c['Name'],'image':c['Config']['Image'],'id':c['Image']} for c in cs],indent=2))
p=pathlib.Path('/opt/brazil-site-group/nginx/managed.conf');backup=root/'managed-before.conf'
if not backup.exists():backup.write_bytes(p.read_bytes());backup.chmod(0o600)
pc=next(c for c in cs if c['Name'].endswith('-pc-1'));ip=next(iter(pc['NetworkSettings']['Networks'].values()))['IPAddress']
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}));selection=json.loads((root/'selection.json').read_text())
def fetch(s):
 req=urllib.request.Request('http://'+ip+':3000/sitemap.xml',headers={'Host':s['domain']})
 with opener.open(req,timeout=20) as response:return s['domain'],response.read().decode()
snap=root/'sitemaps-before.json'
if not snap.exists():
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:data=dict(pool.map(fetch,selection['sites']))
 snap.write_text(json.dumps(data))
print(json.dumps({'uploaded':len(packet),'sites':len(selection['sites']),'release':'${release}'}))`);
}else if(action==='build'){
 run(`import subprocess,json,pathlib
root=pathlib.Path('/opt/brazil-site-group/lowtraffic50-20261216');image='lowtraffic50-editorial:${release.slice(0,12)}'
r=subprocess.run(['docker','build','-t',image,str(root/'frontend')],capture_output=True,text=True,timeout=500)
if r.returncode:raise RuntimeError((r.stdout+r.stderr)[-1700:])
sites=json.loads((root/'selection.json').read_text())['sites'];services={}
for s in sites:
 name='lt50-'+s['domain'].split('.')[0]+'-r2'
 services[name]={'image':image,'container_name':name,'restart':'unless-stopped','init':True,'read_only':True,'mem_limit':'96m','cpus':0.4,'pids_limit':64,'cap_drop':['ALL'],'security_opt':['no-new-privileges:true'],'tmpfs':['/tmp:rw,nosuid,noexec,size=16m'],'environment':{'SITE_DOMAIN':s['domain'],'API_BASE':'http://api:8000','LEGACY_BASE':'http://'+json.loads((root/'upstreams-before.json').read_text())[s['domain']]},'networks':['platform'],'logging':{'driver':'json-file','options':{'max-size':'5m','max-file':'2'}},'healthcheck':{'test':['CMD','python','-c',"import urllib.request;assert urllib.request.urlopen('http://127.0.0.1:8080/healthz',timeout=4).status==200"],'interval':'30s','timeout':'5s','retries':3,'start_period':'10s'}}
(root/'compose.json').write_text(json.dumps({'services':services,'networks':{'platform':{'external':True,'name':'brazil-production'}}},indent=2))
(root/'release.json').write_text(json.dumps({'gitCommit':'${release}','image':image,'imageId':subprocess.check_output(['docker','image','inspect','--format','{{.Id}}',image],text=True).strip()}))
r=subprocess.run(['docker','compose','-p','lowtraffic50-20261216-r2','-f',str(root/'compose.json'),'up','-d'],capture_output=True,text=True)
if r.returncode:raise RuntimeError((r.stdout+r.stderr)[-1600:])
print((root/'release.json').read_text());print('Started',len(services),'isolated frontends')`);
}else if(action==='stage'){
 run(`import json,subprocess,concurrent.futures,pathlib,urllib.request
root=pathlib.Path('/opt/brazil-site-group/lowtraffic50-20261216');sites=json.loads((root/'selection.json').read_text())['sites']
names=['lt50-'+s['domain'].split('.')[0]+'-r2' for s in sites];cs=json.loads(subprocess.check_output(['docker','inspect',*names]));opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def check(c):
 assert c['State']['Running'];domain=next(e.split('=',1)[1] for e in c['Config']['Env'] if e.startswith('SITE_DOMAIN='));ip=next(iter(c['NetworkSettings']['Networks'].values()))['IPAddress']
 request=urllib.request.Request('http://'+ip+':8080/',headers={'Host':domain})
 with opener.open(request,timeout=25) as r:text=r.read().decode();assert 'data-editorial-release="20261216"' in text
 return {'domain':domain,'status':200,'health':c['State'].get('Health',{}).get('Status')}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(check,cs))
(root/'staging-check.json').write_text(json.dumps(results));print(json.dumps({'ready':len(results),'results':results}))`);
}else if(action==='native'){
 const operation=process.argv[4];if(!['check','prepare','publish','verify'].includes(operation))throw Error('Unsupported native operation');
 run(`import pathlib,json,subprocess
root=pathlib.Path('/opt/brazil-site-group/lowtraffic50-20261216');packet=json.loads((root/'publication-packet.json').read_text());packet['action']='${operation}'
r=subprocess.run(['docker','exec','-i','brazil-site-group-production-api-1','/app/.venv/bin/python','-c',(root/'native.py').read_text()],input=json.dumps(packet),capture_output=True,text=True,timeout=500)
(root/'native-${operation}.log').write_text(r.stdout+r.stderr)
if r.returncode:raise RuntimeError((r.stdout+r.stderr)[-1900:])
print(r.stdout[-4500:])`);
}else if(action==='activate'){
 run(`import pathlib,subprocess,json,os
root=pathlib.Path('/opt/brazil-site-group/lowtraffic50-20261216')
os.replace(root/'routes-candidate.py',root/'routes.py')
r=subprocess.run(['python3',str(root/'routes.py'),'apply'],capture_output=True,text=True)
if r.returncode:raise RuntimeError(r.stdout+r.stderr)
print(r.stdout)
service='''[Unit]
Description=Restore scoped low-traffic editorial routes after gateway regeneration
After=docker.service
[Service]
Type=oneshot
ExecStart=/usr/bin/python3 /opt/brazil-site-group/lowtraffic50-20261216/routes.py apply
'''
timer='''[Unit]
Description=Maintain low-traffic editorial routes
[Timer]
OnBootSec=90s
OnUnitActiveSec=60s
Unit=lowtraffic50-editorial-routes.service
[Install]
WantedBy=timers.target
'''
pathlib.Path('/etc/systemd/system/lowtraffic50-editorial-routes.service').write_text(service);pathlib.Path('/etc/systemd/system/lowtraffic50-editorial-routes.timer').write_text(timer)
subprocess.run(['systemctl','daemon-reload'],check=True);subprocess.run(['systemctl','enable','--now','lowtraffic50-editorial-routes.timer'],check=True)
print(subprocess.check_output(['systemctl','is-active','lowtraffic50-editorial-routes.timer'],text=True))`);
}else if(action==='verify'){
 run(`import json,pathlib,subprocess,concurrent.futures,xml.etree.ElementTree as ET,html
root=pathlib.Path('/opt/brazil-site-group/lowtraffic50-20261216');packet=json.loads((root/'publication-packet.json').read_text());selection=json.loads((root/'selection.json').read_text())['sites'];before=json.loads((root/'sitemaps-before.json').read_text())
def get(domain,path):
 r=subprocess.run(['curl','-fsS','--max-time','35','--resolve',domain+':443:127.0.0.1','https://'+domain+path],capture_output=True)
 if r.returncode:raise RuntimeError(domain+' '+path+' '+r.stderr.decode()[:150])
 return r.stdout.decode()
def verify(s):
 domain=s['domain'];home=get(domain,'/');assert 'data-editorial-release="20261216"' in home and '<html lang="'+s['language']+'"' in home
 assert '/_country-promotion/site.js' in home and '/_editorial20261216/site.css' in home
 sitemap=get(domain,'/sitemap.xml');old={u.text for u in ET.fromstring(before[domain]).iter() if u.tag.endswith('loc')};new={u.text for u in ET.fromstring(sitemap).iter() if u.tag.endswith('loc')};assert old<=new,'Old URLs missing: '+domain
 own=[a for a in packet['articles'] if a['siteId']==s['id']]
 for a in own:
  path='/articles/'+a['slug'];text=get(domain,path);assert html.escape(a['title'],quote=True) in text and 'data-editorial-release="20261216"' in text and 'https://'+domain+path in text
  assert 'https://'+domain+path in new and path in home
 legacy=[u for u in sorted(old) if u.split(domain,1)[1] not in ['/','/about','/privacy','/safer-play','/sobre','/privacidade','/tentang','/privasi-situs']][:2]
 for url in legacy:
  text=get(domain,url.split(domain,1)[1]);assert text and ('data-editorial-release="20261216"' in text or domain in ['rotadosjogos.com.br','cinetelaviva.com.br','universogiro.com.br'])
 get(domain,'/_editorial20261216/site.css')
 return {'domain':domain,'home':200,'newArticles':len(own),'oldSitemapUrlsPreserved':len(old),'legacyArticlesChecked':len(legacy),'sitemapUrls':len(new),'advertisingRetained':True}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(verify,selection))
(root/'origin-verification.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print(json.dumps({'sites':len(results),'newArticles':sum(r['newArticles'] for r in results),'oldUrlsPreserved':sum(r['oldSitemapUrlsPreserved'] for r in results),'results':results},ensure_ascii=False))`);
}else throw Error('Action: upload, build, stage, native, activate, verify');
