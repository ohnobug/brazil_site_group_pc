/* Scoped Cloudflare DNS operator. Credentials are supplied only through env. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),dns=require('node:dns/promises');
const action=process.argv[2];
if(!['preflight','apply','verify'].includes(action))throw Error('Use preflight, apply or verify');
const token=process.env.CLOUDFLARE_API_TOKEN,account=process.env.CLOUDFLARE_ACCOUNT_ID;
if(!token||!account)throw Error('Supply CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID through the process environment');
const folder=path.resolve(__dirname,'../reports/cloudflare-indonesia-30-2026-12-07');
const privateFolder=process.env.CLOUDFLARE_DNS_BACKUP_DIR;
if(!privateFolder)throw Error('Supply a private CLOUDFLARE_DNS_BACKUP_DIR');
fs.mkdirSync(folder,{recursive:true});fs.mkdirSync(privateFolder,{recursive:true,mode:0o700});
const target='216.128.173.106',domains=fs.readFileSync(path.join(folder,'domains.txt'),'utf8').trim().split(/\s+/);
if(domains.length!==30||new Set(domains).size!==30||domains.some(d=>!/^([a-z]+)\.(com|id)$/.test(d)))throw Error('Expected exactly 30 approved domain names');
const save=(name,data,privateOnly=false)=>fs.writeFileSync(path.join(privateOnly?privateFolder:folder,name+'.json'),JSON.stringify(data,null,2)+'\n',{mode:0o600});
const load=(name,privateOnly=false)=>JSON.parse(fs.readFileSync(path.join(privateOnly?privateFolder:folder,name+'.json'),'utf8'));
const clean=r=>Object.fromEntries(['id','name','type','content','ttl','proxied','priority','comment','tags','settings'].filter(k=>r[k]!==undefined).map(k=>[k,r[k]]));
const sorted=rows=>rows.map(clean).sort((a,b)=>a.id.localeCompare(b.id));
const fingerprint=rows=>crypto.createHash('sha256').update(JSON.stringify(sorted(rows))).digest('hex');
const scoped=(z,rows)=>rows.filter(r=>[z.name,'www.'+z.name].includes(r.name)&&['A','AAAA','CNAME'].includes(r.type));
async function api(route,method='GET',body){
 for(let attempt=0;attempt<3;attempt++){
  const r=await fetch('https://api.cloudflare.com/client/v4'+route,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(25000)});
  const j=await r.json();
  if((r.status===429||r.status>=500)&&method==='GET'&&attempt<2){await new Promise(r=>setTimeout(r,1000));continue;}
  if(!r.ok||!j.success)throw Error(JSON.stringify({route:route.replace(account,'[account]'),method,status:r.status,errors:j.errors}));
  return j;
 }
}
async function list(route){let rows=[];for(let page=1;;page++){const j=await api(route+(route.includes('?')?'&':'?')+'per_page=50&page='+page);rows.push(...j.result);if(page>=(j.result_info?.total_pages||1))break;}return rows;}
async function zoneRecords(z){return list('/zones/'+z.id+'/dns_records');}
async function limited(items,n,fn){const output=new Array(items.length);let next=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{for(;;){const i=next++;if(i>=items.length)return;output[i]=await fn(items[i],i);}}));return output;}
function batch(z,rows){
 const b={deletes:[],patches:[],posts:[]};
 for(const name of [z.name,'www.'+z.name]){
  const existing=rows.filter(r=>r.name===name&&['A','AAAA','CNAME'].includes(r.type));
  const keep=existing.find(r=>r.type==='A'&&r.content===target)||existing.find(r=>r.type==='A');
  for(const r of existing)if(r.id!==keep?.id)b.deletes.push({id:r.id});
  if(keep){if(keep.content!==target)b.patches.push({id:keep.id,type:'A',name,content:target,ttl:keep.ttl,proxied:keep.proxied});}
  else b.posts.push({type:'A',name,content:target,ttl:1,proxied:existing[0]?.proxied??false});
 }
 return b;
}
async function getZones(){const zones=await list('/zones?account.id='+account);const selected=domains.map(name=>{const matched=zones.filter(z=>z.name===name&&z.account.id===account);if(matched.length!==1)throw Error('Expected one accessible Cloudflare zone for '+name+', found '+matched.length);if(!['active','pending'].includes(matched[0].status))throw Error('Unexpected zone status for '+name+': '+matched[0].status);return matched[0];});return selected;}
async function preflight(){
 const zones=await getZones();
 const snapshots=await limited(zones,5,async z=>({zone:z,records:await zoneRecords(z)}));
 if(fs.existsSync(path.join(privateFolder,'before.json')))throw Error('Preserve existing checkpoint; use apply/verify instead of replacing it');
 save('before',{savedAt:new Date().toISOString(),targetIPv4:target,zones:snapshots},true);
 const plan=snapshots.map(({zone:z,records})=>({domain:z.name,status:z.status,nameServers:z.name_servers,before:scoped(z,records).map(clean),operations:batch(z,records)}));
 save('baseline',{savedAt:new Date().toISOString(),targetIPv4:target,scope:'Only apex/www A, AAAA and CNAME records for the 30 approved zones',domains:plan.map(p=>({domain:p.domain,status:p.status,nameServers:p.nameServers,records:p.before}))});
 save('plan',{createdAt:new Date().toISOString(),targetIPv4:target,newRecordDefault:{type:'A',ttl:1,proxied:false},domains:plan});
 console.log(JSON.stringify({event:'preflight',domains:zones.length,active:zones.filter(z=>z.status==='active').length,pending:zones.filter(z=>z.status==='pending').length,create:plan.reduce((n,p)=>n+p.operations.posts.length,0),update:plan.reduce((n,p)=>n+p.operations.patches.length,0),remove:plan.reduce((n,p)=>n+p.operations.deletes.length,0),privateBackup:privateFolder}));
}
async function apply(){
 const checkpoint=load('before',true);if(checkpoint.targetIPv4!==target||checkpoint.zones.length!==30)throw Error('Invalid baseline');
 const results=fs.existsSync(path.join(folder,'apply-results.json'))?load('apply-results'):[];
 for(const {zone:z,records:before} of checkpoint.zones){
  const current=await zoneRecords(z);
  const complete=[z.name,'www.'+z.name].every(name=>{const rows=scoped(z,current).filter(r=>r.name===name);return rows.length===1&&rows[0].type==='A'&&rows[0].content===target;});
  if(complete){console.log(JSON.stringify({event:'already-configured',domain:z.name}));continue;}
  if(fingerprint(scoped(z,current))!==fingerprint(scoped(z,before)))throw Error('Concurrent DNS change for '+z.name+'; preserve it and review');
  const operations=batch(z,current);const response=await api('/zones/'+z.id+'/dns_records/batch','POST',operations);
  const after=await zoneRecords(z);
  const untouched=rows=>rows.filter(r=>!scoped(z,rows).some(s=>s.id===r.id));
  if(fingerprint(untouched(current))!==fingerprint(untouched(after)))throw Error('Unexpected unrelated DNS changes for '+z.name);
  if(![z.name,'www.'+z.name].every(name=>{const rows=scoped(z,after).filter(r=>r.name===name);return rows.length===1&&rows[0].type==='A'&&rows[0].content===target;}))throw Error('API verification failed for '+z.name);
  const row={domain:z.name,completedAt:new Date().toISOString(),created:operations.posts.length,updated:operations.patches.length,removed:operations.deletes.length,records:scoped(z,after).map(clean),otherRecordsUnchanged:true};
  results.push(row);save('apply-results',results);save('applied-private',results,true);
  console.log(JSON.stringify({event:'configured',domain:z.name,created:row.created,updated:row.updated,removed:row.removed}));
 }
 console.log(JSON.stringify({event:'applied',domains:30,targetIPv4:target}));
}
async function verify(){
 const zones=await getZones();
 const ranges=(await api('/ips')).result.ipv4_cidrs;
 const ipNumber=value=>value.split('.').reduce((n,v)=>n*256+Number(v),0);
 const cloudflareIP=value=>ranges.some(range=>{const [base,bits]=range.split('/'),size=2**(32-Number(bits));return Math.floor(ipNumber(value)/size)===Math.floor(ipNumber(base)/size);});
 const rows=await limited(zones,5,async z=>{
  const records=await zoneRecords(z);const resolver=new dns.Resolver({timeout:2000,tries:1});resolver.setServers(['1.1.1.1','8.8.8.8']);
  const query=async(name,type)=>{try{return {records:await resolver.resolve(name,type)}}catch(e){if(e.code==='ETIMEOUT'){try{const retry=new dns.Resolver({timeout:2000,tries:1});retry.setServers(['8.8.8.8']);return {records:await retry.resolve(name,type),retried:true};}catch{}}return {error:e.code}}};
  const [ns,apex,www]=await Promise.all([query(z.name,'NS'),query(z.name,'A'),query('www.'+z.name,'A')]);
  const expected=scoped(z,records);const apiConfigured=[z.name,'www.'+z.name].every(name=>{const found=expected.filter(r=>r.name===name);return found.length===1&&found[0].type==='A'&&found[0].content===target;});
  const validPublic=(name,result)=>{const record=expected.find(r=>r.name===name&&r.type==='A');return !!result.records?.length&&(record?.proxied?result.records.every(cloudflareIP):result.records.every(ip=>ip===target));};
  return {domain:z.name,cloudflareStatus:z.status,assignedNameServers:z.name_servers,records:expected.map(clean),apiConfigured,publicNS:ns,publicA:apex,publicWWW:www,delegated:z.name_servers.every(s=>ns.records?.includes(s)),publicResolutionValid:apiConfigured&&validPublic(z.name,apex)&&validPublic('www.'+z.name,www),directPublicTarget:apex.records?.includes(target)&&www.records?.includes(target)||false};
 });
 const result={checkedAt:new Date().toISOString(),targetIPv4:target,totalDomains:rows.length,apiConfigured:rows.filter(r=>r.apiConfigured).length,active:rows.filter(r=>r.cloudflareStatus==='active').length,delegated:rows.filter(r=>r.delegated).length,publicResolutionValid:rows.filter(r=>r.publicResolutionValid).length,proxiedRecords:rows.reduce((n,r)=>n+r.records.filter(s=>s.proxied).length,0),proxyVerification:'Proxied records must resolve to Cloudflare IPv4 ranges; the authenticated DNS API separately verifies the origin IP.',domains:rows};
 save('verification',result);console.log(JSON.stringify({...result,domains:rows.map(r=>({domain:r.domain,status:r.cloudflareStatus,configured:r.apiConfigured,delegated:r.delegated,public:r.publicResolutionValid,nsError:r.publicNS.error,aError:r.publicA.error,wwwError:r.publicWWW.error}))}));
 if(result.apiConfigured!==30)process.exitCode=1;
}
({preflight,apply,verify}[action])().catch(e=>{console.error(e.message);process.exitCode=1});
