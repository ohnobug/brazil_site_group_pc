// Playwright routing disables its HTTP cache. Reuse immutable, same-host static
// responses while always fetching page HTML afresh for publication acceptance.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
module.exports=async function install(context,{allowed,folder}){
 const dir=path.join(folder,'browser-static-cache'),pending=new Map(),stats={networkStaticFetches:0,cacheHits:0,documentRequestsPassedThrough:0};fs.mkdirSync(dir,{recursive:true});
 await context.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(!allowed.has(u.hostname))return route.abort();
  if(req.method()!=='GET'||!['image','stylesheet','font'].includes(req.resourceType())||!/^\/(editorial|regions)\//.test(u.pathname)){if(req.resourceType()==='document')stats.documentRequestsPassedThrough++;return route.continue()}
  const key=crypto.createHash('sha256').update(u.origin+u.pathname+u.search).digest('hex'),bodyFile=path.join(dir,key+'.bin'),metaFile=path.join(dir,key+'.json');
  if(fs.existsSync(metaFile)&&fs.existsSync(bodyFile)){stats.cacheHits++;const meta=JSON.parse(fs.readFileSync(metaFile));return route.fulfill({status:200,headers:{'content-type':meta.type},body:fs.readFileSync(bodyFile)})}
  if(!pending.has(key))pending.set(key,(async()=>{
   stats.networkStaticFetches++;const response=await route.fetch({maxRedirects:0,timeout:60000}),type=response.headers()['content-type']||'',body=await response.body();
   const cacheable=response.status()===200&&body.length>0&&(/^(image\/|font\/|text\/css)/i.test(type)||req.resourceType()==='font');
   if(cacheable){const tmp=bodyFile+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,body);fs.renameSync(tmp,bodyFile);fs.writeFileSync(metaFile,JSON.stringify({type,url:u.href,bytes:body.length,sha256:crypto.createHash('sha256').update(body).digest('hex')}));return{status:200,type,body}}
   return{response};
  })());
  try{const result=await pending.get(key);if(result.response)return route.fulfill({response:result.response});return route.fulfill({status:200,headers:{'content-type':result.type},body:result.body})}
  catch{ return route.continue(); }
  finally{pending.delete(key)}
 });
 return stats;
};
