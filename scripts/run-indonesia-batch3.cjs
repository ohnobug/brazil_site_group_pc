const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),folder=root+'/reports/indonesia-batch3-2026-12-12',mode=process.argv[2],action=process.argv[3];
if(!['ci','native','deploy','media','public'].includes(mode))throw Error('Unsupported mode');
const read=p=>JSON.parse(fs.readFileSync(p)),packet={action},names={ci:'ci-indonesia-batch3.py',native:'indonesia-batch3-native-publication.py',deploy:'deploy-indonesia-batch3.py',media:'install-indonesia-batch3-media.py',public:'verify-indonesia-batch3-public.py'};
if(mode!=='ci'){
 packet.profiles=read(root+'/src/generated/indonesia-batch3.json');packet.expectedPages=Object.values(packet.profiles).reduce((n,p)=>n+p.entries.length,0);packet.before=read(folder+'/runtime-before.json');
}
if(mode==='native'){
 packet.seed=read(folder+'/seed.json');packet.translationComplete=read(folder+'/content-audit.json').translationComplete;packet.regionalAdaptationAuthorized=true;
 const manifest=read(folder+'/content-manifest.json');if(crypto.createHash('sha256').update(fs.readFileSync(folder+'/seed.json')).digest('hex')!==manifest.seedSha256)throw Error('Frozen content changed');
 if(fs.existsSync(folder+'/native-backup.json'))packet.nativeBaseline=read(folder+'/native-backup.json')[0];
}
if(['deploy','media'].includes(mode)){
 packet.media=read(folder+'/media-manifest.json');
 if(mode==='deploy'){packet.compose=read(root+'/deploy/compose.indonesia-batch3.yaml');packet.nginx=fs.readFileSync(folder+'/nginx-new-sites.conf','utf8');packet.revision=read(folder+'/release-plan.json').revision;packet.cssSha256=crypto.createHash('sha256').update(fs.readFileSync(root+'/public/nusantara3/site.css')).digest('hex');packet.build=read(folder+'/ci-status.json')[0];packet.rollbackSource=fs.readFileSync(root+'/scripts/rollback-indonesia-batch3.py','utf8');}
}
if(mode==='public'){packet.profiles=Object.values(packet.profiles);packet.existing=packet.before.native.sites;}
const source=fs.readFileSync(root+'/scripts/'+names[mode]),payload=zlib.gzipSync(Buffer.from(JSON.stringify(packet))).toString('base64');
let code=`import base64,gzip,io,sys\nsys.stdin=io.StringIO(gzip.decompress(base64.b64decode('${payload}')).decode())\nexec(base64.b64decode('${source.toString('base64')}').decode())`;
if(mode==='native')code=`import base64,gzip,json,subprocess,sys,fcntl,os
from pathlib import Path
os.umask(0o077)
packet=json.loads(gzip.decompress(base64.b64decode('${payload}')))
code=base64.b64decode('${source.toString('base64')}').decode()
root=Path('/opt/brazil-site-group');batch=root/'backups/indonesia-batch3-20261212'
assert (batch/'checkpoint.json').exists()
lock=(batch/'native.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
for name in ['api','admin','pc']:
 live=json.loads(subprocess.check_output(['docker','inspect','brazil-site-group-'+name+'-1']))[0]
 before=next(c for c in packet['before']['containers'] if c['name']=='brazil-site-group-'+name+'-1')
 assert live['Config']['Image']==before['image'],'Management release changed; inspect before proceeding'
if packet['action']=='backup' and (batch/'native-baseline.json').exists():
 print((batch/'native-baseline.json').read_text());raise SystemExit(0)
if packet['action'] not in ['check','backup']:assert (batch/'native-baseline.json').exists()
if packet['action']=='backup':(batch/'content-seed.json').write_text(json.dumps(packet['seed'],ensure_ascii=False))
p=subprocess.Popen(['docker','exec','-i','brazil-site-group-api-1','/app/.venv/bin/python','-u','-c',code],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
p.stdin.write(json.dumps(packet,ensure_ascii=False));p.stdin.close()
lines=[]
for line in p.stdout:
 lines.append(line);print(line,end='',flush=True)
status=p.wait()
if status==0 and packet['action']=='backup':(batch/'native-baseline.json').write_text(''.join(lines))
raise SystemExit(status)
`;
const child=spawn('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@46.250.237.49','python3','-u','-'],{windowsHide:true,stdio:['pipe','pipe','pipe']});let output='',errors='';
child.stdout.on('data',d=>{output+=d;process.stdout.write(d)});child.stderr.on('data',d=>{errors+=d;process.stderr.write(d)});child.stdin.end(code);
child.on('close',status=>{fs.writeFileSync(folder+'/'+mode+'-'+action+'.log',output+errors);const rows=output.split('\n').filter(s=>s.startsWith('{')).map(s=>{try{return JSON.parse(s)}catch{return {raw:s}}});fs.writeFileSync(folder+'/'+mode+'-'+action+'.json',JSON.stringify(rows,null,2)+'\n');process.exitCode=status||0});
