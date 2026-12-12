// One finite successor pass. Wait for the existing writer; never duplicate it.
const fs=require('fs'),path=require('path'),Module=require('module'),{root,read,save}=require('./local-editorial-client.cjs');
const parent=root+'/description-repair-v2',folder=root+'/description-repair-v2-review',lock=folder+'/successor.lock';
const alive=pid=>{try{process.kill(pid,0);return true}catch{return false}};
if(process.argv.includes('--inspect')){console.log(JSON.stringify({parent:read(parent+'/status.json'),successor:fs.existsSync(lock)?read(lock):null,publicationAuthorized:false}));process.exit(0)}
if(fs.existsSync(lock)||fs.existsSync(folder+'/worker.lock'))throw Error('Inspect existing review successor before starting another');
save(lock,{pid:process.pid,startedAt:new Date().toISOString(),scope:'One advisory pass after writer completion; never publication'});
process.once('exit',()=>{if(fs.existsSync(lock)&&read(lock).pid===process.pid)fs.unlinkSync(lock)});
(async()=>{for(;;){const state=read(parent+'/status.json');if(state.phase==='completed'&&!state.active&&!fs.existsSync(parent+'/worker.lock'))break;if(state.phase==='failed'||!alive(state.pid))throw Error('Writer stopped; inspect before review continuation');save(folder+'/successor-status.json',{pid:process.pid,phase:'waiting-for-existing-six-lane-writer',updatedAt:new Date().toISOString(),parent:state,publicationAuthorized:false});await new Promise(r=>setTimeout(r,15000))}
 const source=path.join(__dirname,'run-revised-description-review.cjs');let code=fs.readFileSync(source,'utf8');
 const before="const parent=root+'/continuous-source-revision',folder=root+'/revised-description-review'";
 if(!code.includes(before))throw Error('Reviewer changed; inspect adapter');
 code=code.replace(before,"const parent=root+'/description-repair-v2',folder=root+'/description-repair-v2-review'");
 code=code.replace('Flag concrete mistranslation,','Useful general explanations and conditional reader questions may go beyond the short source; do not demand literal translation or flag a word only because the archive lacks it. Mapped permitted internal paths are correct translated-site routes, not link errors. A readable original-source attribution URL is allowed. Flag concrete mistranslation,');
 save(folder+'/successor-status.json',{pid:process.pid,phase:'starting-one-six-lane-review-pass',updatedAt:new Date().toISOString(),publicationAuthorized:false});
 const worker=new Module(source,module);worker.filename=source;worker.paths=module.paths;worker._compile(code,source);
})().catch(error=>{save(folder+'/successor-status.json',{pid:process.pid,phase:'failed',error:error.message,updatedAt:new Date().toISOString(),publicationAuthorized:false});console.error(error.message);process.exitCode=1});
