// Run the same public-URL checks in a bounded, isolated browser container.
// Existing production/report containers are never entered or changed.
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),{spawnSync}=require('child_process'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),folder=root+'/unattended-publication-20261213',action=process.argv[2],remoteFolder='/opt/brazil-site-group/backups/unattended-editorial-20261213/browser-qa',name='unattended-public-qa-20261214',hash=b=>crypto.createHash('sha256').update(b).digest('hex');
process.env.EDITORIAL_SSH_PROXY='1';
function ssh(code){const r=spawnSync('ssh.exe',[...require('./editorial-ssh-options.cjs')(),'-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@216.128.173.106','python3','-u','-'],{input:code,encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:48*1024*1024});if(r.status!==0)throw Error(r.stderr||r.stdout);return r.stdout}
if(action==='start'){
 const replace=(s,a,b)=>{if(!s.includes(a))throw Error('Adaptation anchor missing '+a.slice(0,80));return s.replaceAll(a,b)};
 let body=fs.readFileSync('scripts/qa-unattended-publication.cjs','utf8');
 body=replace(body,",{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio')",'');
 body=replace(body,"require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/playwright')","require('/usr/src/app/node_modules/playwright-core')");
 body=replace(body,"const folder=root+'/unattended-publication-20261213'","const expectations=read('/work/text-expectations.json'),folder='/work'");
 body=replace(body,"load(p.changes.body).text()","expectations[p.id].text");
 body=replace(body,"load(p.changes.body)('[id]').map((_,e)=>e.attribs.id).get()","expectations[p.id].ids");
 body=replace(body,"cache=process.env.LOCALAPPDATA+'/ms-playwright'","cache='/usr/local/bin/playwright-browsers'");
 body=replace(body,'chrome-win64/chrome.exe','chrome-linux64/chrome');
 body=replace(body,"...(live?{proxy:{server:'http://127.0.0.1:7891'}}:{args:['--no-proxy-server','--host-resolver-rules=MAP *.regions.test 127.0.0.1, EXCLUDE localhost']})","args:['--no-sandbox','--disable-dev-shm-usage']");
 body=replace(body,"width,passed:false}","width,passed:false,platform:'isolated-linux-public-browser'}");
 let cover=fs.readFileSync('scripts/qa-unattended-source-covers.mjs','utf8');
 cover=replace(cover,"createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')","createRequire('/usr/src/app/package.json')");
 cover=replace(cover,"require('playwright')","require('playwright-core')");
 cover=replace(cover,"'src/generated/region-portals.json'","'/work/region-portals.json'");
 cover=replace(cover,"'src/generated/region-designs.json'","'/work/region-designs.json'");
 cover=replace(cover,folder,'/work');
 cover=replace(cover,"cache=process.env.LOCALAPPDATA+'/ms-playwright'","cache='/usr/local/bin/playwright-browsers'");
 cover=replace(cover,'chrome-win64/chrome.exe','chrome-linux64/chrome');
 cover=replace(cover,"...(live?{proxy:{server:'http://127.0.0.1:7891'}}:{args:['--no-proxy-server','--host-resolver-rules=MAP *.regions.test 127.0.0.1, EXCLUDE localhost']})","args:['--no-sandbox','--disable-dev-shm-usage']");
 const plan=read(folder+'/patches.json'),expectations=Object.fromEntries(plan.patches.map(p=>[p.id,{text:load(p.changes.body).text(),ids:load(p.changes.body)('[id]').map((_,e)=>e.attribs.id).get()}])),old=read(folder+'/live/validation.json');
 if(old.packetSha256!==hash(fs.readFileSync(folder+'/patches.json')))throw Error('Local acceptance belongs to another plan');
 old.results=old.results.filter(r=>r.passed).map(r=>({...r,platform:r.platform||'local-windows-public-browser'}));old.scenes=old.results.length;
 const helper="const fs=require('fs'),path=require('path');const root='/work';const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));const save=(f,v)=>{fs.mkdirSync(path.dirname(f),{recursive:true});const t=f+'.'+process.pid+'.tmp';fs.writeFileSync(t,JSON.stringify(v,null,2));fs.renameSync(t,f)};module.exports={root,read,save};";
 const driver=String.raw`const fs=require('fs'),{spawnSync}=require('child_process'),crypto=require('crypto');const read=p=>JSON.parse(fs.readFileSync(p)),save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)),planSha256=crypto.createHash('sha256').update(fs.readFileSync('/work/patches.json')).digest('hex');let phase='public-body-qa';const state=extra=>save('/work/remote-worker.json',{pid:process.pid,updatedAt:new Date().toISOString(),phase,planSha256,resourceLimit:{memory:'3g',cpus:2},...extra});try{state();let ok=false;for(let n=0;n<3;n++){const r=spawnSync(process.execPath,['/work/qa.cjs','--live','--retry'],{encoding:'utf8',maxBuffer:8*1024*1024});fs.writeFileSync('/work/body-attempt-'+n+'.log',r.stdout+r.stderr);const q=read('/work/live/validation.json');if(r.status===0&&q.passed&&q.scenes===1718){ok=true;break}}if(!ok)throw Error('Public body acceptance incomplete');phase='public-cover-search-qa';state();let r=spawnSync(process.execPath,['/work/cover.mjs','--full','--live'],{encoding:'utf8',maxBuffer:8*1024*1024});fs.writeFileSync('/work/cover.log',r.stdout+r.stderr);if(r.status!==0)throw Error('Public home/article/search check failed');const q=read('/work/cover-qa/live/qa.json');if(q.results.length!==240||q.results.some(x=>!x.passed))throw Error('Incomplete 240-case acceptance');q.packetSha256=planSha256;q.execution='isolated-linux-public-browser';save('/work/cover-qa/live/qa.json',q);phase='completed';state({passed:true,publicScenes:1718,coverCases:240});}catch(e){phase='failed';state({error:e.message});console.error(e.message);process.exitCode=1}`;
 const files={
  'patches.json':fs.readFileSync(folder+'/patches.json','utf8'),'text-expectations.json':JSON.stringify(expectations),'live/validation.json':JSON.stringify(old),'qa.cjs':body,'cover.mjs':cover,'driver.cjs':driver,'local-editorial-client.cjs':helper,'editorial-qa-static-cache.cjs':fs.readFileSync('scripts/editorial-qa-static-cache.cjs','utf8'),'region-portals.json':fs.readFileSync('src/generated/region-portals.json','utf8'),'region-designs.json':fs.readFileSync('src/generated/region-designs.json','utf8'),'metadata-changes.json':fs.readFileSync(folder+'/metadata-changes.json','utf8'),'fonts.conf':'<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd"><fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>/work/fonts</dir><cachedir>/work/font-cache</cachedir></fontconfig>'
 };
 const payload={files,font:fs.readFileSync('public/editorial/fonts/NotoSansBengali.ttf').toString('base64'),reusedLocalScenes:old.results.length};
 const py=String.raw`import base64,gzip,json,subprocess,os
from pathlib import Path
os.umask(0o077)
folder=Path('${remoteFolder}');name='${name}'
assert subprocess.run(['docker','container','inspect',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode!=0,'Task QA container already exists'
data=json.loads(gzip.decompress(base64.b64decode('${zlib.gzipSync(Buffer.from(JSON.stringify(payload))).toString('base64')}')))
folder.mkdir(parents=True,exist_ok=True)
for name,text in data['files'].items():
 p=folder/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(text,encoding='utf8')
(folder/'fonts').mkdir(exist_ok=True);(folder/'fonts/NotoSansBengali.ttf').write_bytes(base64.b64decode(data['font']))
name='${name}'
container=subprocess.check_output(['docker','run','-d','--name',name,'--label','codex.task=unattended-editorial-publication','--memory=3g','--cpus=2','--shm-size=512m','--user','0:0','--cap-drop','ALL','--env','FONTCONFIG_FILE=/work/fonts.conf','--mount','type=bind,src='+str(folder)+',dst=/work','--entrypoint','node','c6b12b56731a','/work/driver.cjs'],text=True).strip()
print(json.dumps({'container':container,'name':name,'folder':str(folder),'reusedLocalScenes':data['reusedLocalScenes'],'newPublicScenes':1718-data['reusedLocalScenes'],'resourceLimit':{'memory':'3g','cpus':2}}))
`;const result=JSON.parse(ssh(py));save(folder+'/remote-browser-start.json',{startedAt:new Date().toISOString(),...result});console.log(JSON.stringify(result));
}else if(action==='status'){
 const py=String.raw`import json,subprocess
from pathlib import Path
p=Path('${remoteFolder}');out={}
for key,file in [('worker','remote-worker.json'),('body','live/validation.json'),('cover','cover-qa/live/qa.json')]:
 if (p/file).exists():
  q=json.loads((p/file).read_text());out[key]=q if key=='worker' else {'passed':q.get('passed'),'scenes':q.get('scenes',len(q.get('results',[]))),'failed':len([r for r in q.get('results',[]) if not r.get('passed')])}
r=subprocess.run(['docker','inspect','--format','{{json .State}}','${name}'],text=True,capture_output=True)
if r.returncode==0:
 s=json.loads(r.stdout);out['container']={k:s.get(k) for k in ['Running','OOMKilled','ExitCode','Error']}
print(json.dumps(out))
`;const result=JSON.parse(ssh(py));save(folder+'/remote-browser-status.json',result);console.log(JSON.stringify(result));
}else if(action==='collect'){
 const py=String.raw`import base64,gzip,json
from pathlib import Path
p=Path('${remoteFolder}');state=json.loads((p/'remote-worker.json').read_text());assert state.get('passed') and state['phase']=='completed','Remote checks incomplete'
files={name:(p/name).read_text() for name in ['remote-worker.json','live/validation.json','cover-qa/live/qa.json']}
print(base64.b64encode(gzip.compress(json.dumps(files).encode())).decode())
`;const raw=ssh(py).trim(),files=JSON.parse(zlib.gunzipSync(Buffer.from(raw,'base64'))),target=folder+'/remote-public-acceptance';fs.mkdirSync(target,{recursive:true});for(const [name,text]of Object.entries(files)){const f=path.join(target,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,text)}
 const body=JSON.parse(files['live/validation.json']),cover=JSON.parse(files['cover-qa/live/qa.json']),packetSha256=hash(fs.readFileSync(folder+'/patches.json'));if(!body.passed||body.scenes!==1718||body.packetSha256!==packetSha256||cover.packetSha256!==packetSha256||cover.results.length!==240||cover.results.some(r=>!r.passed))throw Error('Collected public acceptance differs from frozen local plan');save(folder+'/remote-public-acceptance/verified-transfer.json',{collectedAt:new Date().toISOString(),packetSha256,bodyProofSha256:hash(files['live/validation.json']),coverProofSha256:hash(files['cover-qa/live/qa.json']),publicScenes:1718,coverCases:240,remoteFolder});console.log(JSON.stringify({collected:true,publicScenes:1718,coverCases:240,target}));
}else throw Error('Expected start/status/collect');
