const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),z=require('node:zlib');
const dir=path.resolve(__dirname,'../../reports/editorial-140-2026-12-14');
const cmd=process.argv[2];
if(!['install','review','release','check','status','fetch'].includes(cmd))throw Error('Unknown stage');
let files={};
if(cmd==='install'){
 for (let name of ['pipeline.py','assemble.py','runner.py','draft.py','cms.py','public.py'])
  files[name]=fs.readFileSync(path.join(__dirname,name),'utf8');
 files.profiles={};
 for(const p of Object.values(require('../..'+'/reports/regional-140-2026-12-14/profiles.json'))){
  const {id,domain,key,language,name,marker,country}=p;
  files.profiles[id]={id,domain,key,language,name,marker,country,focus:p.ui.intro,deck:p.ui.summary,ui:{intro:p.ui.intro,summary:p.ui.summary},edition:{order:p.edition.order},entries:p.entries.map(e=>({id:e.id,path:e.path,group:e.group,sharedText:e.sharedText}))};
 }
}
const input="import base64,gzip,json,sys,fcntl,os,subprocess,hashlib\nfrom pathlib import Path\ncmd='"+cmd+"'\nfiles=json.loads(gzip.decompress(base64.b64decode('"+z.gzipSync(Buffer.from(JSON.stringify(files))).toString('base64')+"')))\n"+String.raw`
os.umask(0o077)
d=Path('/opt/brazil-site-group/backups/editorial140-20261214')
base=d/'review'
tools=base/'scripts/editorial140'
old=base/'reports/regional-140-2026-12-14'
out=base/'reports/editorial-140-2026-12-14'
log=base/'supervisor.log'
def read(path):
 return json.loads(path.read_bytes()) if path.exists() else {}
if cmd=='install':
 for path in [tools,old,out]:path.mkdir(exist_ok=True,parents=True)
 with (base/'supervisor.lock').open('a') as f:
  fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)
  assert not (out/'prepare.json').exists()
  (old/'profiles.json').write_text(json.dumps(files.pop('profiles'),ensure_ascii=False))
  for k,v in files.items():
   assert k in ['pipeline.py','assemble.py','runner.py','draft.py','cms.py','public.py']
   compile(v,k,'exec')
   (tools/k).write_text(v)
  (old/'seed.json').write_text(json.dumps({'articles':list(read(d/'original.json')['articles'].values())},ensure_ascii=False))
 subprocess.run([sys.executable,str(tools/'pipeline.py'),'trial'],check=True)
elif cmd=='status':
 def lines(name):
  return [json.loads(s) for s in (d/name).read_text().split('\n') if s.endswith('}')]
 info=lines('progress.jsonl')
 drafts={r['id'] for r in lines('drafts.jsonl') if 'result' in r}
 print(json.dumps(dict(accepted=len(drafts),stage=read(out/'stage.json'),progress=info[-2:])))
elif cmd=='fetch':
 contents={p.name:p.read_text(encoding='utf-8-sig') for p in out.iterdir() if p.name in ['quality.json','sites.csv','audit.json','prepare.json','verify.json','publish.json','public.json','stage.json','repairs.json']}
 print(base64.b64encode(gzip.compress(json.dumps(contents).encode())).decode())
else:
 assert cmd in ('review','release','check')
 with (base/'supervisor.lock').open('a') as f:fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)
 if cmd=='release':
  assert read(out/'stage.json').get('stage') in ('reviewed','stopped','published')
  assert (out/'quality.json').exists()
 with log.open('a') as f:
  child=subprocess.Popen([sys.executable,'-u',str(tools/'pipeline.py'),cmd],start_new_session=True,stdin=subprocess.DEVNULL,stdout=f,stderr=f)
 print(json.dumps(dict(stage=cmd,pid=child.pid)))
`;
const result=cp.spawnSync('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=20','-o','ServerAliveInterval=20','root@46.250.237.49','python3','-u','-'],{input,timeout:180000,windowsHide:true,encoding:'utf8',maxBuffer:20000000});
if(result.status!==0)throw Error(result.stderr||String(result.error));
if(cmd!=='fetch')console.log(result.stdout.trim());
else{
 const files=JSON.parse(z.gunzipSync(Buffer.from(result.stdout,'base64')));
 for(const [name,v] of Object.entries(files)){
  if(!/^[a-z]+\.(json|csv)$/.test(name))throw Error('Unknown report');
  fs.writeFileSync(path.join(dir,name),(name.endsWith('csv')?'\ufeff':'')+v);
 }
 console.log(Object.keys(files));
}
