const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),zlib=require('node:zlib');
const root=path.resolve(process.argv[2]||path.join(__dirname,'patchy-cache'));
const manifest=require('./patchy-manifest.json');
fs.mkdirSync(root,{recursive:true});
const check=(data,entry)=>data.length===entry.bytes&&crypto.createHash('sha256').update(data).digest('hex')===entry.sha256;
const queue=[...manifest.files];
async function worker(){
 while(queue.length){
  const entry=queue.shift(),file=path.join(root,entry.path);fs.mkdirSync(path.dirname(file),{recursive:true});
  if(fs.existsSync(file)&&check(fs.readFileSync(file),entry))continue;
  const compressed=['patchy.js','patchy.wasm','patchy.data','qtloader.js'].includes(entry.path);
  const destination=file+(compressed?'.gz':'');
  const url=manifest.source+entry.path+(compressed?'.gz':'')+'?v='+manifest.cacheTag;
  await new Promise((resolve,reject)=>{const child=cp.spawn('curl.exe',['-fsSL','--raw','--retry','2','--max-time','240',url,'-o',destination],{stdio:['ignore','ignore','pipe']});let error='';child.stderr.on('data',d=>error+=d);child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(entry.path+': '+error)));});
  const data=compressed?zlib.gunzipSync(fs.readFileSync(destination)):fs.readFileSync(destination);
  if(!check(data,entry))throw Error('Integrity mismatch: '+entry.path);
  if(compressed)fs.writeFileSync(file,data);
  console.log('Verified',entry.path,entry.bytes);
 }
}
Promise.all([worker(),worker(),worker()]).catch(error=>{console.error(error.message);process.exitCode=1;});
