// Acceptance only: this script cannot publish content or promote a runtime.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn}=require('child_process'),{root,read,save}=require('./local-editorial-client.cjs');
const repo=path.resolve(__dirname,'..'),folder=root+'/batches/57',lock=folder+'/acceptance.lock';
if(fs.existsSync(lock))throw Error('Inspect existing acceptance process before starting another');
const plan=read(folder+'/patches.json'),native=read(folder+'/native-verify.json'),preview=read(folder+'/preview/validation.json');
if(plan.patches.length!==14||!native.some(x=>x.event==='verified'&&x.articles===14)||!preview.passed||preview.scenes!==28||read(folder+'/image-manifest.json').assets.length)throw Error('Published review packet incomplete');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),files=[folder+'/patches.json',folder+'/image-manifest.json',folder+'/source-anchor-review.json',...plan.patches.map(p=>folder+'/approved/'+p.id+'.json')],frozen=Object.fromEntries(files.map(f=>[f,hash(f)]));
save(lock,{pid:process.pid,startedAt:new Date().toISOString(),batch:'57'});
const state=(stage,extra={})=>{save(folder+'/acceptance-worker.json',{pid:process.pid,stage,updatedAt:new Date().toISOString(),...extra});console.log(JSON.stringify({stage,...extra}));};
const run=(script,args,log)=>new Promise((resolve,reject)=>{const c=spawn(process.execPath,[path.join(repo,script),...args],{cwd:repo,windowsHide:true,stdio:['ignore','pipe','pipe']}),out=[];c.stdout.on('data',x=>out.push(x));c.stderr.on('data',x=>out.push(x));c.once('error',reject);c.once('close',code=>{fs.writeFileSync(folder+'/'+log,Buffer.concat(out));code?reject(Error(script+' failed; inspect '+log)):resolve()});});
(async()=>{try{
 const delay=Math.max(0,61000-(Date.now()-Date.parse(read(folder+'/published-at.json').nativeVerifiedAt)));state('waiting-for-public-cache',{remainingMs:delay});await new Promise(r=>setTimeout(r,delay));
 for(const [f,h]of Object.entries(frozen))if(hash(f)!==h)throw Error('Reviewed inputs changed');
 const revision=read(folder+'/runtime-before.json').images.PC_IMAGE.split(':').at(-1);
 state('verifying-runtime');await run('scripts/verify-editorial-batch57.cjs',['verify',revision],'runtime-final.log');
 state('checking-live-pages');await run('scripts/qa-regional-editorial.cjs',['--folder='+folder,'--live'],'live-final.log');
 state('checking-source-sections');await run('scripts/verify-editorial-batch57-sections.cjs',['--live'],'sections-live.log');await run('scripts/report-editorial-batch57-visuals.cjs',[],'visual-comparison.log');
 for(const [script,args]of [['report-editorial-batch.cjs',['57']],['report-regional-editorial.cjs',[]],['report-local-editorial.cjs',[]],['record-text-editorial-batch.cjs',['57','--date=20261213']]])await run('scripts/'+script,args,script+'.log');
 state('completed',{newUniqueAccepted:14,cumulativePublished:read(folder+'/release-record.json').cumulativePublished});
}catch(e){state('failed',{error:e.message,automaticDataRollback:false});process.exitCode=1}finally{if(fs.existsSync(lock)&&read(lock).pid===process.pid)fs.unlinkSync(lock)}})();
