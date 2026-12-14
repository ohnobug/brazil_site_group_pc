const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const folder=path.resolve(__dirname,'../reports/regional-140-2026-12-14');
const capture='E:/brazil_site_group/competitor-mirrors/2026-12-04';
const output='E:/brazil_site_group/.codex-tmp/regional140-source-content-20261214.json';
const mapping=JSON.parse(fs.readFileSync(path.join(folder,'mapping.json'),'utf8')).sites;
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const translations=new Map(),records=[],sourceImages=new Map();
const recoveriesFile='E:/brazil_site_group/.codex-tmp/indonesia-media-recoveries-20261207.json';
const recoveries=fs.existsSync(recoveriesFile)?JSON.parse(fs.readFileSync(recoveriesFile,'utf8')):{};
const voidTags=new Set(['img','br','hr']);
const allowed=new Set(['div','section','article','p','h2','h3','h4','h5','h6','ul','ol','li','dl','dt','dd','table','thead','tbody','tfoot','tr','th','td','caption','strong','b','em','i','a','img','figure','figcaption','blockquote','details','summary','span','br','hr','small','sup','sub','time']);
function kind(p,$){if(p==='/')return 'home';if(/termos|privacidade|responsavel|legal|licenc/.test(p))return 'policy';if(/^\/(?:jogos|games)\/[^/]+\/?$/.test(p)||$('main.jg-shell,.game-detail').length||/fortune|bonanza|mahjong|olympus|bandit|neko|ganesha|aviator|plinko|mines|sugar-rush|starlight|dog-house|le-zeus|anubis|book-of|joker|caishen|baccarat|big-bass|diner-delights|pinata|super-ace/.test(p))return 'game';if(/cadastro|login|conta|registro|entrar/.test(p))return 'account';if(/download|app|baixar/.test(p))return 'mobile';if(/bonus|promo|vip|presente|cashback|recompensa|agente/.test(p))return 'bonus';if(/pix|deposito|saque|pagamento/.test(p))return 'payment';if(/jogos|slots|cassino|esportes|torneio|crash|pescaria/.test(p))return 'collection';return 'guide';}
for(const site of mapping.filter(s=>!s.original)){
 const root=path.join(capture,site.reference),manifest=JSON.parse(fs.readFileSync(path.join(root,'_mirror/manifest.json'),'utf8'));
 const pages=[...new Map(manifest.pages.filter(p=>p.status===200&&p.file?.endsWith('.html')&&site.selectedFiles.includes(p.file)).map(p=>[p.file,p])).values()];
 const images=manifest.assets.filter(a=>a.status===200&&/image\//.test(a.type||'')&&fs.existsSync(path.join(root,a.file)));
 const brand=site.reference.split('.')[0];
 const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const mask=text=>text.replace(new RegExp(escapeRE(site.reference),'gi'),'[[REF_DOMAIN]]').replace(new RegExp('\\b'+escapeRE(brand)+'\\b','gi'),'[[REF_NAME]]');
 const segment=text=>{const normalized=text.replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();if(!/[\p{L}]/u.test(normalized))return {literal:normalized};const source=mask(normalized),key=sha(site.language+'|'+source).slice(0,24);if(translations.has(key)&&translations.get(key).source!==source)throw Error('Segment hash collision');translations.set(key,{source,language:site.language,country:site.country});return {key,source};};
 const token=text=>{const r=segment(text);return r.key?'@@T_'+r.key+'@@':esc(r.literal);};
 function image(src,file){
  if(!src||src.startsWith('data:'))return null;
  let asset;if(/^https?:/.test(src))asset=images.find(a=>a.url===src);
  else{const local=path.posix.normalize(path.posix.join(path.posix.dirname(file),src.split(/[?#]/)[0]));asset=images.find(a=>a.file===local);}
  if(!asset)return null;
  const recovery=recoveries[asset.url];
  const original=fs.readFileSync(recovery?.localFile||path.join(root,asset.file)),hash=sha(original),ext=path.extname(asset.file).toLowerCase()||(/png/.test(asset.type)?'.png':/webp/.test(asset.type)?'.webp':/svg/.test(asset.type)?'.svg':'.jpg');
  if(!original.length)throw Error('Empty source image requires recovery: '+asset.url);
  const publicPath='/regional140/source/'+site.key+'/'+hash.slice(0,20)+ext;
  const entry={siteId:site.id,domain:site.domain,src:publicPath,sourceUrl:asset.url,sourceFile:asset.file,sha256:hash,bytes:original.length,...(recovery?{recoveryFile:recovery.localFile,recoveredAt:recovery.recoveredAt,recoveryUrl:recovery.recoveryUrl}:{})};sourceImages.set(site.id+publicPath,entry);return entry;
 }
 for(const page of pages){
  const html=fs.readFileSync(path.join(root,page.file),'utf8'),$=load(html),sourcePath=page.file==='index.html'?'/':new URL(page.finalUrl||page.url).pathname;
  const title=$('h1').first().text().replace(/\s+/g,' ').trim()||page.title||$('title').text();
  const meta=$('meta[name="description"]').attr('content')||'';
  let scope=$('main').first();if(!scope.length)scope=$('article').first();if(!scope.length)scope=$('body');
  scope.find('script,style,noscript,nav,svg,canvas,iframe,video,audio,source,link,meta,template,[aria-hidden="true"],.sk-contact,#contato,[class*="contact-card"],[class*="company-info"]').remove();
  const originalText=scope.text().replace(/\s+/g,' ').trim();
  const h1=scope.find('h1').first();h1.remove();
  const used=new Set();let cover=null;
  const render=node=>{
   if(node.type==='text'){if(!node.data.trim())return node.data?' ':'';const leading=/^\s/.test(node.data)?' ':'',trailing=/\s$/.test(node.data)?' ':'';const r=segment(node.data);if(r.key){used.add(r.key);return leading+'@@T_'+r.key+'@@'+trailing;}return leading+esc(r.literal)+trailing;}
   if(node.type!=='tag')return '';
   let tag=node.name.toLowerCase();if(['script','style','iframe','svg','canvas','noscript'].includes(tag))return '';
   const attr=node.attribs||{};
   if(tag==='input'||tag==='textarea'){const label=attr.placeholder||attr['aria-label']||'';return label?'<p>'+token(label)+'</p>':'';}
   if(['form','header','footer','main'].includes(tag))tag='section';
   if(tag==='button'||tag==='label')tag='span';
   if(!allowed.has(tag))return (node.children||[]).map(render).join('');
   let attributes='';
   if(tag==='img'){
    const entry=image(attr.src||attr['data-src'],page.file);if(!entry)return '';
    const basename=path.basename(entry.sourceFile).replace(/\.[^.]+$/,'');if(!cover&&!/logo|icon|favicon/.test(basename)&&basename!==brand)cover=entry;
    attributes=' src="'+entry.src+'" loading="lazy" alt="'+token(attr.alt||title)+'"';
   }
   if(tag==='a'){
    try{const url=new URL(attr.href||'',page.finalUrl||page.url);if((url.hostname===site.reference||url.hostname.endsWith('.'+site.reference))&&['http:','https:'].includes(url.protocol))attributes=' href="@@LINK_'+Buffer.from(url.pathname==='/'||url.pathname==='/index.html'?'/':url.pathname).toString('base64url')+'@@'+esc(url.hash?'#src-'+url.hash.slice(1):'')+'"';else tag='span';}catch{tag='span';}
   }
   if(['td','th'].includes(tag))for(const k of ['colspan','rowspan'])if(/^\d{1,2}$/.test(attr[k]||''))attributes+=' '+k+'="'+attr[k]+'"';
   if(attr.id&&/^[a-zA-Z][\w-]{0,70}$/.test(attr.id))attributes+=' id="src-'+esc(attr.id)+'"';
   const children=(node.children||[]).map(render).join('');
   if(!voidTags.has(tag)&&!children.trim())return '';
   return '<'+tag+attributes+'>'+(!voidTags.has(tag)?children+'</'+tag+'>':'');
  };
  const body=(scope[0].children||[]).map(render).join('').replace(/>\s+</g,'><');
  const head=segment(title),description=segment(meta||originalText.slice(0,300));if(head.key)used.add(head.key);if(description.key)used.add(description.key);
  for(const match of body.matchAll(/@@T_([a-f0-9]{24})@@/g))used.add(match[1]);
  if(!cover){const fallback=images.find(a=>/hero|banner|screen/.test(a.file))||images.find(a=>!new RegExp(escapeRE(brand)+'\\.(?:png|webp|jpg)$').test(a.file)&&!/logo|icon|favicon/.test(a.file));if(fallback)cover=image(fallback.url,page.file);}
  records.push({siteId:site.id,siteKey:site.key,domain:site.domain,reference:site.reference,sourceBrand:brand,sourcePath,sourceUrl:page.url,sourceFile:page.file,sourceSha256:sha(html),title:head,description,kind:kind(sourcePath,$),provider:originalText.slice(0,500).match(/PG Soft|Pragmatic Play|Hacksaw Gaming|Hacksaw|Spribe|TaDa Gaming|BGaming|Play.n GO/)?.[0]||'',bodyTemplate:body,cover:cover?.src||'',sourceWords:originalText.split(/\s+/).filter(Boolean).length,sourceTextChars:originalText.length,sourceParagraphs:scope.find('p,li,td,dt,dd,h2,h3,h4,figcaption,summary').length,translationKeys:[...used]});
 }
 console.log(JSON.stringify({site:site.domain,pages:pages.length,segments:translations.size}));
}
const payload={createdAt:new Date().toISOString(),sites:mapping,records,segments:[...translations].map(([key,value])=>({key,...value})),images:[...sourceImages.values()]};
fs.writeFileSync(output,JSON.stringify(payload));
const stats={createdAt:payload.createdAt,sites:mapping.length,pages:records.length,sourceWords:records.reduce((n,r)=>n+r.sourceWords,0),uniqueTranslationSegments:translations.size,uniqueTranslationCharacters:[...translations.values()].reduce((n,s)=>n+s.source.length,0),sourceImages:sourceImages.size,sourceImageBytes:[...sourceImages.values()].reduce((n,i)=>n+i.bytes,0),perSite:mapping.map(s=>({domain:s.domain,reference:s.reference,pages:records.filter(r=>r.siteId===s.id).length,sourceWords:records.filter(r=>r.siteId===s.id).reduce((n,r)=>n+r.sourceWords,0),kinds:records.filter(r=>r.siteId===s.id).reduce((m,r)=>(m[r.kind]=(m[r.kind]||0)+1,m),{})}))};
fs.writeFileSync(path.join(folder,'source-inventory.json'),JSON.stringify(stats,null,2)+'\n');
console.log(JSON.stringify({...stats,perSite:undefined,contentFile:output}));
