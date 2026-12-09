import type {Request,Response,NextFunction} from 'express';
import type {PublicContent} from '../shared/types/content';
import generated from './generated/region-portals.json';
import visualDefinitions from './generated/region-designs.json';

type Entry={id:string;path:string;sourcePath:string;sourceUrl:string;kind:string;group:string;title:string;gameName:string;provider:string;image:string;sourceWords:number};
type Profile={id:string;key:string;name:string;domain:string;reference:string;marker:string;layout:number;palette:number;country:'PH'|'BD';language:string;timezone:string;entries:Entry[]};
const profiles=generated as unknown as Record<string,Profile>;
type RegionalDesign={ready:boolean;key:string;header:string;inner:string;reference:string[];background:string;ink:string;accent:string;text:string};
const visualDesigns=visualDefinitions as Record<string,RegionalDesign>;
const xml=(v:string)=>v.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
const clean=(v:string)=>v.normalize('NFKC').toLocaleLowerCase();
// Native editorial publications can select a versioned cover without rebuilding
// the static archive map. Only owned, unambiguous asset paths are eligible.
const editorialCover=(body:string,fallback:string)=>{
 for(const match of body.matchAll(/<img\b[^>]*\ssrc=["']([^"']+)["']/gi)){
  const src=match[1];
  if(/^\/editorial\/[a-zA-Z0-9/_.-]+\.cover\.jpg$/.test(src)&&!src.includes('..'))return src;
 }
 return fallback;
};
const copy={
 PH:{market:'Philippines',audience:'For readers in the Philippines',home:'Home',games:'Games',guides:'Guides',search:'Search',all:'Explore all pages',about:'About',privacy:'Privacy',safer:'Safer play',categories:'Browse topics',read:'Read guide',featured:'Explore the games',latest:'Practical guides',count:'pages',next:'Next',previous:'Previous',back:'Back to the guide library',missing:'Page not found',empty:'No matching pages. Try another search.',intro:'Slot game guides for the Philippines',summary:'Explore game features, understand the rules and make informed choices. Clear, practical guides written in English for readers in the Philippines.',scope:'Independent game information for the Philippines. This website does not accept deposits or wagers and does not process withdrawals.',care:'Games of chance do not guarantee returns. Set limits, take breaks and check the rules and eligibility requirements that apply to you.',aboutBody:'We publish game introductions and practical reading guides for an audience in the Philippines. Our editorial pages explain game features, account security, mobile use and how to assess an offer. Availability and conditions belong to the relevant provider; verify them directly before acting.',privacyBody:'Pages can be read without creating an account. We use aggregated visit statistics to understand readership. Third-party websites have their own privacy terms. Do not enter account passwords, identity documents or payment details on this information website.',reference:'Reference material',sourceNote:'Edited for readers in the Philippines; the reference website’s offers and operating terms do not apply here.',full:'More information',directory:'Site directory',results:'Search results',related:'Keep reading'},
 BD:{market:'বাংলাদেশ',audience:'বাংলাদেশের পাঠকদের জন্য',home:'হোম',games:'গেম',guides:'নির্দেশিকা',search:'খুঁজুন',all:'সব পৃষ্ঠা দেখুন',about:'আমাদের সম্পর্কে',privacy:'গোপনীয়তা',safer:'সচেতন খেলা',categories:'বিষয় অনুযায়ী পড়ুন',read:'নির্দেশিকা পড়ুন',featured:'গেম সম্পর্কে জানুন',latest:'ব্যবহারিক নির্দেশিকা',count:'পৃষ্ঠা',next:'পরবর্তী',previous:'আগের',back:'নির্দেশিকার তালিকায় ফিরুন',missing:'পৃষ্ঠা পাওয়া যায়নি',empty:'কোনো পৃষ্ঠা মেলেনি। অন্য শব্দ দিয়ে খুঁজুন।',intro:'বাংলাদেশের পাঠকদের জন্য গেম নির্দেশিকা',summary:'গেমের বৈশিষ্ট্য ও নিয়ম বুঝে সচেতন সিদ্ধান্ত নিন। বাংলাদেশের পাঠকদের জন্য সহজ বাংলায় তথ্য ও ব্যবহারিক নির্দেশিকা।',scope:'বাংলাদেশের পাঠকদের জন্য স্বতন্ত্র গেম তথ্য। এই ওয়েবসাইটে টাকা জমা, বাজি ধরা বা টাকা তোলার সেবা নেই।',care:'সুযোগনির্ভর গেমে আয়ের নিশ্চয়তা নেই। সীমা নির্ধারণ করুন, বিরতি নিন এবং আপনার জন্য প্রযোজ্য নিয়ম ও যোগ্যতা যাচাই করুন।',aboutBody:'আমরা বাংলাদেশের পাঠকদের জন্য বাংলায় গেম পরিচিতি ও ব্যবহারিক নির্দেশিকা প্রকাশ করি। গেমের বৈশিষ্ট্য, অ্যাকাউন্ট নিরাপত্তা, মোবাইল ব্যবহার ও অফারের শর্ত বোঝার তথ্য দেওয়া হয়। সেবার প্রাপ্যতা ও শর্ত সংশ্লিষ্ট প্রদানকারীর কাছে সরাসরি যাচাই করুন।',privacyBody:'অ্যাকাউন্ট ছাড়াই এসব পৃষ্ঠা পড়া যায়। পাঠকদের ব্যবহার বোঝার জন্য সামগ্রিক ভিজিট পরিসংখ্যান ব্যবহার করা হয়। অন্য ওয়েবসাইটের গোপনীয়তার শর্ত আলাদা। এই তথ্যভিত্তিক ওয়েবসাইটে পাসওয়ার্ড, পরিচয়পত্র বা পেমেন্ট তথ্য দেবেন না।',reference:'তথ্যের সূত্র',sourceNote:'বাংলাদেশের পাঠকদের জন্য সম্পাদিত। সূত্র ওয়েবসাইটের অফার বা পরিচালনার শর্ত এখানে প্রযোজ্য নয়।',full:'বিস্তারিত তথ্য',directory:'সাইটের পৃষ্ঠা তালিকা',results:'অনুসন্ধানের ফলাফল',related:'আরও পড়ুন'}
};
const themes=[['#123a33','#cf6b2f','#f4f4e9','#142e29'],['#163c63','#e1a520','#f1f6fa','#12263a'],['#6b2435','#dba561','#fcf5ed','#39232b'],['#223442','#99c95a','#eaf0e7','#263127'],['#205d70','#d86e3b','#f4f1e9','#1e3035'],['#65451c','#296e68','#faf5df','#3c3423'],['#5c304f','#d5ad64','#f9f0f5','#352332'],['#254d41','#b95b4a','#f2f1e8','#263b32'],['#253b78','#c96e2a','#f0f3fa','#192b45'],['#314a24','#c18a35','#f1f5e9','#2c3927'],['#8b3b24','#1a6970','#fbf1e6','#452b24'],['#1a5155','#c6953c','#eef6f2','#1d3433'],['#403566','#ad7740','#f4f1f8','#302c43'],['#48502a','#cb6140','#f6f4e7','#363825'],['#254657','#d38945','#edf1f3','#1b303c']];
const regionalExtra={
 PH:{spotlight:'In focus',studios:'Explore by studio',studioNote:'Browse game introductions by their listed developer. A listing does not establish local availability.',journey:'A clearer way to explore',journeyIntro:'Start with the game, understand the details, then check the conditions.',steps:[['Discover the features','Explore game types and the mechanics that make each title different.'],['Read beyond the headline','Understand terms, account security and the limits of promotional claims.'],['Keep your limits in view','Know your own limits and verify a provider’s current requirements.']],faqTitle:'Questions from Philippine readers',faqs:[['Is this website for the Philippines?','Yes. These guides are written in Philippine English for readers in the Philippines, using Asia/Manila as the site’s time zone.'],['Can I deposit or play here?','This is a game-information website. It does not run games or accept deposits, wagers or withdrawals. Guides are provided to help readers understand features and terms.'],['Does a game listing mean it is available locally?','No. A listing explains a game or topic. Availability, eligibility and terms must be checked directly with the relevant provider.']],close:'Find your next useful read',closeText:'Explore game introductions and practical guides for the Philippines.'},
 BD:{spotlight:'বিশেষ পাঠ',studios:'নির্মাতা অনুযায়ী দেখুন',studioNote:'তালিকায় থাকা নির্মাতার গেম পরিচিতি পড়ুন। তালিকাভুক্তি স্থানীয় প্রাপ্যতার প্রমাণ নয়।',journey:'সহজভাবে জানার পথ',journeyIntro:'গেম সম্পর্কে জানুন, বিবরণ বুঝুন, তারপর শর্ত যাচাই করুন।',steps:[['বৈশিষ্ট্য জানুন','গেমের ধরন ও প্রতিটি গেমের আলাদা নিয়ম সম্পর্কে পড়ুন।'],['শিরোনামের বাইরেও পড়ুন','শর্ত, অ্যাকাউন্ট নিরাপত্তা ও প্রচারণার দাবির সীমা বুঝুন।'],['নিজের সীমা মনে রাখুন','নিজের সীমা নির্ধারণ করুন এবং প্রদানকারীর বর্তমান শর্ত যাচাই করুন।']],faqTitle:'বাংলাদেশের পাঠকদের প্রশ্ন',faqs:[['এই ওয়েবসাইট কাদের জন্য?','বাংলাদেশের পাঠকদের জন্য সহজ বাংলায় নির্দেশিকা প্রকাশ করা হয়। সাইটের সময় অঞ্চল Asia/Dhaka।'],['এখানে টাকা জমা বা খেলা যায়?','এটি গেম সম্পর্কিত তথ্যের ওয়েবসাইট। এখানে গেম চালানো, টাকা জমা, বাজি ধরা বা টাকা তোলার সেবা নেই।'],['তালিকায় থাকা গেম কি স্থানীয়ভাবে পাওয়া যায়?','তালিকায় থাকা মানেই স্থানীয় প্রাপ্যতা নয়। প্রাপ্যতা, যোগ্যতা ও শর্ত সংশ্লিষ্ট প্রদানকারীর কাছে যাচাই করতে হবে।']],close:'আপনার পরবর্তী প্রয়োজনীয় পাঠ',closeText:'বাংলাদেশের পাঠকদের জন্য গেম পরিচিতি ও ব্যবহারিক নির্দেশিকা পড়ুন।'}
};
const homeHeadings={PH:['Slot game guides for the Philippines','Discover the games. Understand the details.','A Philippine reader’s guide to slot games','Explore games with a clearer perspective','Know the features before you choose','Game knowledge for Philippine readers','Discover the stories behind the games','Find your next useful game guide','Read the rules. Explore the features.','Your Philippine game reference library','Explore the games, beyond the headlines','A clearer view of slots in the Philippines'],BD:['বাংলাদেশের পাঠকদের জন্য গেম নির্দেশিকা','গেম সম্পর্কে জানুন, বিবরণ বুঝুন','বাংলায় গেম পরিচিতি ও ব্যবহারিক তথ্য','গেমের বৈশিষ্ট্য বুঝে দেখুন','বেছে নেওয়ার আগে নিয়ম জানুন','বাংলাদেশের পাঠকদের জন্য গেমের তথ্য','গেমের পেছনের বৈশিষ্ট্য জানুন','আপনার প্রয়োজনীয় গেম নির্দেশিকা খুঁজুন','নিয়ম পড়ুন, বৈশিষ্ট্য জানুন','বাংলায় গেমের তথ্যভাণ্ডার','শিরোনামের বাইরেও গেম সম্পর্কে জানুন','বাংলাদেশের পাঠকদের জন্য সহজ গেম পরিচিতি']};

