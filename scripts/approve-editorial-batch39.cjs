const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),capture=require('./editorial-captured-content.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/39',profiles=Object.values(require('../src/generated/region-portals.json')),patches=[],anchorRecords=[],digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const anchors={
  "region_art_hiwagabet_98d957036cca36": {
    "src-topo": "Where to Direct Your Concerns",
    "src-canais": "Where to Direct Your Concerns",
    "src-dados-pessoais": "Data Privacy and Your Information",
    "src-relatar": "Preparing Useful Information for Your Contact"
  },
  "region_art_hiwagabet_ddc81b1225922f": {
    "src-topo": "What This Guide Covers",
    "src-o-que-e": "What This Guide Covers",
    "src-como-e-feito": "How the Content Is Prepared",
    "src-publico": "Who This Site Is For"
  },
  "region_art_liwaywaybet_846b3460b625ad": {
    "src-topo": "Account Access in the Archived Guide",
    "src-metodos-139": "App or Browser: Which to Use",
    "src-passos-139": "Login Step by Step",
    "src-dupla-139": "Two-Step Verification",
    "src-recuperar-139": "Forgot Your Password",
    "src-alerta-139": "If Your Account Is Compromised",
    "src-aparelhos-139": "Device Care Tips",
    "src-faq": "Common Questions"
  },
  "region_art_liwaywaybet_dc1574656051ba": {
    "src-topo": "Preparing an Operator Feedback Report",
    "src-tipos-139": "What Is Worth Sending",
    "src-nao-139": "Data That Stays With You",
    "src-envio-139": "Putting Together Your Report",
    "src-depois-139": "After Submission",
    "src-faq": "Common Questions"
  },
  "region_art_mindanaoslots_ddc81b1225922f": {
    "src-topo": "What This Site Does",
    "src-o-que-e": "What This Site Does",
    "src-como-e-feito": "Where the Information Comes From",
    "src-publico": "Who Can Read This Guide"
  },
  "region_art_mindanaoslots_ec0c20057cc1eb": {
    "src-topo": "Why Slot Mechanics Are Frequently Misunderstood",
    "src-atalhos": "Why Slot Mechanics Are Frequently Misunderstood",
    "src-jogo": "Bonus Rounds and the Buy Feature",
    "src-numeros": "RTP Versions: Same Game, Different Numbers",
    "src-cuidados": "Practical Precautions",
    "src-sem-resposta": "Where to Find More Information"
  },
  "region_art_mutyaslots_ddc81b1225922f": {
    "src-topo": "What This Guide Covers",
    "src-o-que-e": "What This Guide Covers",
    "src-como-e-feito": "Sources, Criteria, and How Information Is Maintained",
    "src-publico": "Content for Readers Aged 18 and Over"
  },
  "region_art_silakbobet_98d957036cca36": {
    "src-topo": "What the Archived Contact Guide Covers",
    "src-canais": "Finding the Right Support Channel",
    "src-dados-pessoais": "Your Data Protection Rights",
    "src-relatar": "What Information to Prepare Before Contacting Support"
  },
  "region_art_visayasslots_ec0c20057cc1eb": {
    "src-topo": "How to Use This FAQ",
    "src-nota": "How to Use This FAQ",
    "src-como-21g": "How to Use This FAQ",
    "src-atalhos": "How to Use This FAQ",
    "src-comecar": "Get Started",
    "src-pix": "Payment Methods",
    "src-jogos": "Games",
    "src-cuidado": "Caution",
    "src-sem-resposta": "Don't See Your Question Here?"
  }
};
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),frozen=read(folder+'/source-archives/'+id+'.json'),source=capture(frozen.file),reviewed=read(folder+'/supervisor-reviewed-texts/'+id+'.json'),draft=structuredClone(reviewed.draft);
 if(reviewed.reviewer!=='Codex'||reviewed.reviewStatus!=='text-reviewed-final-packet-pending'||source.sha256!==frozen.sha256||source.images.length||input.images.length||/<(?:img|image|picture|source|svg)\b|background(?:-image)?\s*:[^;>]*url\(/i.test(source.html))throw Error('Review, source hash or complete media inventory differs');
 input.minWords=Math.max(input.minWords,source.words);draft.claims=[];const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description'),checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const $=load(draft.bodyHtml),before=load(input.original.body),key=input.domain.split('.')[0],anchorKey=id,assigned=[];
 for(const e of before('[id]').toArray()){
  const sourceId=before(e).attr('id'),heading=anchors[anchorKey]?.[sourceId],targets=$('h2,h3').toArray().filter(e=>$(e).text()===heading);if(!heading||targets.length!==1)throw Error('Missing unambiguous preserved source section '+id+' '+sourceId);
  const target=$(targets[0]);if(target.attr('id'))$('<span></span>').attr('id',sourceId).insertBefore(target);else target.attr('id',sourceId);assigned.push({id:sourceId,section:heading});
 }
 const profile=profiles.find(p=>p.id===input.siteId);for(const a of $('a[href]').toArray()){const href=$(a).attr('href');if(href.startsWith('/')){const u=new URL(href,'https://'+input.domain);if(!['/','/contact','/games','/guides','/directory','/search',...profile.entries.map(e=>e.path)].includes(u.pathname))throw Error('Unknown internal guide route');if(u.pathname===input.path&&u.hash&&!$('[id]').toArray().some(e=>$(e).attr('id')===decodeURIComponent(u.hash.slice(1))))throw Error('Broken source section link')}}
 const body=$('body').html();if($('img,svg,script,iframe,form,h1').length)throw Error('Unexpected element');
 const sources=[...new Set($('a[href^="https://"]').map((_,e)=>$(e).attr('href')).get())].map(url=>({url,role:'Complete archived source context'}));if(!sources.some(s=>s.url===input.sourceUrl))throw Error('Readable original-source link absent');
 patches.push({id,siteId:input.siteId,domain:input.domain,path:input.path,kind:input.kind,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:input.original.title,summary:input.original.summary,body:input.original.body},changes:{title:draft.title,summary:draft.summary,body},afterBodySha256:digest(body),sources,images:{all:[]},review:{reviewer:'Codex',checkedAt:new Date().toISOString(),words:checks.words,minimumSourceWords:input.minWords,reviewMode:'description',sourceExtractionVersion:2,archiveSha256:source.sha256,noImagesInFullCapturedMain:true,preservedSourceAnchors:assigned.length,scope:'Twelve complete sources and English drafts read. Corrected source/publisher privacy and service ownership, stored private form content, credential-sharing ambiguity, Brazilian age/legal/support attribution, false automatic updates and universal studio verification, bookmark authenticity, RTP/volatility and interruption recovery guarantees. Source-specific sections and useful explanation retained. Original section anchors mapped; every full source main independently scanned for media.'}});
 anchorRecords.push({id,domain:input.domain,path:input.path,anchors:assigned});save(folder+'/approved/'+id+'.json',{draft,checks,reviewer:'Codex',reviewStatus:'approved-for-native-preflight',archiveSha256:source.sha256,sourceExtractionVersion:2,preservedSourceAnchors:assigned});
}
const expectedAnchors=patches.reduce((n,p)=>n+load(read(root+'/inputs/'+p.id+'.json').original.body)('[id]').length,0),preservedAnchors=anchorRecords.reduce((n,r)=>n+r.anchors.length,0);
if(patches.length!==12||preservedAnchors!==expectedAnchors||!preservedAnchors)throw Error('Incomplete twelve-page/source-anchor packet');
save(folder+'/patches.json',{batchId:'regional-editorial-20261213-39',createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});save(folder+'/image-manifest.json',{assets:[],reason:'All12 complete source main bodies contain no image, picture, SVG or inline background image. Original shared/media files untouched.'});save(folder+'/source-anchor-review.json',{reviewedAt:new Date().toISOString(),records:anchorRecords});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),snapshot=read(root+'/live-before.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
save('reports/regional-editorial-2026-12-09/batch39-approved.json',read(folder+'/patches.json'));save('reports/regional-editorial-2026-12-09/batch39-source-anchor-review.json',read(folder+'/source-anchor-review.json'));
console.log(JSON.stringify({approved:12,words:patches.reduce((n,p)=>n+p.review.words,0),minimumSourceWords:patches.reduce((n,p)=>n+p.review.minimumSourceWords,0),sourceAnchors:preservedAnchors,imagesChanged:0,published:0}));
