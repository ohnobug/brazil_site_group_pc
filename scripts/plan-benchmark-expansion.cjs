/* Source inventory is evidence; generated portals keep their own markup and copy. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const root=path.resolve(__dirname,'..'),captureRoot=process.env.BENCHMARK_CAPTURE_ROOT||'E:/brazil_site_group/competitor-mirrors/2026-12-04';
const catalog=[1,2].flatMap(b=>require(`../src/generated/benchmark-batch${b}.json`));
const existing=require('../reports/benchmark-content-2026-12-04/articles.json');
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const stem=p=>p.replace(/^\//,'').replace(/\.html$/,'').replace(/\/$/,'');
const canonical=p=>p==='/'||p==='/index.html'?'/':p;
const groups={games:'Jogos',guides:'Guias práticos',concepts:'Glossário',comparisons:'Comparativos',mobile:'No celular',offers:'Condições e ofertas',help:'Ajuda e navegação',studios:'Estúdios',collections:'Coleções',editorial:'Revista'};
const plans=[],payload=[];
const explicitGames={pulso:['mahjong-ways','diner-delights','pinata-wins'],ritmo:['sweet-bonanza','sugar-rush','wild-bandito','gates-of-olympus','super-ace','aviamasters','mahjong-ways-2','money-coming'],trevo:['treasures-of-aztec','fortune-dragon','fortune-gems','big-bass-bonanza','charge-buffalo','boxing-king','starlight-princess','lucky-neko']};
for(const site of catalog){
 const sourceRoot=path.join(captureRoot,site.reference),manifest=JSON.parse(fs.readFileSync(path.join(sourceRoot,'_mirror/manifest.json'),'utf8'));
 const pages=manifest.pages.filter(p=>p.status===200&&p.file?.endsWith('.html')&&fs.existsSync(path.join(sourceRoot,p.file)));
 const byPath=new Map();for(const page of pages){const p=canonical(new URL(page.finalUrl||page.url).pathname);if(!byPath.has(p))byPath.set(p,page);}
 const raster=manifest.assets.filter(a=>a.status===200&&a.type?.startsWith('image/')&&!a.type.includes('svg'));
 const gameCandidates=raster.map(a=>{const s=path.basename(a.file).replace(/\.(?:webp|png|jpe?g)$/i,'').replace(/-(?:screen|banner|jogo)$/,'');return {key:s,asset:a};}).filter(g=>byPath.has('/'+g.key+'.html')||byPath.has('/jogos/'+g.key+'/'));
 const games=explicitGames[site.key]?explicitGames[site.key].map(key=>({key,asset:raster.find(a=>a.file.includes('/'+key+'/hero.'))||raster.find(a=>path.basename(a.file)===key+'-banner.webp')||raster.find(a=>path.basename(a.file)===key+'.webp')})):[...new Map(gameCandidates.map(g=>[g.key,g])).values()].filter(g=>!g.key.includes(site.reference.split('.')[0])&&!/^(?:app|login|registro|cadastro|download|bonus|plataforma|vip|jackpot|perfil|suporte|ajuda|privacidade|termos|deposito|recompensas|tarefas|ofertas|game-lobby|betef|1859bet)/.test(g.key));
 const correctNames={'jokers-jewels':'Joker’s Jewels','crazy-777':'Crazy777','the-dog-house':'The Dog House'};
 const gameNames=new Map(games.map(g=>[g.key,correctNames[g.key]||g.key.split('-').map(x=>x==='of'||x==='the'?x:x[0].toUpperCase()+x.slice(1)).join(' ')]));
 const entries=[];
 for(const [sourcePath,page] of byPath){
  const file=path.join(sourceRoot,page.file),html=fs.readFileSync(file,'utf8'),$=load(html);
  $('script,style,noscript,header,footer,nav,aside,form,button,iframe,[class*="related"],[class*="breadcrumb"]').remove();
  const article=$('article').first(),main=$('main').first();const scope=article.text().length>160?article:main.length?main:$('body');
  const headings=scope.find('h1,h2,h3').map((i,e)=>$(e).text().replace(/\s+/g,' ').trim()).get();
  const paragraphs=scope.find('p,li,td,dd').map((i,e)=>$(e).text().replace(/\s+/g,' ').trim()).get().filter(p=>p.length>25);
  const text=scope.text().replace(/\s+/g,' ').trim();
  const key=stem(sourcePath),gameKeys=games.filter(g=>key.includes(g.key)).sort((a,b)=>b.key.length-a.key.length).map(g=>g.key);
  let kind='guide',group='guides';
  if(sourcePath==='/'){kind='home';group='editorial';}
  else if(/^(?:termos|termos-de-uso|politica-de-privacidade|privacidade)$/.test(key)){kind='policy';group='help';}
  else if(games.some(g=>key===g.key||key==='jogos/'+g.key)){kind='game';group='games';}
  else if(/(?:-vs-|-ou-|versus|comparativ)/.test(key)){kind='comparison';group='comparisons';}
  else if(/^(?:pg|pg-soft|pragmatic|pragmatic-play|tada|tada-gaming|bgaming|spribe|provedor-|perfil-pg|perfil-pragmatic|perfil-spribe|perfil-tada)/.test(key)){kind='studio';group='studios';}
  else if(/^(?:jogos|todos-os-jogos|game-lobby|lobby|blog|noticias|artigos|revista|ranking|top-do-dia|panorama|selecao|gosta-de|jogos-parecidos|jogos-com)/.test(key)){kind='collection';group='collections';}
  else if(/^(?:termo-|glossario-|o-que-|entenda-|diferenca-)/.test(key)){kind='concept';group='concepts';}
  else if(/(?:celular|mobile|android|iphone|app|atalho|cache|notificac|tela-inicial|conexao|instalar|download)/.test(key)||/(?:^|[-/])ios(?:[-/]|$)/.test(key)){kind='mobile';group='mobile';}
  else if(/(?:bonus|promoc|oferta|cashback|vip|recompensa|tarefas|missoes|caixa-|roda-|roleta|check-in|fundo|colecao-gratuita|novo-usuario|presente|indique|agente)/.test(key)){kind='offer';group='offers';}
  else if(/(?:login|entrar|registro|registrar|cadastro|perfil|conta|senha|suporte|ajuda|atendimento|contato|feedback|segur|responsavel|pix|deposit|saque|pagament|carteira|golpe|reclam|licenc|chat|canal-|mensagen|verifica|limites|plataforma)/.test(key)){kind='help';group='help';}
  const inArticle=scope.find('img').map((i,e)=>$(e).attr('src')).get().filter(Boolean).filter(s=>!s.startsWith('data:'));
  const candidates=inArticle.map(src=>{if(/^https?:/.test(src))return raster.find(a=>a.url===src);const local=path.posix.normalize(path.posix.join(path.posix.dirname(page.file),src));return raster.find(a=>a.file===local);}).filter(Boolean);
  const isBrand=a=>/logo|icon|favicon|apple-touch|(?:^|\/)\d+[a-z]*-1\.(?:png|webp)/.test(a.file)||path.basename(a.file).replace(/\.[^.]+$/,'')===site.reference.split('.')[0];
  let image=candidates.find(a=>!isBrand(a));
  if(!image&&gameKeys.length)image=games.find(g=>g.key===gameKeys[0])?.asset;
  if(!image)image=raster.find(a=>!isBrand(a)&&/screen|hero|banner/.test(a.file))||games[0]?.asset||raster.find(a=>!isBrand(a));
  const old=existing.find(a=>a.siteId===site.id&&canonical(new URL(a.sourceUrl).pathname)===sourcePath);
  const articleId=sourcePath==='/'?'bench_full_home_'+site.key:old?.id||'bench_x_'+site.key+'_'+sha(sourcePath).slice(0,16);
  const entry={id:articleId,siteId:site.id,sourcePath,sourceUrl:page.url,sourceFile:page.file,sourceSha256:sha(html),sourceTitle:page.title||'',kind,group,gameKeys,gameNames:gameKeys.map(k=>gameNames.get(k)),imageFile:image?.file||'',imageSourceUrl:image?.url||'',sourceWords:text.split(/\s+/).filter(Boolean).length,existing:!!old&&sourcePath!=='/',slug:sourcePath==='/'?'inicio-da-biblioteca':old?.slug||slug(key).slice(0,180),aliases:old?['/guia/'+old.slug]:[]};
  entries.push(entry);payload.push({...entry,brand:site.name,domain:site.domain,sourceBrand:site.reference,headings,paragraphs:paragraphs.slice(0,32),sourceText:text.slice(0,20000)});
 }
 plans.push({siteId:site.id,key:site.key,name:site.name,domain:site.domain,reference:site.reference,capturedFiles:new Set(pages.map(p=>p.file)).size,targetSourcePaths:entries.length,groups,games:games.map(g=>({key:g.key,name:gameNames.get(g.key),imageFile:g.asset.file})),entries});
}
const report=path.join(root,'reports/benchmark-expansion-2026-12-07');fs.mkdirSync(report,{recursive:true});
fs.writeFileSync(path.join(report,'plan.json'),JSON.stringify(plans,null,2)+'\n');
fs.writeFileSync('E:/brazil_site_group/.codex-tmp/benchmark-expansion-source.json',JSON.stringify(payload,null,2)+'\n');
console.log(JSON.stringify(plans.map(s=>({site:s.name,sourcePages:s.capturedFiles,paths:s.targetSourcePaths,games:s.games.length,kinds:s.entries.reduce((m,e)=>(m[e.kind]=(m[e.kind]||0)+1,m),{})}))));
