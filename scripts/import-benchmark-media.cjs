// Copy captured source images unchanged and retain a verifiable provenance ledger.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const captureRoot=process.env.BENCHMARK_CAPTURE_ROOT||'E:/brazil_site_group/competitor-mirrors/2026-12-04';
const catalog=[1,2].flatMap(b=>require(`../src/generated/benchmark-batch${b}.json`));
const articles=require('../reports/benchmark-content-2026-12-04/articles.json');
const plans={
 nexo:Array(6).fill('wild-bandito.webp'),
 arco:['images/fortune-ox-screen.jpg','images/gates-of-olympus-1000-screen.jpg','images/sweet-bonanza-1000-screen.jpg','images/fortune-ox-screen.jpg','images/gates-of-olympus-1000-screen.jpg','images/sweet-bonanza-1000-screen.jpg'],
 vela:['1859bet-bet-mercados-esporte.webp','1859bet-download-instalacao-passo.webp','1859bet-ajuda-online-chat-suporte.webp','br-promo-app-jogos.webp','1859bet-faq-duvidas-comuns.webp','1859bet-feedback-categorias.webp'],
 pulso:['assets/games/pg-soft/mahjong-ways/hero.webp','assets/games/pg-soft/diner-delights/hero.webp','assets/games/pg-soft/pinata-wins/hero.webp','assets/games/pg-soft/pinata-wins/tile.webp','assets/games/pg-soft/mahjong-ways/hero.webp','assets/games/pg-soft/diner-delights/tile.webp'],
 brisa:['image/premium-slots-collection.webp','image/live-casino-games.png','image/crash-game-mechanics.png','image/app-interface-premium.webp','image/football-betting-leagues.png','image/platform-security-features.png'],
 brilho:['slots/fortune-dragon.png','slots/mahjong-ways.png','slots/sugar-rush.png','28bet-download-instalacao-passo.webp','slots/big-bass-bonanza.png','slots/fortune-ox.png'],
 lua:['fortune-tiger.webp','fortune-rabbit.webp','gates-of-olympus.webp','fortune-tiger.webp','fortune-tiger.webp','gates-of-olympus.webp'],
 ritmo:['sugar-rush-banner.webp','mahjong-ways-2-banner.webp','gates-of-olympus-banner.webp','gates-of-olympus-jogo.webp','super-ace-banner.webp','gates-of-olympus-banner.webp'],
 trevo:['fortune-dragon-banner.webp','treasures-of-aztec-banner.webp','big-bass-bonanza-banner.webp','36slots-download-instalacao-passo.webp','fortune-dragon-jogo.webp','fortune-dragon-banner.webp'],
 viva:['double-fortune.webp','jokers-jewels.webp','mahjong-ways.webp','wild-ace.webp','double-fortune.webp','mahjong-ways.webp']
};
const ledger=[],media={};
for(const site of catalog){
 const manifest=JSON.parse(fs.readFileSync(path.join(captureRoot,site.reference,'_mirror/manifest.json'),'utf8'));
 const records=articles.filter(a=>a.siteId===site.id).sort((a,b)=>Number(a.id.split('_').at(-1))-Number(b.id.split('_').at(-1)));
 if(records.length!==6||plans[site.key].length!==6)throw Error('Expected six article mappings: '+site.id);
 const images={};
 records.forEach((article,index)=>{
  const file=plans[site.key][index],source=manifest.assets.find(a=>a.file===file&&a.status===200);
  if(!source||!source.type.startsWith('image/')||source.type.includes('svg'))throw Error('Missing captured raster asset '+site.reference+'/'+file);
  const bytes=fs.readFileSync(path.join(captureRoot,site.reference,file));
  const sha256=crypto.createHash('sha256').update(bytes).digest('hex');
  const local='/benchmarks/media/'+site.key+'/'+sha256.slice(0,16)+path.extname(file);
  const target=path.join(root,'public',local);
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
  const alt='Imagem de referência: '+article.title;
  images[article.id]={src:local,alt};images[article.slug]={src:local,alt};
  ledger.push({siteId:site.id,siteName:site.name,domain:site.domain,reference:site.reference,articleId:article.id,articleSlug:article.slug,title:article.title,articleSourceUrl:article.sourceUrl,imageSourceUrl:source.url,captureFile:file,src:local,sha256,bytes:bytes.length,selection:site.key==='arco'||site.key==='pulso'&&index>=3?'Context image from the same source site; article has only source logo/icons.':'Topic image captured from the source site.',transformation:'None; identical captured image bytes.'});
 });
 const own=ledger.filter(r=>r.siteId===site.id);
 media[site.id]={hero:{src:own[0].src,alt:'Imagem de referência: '+records[0].title},secondary:{src:own[1].src,alt:'Imagem de referência: '+records[1].title},articles:images};
}
fs.writeFileSync(path.join(root,'src/generated/benchmark-media.json'),JSON.stringify(media,null,2)+'\n');
const report=path.join(root,'reports/benchmark-media-2026-12-07');fs.mkdirSync(report,{recursive:true});
fs.writeFileSync(path.join(report,'provenance.json'),JSON.stringify(ledger,null,2)+'\n');
console.log(JSON.stringify({sites:catalog.length,articles:ledger.length,uniqueImages:new Set(ledger.map(r=>r.src)).size,bytes:[...new Map(ledger.map(r=>[r.src,r.bytes])).values()].reduce((a,b)=>a+b,0)}));
