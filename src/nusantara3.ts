import type {Request,Response,NextFunction} from 'express';
import type {PublicContent} from '../shared/types/content';
import generated from './generated/indonesia-batch3.json';

type Entry={id:string;path:string;sourcePath:string;sourceUrl:string;kind:string;group:string;title:string;gameName:string;provider:string;image:string;sourceWords:number};
type Profile={id:string;key:string;name:string;domain:string;reference:string;marker:string;layout:number;palette:number;country:'ID';language:string;timezone:string;entries:Entry[]};
const profiles=generated as unknown as Record<string,Profile>;
const xml=(v:string)=>v.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
const clean=(v:string)=>v.normalize('NFKC').toLocaleLowerCase();
const reviewedArtSites=new Set<string>();
const sourceLogos=new Set(['de20af17fd542ef8eadd.png','6c3b1bc53bd6cee27d49.webp','adec2bd872f5c442c7fe.webp','10d4001527afa913d0da.png','9f49784a2daeeb3824f7.webp','a1e60830f1baf1ffe1db.webp']);
const copy={"ID":{"market":"Indonesia","audience":"Untuk pembaca di Indonesia","home":"Beranda","games":"Permainan","guides":"Panduan","search":"Cari","all":"Jelajahi semua halaman","about":"Tentang","privacy":"Privasi","safer":"Bermain dengan bijak","categories":"Jelajahi topik","read":"Baca panduan","featured":"Pilihan bacaan","latest":"Panduan praktis","count":"halaman","next":"Berikutnya","previous":"Sebelumnya","back":"Kembali ke pustaka panduan","missing":"Halaman tidak ditemukan","empty":"Belum ada halaman yang cocok. Coba kata pencarian lain.","intro":"Panduan permainan untuk Indonesia","summary":"Kenali fitur permainan, pahami aturan, dan baca informasi praktis dalam Bahasa Indonesia.","scope":"Informasi permainan independen untuk pembaca di Indonesia. Situs ini menyediakan artikel dan panduan; bukan layanan akun pemain atau transaksi.","care":"Hasil permainan berbasis peluang tidak dapat dijamin. Tetapkan batas waktu dan biaya, beristirahatlah, dan periksa ketentuan yang berlaku bagi Anda.","aboutBody":"Kami menyajikan pengenalan permainan dan panduan praktis dalam Bahasa Indonesia. Artikel membahas fitur, keamanan akun, penggunaan ponsel, serta cara membaca ketentuan penyedia. Periksa ketersediaan dan persyaratan langsung kepada penyedia terkait.","privacyBody":"Halaman dapat dibaca tanpa membuat akun. Statistik kunjungan digunakan untuk memahami pembaca. Jangan masukkan kata sandi, dokumen identitas, atau rincian pembayaran ke situs informasi ini. Situs lain memiliki kebijakan privasi tersendiri.","reference":"Materi referensi","sourceNote":"Materi telah disunting untuk pembaca Indonesia. Penawaran dan ketentuan operasional situs referensi tidak menjadi penawaran situs ini.","full":"Informasi lebih lanjut","directory":"Direktori halaman","results":"Hasil pencarian","related":"Lanjutkan membaca"}};
const themes=[['#123a33','#cf6b2f','#f4f4e9','#142e29'],['#163c63','#e1a520','#f1f6fa','#12263a'],['#6b2435','#dba561','#fcf5ed','#39232b'],['#223442','#99c95a','#eaf0e7','#263127'],['#205d70','#d86e3b','#f4f1e9','#1e3035'],['#65451c','#296e68','#faf5df','#3c3423'],['#5c304f','#d5ad64','#f9f0f5','#352332'],['#254d41','#b95b4a','#f2f1e8','#263b32'],['#253b78','#c96e2a','#f0f3fa','#192b45'],['#314a24','#c18a35','#f1f5e9','#2c3927'],['#8b3b24','#1a6970','#fbf1e6','#452b24'],['#1a5155','#c6953c','#eef6f2','#1d3433'],['#403566','#ad7740','#f4f1f8','#302c43'],['#48502a','#cb6140','#f6f4e7','#363825'],['#254657','#d38945','#edf1f3','#1b303c']];
const regionalExtra={"ID":{"spotlight":"Pilihan bacaan","studios":"Jelajahi berdasarkan studio","studioNote":"Baca pengenalan permainan berdasarkan pengembang yang disebut dalam referensi. Pencantuman judul tidak memastikan ketersediaan lokal.","journey":"Cara menjelajah dengan lebih jelas","journeyIntro":"Kenali permainannya, pahami fiturnya, lalu baca ketentuannya.","steps":[["Kenali fitur","Temukan jenis permainan dan mekanisme yang membedakan setiap judul."],["Baca lebih dari judul","Pahami aturan, keamanan akun, dan batas klaim promosi."],["Ingat batas Anda","Tetapkan batas pribadi dan periksa persyaratan terkini dari penyedia."]],"faqTitle":"Pertanyaan pembaca Indonesia","faqs":[["Untuk siapa panduan ini dibuat?","Panduan ini ditulis dalam Bahasa Indonesia untuk pembaca di Indonesia. Zona waktu situs menggunakan Asia/Jakarta."],["Apakah situs ini menjalankan permainan?","Situs ini menyediakan informasi dan panduan. Kami tidak menyediakan akun pemain, menerima taruhan atau setoran, maupun memproses penarikan."],["Apakah semua judul tersedia secara lokal?","Pencantuman permainan adalah informasi editorial. Periksa ketersediaan, kelayakan, dan ketentuan langsung kepada penyedia terkait."]],"close":"Temukan bacaan berikutnya","closeText":"Jelajahi pengenalan permainan dan panduan praktis dalam Bahasa Indonesia."}};
const homeHeadings={"ID":["Panduan permainan untuk pembaca Indonesia","Kenali permainan, pahami setiap fitur","Pustaka permainan dalam Bahasa Indonesia","Jelajahi fitur dengan sudut pandang baru","Baca aturan sebelum menentukan pilihan","Informasi permainan yang mudah dijelajahi","Temukan cerita di balik setiap permainan","Cari panduan yang Anda butuhkan","Kenali fitur dan baca ketentuannya","Referensi permainan untuk Indonesia","Jelajahi permainan melampaui judulnya","Panduan praktis untuk membaca lebih jelas"]};

