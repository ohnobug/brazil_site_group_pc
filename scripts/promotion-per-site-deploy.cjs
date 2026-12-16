const fs=require('fs'),path=require('path'),z=require('zlib'),cp=require('child_process');
const root=path.resolve(__dirname,'..'),[action,host]=process.argv.slice(2),report='E:/brazil_site_group/reports/per-site-ads-20261216';
const hosts={'46.250.237.49':{folder:'/opt/brazil-site-group/nginx/promotions-20261216',backup:'/opt/brazil-site-group/backups/per-site-v2-20261216',edge:'brazil-site-group-nginx-1',gateway:'/opt/brazil-site-group/nginx'},'216.128.173.106':{folder:'/opt/brazil-site-group/nginx/promotions-20261216',backup:'/opt/brazil-site-group/backups/per-site-v2-20261216',edge:'brazil-site-group-production-nginx-1',gateway:'/opt/brazil-site-group/nginx'},'217.216.112.216':{folder:'/opt/br-id100/conf/promotions-20261216',backup:'/opt/br-id100/backups/per-site-v2-20261216',edge:'br-id100-edge',gateway:'/opt/br-id100/conf'}};
if(!hosts[host]||!['deploy','rollback'].includes(action))throw Error('Expected deploy|rollback HOST');
function remote(program){
 if(host==='217.216.112.216'){
  if(!process.env.PROMOTION_SSH217_PASSWORD)throw Error('Missing in-memory deployment credential');
  const py="import sys,json,paramiko\np=json.load(sys.stdin);c=paramiko.SSHClient();c.load_host_keys('E:/brazil_site_group/reports/regional-100-2026-12-15/known_hosts');c.set_missing_host_key_policy(paramiko.RejectPolicy());c.connect('217.216.112.216',username='root',password=p['password'],look_for_keys=False,allow_agent=False,timeout=20)\n_,o,e=c.exec_command('python3 -u -',timeout=300);o.channel.sendall(p['program'].encode());o.channel.shutdown_write();out=o.read().decode();err=e.read().decode();rc=o.channel.recv_exit_status();c.close();sys.stdout.write(out);sys.stderr.write(err);sys.exit(rc)";
  return cp.execFileSync('C:/ProgramData/miniconda3/python.exe',['-X','utf8','-c',py],{input:JSON.stringify({program,password:process.env.PROMOTION_SSH217_PASSWORD}),encoding:'utf8',windowsHide:true,timeout:350000,maxBuffer:4e6});
 }
 return cp.execFileSync('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@'+host,'python3','-u','-'],{input:program,encoding:'utf8',windowsHide:true,timeout:350000,maxBuffer:4e6});
}
const files={},ready=root+'/public/per-site-ads-20261216/sites';
const selected=JSON.parse(fs.readFileSync(root+'/deploy/per-site-ads-20261216/selected.json')).filter(s=>s.host===host);
if(!selected.length)throw Error('No selected sites for host');
for(const site of selected)for(const n of ['pc.gif','mobile.gif','pc-a.webp','mobile-a.webp'])files['assets/per-site-v2-20261216/'+site.domain+'/'+n]=fs.readFileSync(ready+'/'+host+'/'+site.domain+'/'+n).toString('base64');
files['assets/per-site-v2-20261216/manifest.json']=fs.readFileSync(ready+'/'+host+'/manifest.json').toString('base64');
for(const n of ['site.js','site.css'])files['assets/'+n]=fs.readFileSync(root+'/public/promotions-20261216/'+n).toString('base64');
for(const c of ['ID','PH','BD','BR'])for(const suffix of ['.inc','-server.inc'])files[c+suffix]=fs.readFileSync(root+'/deploy/promotions-20261216/'+c+suffix).toString('base64');
const packet=z.gzipSync(Buffer.from(JSON.stringify(files))).toString('base64'),release=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const program=`import json,pathlib,hashlib,base64,gzip,fcntl,subprocess,os
cfg=json.loads(${JSON.stringify(JSON.stringify(hosts[host]))});root=pathlib.Path(cfg['folder']);backup=pathlib.Path(cfg['backup']);backup.mkdir(parents=True,exist_ok=True)
files=json.loads(gzip.decompress(base64.b64decode('${packet}')));sha=lambda data:hashlib.sha256(data).hexdigest()
def gateway_hash():
 p=pathlib.Path(cfg['gateway']);return {str(f):sha(f.read_bytes()) for f in (p.glob('*.conf') if p.is_dir() else [p])}
with (root/'keeper.lock').open('a') as lock:
 fcntl.flock(lock,fcntl.LOCK_EX);before=gateway_hash();manifest={};written={}
 if '${action}'=='rollback':
  prior=json.loads((backup/'deploy-result.json').read_text())
  assert all(sha((root/name).read_bytes())==prior['files'][name]['after'] for name in files),'A later promotion release changed these files; preserve it and stop'
 runtime=json.loads(subprocess.check_output(['docker','inspect',cfg['edge']]))[0]
 if not (backup/'runtime-before.json').exists():
  (backup/'runtime-before.json').write_text(json.dumps({'nginxImage':runtime['Config']['Image'],'nginxImageId':runtime['Image'],'containerId':runtime['Id'],'gateway':before},indent=2))
 for name,encoded in files.items():
  p=root/name;assert p.resolve().is_relative_to(root.resolve());p.parent.mkdir(parents=True,exist_ok=True);old=p.read_bytes() if p.exists() else None;b=backup/name;b.parent.mkdir(parents=True,exist_ok=True)
  if old is not None and not b.exists():b.write_bytes(old);b.chmod(0o600)
  new=base64.b64decode(encoded) if '${action}'=='deploy' else (b.read_bytes() if b.exists() else old)
  manifest[name]={'before':sha(old) if old is not None else None,'after':sha(new),'bytes':len(new)}
  t=p.with_name(p.name+'.brand-refresh.tmp');t.write_bytes(new);t.chmod(0o644);os.replace(t,p);written[name]=old
 try:
  subprocess.run(['docker','exec',cfg['edge'],'nginx','-t'],capture_output=True,check=True)
  subprocess.run(['docker','exec',cfg['edge'],'nginx','-s','reload'],capture_output=True,check=True)
  assert before==gateway_hash(),'Unrelated gateway configuration changed'
 except Exception:
  for name,old in written.items():
   if old is not None:
    p=root/name;t=p.with_name(p.name+'.brand-refresh.tmp');t.write_bytes(old);t.chmod(0o644);os.replace(t,p)
  raise
 runtime=json.loads(subprocess.check_output(['docker','inspect',cfg['edge']]))[0]
 out={'action':'${action}','host':'${host}','release':'${release}','nginxImage':runtime['Config']['Image'],'nginxImageId':runtime['Image'],'gatewayUnchanged':True,'files':manifest}
 (backup/('${action}-result.json')).write_text(json.dumps(out,indent=2));print(json.dumps(out))
`;
try{const raw=remote(program);fs.mkdirSync(report,{recursive:true});fs.writeFileSync(report+'/'+action+'-'+host+'.json',raw);const d=JSON.parse(raw);console.log(JSON.stringify({host,files:Object.keys(d.files).length,gatewayUnchanged:d.gatewayUnchanged,release:d.release}));}catch(e){console.error(String(e.stderr||e.message).slice(-1800));process.exitCode=1}
