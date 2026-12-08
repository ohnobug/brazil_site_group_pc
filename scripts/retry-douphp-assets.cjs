const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {createRequire}=require('node:module');
const {chromium}=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('playwright');
const root='E:/brazil_site_group/design-reference-mirrors/DouPHP/2026-12-08';
const plan=JSON.parse(fs.readFileSync(root+'/plan.json','utf8'));
const report={checkedAt:new Date().toISOString(),templates:[],skippedActive:[]};
const blocked=value=>{try{const u=new URL(value);return !['http:','https:'].includes(u.protocol)||/^(?:localhost$|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i.test(u.hostname)||u.hostname.endsWith('.local')||u.hostname.endsWith('..')||['action','do','rec','act'].some(k=>/^(?:add|insert|submit|create|pay|delete|remove|logout|deposit|withdraw)$/i.test(u.searchParams.get(k)||''));}catch{return true;}};
const hash=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
const ext=(url,type)=>{const source=path.posix.extname(new URL(url).pathname);if(/^\.(?:png|jpe?g|webp|svg|avif|gif|woff2?|ttf|eot|otf|css|js)$/i.test(source))return source;return /css/.test(type)?'.css':/woff2/.test(type)?'.woff2':/woff/.test(type)?'.woff':/image\/png/.test(type)?'.png':/image\/jpeg/.test(type)?'.jpg':/image\/svg/.test(type)?'.svg':'.bin';};
(async()=>{
 const exeRoot=process.env.LOCALAPPDATA+'/ms-playwright',v=fs.readdirSync(exeRoot).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1]))[0];
 const browser=await chromium.launch({headless:true,executablePath:exeRoot+'/'+v+'/chrome-win64/chrome.exe',proxy:{server:'http://127.0.0.1:7891'}});
 try{
  const context=await browser.newContext({extraHTTPHeaders:{DNT:'1'},serviceWorkers:'block'});
  for(const item of plan.templates){
   const host=new URL(item.url).hostname,dir=path.join(item.folder,host),manifest=path.join(dir,'_mirror/manifest.json'),lock=path.join(item.folder,'crawl.lock');
   let m;try{m=JSON.parse(fs.readFileSync(manifest,'utf8'));}catch{continue;}
   if(!m.completed||!m.robots?.archiveMode)continue;
   const candidates=(m.errors||[]).filter(e=>e.phase==='asset'&&e.url&&(!process.argv.includes('--new-only')||!e.retriedAt)&&!/HTTP (?:400|401|403|404|410)|HTML instead of static asset|Private asset redirect/.test(e.error||'')&&!blocked(e.url));
   if(!candidates.length)continue;
   let handle;try{handle=await fsp.open(lock,'wx');await handle.writeFile(JSON.stringify({pid:process.pid,startedAt:report.checkedAt,operation:'asset-retry'}));await handle.close();}catch(e){if(e.code==='EEXIST'){report.skippedActive.push(item.id);continue;}throw e;}
   const entry={id:item.id,attempted:0,recovered:[],stillFailed:[]};
   try{
    m=JSON.parse(fs.readFileSync(manifest,'utf8'));
    const saved=new Map(m.assets.map(a=>[a.url,a])),recovered=new Set(),queue=[...new Map(candidates.map(e=>[e.url,e])).values()].map(e=>e.url),seen=new Set();
    while(queue.length&&seen.size<3500){
     const url=queue.shift();if(saved.has(url)||seen.has(url)||blocked(url))continue;seen.add(url);entry.attempted++;
     let lastError='';
     for(let attempt=0;attempt<2;attempt++){
      try{
       let current=url,response;
       for(let hop=0;hop<6;hop++){
        if(blocked(current))throw Error('Blocked asset destination');
        response=await context.request.get(current,{timeout:12000,maxRedirects:0,failOnStatusCode:false});
        if([301,302,303,307,308].includes(response.status())&&response.headers().location){current=new URL(response.headers().location,current).href;await response.dispose();continue;}break;
       }
       if(!response)throw Error('No asset response');
       const status=response.status(),type=response.headers()['content-type']||'';
       if(status>=400){await response.dispose();throw Error('HTTP '+status);}
       if(/text\/html/i.test(type)){await response.dispose();throw Error('HTML instead of static asset');}
       if(Number(response.headers()['content-length']||0)>35*1024*1024){await response.dispose();throw Error('Asset exceeds 35 MiB');}
       const body=await response.body();await response.dispose();if(body.length>35*1024*1024)throw Error('Asset exceeds 35 MiB');
       const file='_recovered/'+new URL(url).hostname+'/'+hash(url)+ext(url,type),absolute=path.join(dir,file);fs.mkdirSync(path.dirname(absolute),{recursive:true});fs.writeFileSync(absolute,body);
       if(/css/i.test(type)){const raw=path.join(dir,'_mirror/raw-assets',file);fs.mkdirSync(path.dirname(raw),{recursive:true});fs.writeFileSync(raw,body);for(const match of body.toString('utf8').matchAll(/url\(\s*["']?([^\s"')]+)|@import\s+["']([^"']+)/gi)){const value=match[1]||match[2];if(!/^(?:data:|#)/i.test(value))try{queue.push(new URL(value,url).href);}catch{}}}
       const asset={url,file,type,bytes:body.length,status,via:'transient-asset-retry'};m.assets.push(asset);saved.set(url,asset);recovered.add(url);entry.recovered.push(url);lastError='';break;
      }catch(e){lastError=e.message.split('\n')[0];if(/HTTP (?:400|401|403|404|410)|HTML instead|Blocked|exceeds/.test(lastError))break;}
     }
     if(lastError){entry.stillFailed.push({url,error:lastError});}
    }
    const attemptsByUrl=new Map(entry.stillFailed.map(e=>[e.url,e.error]));
    m.errors=m.errors.filter(e=>!(e.phase==='asset'&&recovered.has(e.url))).map(e=>e.phase==='asset'&&attemptsByUrl.has(e.url)?{...e,previousError:e.error,error:attemptsByUrl.get(e.url),retriedAt:report.checkedAt}:e);
    for(const e of entry.stillFailed)if(!m.errors.some(old=>old.phase==='asset'&&old.url===e.url))m.errors.push({phase:'asset',...e,retriedAt:report.checkedAt});
    m.assetRetryHistory=[...(m.assetRetryHistory||[]),{at:report.checkedAt,attempted:entry.attempted,recovered:entry.recovered,stillFailed:entry.stillFailed}];
    m.summary.assets=m.assets.length;m.summary.failedAssets=new Set(m.errors.filter(e=>e.phase==='asset'&&e.url).map(e=>e.url)).size;m.summary.bytes=m.assets.reduce((n,a)=>n+a.bytes,0)+m.pages.reduce((n,p)=>n+(p.htmlBytes||0),0);
    fs.writeFileSync(manifest,JSON.stringify(m,null,2));report.templates.push(entry);console.log(JSON.stringify({event:'asset-retry',id:item.id,attempted:entry.attempted,recovered:entry.recovered.length,stillFailed:entry.stillFailed.length}));
   }finally{try{if(JSON.parse(fs.readFileSync(lock,'utf8')).pid===process.pid)fs.unlinkSync(lock);}catch{}}
  }
  await context.close();
 }finally{await browser.close();}
 report.totals={templates:report.templates.length,attempted:report.templates.reduce((n,s)=>n+s.attempted,0),recovered:report.templates.reduce((n,s)=>n+s.recovered.length,0),stillFailed:report.templates.reduce((n,s)=>n+s.stillFailed.length,0)};
 fs.writeFileSync(root+'/asset-retry-'+report.checkedAt.replace(/[:.]/g,'-')+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report.totals));
})().catch(e=>{console.error(e);process.exitCode=1});
