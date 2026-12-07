const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),full=process.env.BENCHMARK_FULL_PREVIEW==='1',apiPort=Number(process.env.BENCHMARK_PREVIEW_API_PORT||4309),basePort=Number(process.env.BENCHMARK_PREVIEW_PORT||4311),seedFiles=(full?['benchmark-expansion-2026-12-07']:['benchmark-batch1-2026-12-04','benchmark-batch2-2026-12-04']).map(name=>path.join(root,'reports',name,'seed.json')),catalog=[...require('../src/generated/benchmark-batch1.json'),...require('../src/generated/benchmark-batch2.json')],children=[];
const api=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');if(url.pathname==='/healthz'){res.setHeader('Content-Type','application/json');res.end('{"ok":true}');return;}
 const packets=seedFiles.map(file=>JSON.parse(fs.readFileSync(file,'utf8'))),seed={sites:packets.flatMap(x=>x.sites),categories:packets.flatMap(x=>x.categories),articles:packets.flatMap(x=>x.articles)};
 const design=catalog.find(s=>s.temporaryDomain===url.searchParams.get('domain')),site=seed.sites.find(s=>s.id===design?.id);
 if(req.method!=='GET'||url.pathname!=='/v1/public/site'||!site){res.writeHead(404);res.end('{}');return;}
 // Explicit local preview of the new drafts. Production continues to use only published snapshots.
 const articles=seed.articles.filter(a=>a.siteId===site.id).map(a=>({...a,publishedAt:a.updatedAt}));
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify({site:{id:site.id,name:site.name,domain:design.temporaryDomain,language:site.language,description:site.description},articles,categories:seed.categories.filter(c=>c.siteId===site.id),ads:[],catalogs:{cars:[],novels:[],comics:[]}}));
});
api.listen(apiPort,'127.0.0.1',()=>{
 for(const [i,site] of catalog.entries()){
  const child=spawn(process.execPath,['dist/src/main.js'],{cwd:root,env:{...process.env,NODE_ENV:'development',HOST:'127.0.0.1',PORT:String(basePort+i),API_BASE:'http://127.0.0.1:'+apiPort,DEV_DOMAIN:site.temporaryDomain},windowsHide:true,stdio:['ignore','pipe','pipe']});children.push(child);child.stderr.on('data',b=>process.stderr.write(b));
 }
 console.log(JSON.stringify({preview:catalog.map((s,i)=>({name:s.name,url:'http://127.0.0.1:'+(basePort+i),temporaryDomain:s.temporaryDomain}))}));
});
const stop=()=>{for(const child of children)child.kill();api.close(()=>process.exit());};process.on('SIGINT',stop);process.on('SIGTERM',stop);
