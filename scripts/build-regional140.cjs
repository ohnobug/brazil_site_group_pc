const fs=require('fs'),path=require('path'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const root=path.resolve(__dirname,'..'),folder=root+'/reports/regional-140-2026-12-14',tmp='E:/brazil_site_group/.codex-tmp',source=JSON.parse(fs.readFileSync(tmp+'/regional140-source-content-20261214.json')),mapping=JSON.parse(fs.readFileSync(folder+'/mapping.json')).sites,packet=JSON.parse(fs.readFileSync(tmp+'/regional140-localization-packet-20261214.json')),authored=JSON.parse(fs.readFileSync(tmp+'/regional140-authored-keys-20261214.json')),cache=JSON.parse(fs.readFileSync(tmp+'/regional140-translation-cache-20261214.json')),preview=process.argv.includes('--preview');
const missing=packet.segments.filter(s=>!cache[s.key]);if(missing.length&&!preview)throw Error('Localization incomplete: '+missing.length);
const originals=new Map(packet.segments.map(s=>[s.key,s.source])),sha=s=>crypto.createHash('sha256').update(s).digest('hex'),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=require('./indonesia-batch3-game-names.json'),images=new Map(source.images.map(i=>[i.src,i])),profiles={},categories=[],articles=[],ledger=[],usedImages=new Set(),borrowed=[];
const places={ID:['Indonesia','Indonesia','Bahasa Indonesia'],BR:['Brazil','Brasil','Português brasileiro'],PH:['Philippines','Pilipinas','Filipino'],BD:['Bangladesh','বাংলাদেশ','বাংলা']};
const lights=[['#305948','#fafbf7','#23312a'],['#254e7c','#fcfcfa','#1b2835'],['#704d38','#fdfbf7','#322a24'],['#4c476d','#fcfbfe','#292637'],['#37596b','#fafcfc','#243039'],['#6b2435','#fcf5ed','#39232b']];
const darks=[['#c1dfcf','#101b19','#f1f5ef'],['#bbd8e0','#111d23','#eef4f5'],['#dfd1ac','#211f18','#f5f2e8'],['#c4d1ef','#171f30','#f1f3f9'],['#c8d9cc','#17241d','#f0f4ed'],['#e2c9b8','#261d18','#faf1e9']];
const raster=src=>/\.(?:png|jpe?g|webp|gif|avif)$/i.test(src||''),now=new Date().toISOString();
for(const site of mapping){
 const keys=authored[site.language],text=key=>{const value=cache[key]||originals.get(key);if(!value)throw Error('Unknown localization key '+key);return value;},ui=Object.fromEntries(Object.entries(keys.ui).map(([k,v])=>[k,text(v)])),translate=key=>text(key).replaceAll('[[REF_NAME]]',ui.reference).replaceAll('[[REF_DOMAIN]]',site.reference||site.domain);
 const rows=source.records.filter(r=>r.siteId===site.id&&!['home','policy','bonus','payment'].includes(r.kind)),entries=[];
 for(const row of rows){const raw=row.sourcePath.replace(/\/(?:index\.html)?$/,'').split('/').pop().replace(/\.html$/,''),gameName=row.kind==='game'?(names[raw]||Object.entries(names).find(([slug])=>raw.includes(slug))?.[1]||''):'';let title=row.title.key?translate(row.title.key):row.title.literal||ui.guide;
  if(gameName&&Object.hasOwn(names,raw))title=gameName+' · '+ui.game;
  const id='r140_art_'+site.key+'_'+sha(row.sourcePath).slice(0,14),owned='/read/'+sha(row.sourcePath).slice(0,16);
  entries.push({...row,id,path:owned,slug:owned.split('/').pop(),title:title.slice(0,195),gameName,group:row.kind,kind:row.kind,image:raster(row.cover)?row.cover:''});
 }
 const borrowedCandidates=source.images.filter(i=>raster(i.src)&&i.bytes>=15000&&i.bytes<1500000&&!/logo|icon|favicon|avatar/i.test(i.sourceFile));
 if(site.original&&borrowedCandidates.length){const i=borrowedCandidates[parseInt(sha(site.domain).slice(0,6),16)%borrowedCandidates.length],src='/regional140/source/'+site.key+'/'+path.basename(i.src),originalSite=mapping.find(s=>s.id===i.siteId);borrowed.push({...i,siteId:site.id,domain:site.domain,src,sourceReference:originalSite.reference,borrowedFromSite:i.siteId});images.set(src,borrowed.at(-1));}
 const offset=parseInt(sha(site.domain).slice(0,4),16)%keys.guides.length,number=site.original?keys.guides.length:Math.max(3,8-entries.length);
 for(let n=0;n<number;n++){const guide=keys.guides[(offset+n)%keys.guides.length],id='r140_guide_'+site.key+'_'+guide.slug;entries.push({id,path:'/guides/'+guide.slug,slug:'guide-'+guide.slug,kind:guide.group,group:guide.group,title:text(guide.title),gameName:'',image:site.original&&guide.slug==='versions'?(borrowed.find(i=>i.siteId===site.id)?.src||''):'',authored:guide,sourcePath:'',sourceUrl:'',sourceWords:0});}
 const bySource=new Map(entries.filter(e=>e.sourcePath).map(e=>[e.sourcePath,e.path]));
 for(const entry of entries){let body='';if(entry.authored){body=entry.authored.paragraphs.map(key=>'<p>'+esc(text(key))+'</p>').join('');}
  else{const $=load(entry.bodyTemplate.replace(/@@T_([a-f0-9]{24})@@/g,(_m,key)=>esc(translate(key))).replace(/@@LINK_([a-zA-Z0-9_-]+)@@/g,(_m,key)=>{const v=Buffer.from(key,'base64url').toString();return bySource.get(v)||(v==='/'?'/':'@@UNMAPPED@@');}),null,false);
   $('a[href*="@@UNMAPPED@@"]').each((i,n)=>$(n).replaceWith($(n).contents()));
   $('img').each((i,n)=>{const src=$(n).attr('src'),image=images.get(src),file=image?path.basename(image.sourceFile).toLowerCase():'';if(!image||!raster(src)||/logo|favicon|icon/.test(file)||file.replace(/\.[^.]+$/,'')===entry.sourceBrand.toLowerCase())$(n).remove();else{$(n).attr('alt',entry.gameName||entry.title);usedImages.add(src);}});
   $('div,section').each((i,n)=>{const e=$(n);if(e.children('a').length>=3&&e.children('a').find('img').length>=2)e.addClass('i-source-grid');});
   $('a[href*="#"]').each((i,n)=>{$(n).attr('href',($(n).attr('href')||'').split('#')[0]||entry.path);});
   $('p,li,td,dd').each((i,n)=>{if(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b|\+55\s*\(?\d{2}|[\w.+-]+@[\w.-]+\.com\.br/i.test($(n).text()))$(n).remove();});
   body=$.html();
  }
  if(/@@T_|@@LINK_|\[\[REF_/.test(body)&&!preview)throw Error('Unresolved body tokens '+entry.id);
  if(entry.image){const img=images.get(entry.image);if(!img||/logo|favicon|icon/i.test(img.sourceFile))entry.image='';else usedImages.add(entry.image);}
  const excerpt=load(body,null,false);
  const first=excerpt('p').toArray().map(el=>excerpt(el).text().trim()).find(t=>t.length>=50);
  excerpt('br,div,span,section,p,b,em,i,a,h2,h3,li,td,strong').after(' ');
  const plain=(first||excerpt.text()).replace(/\s+/g,' ').trim(),summary=plain.length>220?plain.slice(0,220).replace(/\s+\S*$/,'')+'…':plain;
  articles.push({id:entry.id,siteId:site.id,title:entry.title.slice(0,200),slug:entry.slug,summary,body,categoryId:'r140_cat_'+site.key+'_'+entry.group,language:site.language,status:'ready',sourceUrl:entry.sourceUrl||'',updatedAt:now});
  ledger.push({siteId:site.id,articleId:entry.id,domain:site.domain,path:entry.path,sourceUrl:entry.sourceUrl||'',sourceFile:entry.sourceFile||'',sourceSha256:entry.sourceSha256||'',bodySha256:sha(body),adaptation:entry.authored?'original-editorial-guide':'curated-regional-adaptation'});
 }
 const marker='r140_home_'+site.key;entries.unshift({id:marker,path:'/',slug:'home',kind:'home',group:'guide',sourcePath:'/',image:'',title:site.name});
 articles.push({id:marker,siteId:site.id,title:site.name,slug:'home',summary:ui.summary,body:'<p>'+esc(ui.aboutBody)+'</p><p>'+esc(ui.scope)+'</p><ul>'+entries.filter(e=>e.id!==marker).slice(0,6).map(e=>'<li><a href="'+e.path+'">'+esc(e.title)+'</a></li>').join('')+'</ul>',categoryId:'r140_cat_'+site.key+'_guide',language:site.language,status:'ready',sourceUrl:'',updatedAt:now});
 for(const group of new Set(entries.map(e=>e.group)))categories.push({id:'r140_cat_'+site.key+'_'+group,siteId:site.id,name:ui[group]||ui.guide,slug:group,description:ui[group]||ui.guide});
 const dark=[0,3].includes(site.layout),theme=(dark?darks:lights)[site.palette%6],p={...site,marker,countryName:places[site.country][0],countryLocal:places[site.country][1],languageName:places[site.country][2],theme:{ink:theme[0],paper:theme[1],text:theme[2],onInk:dark?theme[1]:'#ffffff'},ui,entries:entries.map(e=>({id:e.id,path:e.path,sourcePath:e.sourcePath||'',kind:e.kind,group:e.group,image:e.image||'',gameName:e.gameName||''}))};profiles[site.id]=p;
 fs.mkdirSync(root+'/regional140/profiles',{recursive:true});fs.writeFileSync(root+'/regional140/profiles/'+site.domain+'.json',JSON.stringify(p));
}
const media=[...usedImages].map(src=>{const i=images.get(src),site=mapping.find(s=>s.id===i.siteId),reference=i.sourceReference||site.reference,from=i.recoveryFile||path.join('E:/brazil_site_group/competitor-mirrors/2026-12-04',reference,i.sourceFile),to=path.join(root,'public',src);fs.mkdirSync(path.dirname(to),{recursive:true});if(!fs.existsSync(to))fs.copyFileSync(from,to);if(sha(fs.readFileSync(to))!==i.sha256)throw Error('Media checksum mismatch');return {...i,sourceReference:reference};});
const sites=mapping.map(s=>({id:s.id,name:s.name,domain:s.domain,language:s.language,timezone:s.timezone,enabled:true,description:profiles[s.id].ui.summary,notes:'Regional140 staging; '+s.country+'; frontend '+s.host+'; '+(s.original?'original editorial site':'curated reference '+s.reference+' ('+s.sourceStatus+' archive)')+'; DNS registration pending.',referenceUrl:s.referenceUrl,demo:false,nginxConfig:'',analyticsCode:'',enabledModules:['articles','ads']}));
const audit={createdAt:now,preview,sites:sites.length,articles:articles.length,images:media.length,imageBytes:media.reduce((n,i)=>n+i.bytes,0),translationComplete:missing.length===0,missingSegments:missing.length,perSite:sites.map(s=>({domain:s.domain,language:s.language,articles:articles.filter(a=>a.siteId===s.id).length}))};
fs.writeFileSync(folder+'/seed.json',JSON.stringify({version:1,sites,categories,articles,tasks:[],ads:[]},null,2));fs.writeFileSync(folder+'/profiles.json',JSON.stringify(profiles));fs.writeFileSync(folder+'/media-manifest.json',JSON.stringify({createdAt:now,images:media},null,2));fs.writeFileSync(folder+'/provenance.json',JSON.stringify({createdAt:now,articles:ledger},null,2));fs.writeFileSync(folder+'/content-audit.json',JSON.stringify(audit,null,2));console.log(JSON.stringify({...audit,perSite:undefined}));
