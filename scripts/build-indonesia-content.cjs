const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'reports/indonesia-portals-2026-12-07');
const source=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-source-content-20261207.json','utf8'));
const cache=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-translation-cache-20261207.json','utf8'));
const overrides=require('./indonesia-translation-overrides.json');
for(const segment of source.segments)if(Object.hasOwn(overrides.bySource,segment.source))cache[segment.key]=overrides.bySource[segment.source];
const hasTranslation=key=>Object.hasOwn(cache,key);
const preview=process.argv.includes('--preview'),missing=source.segments.filter(s=>!hasTranslation(s.key));
if(missing.length&&!preview)throw Error('Incomplete translation: '+missing.length+' segments remain');
const lookup=new Map(source.segments.map(s=>[s.key,s.source]));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,155)||'halaman';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const groups={game:['Permainan','permainan'],collection:['Koleksi','koleksi'],guide:['Panduan','panduan'],account:['Akun dan akses','akun'],mobile:['Aplikasi dan ponsel','aplikasi'],bonus:['Bonus dan promosi','promosi'],payment:['Pembayaran','pembayaran'],policy:['Dokumen dan aturan','dokumen']};
const prefixes={game:'permainan',collection:'koleksi',guide:'panduan',account:'akun',mobile:'aplikasi',bonus:'promosi',payment:'pembayaran',policy:'dokumen'};
const records=[],categories=[],profiles={},ledger=[];
const now=new Date().toISOString();
for(const site of source.sites){
 const rows=source.records.filter(r=>r.siteId===site.id),paths=new Set();
 const localize=value=>(typeof value==='object'?(value.key?(hasTranslation(value.key)?cache[value.key]:lookup.get(value.key)):value.literal):value).replaceAll('[[REF_NAME]]',site.reference.split('.')[0]).replaceAll('[[REF_DOMAIN]]',site.reference);
 const entries=rows.map(r=>{
  const title=localize(r.title),description=localize(r.description),id=r.kind==='home'?'indo_home_'+site.key:'indo_art_'+site.key+'_'+sha(r.sourcePath).slice(0,14);
  let ownedPath=r.kind==='home'?'/':'/'+prefixes[r.kind]+'/'+slug(title.replace(new RegExp(site.reference.split('.')[0],'gi'),''));
  if(paths.has(ownedPath))ownedPath+='-'+sha(r.sourcePath).slice(0,6);paths.add(ownedPath);
  const gameName=r.sourcePath.replace(/\/(?:index\.html)?$/,'').split('/').pop().replace(/\.html$/,'').split('-').map(s=>['of','the','and'].includes(s)?s:s.charAt(0).toUpperCase()+s.slice(1)).join(' ');
  return {...r,id,path:ownedPath,title,description,slug:r.kind==='home'?'beranda':slug(ownedPath.replace(/^\/[^/]+\//,'')),gameName:r.kind==='game'?gameName:'',category:r.kind==='home'?'guide':r.kind};
 });
 const bySource=new Map(entries.map(e=>[e.sourcePath,e.path]));
 const resolve=src=>bySource.get(src)||bySource.get(src.replace(/\/index\.html$/,'/'))||bySource.get(src.endsWith('/')?src:src+'/')||bySource.get(src.endsWith('.html')?src:src+'.html');
 for(const [key,[name,groupSlug]] of Object.entries(groups))if(entries.some(e=>e.category===key))categories.push({id:'indo_cat_'+site.key+'_'+key,siteId:site.id,name,slug:groupSlug,description:name+' · '+site.name});
 for(const e of entries){
  let body=e.bodyTemplate.replace(/@@T_([a-f0-9]{24})@@/g,(_m,key)=>esc(localize({key}))).replace(/@@LINK_([a-zA-Z0-9_-]+)@@/g,(_m,encoded)=>{const original=Buffer.from(encoded,'base64url').toString();return resolve(original)||'@@UNMAPPED@@';});
  const $=load(body,null,false);
  $('a[href*="@@UNMAPPED@@"]').each((i,n)=>$(n).replaceWith($(n).contents()));
  $('div,section').each((i,n)=>{const el=$(n);if(el.children('a').length>=3&&el.children('a').find('img').length>=2)el.addClass('i-source-grid');if(el.children('img').length&&el.find('h2,h3,h4').length)el.addClass('i-source-visual');});
  $('a').each((i,n)=>{if($(n).find('img').length)$(n).addClass('i-source-card');});
  body=$.html();
  if(!body.replace(/<[^>]+>/g,'').trim())body='<p>'+esc(e.title)+'</p>'+body;
  if(/@@T_|@@LINK_|\[\[REF_|\[\[NUM_/.test(body))throw Error('Unresolved body token '+e.id);
  const categoryId='indo_cat_'+site.key+'_'+e.category;
  records.push({id:e.id,siteId:site.id,title:e.title.slice(0,200),slug:e.slug,categoryId,summary:e.description.slice(0,990),body,language:'id',status:'ready',sourceUrl:e.sourceUrl,updatedAt:now});
  ledger.push({siteId:site.id,domain:site.domain,articleId:e.id,path:e.path,sourceUrl:e.sourceUrl,sourceFile:e.sourceFile,sourceSha256:e.sourceSha256,sourceWords:e.sourceWords,sourceParagraphs:e.sourceParagraphs,translationKeys:e.translationKeys,translatedSegments:e.translationKeys.filter(hasTranslation).length,totalSegments:e.translationKeys.length,bodySha256:sha(body),image:e.cover});
 }
 profiles[site.id]={...site,marker:'indo_home_'+site.key,groups:Object.fromEntries(Object.entries(groups).map(([key,[name,groupSlug]])=>[key,{name,slug:groupSlug}])),entries:entries.map(e=>({id:e.id,path:e.path,sourcePath:e.sourcePath,sourceUrl:e.sourceUrl,kind:e.kind,group:e.category,title:e.title,gameName:e.gameName,provider:e.provider,image:e.cover,sourceWords:e.sourceWords,sourceParagraphs:e.sourceParagraphs}))};
}
for(const image of source.images){const from=image.recoveryFile||path.join('E:/brazil_site_group/competitor-mirrors/2026-12-04',source.sites.find(s=>s.id===image.siteId).reference,image.sourceFile),to=path.join(root,'public',image.src);fs.mkdirSync(path.dirname(to),{recursive:true});if(!fs.existsSync(to))fs.copyFileSync(from,to);if(sha(fs.readFileSync(to))!==image.sha256)throw Error('Source image checksum differs');}
const sites=source.sites.map(s=>({id:s.id,name:s.name,domain:s.domain,language:'id',timezone:'Asia/Jakarta',enabled:true,description:'Informasi permainan, panduan, dan materi pilihan dalam Bahasa Indonesia di '+s.name+'.',notes:'Terjemahan arsip '+s.reference+'; 2026-12-04; '+s.sourcePages+' halaman sumber.',referenceUrl:s.referenceUrl,demo:false,nginxConfig:'',analyticsCode:'',enabledModules:['articles','ads']}));
fs.mkdirSync(path.join(root,'src/generated'),{recursive:true});
fs.writeFileSync(path.join(root,'src/generated/indonesia-portals.json'),JSON.stringify(profiles)+'\n');
fs.writeFileSync(path.join(folder,'seed.json'),JSON.stringify({version:1,sites,categories,articles:records,tasks:[],ads:[]},null,2)+'\n');
fs.writeFileSync(path.join(folder,'provenance.json'),JSON.stringify({createdAt:now,translationComplete:!missing.length,missingSegments:missing.length,pages:ledger,images:source.images},null,2)+'\n');
const stats={createdAt:now,preview,sites:sites.length,pages:records.length,images:source.images.length,sourceWords:source.records.reduce((n,r)=>n+r.sourceWords,0),translatedSegments:source.segments.length-missing.length,totalSegments:source.segments.length,translationComplete:!missing.length,perSite:sites.map(s=>({domain:s.domain,pages:records.filter(r=>r.siteId===s.id).length,sourcePages:source.sites.find(r=>r.id===s.id).sourcePages}))};
fs.writeFileSync(path.join(folder,'content-audit.json'),JSON.stringify(stats,null,2)+'\n');
console.log(JSON.stringify({...stats,perSite:undefined}));