export function nusantara3Middleware(content:{read(host:string):Promise<PublicContent>}){
 return async(req:Request,res:Response,next:NextFunction)=>{
  if(!['GET','HEAD'].includes(req.method)||req.path==='/healthz'||req.path.startsWith('/api/'))return next();
  const host=(req.headers.host||'').replace(/:\d+$/,'').toLowerCase();
  const profile=Object.values(profiles).find(p=>[p.domain,'www.'+p.domain,p.key+'.nusantara3.test'].includes(host));
  if(!profile)return next();
  if(host==='www.'+profile.domain)return res.redirect(301,'https://'+profile.domain+req.originalUrl);
  const ui=copy[profile.country],preview=host.endsWith('.test');
  let data:PublicContent;try{data=await content.read(req.headers.host||'');}catch(e){return next(e);}
  if(data.site.id!==profile.id)return res.status(503).set('Retry-After','60').send('Content is being prepared');
  const published=new Map(data.articles.map(a=>[a.id,a]));
  if(!published.has(profile.marker))return res.status(503).set('Retry-After','60').set('X-Robots-Tag','noindex').send('Content is being prepared');
  const knownIds=new Set(profile.entries.map(e=>e.id));
  const entries=profile.entries.filter(e=>published.has(e.id)).map(e=>({...e,...published.get(e.id)!,path:e.path,image:e.image,kind:e.kind,group:e.group,provider:e.provider}));
  if(reviewedArtSites.has(profile.key))for(const e of entries){const body=published.get(e.id)!.body;const image=[...body.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>m[1]).find(src=>src.startsWith('/nusantara3/source/'+profile.key+'/')&&!sourceLogos.has(src.split('/').pop()!));e.image=image||'/nusantara3/brands/'+profile.key+'.svg';}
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
  if(route==='/'){page='home';heading=homeHeadings.ID[profile.layout%12];description='Untuk pembaca di Indonesia: '+profile.name+' memiliki '+entries.length+' halaman informasi, termasuk '+games.length+' pengenalan permainan. Jelajahi fitur, aturan, dan panduan praktis.';}
  else if(route==='/games'){heading=ui.games;items=games.length?games:articles.filter(e=>e.kind==='collection').length?articles.filter(e=>e.kind==='collection'):articles;}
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
  const country={'@type':'Country',name:'Indonesia'};
  const schema={'@context':'https://schema.org','@type':page==='article'?'Article':page==='home'?'WebSite':'WebPage',name:title,headline:page==='article'?heading:undefined,url:canonical,inLanguage:profile.language,description,audience:{'@type':'Audience',geographicArea:country},publisher:{'@type':'Organization',name:profile.name,url:'https://'+profile.domain+'/',areaServed:country},datePublished:page==='article'?selected?.publishedAt:undefined};
  const warmThemes=[['#71452f','#c29661','#fbf4e8','#30251d'],['#70433e','#bf956c','#f9f0ea','#382623'],['#5e4e27','#be864c','#f9f5e7','#302c1e'],['#5e3349','#c69388','#fbf1f3','#36242c'],['#3c5945','#c09255','#f4f5e9','#273127']];
  const nocturne=profile.layout%3===0;
  const darkThemes=[['#bcf36b','#ffb657','#11191f','#edf3e8'],['#86d8da','#ffbd78','#101e27','#e5f1f4'],['#f2c36b','#bdc6f9','#211b23','#f3ece5'],['#b6d6ff','#ffab89','#141e36','#eef3ff'],['#b8e2cf','#e6b6b5','#152726','#e9f4ed']];
  return res.status(status).render('nusantara3/layout',{site:data.site,profile,ui,assetVersion:'20261212-batch3-1',gridStyle:(count:number,desktop=3,tablet=Math.min(3,desktop),mobile=2)=>{const tracks=(cap:number)=>count?Math.ceil(count/Math.ceil(count/cap)):1;return '--cols:'+tracks(desktop)+';--tablet-cols:'+tracks(tablet)+';--mobile-cols:'+tracks(mobile);},designFamily:['observatory','botanical','dispatch'][profile.layout%3],extra:regionalExtra[profile.country],studios:[...new Set(games.map(e=>e.provider).filter(Boolean))],nocturne,theme:nocturne?darkThemes[profile.palette%darkThemes.length]:profile.layout%3===1?warmThemes[profile.palette%warmThemes.length]:themes[profile.palette%themes.length],pathname:route,page,heading,description,metaDescription,title,canonical,noindex,schema,q,selected,entries,articles,games,groups,items:items.slice((number-1)*18,number*18),pages,number,total:items.length,preview,
   related:articles.filter(e=>e.id!==selected?.id&&e.group===selected?.group).slice(0,4),
   ads:(placement:string)=>(data.ads||[]).filter(a=>a.placement===placement).sort((a,b)=>a.sortOrder-b.sortOrder),
   pageHref:(n:number)=>route+'?'+new URLSearchParams({...q?{q}:{},...n>1?{page:String(n)}:{}}),
   json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c')});
 };
}
