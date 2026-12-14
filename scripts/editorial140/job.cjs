const fs=require('fs'),z=require('zlib'),cp=require('child_process'),path=require('path');
const root=path.resolve(__dirname,'../..'),old=root+'/reports/regional-140-2026-12-14',folder=root+'/reports/editorial-140-2026-12-14',read=f=>JSON.parse(fs.readFileSync(f+'.json')),action=process.argv[2];
if(!['correct','backup','pilot','draft','retry','status','pull','sample','prepare','publish','verify','audit','repair'].includes(action))throw Error('Unknown action');
const draft=['pilot','draft','retry','repair'].includes(action),peek=['status','sample','pull'].includes(action);
const packet={action,threads:+process.argv[3]||4,limit:+process.argv[4]||0};
if(!peek){
 packet.profiles=Object.values(read(old+'/profiles')).map(p=>({id:p.id,domain:p.domain,key:p.key,language:p.language,name:p.name,focus:p.ui.intro,deck:p.ui.summary,entries:p.entries.map(e=>({id:e.id,path:e.path,group:e.group}))}));
 if(action==='correct'){
  const oldEdits=read(folder+'/first-edits');
  packet.previous=Object.fromEntries(['r140_art_giromangaba_5ce24276f8885a','r140_home_giromangaba'].map(k=>[k,oldEdits[k]]));
 }
 if(action==='backup')packet.articles=read(old+'/seed').articles;
 if(action==='repair')packet.repairs=read(folder+'/repairs');
 if(['correct','prepare','publish','verify','audit'].includes(action))packet.edits=read(folder+'/edits');
}
const py=peek?'':fs.readFileSync(__dirname+'/'+(draft?'draft.py':'cms.py'),'utf8');
const bootstrap=fs.readFileSync(__dirname+'/runner.py','utf8');
const data=z.gzipSync(Buffer.from(JSON.stringify({packet,py}))).toString('base64');
const cmd="import json,gzip,base64\njob=json.loads(gzip.decompress(base64.b64decode('"+data+"')))\n"+bootstrap;
const child=cp.spawn('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ServerAliveInterval=20','root@46.250.237.49','python3','-u','-'],{windowsHide:true,stdio:['pipe','pipe','inherit']});
child.stdin.on('error',()=>{});child.stdin.end(cmd);let buffer=[];child.stdout.on('data',b=>{buffer.push(b);if(action!=='pull')process.stdout.write(b)});
child.on('close',status=>{if(status!==0){process.exitCode=status||1;return}
const output=Buffer.concat(buffer).toString('utf8');
if(action==='pull'){const all=JSON.parse(z.gunzipSync(Buffer.from(output,'base64')));fs.writeFileSync(folder+'/drafts.json',JSON.stringify(all));console.log('Drafts',Object.keys(all).length)}
else {const lines=output.split('\n').filter(v=>v.startsWith('{')).map(s=>JSON.parse(s));fs.writeFileSync(folder+'/'+action+'.json',JSON.stringify(lines,null,2))}})
