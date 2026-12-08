// Run inside the PC container; read the frozen build profiles/provenance from stdin.
const fs=require('node:fs'),http=require('node:http'),crypto=require('node:crypto');
async function main(){
 const packet=JSON.parse(fs.readFileSync(0,'utf8')),results=[],ids=new Set();
 const get=(host,path)=>new Promise((resolve,reject)=>{const request=http.get('http://127.0.0.1:3000'+path,{headers:{host,DNT:'1'}},r=>{let body='';r.setEncoding('utf8');r.on('data',s=>body+=s);r.on('end',()=>resolve({status:r.statusCode,headers:r.headers,body}));});request.on('error',reject);request.setTimeout(30000,()=>request.destroy(Error('Timeout '+host+path)));});
 for(const p of packet.profiles){
  const response=await fetch('http://api:8000/v1/public/site?domain='+encodeURIComponent(p.domain));
  if(!response.ok)throw Error('Native API failed: '+p.domain);
  const data=await response.json(),binding=data.site.umami;
  if(data.site.language!=='id'||data.articles.length!==p.entries.length||!binding||binding.domain!==p.domain||ids.has(binding.websiteId))throw Error('Native content or analytics mismatch: '+p.domain);
  ids.add(binding.websiteId);const articles=new Map(data.articles.map(a=>[a.id,a]));
  let pages=0,aliases=0;
  for(const entry of p.entries){
   const article=articles.get(entry.id),r=await get(p.domain,entry.path);
   if(r.status!==200||!r.body.includes('<html lang="id">')||!r.body.includes('href="https://'+p.domain+entry.path+'"')||!r.body.includes(binding.websiteId)||!r.body.includes(article.body))throw Error('Full translated page, canonical or tracker mismatch: '+p.domain+entry.path+' '+r.status);
   const decision=packet.decisions[entry.id];if((r.headers['x-robots-tag']==='noindex, follow')===decision.indexable)throw Error('Index policy header mismatch: '+p.domain+entry.path);const schema=JSON.parse(r.body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);if(entry.kind!=='home'&&(schema.translationOfWork?.url!==entry.sourceUrl||schema.inLanguage!=='id'))throw Error('Source attribution schema mismatch');pages++;
   if(entry.sourcePath!==entry.path){const alias=await get(p.domain,entry.sourcePath);if(alias.status!==301||alias.headers.location!==entry.path)throw Error('Source alias mismatch: '+p.domain+entry.sourcePath);aliases++;}
  }
  const sitemap=await get(p.domain,'/sitemap.xml');
  if(sitemap.status!==200||p.entries.some(e=>sitemap.body.includes('<loc>https://'+p.domain+e.path+'</loc>')!==packet.decisions[e.id].indexable))throw Error('Sitemap incomplete: '+p.domain);
  const robots=await get(p.domain,'/robots.txt');if(robots.status!==200||!robots.body.includes('Allow: /'))throw Error('Robots invalid');
  const missing=await get(p.domain,'/missing-audit-page-20261207');if(missing.status!==404)throw Error('404 route invalid');
  results.push({domain:p.domain,pages,aliases,websiteId:binding.websiteId,fullLiveBodyPreserved:true,sitemap:true,robots:true,missingPageStatus:404});
  console.log(JSON.stringify({event:'site-verified',domain:p.domain,pages}));
 }
 for(const asset of packet.images){const bytes=fs.readFileSync('public'+asset.src);if(bytes.length!==asset.bytes||crypto.createHash('sha256').update(bytes).digest('hex')!==asset.sha256)throw Error('Source image hash mismatch: '+asset.src);}
 const result={checkedAt:new Date().toISOString(),sites:results.length,pages:results.reduce((n,r)=>n+r.pages,0),sourceAliases:results.reduce((n,r)=>n+r.aliases,0),verifiedSourceImages:packet.images.length,uniqueAnalyticsIds:ids.size,indexCandidates:Object.values(packet.decisions).filter(d=>d.indexable).length,noindexArchives:Object.values(packet.decisions).filter(d=>!d.indexable).length,results};
 console.log('RESULT_JSON='+JSON.stringify(result));
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
