const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),cp=require('node:child_process');
const base=path.resolve(__dirname,'../../reports'),old=base+'/regional-140-2026-12-14',dir=base+'/editorial-140-2026-12-14';
const edits=require(dir+'/edits.json'),drafts=require(dir+'/drafts.json'),articles=Object.fromEntries(require(old+'/seed.json').articles.map(a=>[a.id,a]));
const packet=[];
for(const p of Object.values(require(old+'/profiles.json'))){
 let selected=p.edition.order.map(id=>p.entries.find(e=>e.id===id)).sort((a,b)=>Number(!!a.sharedText)-Number(!!b.sharedText));
 for(let e of p.entries){
  const home=p.marker===e.id;
  const expected=home?edits[selected[0].id].summary:drafts[e.id].opening;
  packet.push(['https://'+p.domain+e.path,p.language,expected.trim().replace(/\s+/g,' '),home?p.ui.intro:edits[e.id].title,home?'':articles[e.id].sourceUrl||'']);
 }
}
if(packet.length!==1911)throw Error('Unexpected page count');
const data=z.gzipSync(Buffer.from(JSON.stringify(packet))).toString('base64');
const python=fs.readFileSync(__dirname+'/public.py','utf8').replace('packet=json.load(sys.stdin)',"import gzip,base64\npacket=json.loads(gzip.decompress(base64.b64decode('"+data+"')))");
const r=cp.spawnSync('ssh.exe',['-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ServerAliveInterval=20','root@46.250.237.49','python3','-u','-'],{input:python,timeout:1200000,maxBuffer:4000000,windowsHide:true,encoding:'utf8'});
if(r.status!==0)throw Error(r.stderr||String(r.error));
const report=JSON.parse(r.stdout);
fs.writeFileSync(dir+'/public.json',JSON.stringify(report,null,2)+'\n');
console.log({...report,failed:report.failed.slice(0,5)});
if(report.failed.length)process.exitCode=1;
