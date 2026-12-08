const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root='E:/brazil_site_group/design-reference-mirrors/DouPHP/2026-12-08';
const plan=JSON.parse(fs.readFileSync(root+'/plan.json','utf8'));
const report={checkedAt:new Date().toISOString(),templates:[],missing:[],notCompleted:[],pageErrors:[],assetErrors:[],siteErrors:[],privatePlaceholders:[],pageErrorGroups:{},assetErrorGroups:{},totals:{templates:0,offlineHTML:0,renderedHTML:0,rawHTML:0,pageScreenshots:0,staticAssets:0,homeDesktop:0,homeMobile:0,files:0,bytes:0,remaining:0}};
const category=error=>/HTTP \d+/.exec(error||'')?.[0]||(/Download is starting/.test(error)?'non-HTML download':/Timeout|timed out/.test(error)?'timeout':/HTML instead/.test(error)?'HTML instead of static resource':/ECONNRESET|TLS|SSL|socket|net::/.test(error)?'network/TLS':'other');
for(const item of plan.templates){
 const host=new URL(item.url).hostname,dir=path.join(item.folder,host),manifest=path.join(dir,'_mirror/manifest.json');
 let m;try{m=JSON.parse(fs.readFileSync(manifest,'utf8'));}catch{report.notCompleted.push(item.id);continue;}
 if(!m.completed||!m.robots?.archiveMode){report.notCompleted.push(item.id);continue;}
 const files=new Map(),pages=[...new Map(m.pages.filter(p=>p.file).map(p=>[p.file,p])).values()];
 const add=(relative,kind)=>{const absolute=path.join(dir,relative);if(!fs.existsSync(absolute)){report.missing.push({id:item.id,kind,file:relative});return;}if(files.has(relative))return;const bytes=fs.readFileSync(absolute);files.set(relative,{file:relative,kind,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});report.totals[kind]=(report.totals[kind]||0)+1;report.totals.files++;report.totals.bytes+=bytes.length;};
 for(const p of pages){
  add(p.file,'offlineHTML');add('_mirror/raw/'+p.file,'rawHTML');add('_mirror/rendered/'+p.file,'renderedHTML');
  const base='_mirror/screenshots/'+p.file;add(base+(fs.existsSync(path.join(dir,base+'.png'))?'.png':'.jpg'),'pageScreenshots');
 }
 for(const a of m.assets)add(a.file,'staticAssets');
 for(const a of m.assets.filter(a=>/css/i.test(a.type||''))){const raw='_mirror/raw-assets/'+a.file;if(fs.existsSync(path.join(dir,raw)))add(raw,'sourceCSS');}
 if(pages.length){add('_mirror/homepage.png','homeDesktop');add('_mirror/homepage-mobile.png','homeMobile');}
 if(m.settledHomeReference)for(const file of ['_mirror/homepage-viewport.png','_mirror/homepage-settled.png','_mirror/homepage-mobile-viewport.png','_mirror/homepage-mobile-settled.png','_mirror/settled-home/raw.html','_mirror/settled-home/rendered.html','_mirror/settled-home/metadata.json'])add(file,'settledReferences');
 add('_mirror/manifest.json','manifest');
 for(const e of m.pages.filter(p=>p.error)){const key=category(e.error);report.pageErrorGroups[key]=(report.pageErrorGroups[key]||0)+1;report.pageErrors.push({id:item.id,url:e.url,status:e.status,error:e.error,category:key});}
 const assetErrors=[...new Map(m.errors.filter(e=>e.phase==='asset'&&e.url).map(e=>[e.url,e])).values()];
 for(const e of assetErrors){const key=category(e.error);report.assetErrorGroups[key]=(report.assetErrorGroups[key]||0)+1;report.assetErrors.push({id:item.id,url:e.url,error:e.error.split('\n')[0],category:key});}
 report.privatePlaceholders.push(...m.skipped.filter(s=>s.reason==='source-private-address').map(s=>({id:item.id,url:s.url,reason:s.reason})));
 report.siteErrors.push(...m.errors.filter(e=>['site','crawl','robots'].includes(e.phase)).map(e=>({id:item.id,...e})));
 report.totals.remaining+=Array.isArray(m.remaining)?m.remaining.length:0;report.totals.templates++;
 const integrity={at:report.checkedAt,id:item.id,source:item.url,files:[...files.values()]};fs.writeFileSync(path.join(dir,'_mirror/integrity.json'),JSON.stringify(integrity,null,2));
 report.templates.push({id:item.id,status:m.summary.status,uniqueHTML:pages.length,assets:m.assets.length,files:files.size,pageErrors:m.pages.filter(p=>p.error).length,assetErrors:assetErrors.length,integrity:`${item.id}/${host}/_mirror/integrity.json`});
}
report.totals.missing=report.missing.length;report.totals.notCompleted=report.notCompleted.length;report.totals.pageErrors=report.pageErrors.length;report.totals.assetErrors=report.assetErrors.length;
fs.writeFileSync(root+'/final-audit.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({totals:report.totals,pageErrorGroups:report.pageErrorGroups,assetErrorGroups:report.assetErrorGroups,notCompleted:report.notCompleted,missing:report.missing.slice(0,10)}));
