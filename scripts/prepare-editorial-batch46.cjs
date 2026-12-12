const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),capture=require('./editorial-captured-content.cjs');
const folder=root+'/batches/46',hash=b=>crypto.createHash('sha256').update(b).digest('hex');
if(read(root+'/batches/45/release-worker.json').stage!=='completed'||fs.existsSync(folder+'/patches.json'))throw Error('Previous acceptance incomplete or batch already prepared');
const approvals=read(folder+'/approvals.json'),assets=read(folder+'/image-manifest.json').assets,file='src/generated/region-portals.json',profileText=fs.readFileSync(file,'utf8'),profiles=JSON.parse(profileText),originalProfiles=structuredClone(profiles),patches=[],metadata=[];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const asset of assets){const $=load(fs.readFileSync('public'+asset.svg),{xmlMode:true}),embedded=$('image').attr('href')?.split(',')[1];if(!embedded||hash(Buffer.from(embedded,'base64'))!==asset.sourceSha256||hash(fs.readFileSync('public'+asset.sourceImage))!==asset.sourceSha256||hash(fs.readFileSync('public'+asset.jpg))!==asset.jpgSha256||$('svg').attr('xml:lang')!==asset.language)throw Error('Original bytes, editable SVG or rendered JPG changed')}
const headingAnchors={
  "region_art_amihanbet_5098c7d135b3ef": {
    "src-topo": "About the Archived Game Page",
    "src-ficha-azteca-legacy": "Understanding Each Figure",
    "src-regras-azteca-legacy": "Where to Read the Rules",
    "src-jogar-azteca-legacy": "Session Safety Tips",
    "src-onde-azteca-legacy": "Where to Find Azteca Legacy",
    "src-faq": "Quick Answers"
  },
  "region_art_dilagslots_d7bd7c74224453": {
    "src-dados": "Technical Data from the Archived Page",
    "src-veredito": "Responsible-Play Notes from the Source"
  },
  "region_art_gintoslots_d7bd7c74224453": {
    "src-dados": "Technical Specifications at a Glance",
    "src-veredito": "The Archived Verdict"
  },
  "region_art_gintoslots_ed7faea56c5e1b": {
    "src-dados": "Technical Data Table",
    "src-veredito": "Verdict Section and Practical Note"
  },
  "region_art_gintoslots_ee7b518a9097ca": {
    "src-dados": "Technical Specifications",
    "src-veredito": "The Archived Verdict"
  },
  "region_art_habagatbet_794999512d04ab": {
    "src-dados": "Technical Data from the Source Page",
    "src-veredito": "Practical Considerations Before You Play"
  }
};
for(const record of approvals.records){
 const input=read(root+'/inputs/'+record.id+'.json'),approved=read(folder+'/approved/'+record.id+'.json'),source=capture(read(folder+'/source-archives/'+record.id+'.json').file),art=assets.filter(a=>a.articleId===record.id&&a.language===input.language),old=input.original,before=load(old.body),slug=input.path.split('/').pop();
 if(source.sha256!==approved.archiveSha256||approved.sourceExtractionVersion!==2||hash(approved.draft.bodyHtml)!==record.bodySha256||hash(old.body)!==input.bodySha256||art.length!==input.images.length||source.images.length!==input.images.length||approved.artwork.length!==input.images.length)throw Error('Frozen source/text/image packet differs');
 if(JSON.stringify(before('img').map((_,e)=>before(e).attr('src')).get())!==JSON.stringify(input.images.map(i=>i.src)))throw Error('Original image positions differ');
 const figures=[];let rendered=approved.draft.bodyHtml;
 for(const im of approved.artwork){const index=im.originalInputIndex,asset=art.find(a=>a.role===im.role&&a.index===im.index);if(!asset||asset.sourceImage!==input.images[index].src||!rendered.includes('[[IMAGE:'+index+']]'))throw Error('Image mapping missing');const figure='<figure><img src="'+asset.jpg+'" alt="'+esc(asset.alt)+'" width="'+asset.width+'" height="'+asset.height+'" loading="lazy" decoding="async"><figcaption>'+esc(im.caption)+'</figcaption></figure>';rendered=rendered.replace('[[IMAGE:'+index+']]',figure);figures.push(asset)}
 const $=load(rendered);for(const e of before('[id]').toArray()){const id=before(e).attr('id'),heading=headingAnchors[record.id]?.[id],target=$('h2,h3').toArray().find(e=>$(e).text()===heading);if(!target)throw Error('Missing meaningful preserved source anchor '+input.id+' '+id);$(target).attr('id',id)}
 const body=$('body').html();if($('img').length!==input.images.length||$('script,iframe,form,h1').length||/\[\[IMAGE:/.test(body))throw Error('Unsafe or incomplete rendered body');
 const profile=Object.values(profiles).find(p=>p.id===input.siteId),entry=profile.entries.find(e=>e.id===record.id);for(const e of $('a[href]').toArray()){const href=$(e).attr('href');if(href.startsWith('/')){const u=new URL(href,'https://'+input.domain);if(!['/','/games','/guides','/directory','/contact','/search',...profile.entries.map(e=>e.path)].includes(u.pathname))throw Error('Unknown internal route '+href)}}
 const cover=art.find(a=>a.role==='cover');if(!cover)throw Error('Reviewed exact-source cover absent');metadata.push({id:record.id,domain:input.domain,path:input.path,before:entry.image,after:cover.jpg,sourceSha256:cover.sourceSha256});entry.image=cover.jpg;
 const sources=[...new Set($('a[href^="https://"]').map((_,e)=>$(e).attr('href')).get())].map(url=>({url,role:url===input.sourceUrl?'Complete archived third-party source':'Existing supplied manufacturer feature reference'}));if(!sources.some(s=>s.url===input.sourceUrl))throw Error('Readable original-source attribution missing');
 patches.push({id:record.id,siteId:input.siteId,domain:input.domain,path:input.path,kind:input.kind,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:old.title,summary:old.summary,body:old.body},changes:{title:approved.draft.title,summary:approved.draft.summary,body},afterBodySha256:hash(body),sources,originalImages:input.images.map(i=>i.src),images:{cover:cover.jpg,illustration:figures.at(-1).jpg,all:figures.map(x=>x.jpg)},review:{reviewer:'Codex',words:approved.checks.words,minimumSourceWords:record.minimumSourceWords,sourceExtractionVersion:2,archiveSha256:source.sha256,sourceImagePositionsPreserved:input.images.length,reviewMode:'description',scope:approved.reviewNotes}});
}
if(patches.length!==8||assets.length!==40||patches.reduce((n,p)=>n+p.images.all.length,0)!==10)throw Error('Incomplete eight-page/ten-image/four-language packet');
const restored=structuredClone(profiles);for(const m of metadata)Object.values(restored).flatMap(p=>p.entries).find(e=>e.id===m.id).image=m.before;if(JSON.stringify(restored)!==JSON.stringify(originalProfiles))throw Error('Unrelated profile mutation');
save(folder+'/metadata-changes.json',{at:new Date().toISOString(),changes:metadata,scope:'Exactly eight reviewed source JPG cover fields. No other profile field changed.'});fs.writeFileSync(file,JSON.stringify(profiles)+(profileText.endsWith('\n')?'\n':''));
save(folder+'/patches.json',{batchId:'regional-editorial-20261213-46',createdAt:new Date().toISOString(),siteIds:Object.values(profiles).map(p=>p.id),patches});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),snapshot=read(root+'/live-before.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
save('reports/regional-editorial-2026-12-09/batch46-cover-metadata.json',read(folder+'/metadata-changes.json'));save('reports/regional-editorial-2026-12-09/batch46-plan-review.json',{articles:8,patchPlanSha256:hash(fs.readFileSync(folder+'/patches.json')),sourceExtractionVersion:2,records:patches.map(p=>({id:p.id,afterBodySha256:p.afterBodySha256,review:p.review})),sourceImagePositions:10,distinctSourceImages:new Set(assets.map(a=>a.sourceSha256)).size,svgJpgPairs:40});
console.log(JSON.stringify({articles:8,sourceImagePositions:10,distinctSourceImages:10,svgJpgPairs:40,coverFields:8,published:0}));
