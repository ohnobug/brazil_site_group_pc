const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),seedFile=path.join(root,'reports/benchmark-batch1-2026-12-04/seed.json'),catalog=require('../src/generated/benchmark-batch1.json'),children=[];
const api=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');if(url.pathname==='/healthz'){res.setHeader('Content-Type','application/json');res.end('{"ok":true}');return;}
 const seed=JSON.parse(fs.readFileSync(seedFile,'utf8')),site=seed.sites.find(s=>s.domain===url.searchParams.get('domain'));
 if(req.method!=='GET'||url.pathname!=='/v1/public/site'||!site){res.writeHead(404);res.end('{}');return;}
 // Explicit local preview of the new drafts. Production continues to use only published snapshots.
 const articles=seed.articles.filter(a=>a.siteId===site.id).map(a=>({...a,publishedAt:a.updatedAt}));
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify({site:{id:site.id,name:site.name,domain:site.domain,language:site.language,description:site.description},articles,categories:seed.categories.filter(c=>c.siteId===site.id),ads:[],catalogs:{cars:[],novels:[],comics:[]}}));
});
api.listen(4309,'127.0.0.1',()=>{
 for(const [i,site] of catalog.entries()){
  const child=spawn(process.execPath,['dist/src/main.js'],{cwd:root,env:{...process.env,NODE_ENV:'development',HOST:'127.0.0.1',PORT:String(4311+i),API_BASE:'http://127.0.0.1:4309',DEV_DOMAIN:site.temporaryDomain},windowsHide:true,stdio:['ignore','pipe','pipe']});children.push(child);child.stderr.on('data',b=>process.stderr.write(b));
 }
 console.log(JSON.stringify({preview:catalog.map((s,i)=>({name:s.name,url:'http://127.0.0.1:'+(4311+i),temporaryDomain:s.temporaryDomain}))}));
});
const stop=()=>{for(const child of children)child.kill();api.close(()=>process.exit());};process.on('SIGINT',stop);process.on('SIGTERM',stop);
