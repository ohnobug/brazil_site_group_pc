const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),capture=require('./editorial-captured-content.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/45',profiles=Object.values(require('../src/generated/region-portals.json')),patches=[],anchorRecords=[],digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const anchors={
  "region_art_akashslots_23f4b789500390": {
    "src-topo": "যোগাযোগের মাধ্যম",
    "src-canais-127": "যোগাযোগের মাধ্যম",
    "src-falso-127": "ভুয়া সাপোর্টের ফাঁদ চিনুন",
    "src-casos-127": "প্রতিটি চ্যানেলের ব্যবহার",
    "src-horario-127": "সহায়তার সময়সীমা",
    "src-faq": "সাধারণ জিজ্ঞাসা"
  },
  "region_art_akashslots_348afb898dadb4": {
    "src-topo": "মোবাইল ব্রাউজারে সরাসরি প্রবেশ",
    "src-no-navegador": "মোবাইল ব্রাউজারে সরাসরি প্রবেশ",
    "src-atalho": "হোম স্ক্রিনে শর্টকাট তৈরির ধাপ",
    "src-seguranca": "মোবাইল সুরক্ষা ও ভুয়া পেজ শনাক্তকরণ",
    "src-uso-consciente": "সচেতন ও নিরাপদ ব্যবহারের অভ্যাস"
  },
  "region_art_akashslots_5ea496afdccf97": {
    "src-topo": "নিবন্ধন প্রক্রিয়া: ধাপে ধাপে অ্যাকাউন্ট খোলা",
    "src-dados-127": "অ্যাকাউন্ট খোলার সময় যে তথ্য লাগে",
    "src-titular-127": "PIX কী এবং পেমেন্ট মাধ্যমের নাম মিলিয়ে রাখা",
    "src-depois-127": "অ্যাকাউন্ট খোলার পর করণীয়",
    "src-erros-127": "নিবন্ধনে সাধারণ ভুল এবং সমাধান",
    "src-seguranca-127": "নিবন্ধনের সময় প্রতারণা থেকে বাঁচার উপায়",
    "src-idade-127": "কারা অ্যাকাউন্ট খুলতে পারবেন",
    "src-faq": "সাধারণ জিজ্ঞাসা"
  },
  "region_art_akashslots_98d957036cca36": {
    "src-topo": "এই পেজে কী পাচ্ছেন",
    "src-canais": "সহায়তা চাওয়ার আগে যা মনে রাখবেন",
    "src-dados-pessoais": "ব্যক্তিগত তথ্য সুরক্ষা অধিকার",
    "src-relatar": "সাপোর্টকে কী তথ্য জানাবেন"
  },
  "region_art_akashslots_9b296c7ddf9ce3": {
    "src-topo": "উৎসপৃষ্ঠার প্রেক্ষাপট ও উদ্দেশ্য",
    "src-deposito-127": "ধাপে ধাপে আমানত প্রক্রিয়া",
    "src-prazos-127": "সর্বনিম্ন, সর্বোচ্চ ও খরচ সংক্রান্ত তথ্য",
    "src-saque-127": "কীভাবে টাকা উত্তোলন করবেন",
    "src-golpes-127": "লেনদেনে সাধারণ জালিয়াতি ও প্রতিরোধ",
    "src-faq": "সাধারণ জিজ্ঞাসা"
  },
  "region_art_akashslots_dc1574656051ba": {
    "src-topo": "মতামত মূল্যায়নের ভিত্তি",
    "src-tipos-127": "কী পাঠানো উপযুক্ত",
    "src-nao-127": "কী পাঠাবেন না",
    "src-envio-127": "বার্তা কীভাবে লিখবেন",
    "src-depois-127": "মতামতের সম্ভাব্য প্রতিক্রিয়া",
    "src-faq": "সাধারণ জিজ্ঞাসা"
  },
  "region_art_akashslots_ddc81b1225922f": {
    "src-topo": "এই গাইড কী এবং কেন আছে",
    "src-o-que-e": "এই গাইড কী এবং কেন আছে",
    "src-como-e-feito": "পেজগুলো যেভাবে তৈরি হয়",
    "src-publico": "পাঠকদের জন্য বয়সসীমা ও দায়িত্বশীলতা"
  },
  "region_art_akashslots_ec0c20057cc1eb": {
    "src-topo": "এই পেজটি কীভাবে ব্যবহার করবেন",
    "src-como-127": "এই পেজটি কীভাবে ব্যবহার করবেন",
    "src-atalhos": "বিষয়ভিত্তিক শর্টকাট",
    "src-conta": "আপনার অ্যাকাউন্ট সম্পর্কিত প্রশ্ন",
    "src-pagamentos": "PIX পেমেন্ট ও ক্যাশিয়ার",
    "src-app": "অ্যাকাউন্টে প্রবেশ ও অ্যাপ সংক্রান্ত",
    "src-promos": "অফার ও প্রমোশন",
    "src-sem-resposta": "সহায়তা ও সম্পর্কিত তথ্য"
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
 patches.push({id,siteId:input.siteId,domain:input.domain,path:input.path,kind:input.kind,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:input.original.title,summary:input.original.summary,body:input.original.body},changes:{title:draft.title,summary:draft.summary,body},afterBodySha256:digest(body),sources,images:{all:[]},review:{reviewer:'Codex',checkedAt:new Date().toISOString(),words:checks.words,minimumSourceWords:input.minWords,reviewMode:'description',sourceExtractionVersion:2,archiveSha256:source.sha256,noImagesInFullCapturedMain:true,preservedSourceAnchors:assigned.length,scope:"Ten full Portuguese 552x source captures and complete Bengali bodies/titles/summaries read. Corrected CPF and identity-form versus KYC, PIX versus substitute payments, code-confirmation versus unverified 2FA, source age/eligibility and studio-card claims, browser storage/feature parity, source screenshot channel versus text-only editorial form, message storage, disclosure versus sale and cookie/retention scope. Removed unverified hotline details and invented local law/authority substitutions, fee/refund guarantees and unsupported pause duration. Kept source tables, FAQ, mobile steps, risk context and useful topic detail."}});
 anchorRecords.push({id,domain:input.domain,path:input.path,anchors:assigned});save(folder+'/approved/'+id+'.json',{draft,checks,reviewer:'Codex',reviewStatus:'approved-for-native-preflight',archiveSha256:source.sha256,sourceExtractionVersion:2,preservedSourceAnchors:assigned});
}
const expectedAnchors=patches.reduce((n,p)=>n+load(read(root+'/inputs/'+p.id+'.json').original.body)('[id]').length,0),preservedAnchors=anchorRecords.reduce((n,r)=>n+r.anchors.length,0);
if(patches.length!==10||preservedAnchors!==expectedAnchors||!preservedAnchors)throw Error('Incomplete ten-page/source-anchor packet');
save(folder+'/patches.json',{batchId:'regional-editorial-20261213-45',createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});save(folder+'/image-manifest.json',{assets:[],reason:'All ten complete source main bodies contain no image, picture, SVG or inline background image. Original shared/media files untouched.'});save(folder+'/source-anchor-review.json',{reviewedAt:new Date().toISOString(),records:anchorRecords});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),snapshot=read(root+'/live-before.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
save('reports/regional-editorial-2026-12-09/batch45-approved.json',read(folder+'/patches.json'));save('reports/regional-editorial-2026-12-09/batch45-source-anchor-review.json',read(folder+'/source-anchor-review.json'));
console.log(JSON.stringify({approved:10,words:patches.reduce((n,p)=>n+p.review.words,0),minimumSourceWords:patches.reduce((n,p)=>n+p.review.minimumSourceWords,0),sourceAnchors:preservedAnchors,imagesChanged:0,published:0}));
