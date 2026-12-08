// Read-only verification inside a candidate or production PC container.
const fs=require('node:fs'),http=require('node:http'),crypto=require('node:crypto');
async function main(){
 const packet=JSON.parse(fs.readFileSync(0,'utf8')),results=[],websiteIds=new Set();
 const get=(host,path)=>new Promise((resolve,reject)=>{const q=http.get('http://127.0.0.1:3000'+path,{headers:{host,DNT:'1'}},r=>{let body='';r.setEncoding('utf8');r.on('data',v=>body+=v);r.on('end',()=>resolve({status:r.statusCode,headers:r.headers,body}));});q.on('error',reject);q.setTimeout(30000,()=>q.destroy(Error('Timeout: '+host+path)));});
 for(const p of packet.profiles){
  const response=await fetch('http://api:8000/v1/public/site?domain='+encodeURIComponent(p.domain));
  if(!response.ok)throw Error('Native API unavailable: '+p.domain);
  const data=await response.json(),binding=data.site.umami;
  if(data.site.language!==p.language||data.articles.length!==p.entries.length||!binding||binding.domain!==p.domain||websiteIds.has(binding.websiteId))throw Error('Native language, scope or analytics mismatch: '+p.domain);
  websiteIds.add(binding.websiteId);const articles=new Map(data.articles.map(a=>[a.id,a]));let pages=0,aliases=0;
  for(const e of p.entries){
   const a=articles.get(e.id),r=await get(p.domain,e.path);
   if(r.status!==200||!r.body.includes('<html lang="'+p.language+'">')||!r.body.includes('href="https://'+p.domain+e.path+'"')||!r.body.includes(binding.websiteId)||!r.body.includes(a.body))throw Error('Native body, language, canonical or tracker mismatch: '+p.domain+e.path+' '+r.status);
   if(!r.body.includes(p.country==='PH'?'For readers in the Philippines':'বাংলাদেশের পাঠকদের জন্য'))throw Error('Regional audience missing: '+p.domain+e.path);
   pages++;
   if(e.sourcePath!==e.path){const alias=await get(p.domain,e.sourcePath);if(alias.status!==301||alias.headers.location!==e.path)throw Error('Source path alias mismatch: '+p.domain+e.sourcePath);aliases++;}
  }
  const sitemap=await get(p.domain,'/sitemap.xml');
  for(const e of p.entries){const eligible=!['account','bonus','payment','policy'].includes(e.kind);if(sitemap.body.includes('<loc>https://'+p.domain+e.path+'</loc>')!==eligible)throw Error('Sitemap scope mismatch: '+p.domain+e.path);}
  const robots=await get(p.domain,'/robots.txt');if(robots.status!==200||!robots.body.includes('Allow: /')||!robots.body.includes(p.domain+'/sitemap.xml'))throw Error('Robots mismatch');
  const missing=await get(p.domain,'/missing-audit-page-20261208');if(missing.status!==404)throw Error('Missing page is not404');
  const searchEntry=p.entries.find(e=>e.kind==='game'&&e.gameName)||p.entries.find(e=>e.kind!=='home'),query=searchEntry.gameName||articles.get(searchEntry.id).title;
  const search=await get(p.domain,'/search?q='+encodeURIComponent(query));if(search.status!==200||!search.body.includes('href="'+searchEntry.path+'"')||!String(search.headers['x-robots-tag']).includes('noindex'))throw Error('Known game search failed: '+p.domain);
  const www=await get('www.'+p.domain,'/guides');if(www.status!==301||www.headers.location!=='https://'+p.domain+'/guides')throw Error('WWW canonical mismatch');
  results.push({domain:p.domain,language:p.language,audience:p.country,pages,aliases,websiteId:binding.websiteId,fullNativeBodies:true,search:true,sitemap:true,robots:true});
  console.log(JSON.stringify({event:'site-verified',domain:p.domain,pages}));
 }
 for(const image of packet.images){const bytes=fs.readFileSync('public'+image.src);if(bytes.length!==image.bytes||crypto.createHash('sha256').update(bytes).digest('hex')!==image.sha256)throw Error('Source image differs: '+image.src);}
 const existing=[];
 for(const site of packet.existingSites){const r=await get(site.domain,'/');if(r.status!==200||r.body.includes('class="r-layout-')||!r.body.includes('https://'+site.domain+'/'))throw Error('Existing site regression: '+site.domain);existing.push({domain:site.domain,status:r.status});}
 console.log('RESULT_JSON='+JSON.stringify({checkedAt:new Date().toISOString(),sites:results.length,pages:results.reduce((n,r)=>n+r.pages,0),aliases:results.reduce((n,r)=>n+r.aliases,0),sourceImages:packet.images.length,uniqueAnalyticsIds:websiteIds.size,existingSitesChecked:existing.length,results,existing}));
}
main().catch(e=>{console.error(e.stack);process.exitCode=1});
