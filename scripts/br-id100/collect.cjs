const fs=require('fs'),crypto=require('crypto'),hash=s=>crypto.createHash('sha256').update(s).digest('hex'),b='E:/brazil_site_group',o=b+'/reports/regional-100-2026-12-15',a=b+'/competitor-mirrors/2026-12-04',read=f=>JSON.parse(fs.readFileSync(f)),{load}=require(b+'/competitor-mirrors/tools/node_modules/cheerio');
const names='Caju Spins|Roleta Carioca|Giro de Jade|Slots da Onda|Rodada Doce|Tucano Gira|Pandeiro Bet|Trevo Spin|Giro Sabiá|Sorte no Giro|Roleta do Mar|Giro Pimenta|Jogada de Jade|Pitanga Spin|Ficha Carioca|Giros do Samba|Slots de Ouro|Giro no Cais|Giro Maroto|Rodada Carioca|Slots da Serra|Giro Maracujá|Casarão Slots|Giros do Caju|Ficha de Prata|Jandaia Spin|Giro Luar|Slots do Beco|Rodada de Ouro|Giro na Praia|Roleta de Jade|Jogada Praiana|Slots Pampa|Giro de Açaí|Arara em Jogo|Giro Sereia|Giro Selvagem|Ficha Verde|Giros da Mata|Ginga em Jogo|Giro Doce|Rodada Solar|Ciranda Spin|Giro Marinho|Rodada Caipira|Giro da Maré|Slots de Jade|Giro de Mel|Giro Capoeira|Caju em Jogo'.split('|');
const no=/^(vip|pg-soft|tada-gaming|pragmatic-play|baixe-o-app|ofertas|colecao-gratuita|novo-usuario|surpresa|recompensas|tarefas|jackpot|roda-da-sorte|agente-nacional|canal-telegram|todos-os-jogos|retorno-de-deposito|agencia|roleta-da-sorte|caixa-do-tesouro|game-lobby|bgaming|presente-diario|slots|ao-vivo|cartas|pescaria|crash|mini-jogos|torneios)$/;
const domains=fs.readFileSync(b+'/reports/domain-selection-100-2026-12-15/all-100.txt','utf8').trim().split(/\s+/);
const sources=read(o+'/inventory.json').map(s=>({...s,files:s.files.filter(([k,img])=>!no.test(k)&&fs.existsSync(a+'/'+s.d+'/'+img)&&fs.existsSync(a+'/'+s.d+'/'+k+'.html'))})).filter(s=>s.files.length>=8).sort((x,y)=>y.files.length-x.files.length||hash(x.d).localeCompare(hash(y.d))).slice(0,100);
const sites=[];
for(let t=0;t<100;t++){
const i=t%2?50+(t-1)/2:t/2,s=sources[t],dir=a+'/'+s.d+'/',domain=domains[i],key=domain.split('.')[0],name=names[i]||key.replace(/^(putar|reel|koin|spin|slot|kasino|gulung)/,'$1 ').replace(/(teratai|mahoni)spin/,'$1 spin').replace(/\b\w/g,c=>c.toUpperCase()),language=i<50?'pt-BR':'id-ID';
let items=[];for(const [k,im] of s.files.sort((x,y)=>hash(domain+x[0]).localeCompare(hash(domain+y[0])))){
const raw=fs.readFileSync(dir+k+'.html'),$=load(raw.toString());$('nav,header,footer,form,script,style,button,aside,iframe,svg').remove();let main=$('main').length?$('main'):$('body');
let text=main.find('p,li,td,th,h1,h2,h3,dd,dt').map((_,e)=>$(e).text().replace(/\s+/g,' ').trim()).get().filter(x=>x&&!/baixe|baixar|APK|cadastre|depósito|bônus de boas|cashback|saque|PIX|https?:|clique|jogar agora|app oficial/i.test(x)).join('\n').slice(0,4800);
if(text.length<80)continue;
let title=k.split('-').map(w=>['of','the','vs'].includes(w)?w:w[0].toUpperCase()+w.slice(1)).join(' ').replace(/^the /,'The ').replace('Jokers','Joker’s').replace('Captains','Captain’s').replace('Pinata','Piñata');
let pic=fs.readFileSync(dir+im);items.push({k,title,src:'https://'+s.d+'/'+k+'.html',im,sourceHash:hash(raw),imgHash:hash(pic),text});}
sites.push({i,name,domain,key,language,country:i<50?'BR':'ID',target:'217.216.112.216',reference:s.d,archivePages:s.n,items});console.log(t,s.d,items.length);
}
if(new Set(sites.map(x=>x.domain)).size!==100||new Set(sites.map(x=>x.reference)).size!==100)throw Error('mapping');
fs.writeFileSync(o+'/jobs.json',JSON.stringify(sites));