export function regionPortalsMiddleware(content:{read(host:string):Promise<PublicContent>}){
 return async(req:Request,res:Response,next:NextFunction)=>{
  if(!['GET','HEAD'].includes(req.method)||req.path==='/healthz'||req.path.startsWith('/api/'))return next();
  const host=(req.headers.host||'').replace(/:\d+$/,'').toLowerCase();
  const profile=Object.values(profiles).find(p=>[p.domain,'www.'+p.domain,p.key+'.regions.test'].includes(host));
  if(!profile)return next();
  if(host==='www.'+profile.domain)return res.redirect(301,'https://'+profile.domain+req.originalUrl);
  const ui=copy[profile.country],preview=host.endsWith('.test');
  let data:PublicContent;try{data=await content.read(req.headers.host||'');}catch(e){return next(e);}
  if(data.site.id!==profile.id)return res.status(503).set('Retry-After','60').send('Content is being prepared');
  const published=new Map(data.articles.map(a=>[a.id,a]));
  if(!published.has(profile.marker))return res.status(503).set('Retry-After','60').set('X-Robots-Tag','noindex').send('Content is being prepared');
  const knownIds=new Set(profile.entries.map(e=>e.id));
  const entries=profile.entries.filter(e=>published.has(e.id)).map(e=>({...e,...published.get(e.id)!,path:e.path,image:editorialCover(published.get(e.id)!.body,e.image),kind:e.kind,group:e.group,provider:e.provider}));
  for(const a of data.articles.filter(a=>!knownIds.has(a.id))){const image=a.body.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1]||'';entries.push({...a,path:'/articles/'+encodeURIComponent(a.slug),sourcePath:'/articles/'+encodeURIComponent(a.slug),sourceUrl:a.sourceUrl||'',kind:'guide',group:'guide',gameName:'',provider:'',image,sourceWords:a.body.replace(/<[^>]+>/g,' ').split(/\s+/).length});}
  const articles=entries.filter(e=>e.kind!=='home'),games=articles.filter(e=>e.kind==='game');
  const groups=data.categories.map(c=>({...c,path:'/topics/'+c.slug,count:articles.filter(e=>e.categoryId===c.id).length})).filter(c=>c.count);
  const route=req.path,direct=entries.find(e=>e.path===route);
  const aliases=new Map(entries.map(e=>[e.sourcePath,e.path]));aliases.set('/index.html','/');
  for(const e of entries){if(e.sourcePath.endsWith('/'))aliases.set(e.sourcePath+'index.html',e.path);if(e.sourcePath.endsWith('.html'))aliases.set(e.sourcePath.slice(0,-5),e.path);aliases.set('/articles/'+e.slug,e.path);}
  if(aliases.has(route)&&aliases.get(route)!==route)return res.redirect(301,aliases.get(route)!);
  if(route==='/robots.txt')return res.type('text/plain').send(preview?'User-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\nDisallow: /search\nSitemap: https://'+profile.domain+'/sitemap.xml\n');
  // Policy, account and historic offer pages remain readable without advertising unverified offers in search.
  const indexable=(e:typeof entries[number])=>!['account','bonus','payment','policy'].includes(e.kind);
  if(route==='/sitemap.xml')return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set(['/','/about','/privacy','/safer-play',...entries.filter(indexable).map(e=>e.path)])].map(p=>'<url><loc>'+xml('https://'+profile.domain+p)+'</loc></url>').join('')+'</urlset>');
  const q=typeof req.query.q==='string'?req.query.q.slice(0,200):'';
  const raw=typeof req.query.page==='string'?req.query.page:'1';const number=/^[1-9]\d*$/.test(raw)?Number(raw):0;
  let page='list',heading=ui.all,description=data.site.description,selected=direct,items=articles,status=200;
  if(route==='/'){page='home';heading=homeHeadings[profile.country][profile.layout%12];description=profile.country==='PH'?'For readers in the Philippines: '+profile.name+' has '+entries.length+' information pages, including '+games.length+' game profiles. Explore features, rules and practical guides.':'বাংলাদেশের পাঠকদের জন্য '+profile.name+'-এ রয়েছে '+entries.length+'টি তথ্যপাতা ও '+games.length+'টি গেম পরিচিতি। বাংলায় নিয়ম, বৈশিষ্ট্য ও ব্যবহারিক নির্দেশিকা।';}
  else if(route==='/games'){heading=ui.games;items=games.length?games:articles.filter(e=>e.kind==='collection');}
  else if(route==='/guides'){heading=ui.guides;items=articles.filter(e=>e.kind!=='game');}
  else if(route==='/search'){heading=ui.results;items=q?articles.filter(e=>clean(e.title+' '+e.summary+' '+e.gameName+' '+e.provider).includes(clean(q))):articles;}
  else if(['/about','/privacy','/safer-play'].includes(route)){page='info';heading=route==='/about'?ui.about:route==='/privacy'?ui.privacy:ui.safer;description=route==='/about'?ui.aboutBody:route==='/privacy'?ui.privacyBody:ui.care;}
  else if(route==='/directory')heading=ui.directory;
  else if(route.startsWith('/topics/')){const group=groups.find(c=>c.path===route);if(group){heading=group.name;items=articles.filter(e=>e.categoryId===group.id);}else status=404;}
  else if(direct){page='article';heading=direct.title;description=direct.summary;}
  else status=404;
  const pages=Math.max(1,Math.ceil(items.length/18));
  if(!number||number>pages||number>1&&page!=='list')status=404;
  if(status===404){page='error';heading=ui.missing;description=ui.empty;selected=undefined;}
  const noindex=preview||status!==200||route==='/search'||page==='article'&&!!selected&&!indexable(selected);
  if(noindex)res.setHeader('X-Robots-Tag','noindex, follow');
  const canonical='https://'+profile.domain+route+(number>1?'?page='+number:'');
  const title=Array.from(page==='home'?profile.name+' — '+ui.intro:heading+' · '+profile.name).slice(0,60).join('');
  const metaDescription=Array.from(description).slice(0,155).join('');
  const country={'@type':'Country',name:profile.country==='PH'?'Philippines':'Bangladesh'};
  const schema={'@context':'https://schema.org','@type':page==='article'?'Article':page==='home'?'WebSite':'WebPage',name:title,headline:page==='article'?heading:undefined,url:canonical,inLanguage:profile.language,description,audience:{'@type':'Audience',geographicArea:country},publisher:{'@type':'Organization',name:profile.name,url:'https://'+profile.domain+'/',areaServed:country},datePublished:page==='article'?selected?.publishedAt:undefined};
  const nocturne=profile.layout%3===0;
  const design=visualDesigns[profile.key];
  const darkThemes=[['#bcf36b','#ffb657','#11191f','#edf3e8'],['#86d8da','#ffbd78','#101e27','#e5f1f4'],['#f2c36b','#bdc6f9','#211b23','#f3ece5'],['#b6d6ff','#ffab89','#141e36','#eef3ff'],['#b8e2cf','#e6b6b5','#152726','#e9f4ed']];
  return res.status(status).render(design?.ready?'regions/distinct/layout':'regions/layout',{site:data.site,profile,design,ui,extra:regionalExtra[profile.country],studios:[...new Set(games.map(e=>e.provider).filter(Boolean))],nocturne,theme:design?.ready?[design.ink,design.accent,design.background,design.text]:nocturne?darkThemes[profile.palette%darkThemes.length]:themes[profile.palette%themes.length],pathname:route,page,heading,description,metaDescription,title,canonical,noindex,schema,q,selected,entries,articles,games,groups,items:items.slice((number-1)*18,number*18),pages,number,total:items.length,preview,
   related:articles.filter(e=>e.id!==selected?.id&&e.group===selected?.group).slice(0,4),
   ads:(placement:string)=>(data.ads||[]).filter(a=>a.placement===placement).sort((a,b)=>a.sortOrder-b.sortOrder),
   pageHref:(n:number)=>route+'?'+new URLSearchParams({...q?{q}:{},...n>1?{page:String(n)}:{}}),
   json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c')});
 };
}
