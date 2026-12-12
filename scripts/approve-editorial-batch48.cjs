const fs=require('fs'),crypto=require('crypto'),{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const {root,read,save}=require('./local-editorial-client.cjs'),capture=require('./editorial-captured-content.cjs'),{makeTask,validate}=require('./draft-local-editorial.cjs'),{applyReviewMode,reviewIssues}=require('./editorial-review-policy.cjs');
const folder=root+'/batches/48',profiles=Object.values(require('../src/generated/region-portals.json')),patches=[],anchorRecords=[],digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const anchors={
  "region_art_bijoyslots_23f4b789500390": {
    "src-topo": "অপারেটরের সহায়তা চ্যানেলে যোগাযোগের প্রস্তুতি",
    "src-documentacao": "প্রয়োজনীয় ডকুমেন্টেশন",
    "src-relato": "অভিযোগ লেখার কৌশল",
    "src-alcance-do-atendimento": "সহায়তা বিভাগের পরিধি ও সীমাবদ্ধতা",
    "src-alerta-de-falsos-fiscais": "ভুয়া কর্মকর্তা থেকে সতর্কতা",
    "src-protocolo": "প্রোটোকল সংরক্ষণ ও চূড়ান্ত পদক্ষেপ",
    "src-ultima-linha": "পরবর্তী অভিযোগের পথ"
  },
  "region_art_bijoyslots_846b3460b625ad": {
    "src-topo": "ক্লোন সাইট ও আসল প্রবেশপথের পার্থক্য",
    "src-sinal-1-a-palavra-antes-da-primeira-barra": "ডোমেইন ও হোস্টনেম",
    "src-sinal-2-o-trajeto-ate-a-porta": "প্রবেশের উৎস",
    "src-sinal-3-o-que-se-exige-na-entrada": "ফর্মে চাওয়া তথ্য",
    "src-sinal-4-a-sirene-de-urgencia": "জরুরি বার্তার চাপ",
    "src-sinal-5-a-pintura": "ভাষা ও ছবির সীমাবদ্ধতা",
    "src-atravessando-com-seguranca": "নিরাপদে প্রবেশ করার ধাপগুলো",
    "src-senhas-tres-maneiras-de-pensar": "পাসওয়ার্ড শক্তিশালী রাখার উপায়",
    "src-segundo-fator-mensagem-ou-aplicativo": "দ্বৈত যাচাইকরণ: কোন পদ্ধতি ভালো",
    "src-quando-a-senha-foi-esquecida": "পাসওয়ার্ড ভুলে গেলে",
    "src-se-digitou-numa-entrada-pintada": "ভুল পৃষ্ঠায় তথ্য দিয়ে ফেললে"
  },
  "region_art_bijoyslots_98d957036cca36": {
    "src-topo": "যোগাযোগ পৃষ্ঠার উদ্দেশ্য",
    "src-canais": "কোন বিষয় কোথায় আনবেন",
    "src-dados-pessoais": "তথ্য সুরক্ষা ও যোগাযোগের সীমা",
    "src-relatar": "স্পষ্ট সহায়তা অনুরোধের কাঠামো"
  },
  "region_art_bijoyslots_dc1574656051ba": {
    "src-topo": "পাঠক-মতামত কী এবং কেন তা গুরুত্বপূর্ণ",
    "src-o-que-anotar-no-livro": "মতামতের বইয়ে কী লিখবেন",
    "src-o-que-nunca-anotar": "কী কখনোই লিখবেন না",
    "src-queixas-contra-a-empresa-operadora": "অপারেটর কোম্পানির বিরুদ্ধে অভিযোগ",
    "src-o-destino-do-livro": "মতামতের পরিণতি কী হয়"
  },
  "region_art_bijoyslots_ec0c20057cc1eb": {
    "src-topo": "এই পাতা সম্পর্কে",
    "src-como-77g": "বিস্তারিত গাইড ও বিষয় বাছাই",
    "src-atalhos": "বিস্তারিত গাইড ও বিষয় বাছাই",
    "src-conta": "অ্যাকাউন্ট সংক্রান্ত সতর্কতা",
    "src-dinheiro": "অর্থ সম্পর্কিত সতর্কতা",
    "src-jogos": "গেম সংক্রান্ত সতর্কতা",
    "src-cuidado": "সতর্কতামূলক নোটিশ ও দায়িত্বশীল ব্যবহার",
    "src-sem-resposta": "আপনি যে তথ্য খুঁজছেন তা পাননি?"
  },
  "region_art_bokulbet_846b3460b625ad": {
    "src-topo": "লগইনের সময়ই সতর্কতা জরুরি",
    "src-seguro": "নিরাপদ প্রবেশের ধাপসমূহ",
    "src-senha": "পাসওয়ার্ড ভুলে গেলে করণীয়",
    "src-copias": "নকল সাইট চেনার উপায়",
    "src-celular": "মোবাইল ডিভাইসের নিরাপত্তা",
    "src-invasao": "অ্যাকাউন্টে অননুমোদিত প্রবেশ হলে"
  },
  "region_art_bokulbet_98d957036cca36": {
    "src-topo": "এই পৃষ্ঠায় কী পাবেন",
    "src-canais": "কোন সমস্যার জন্য কোথায় যাবেন",
    "src-dados-pessoais": "তথ্য সুরক্ষা ও গোপনীয়তা",
    "src-relatar": "অপারেটর সাপোর্টে যোগাযোগের আগে প্রস্তুতি"
  },
  "region_art_bokulbet_dc1574656051ba": {
    "src-topo": "মতামত কেন এবং কীভাবে এটি কাজ করে",
    "src-ler": "বিবরণ পড়ার সীমা",
    "src-falso": "ভুয়া বা অতিরঞ্জনপূর্ণ রিপোর্ট চেনার উপায়",
    "src-escrever": "নিজের মতামত কীভাবে লিখবেন",
    "src-modelo": "চার-লাইনের মডেল",
    "src-limite": "সীমা ও বাস্তব প্রত্যাশা"
  },
  "region_art_bokulbet_ddc81b1225922f": {
    "src-topo": "এই নির্দেশিকা কী এবং কেন তৈরি",
    "src-o-que-e": "এই নির্দেশিকা কী এবং কেন তৈরি",
    "src-como-e-feito": "পেজগুলো যেভাবে লেখা হয়",
    "src-publico": "কাদের জন্য এই লেখা"
  }
};
for(const id of read(folder+'/candidates.json').ids){
 const input=read(root+'/inputs/'+id+'.json'),frozen=read(folder+'/source-archives/'+id+'.json'),source=capture(frozen.file),reviewed=read(folder+'/supervisor-reviewed-texts/'+id+'.json'),draft=structuredClone(reviewed.draft);
 if(reviewed.reviewer!=='Codex'||reviewed.reviewStatus!=='text-reviewed-final-packet-pending'||source.sha256!==frozen.sha256||source.images.length||input.images.length||/<(?:img|image|picture|source|svg)\b|background(?:-image)?\s*:[^;>]*url\(/i.test(source.html))throw Error('Review, source hash or complete media inventory differs');
 input.minWords=Math.max(input.minWords,source.words);draft.claims=[];const task=applyReviewMode(makeTask(input,{reviewMode:'description'}),input,'description'),checks=validate(input,draft,task.payload),issues=reviewIssues(input,draft,task.payload,'description');if(issues.length)throw Error(JSON.stringify({id,issues}));
 const $=load(draft.bodyHtml),before=load(input.original.body),key=input.domain.split('.')[0],anchorKey=id,assigned=[];
 for(const e of before('[id]').toArray()){
  const sourceId=before(e).attr('id'),heading=anchors[anchorKey]?.[sourceId],targets=$('h2,h3').toArray().filter(e=>$(e).text()===heading);if(!heading||targets.length!==1)throw Error('Missing unambiguous preserved source section '+id+' '+sourceId);
  const target=$(targets[0]);if(target.attr('id')&&target.attr('id')!==sourceId)$('<span></span>').attr('id',sourceId).insertBefore(target);else target.attr('id',sourceId);assigned.push({id:sourceId,section:heading});
 }
 const profile=profiles.find(p=>p.id===input.siteId);for(const a of $('a[href]').toArray()){const href=$(a).attr('href');if(href.startsWith('/')){const u=new URL(href,'https://'+input.domain);if(!['/','/contact','/games','/guides','/directory','/search',...profile.entries.map(e=>e.path)].includes(u.pathname))throw Error('Unknown internal guide route');if(u.pathname===input.path&&u.hash&&!$('[id]').toArray().some(e=>$(e).attr('id')===decodeURIComponent(u.hash.slice(1))))throw Error('Broken source section link')}}
 const allIds=$('[id]').map((_,e)=>$(e).attr('id')).get();if(new Set(allIds).size!==allIds.length)throw Error('Duplicate preserved section identity');const body=$('body').html();if($('img,svg,script,iframe,form,h1').length)throw Error('Unexpected element');
 const sources=[...new Set($('a[href^="https://"]').map((_,e)=>$(e).attr('href')).get())].map(url=>({url,role:'Complete archived source context'}));if(!sources.some(s=>s.url===input.sourceUrl))throw Error('Readable original-source link absent');
 patches.push({id,siteId:input.siteId,domain:input.domain,path:input.path,kind:input.kind,language:input.language,expectedPublishedBodySha256:input.bodySha256,before:{title:input.original.title,summary:input.original.summary,body:input.original.body},changes:{title:draft.title,summary:draft.summary,body},afterBodySha256:digest(body),sources,images:{all:[]},review:{reviewer:'Codex',checkedAt:new Date().toISOString(),words:checks.words,minimumSourceWords:input.minWords,reviewMode:'description',sourceExtractionVersion:2,archiveSha256:source.sha256,noImagesInFullCapturedMain:true,preservedSourceAnchors:assigned.length,scope:"Twelve complete Portuguese captures and Bengali bodies/titles/summaries read. Corrected unsafe first-slash/domain ownership explanation, bookmark/HTTPS/code guarantees, email-recovery and password-example claims, private editorial form and message storage, browser lock-icon assumptions, CPF as personal rather than corporate registration, source-only legal/age/support references and false local hotline substitutions. Preserved the five source login warnings as distinct sections, two recovery situations, support/protocol details, source feedback categories/four-line model and FAQ. Differentiate source screenshots/receipts from text-only messages; no fictional results, account services or mandatory new fact cards."}});
 anchorRecords.push({id,domain:input.domain,path:input.path,anchors:assigned});save(folder+'/approved/'+id+'.json',{draft,checks,reviewer:'Codex',reviewStatus:'approved-for-native-preflight',archiveSha256:source.sha256,sourceExtractionVersion:2,preservedSourceAnchors:assigned});
}
const expectedAnchors=patches.reduce((n,p)=>n+load(read(root+'/inputs/'+p.id+'.json').original.body)('[id]').length,0),preservedAnchors=anchorRecords.reduce((n,r)=>n+r.anchors.length,0);
if(patches.length!==12||preservedAnchors!==expectedAnchors||!preservedAnchors)throw Error('Incomplete twelve-page/source-anchor packet');
save(folder+'/patches.json',{batchId:'regional-editorial-20261213-48',createdAt:new Date().toISOString(),siteIds:profiles.map(p=>p.id),patches});save(folder+'/image-manifest.json',{assets:[],reason:'All twelve complete source main bodies contain no image, picture, SVG or inline background image. Original shared/media files untouched.'});save(folder+'/source-anchor-review.json',{reviewedAt:new Date().toISOString(),records:anchorRecords});
const seed=read('E:/brazil_site_group/reports/ph-bd-portals-2026-12-08/seed.json'),snapshot=read(root+'/live-before.json'),native=new Map(snapshot.data.flatMap(s=>s.articles).map(a=>[a.id,a]));seed.articles=seed.articles.map(a=>({...a,...native.get(a.id),...patches.find(p=>p.id===a.id)?.changes}));save(folder+'/preview-seed.json',seed);
save('reports/regional-editorial-2026-12-09/batch48-approved.json',read(folder+'/patches.json'));save('reports/regional-editorial-2026-12-09/batch48-source-anchor-review.json',read(folder+'/source-anchor-review.json'));
console.log(JSON.stringify({approved:12,words:patches.reduce((n,p)=>n+p.review.words,0),minimumSourceWords:patches.reduce((n,p)=>n+p.review.minimumSourceWords,0),sourceAnchors:preservedAnchors,imagesChanged:0,published:0}));
