const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'reports/ph-bd-portals-2026-12-08');
const source=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/ph-bd-source-content-20261208.json','utf8'));
const cf='E:/brazil_site_group/.codex-tmp/ph-bd-translation-cache-20261208.json';const cache=fs.existsSync(cf)?JSON.parse(fs.readFileSync(cf,'utf8')):{};
const overrides={bySource:{}};
for(const segment of source.segments)if(Object.hasOwn(overrides.bySource,segment.source))cache[segment.key]=overrides.bySource[segment.source];
const hasTranslation=key=>Object.hasOwn(cache,key);
const preview=process.argv.includes('--preview'),missing=source.segments.filter(s=>!hasTranslation(s.key));
if(missing.length&&!preview)throw Error('Incomplete translation: '+missing.length+' segments remain');
const lookup=new Map(source.segments.map(s=>[s.key,s.source]));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,155)||'halaman';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const groupNames={en:{game:['Games','games'],collection:['Collections','collections'],guide:['Guides','guides'],account:['Account security','accounts'],mobile:['Mobile guides','mobile'],bonus:['Understanding offers','offers'],payment:['Payment information','payments'],policy:['Terms and safer play','policies']},bn:{game:['গেম','games'],collection:['সংগ্রহ','collections'],guide:['নির্দেশিকা','guides'],account:['অ্যাকাউন্ট নিরাপত্তা','accounts'],mobile:['মোবাইল নির্দেশিকা','mobile'],bonus:['অফার বোঝার নির্দেশিকা','offers'],payment:['পেমেন্ট তথ্য','payments'],policy:['শর্ত ও সচেতন খেলা','policies']}};
const prefixes={game:'games',collection:'collections',guide:'guides',account:'accounts',mobile:'mobile',bonus:'offers',payment:'payments',policy:'policies'};
const englishPaths={'ajuda-online':'online-help','ao-vivo':'live-game-guides','apostas':'betting-information','app':'mobile-access','atendimento':'customer-support-guide','baixar-app':'mobile-access','bet':'betting-information','bonus':'offer-terms','cadastro':'account-registration-guide','cartas':'card-games','contato':'contact-and-help','crash':'crash-games','criar-conta':'account-registration-guide','download':'download-safety','duvidas':'questions-and-answers','entrar':'account-access','esportes':'sports-information','faq':'frequently-asked-questions','feedback':'reader-feedback-guide','jogo-responsavel':'safer-play','login':'account-access','mini-jogos':'mini-games','pescaria':'fishing-games','pix':'payment-methods','plataforma':'platform-guide','politica-privacidade':'privacy-information','presente-diario':'daily-offer-terms','privacidade':'privacy-information','promocoes':'promotion-terms','slots':'slot-guides','sobre':'about-the-guide','sugestoes':'suggestions','suporte':'support-information','termos-de-uso':'terms-of-use','termos':'terms-of-use','torneios':'tournament-information'};
const records=[],categories=[],profiles={},ledger=[];
const now=new Date().toISOString();
for(const site of source.sites){
 const rows=source.records.filter(r=>r.siteId===site.id),paths=new Set();const groups=site.country==='PH'?groupNames.en:groupNames.bn;
 const providerLabel=site.country==='PH'?'the referenced provider':'সংশ্লিষ্ট প্রদানকারী';
 const sourceAliases=[site.reference.split('.')[0],site.reference.split('.')[0].replace(/(?:bet)+$/i,'')].filter(v=>v.length>=3).sort((a,b)=>b.length-a.length);
 const debrand=text=>sourceAliases.reduce((value,name)=>value.replace(new RegExp('\\b'+name+'\\b','gi'),providerLabel),text);
 const localize=value=>(typeof value==='object'?(value.key?(hasTranslation(value.key)?cache[value.key]:lookup.get(value.key)):value.literal):value).replaceAll('[[REF_NAME]]',providerLabel).replaceAll('[[REF_DOMAIN]]',site.domain);
 const entries=rows.map(r=>{
  const title=debrand(localize(r.title)),description=debrand(localize(r.description)),id=r.kind==='home'?'region_home_'+site.key:'region_art_'+site.key+'_'+sha(r.sourcePath).slice(0,14);
  const sourceSlug=r.sourcePath.replace(/\.html$/,'').split('/').filter(Boolean).pop()||'home';
  let ownedPath=r.kind==='home'?'/':'/'+prefixes[r.kind]+'/'+slug(site.country==='PH'?title.replace(new RegExp(site.name,'gi'),''):englishPaths[sourceSlug]||sourceSlug);
  if(paths.has(ownedPath))ownedPath+='-'+sha(r.sourcePath).slice(0,6);paths.add(ownedPath);
  const gameName=r.sourcePath.replace(/\/(?:index\.html)?$/,'').split('/').pop().replace(/\.html$/,'').split('-').map(s=>['of','the','and'].includes(s)?s:s.charAt(0).toUpperCase()+s.slice(1)).join(' ');
  return {...r,id,path:ownedPath,title,description,slug:r.kind==='home'?'home':slug(ownedPath.replace(/^\/[^/]+\//,'')),gameName:r.kind==='game'?gameName:'',category:r.kind==='home'?'guide':r.kind};
 });
 const bySource=new Map(entries.map(e=>[e.sourcePath,e.path]));
 const resolve=src=>bySource.get(src)||bySource.get(src.replace(/\/index\.html$/,'/'))||bySource.get(src.endsWith('/')?src:src+'/')||bySource.get(src.endsWith('.html')?src:src+'.html');
 for(const [key,[name,groupSlug]] of Object.entries(groups))if(entries.some(e=>e.category===key))categories.push({id:'region_cat_'+site.key+'_'+key,siteId:site.id,name,slug:groupSlug,description:name+' · '+site.name});
 for(const e of entries){
  let body=e.bodyTemplate.replace(/@@T_([a-f0-9]{24})@@/g,(_m,key)=>esc(localize({key}))).replace(/@@LINK_([a-zA-Z0-9_-]+)@@/g,(_m,encoded)=>{const original=Buffer.from(encoded,'base64url').toString();return resolve(original)||'@@UNMAPPED@@';});
  const $=load(body,null,false);
  $('a[href*="@@UNMAPPED@@"]').each((i,n)=>$(n).replaceWith($(n).contents()));
  $('div,section').each((i,n)=>{const el=$(n);if(el.children('a').length>=3&&el.children('a').find('img').length>=2)el.addClass('r-source-grid');if(el.children('img').length&&el.find('h2,h3,h4').length)el.addClass('r-source-visual');});
  $('a').each((i,n)=>{if($(n).find('img').length)$(n).addClass('r-source-card');});
  // Foreign operator contact identities are never presented as this site's own.
  $('p,li,td,dd').each((i,n)=>{const text=$(n).text();if(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b|\+55\s*\(?\d{2}|[\w.+-]+@[\w.-]+\.com\.br/i.test(text))$(n).remove();});
  const sourceBrand=e.sourceBrand.replace(/(?:bet)+$/i,'');
  const sourceNames=[e.sourceBrand,...(sourceBrand.length>=3?[sourceBrand]:[])].sort((a,b)=>b.length-a.length);
  $('*').contents().filter((i,n)=>n.type==='text').each((i,n)=>{for(const name of sourceNames){const re=new RegExp('\\b'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','gi');n.data=n.data.replace(re,providerLabel);}});
  body=$.html();
  if(!body.replace(/<[^>]+>/g,'').trim())body='<p>'+esc(e.title)+'</p>'+body;
  if(/@@T_|@@LINK_|\[\[REF_|\[\[NUM_/.test(body))throw Error('Unresolved body token '+e.id);
  const categoryId='region_cat_'+site.key+'_'+e.category;
  records.push({id:e.id,siteId:site.id,title:e.title.slice(0,200),slug:e.slug,categoryId,summary:e.description.slice(0,990),body,language:site.language,status:'ready',sourceUrl:e.sourceUrl,updatedAt:now});
  ledger.push({siteId:site.id,domain:site.domain,articleId:e.id,path:e.path,sourceUrl:e.sourceUrl,sourceFile:e.sourceFile,sourceSha256:e.sourceSha256,sourceWords:e.sourceWords,sourceParagraphs:e.sourceParagraphs,translationKeys:e.translationKeys,translatedSegments:e.translationKeys.filter(hasTranslation).length,totalSegments:e.translationKeys.length,bodySha256:sha(body),image:e.cover});
 }
 profiles[site.id]={...site,marker:'region_home_'+site.key,groups:Object.fromEntries(Object.entries(groups).map(([key,[name,groupSlug]])=>[key,{name,slug:groupSlug}])),entries:entries.map(e=>({id:e.id,path:e.path,sourcePath:e.sourcePath,sourceUrl:e.sourceUrl,kind:e.kind,group:e.category,title:e.title,gameName:e.gameName,provider:e.provider,image:e.cover,sourceWords:e.sourceWords,sourceParagraphs:e.sourceParagraphs}))};
}
for(const image of source.images){const from=image.recoveryFile||path.join('E:/brazil_site_group/competitor-mirrors/2026-12-04',source.sites.find(s=>s.id===image.siteId).reference,image.sourceFile),to=path.join(root,'public',image.src);fs.mkdirSync(path.dirname(to),{recursive:true});if(!fs.existsSync(to))fs.copyFileSync(from,to);if(sha(fs.readFileSync(to))!==image.sha256)throw Error('Source image checksum differs');}
const sites=source.sites.map(s=>({id:s.id,name:s.name,domain:s.domain,language:s.language,timezone:s.timezone,enabled:true,description:s.country==='PH'?'Slot game guides and practical information for readers in the Philippines. Explore '+s.name+' in Philippine English.':s.name+' — বাংলাদেশের পাঠকদের জন্য বাংলায় গেম পরিচিতি ও ব্যবহারিক নির্দেশিকা।',notes:'Regional editorial adaptation for '+s.country+'; reference '+s.reference+'; capture 2026-12-04; '+s.sourcePages+' pages; informational website, no operator services.',referenceUrl:s.referenceUrl,demo:false,nginxConfig:'',analyticsCode:'',enabledModules:['articles','ads']}));
fs.mkdirSync(path.join(root,'src/generated'),{recursive:true});
fs.writeFileSync(path.join(root,'src/generated/region-portals.json'),JSON.stringify(profiles)+'\n');
fs.writeFileSync(path.join(folder,'seed.json'),JSON.stringify({version:1,sites,categories,articles:records,tasks:[],ads:[]},null,2)+'\n');
fs.writeFileSync(path.join(folder,'provenance.json'),JSON.stringify({createdAt:now,translationComplete:!missing.length,missingSegments:missing.length,pages:ledger,images:source.images},null,2)+'\n');
const stats={createdAt:now,preview,sites:sites.length,pages:records.length,images:source.images.length,sourceWords:source.records.reduce((n,r)=>n+r.sourceWords,0),translatedSegments:source.segments.length-missing.length,totalSegments:source.segments.length,translationComplete:!missing.length,perSite:sites.map(s=>({domain:s.domain,pages:records.filter(r=>r.siteId===s.id).length,sourcePages:source.sites.find(r=>r.id===s.id).sourcePages}))};
fs.writeFileSync(path.join(folder,'content-audit.json'),JSON.stringify(stats,null,2)+'\n');
console.log(JSON.stringify({...stats,perSite:undefined}));
