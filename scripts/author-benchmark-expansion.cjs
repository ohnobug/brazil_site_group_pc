/* Original topic-based editorial writing; source routes/images supply the inventory. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {terms,intents}=require('./benchmark-editorial-knowledge.cjs');
const {topicFocus}=require('./benchmark-topic-focus.cjs');
const {glossaryFor}=require('./benchmark-glossary.cjs');
const gameContext=require('./benchmark-game-context.cjs');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'reports/benchmark-expansion-2026-12-07');
const plans=JSON.parse(fs.readFileSync(path.join(folder,'plan.json'),'utf8'));
const captured=JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/benchmark-expansion-source.json','utf8'));
const initial=require('../reports/benchmark-content-2026-12-04/articles.json');
const baseline=[1,2].flatMap(b=>require(`../reports/benchmark-batch${b}-2026-12-04/seed.json`).sites);
const esc=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const now=new Date().toISOString(),articles=[],categories=[],mediaLedger=[],runtime={};
// Keep the original /colecao/jogos and /colecao/guias categories recoverable.
const groupSlugs={games:'fichas-de-jogos',guides:'guias-praticos',concepts:'glossario',comparisons:'comparativos',mobile:'no-celular',offers:'condicoes-e-ofertas',help:'ajuda',studios:'estudios',collections:'colecoes',editorial:'revista'};
const profiles={
 nexo:['Jogos, regras e caminhos para entender a tela.','Um catálogo que aproxima cada título de seus guias, conceitos e comparações.'],
 arco:['Descubra jogos e aprenda no seu ritmo.','Explore fichas, caminhos de leitura e respostas para navegar com mais contexto.'],
 vela:['Guias para navegar e conferir informações.','Do celular à leitura de uma condição: encontre explicações organizadas por assunto.'],
 pulso:['Cada símbolo tem um contexto.','Jogos, recursos e dúvidas reunidos em uma biblioteca de consulta direta.'],
 brisa:['Um panorama de jogos e categorias.','Conheça os diferentes formatos e encontre os guias que explicam cada experiência.'],
 brilho:['Escolha um título. Conheça os detalhes.','Explore o catálogo e abra fichas que relacionam apresentação, recursos e regras.'],
 lua:['Um catálogo para ler com atenção.','Encontre jogos, compare assuntos e acompanhe o caminho entre uma dúvida e sua explicação.'],
 ritmo:['Regras, recursos e próximos caminhos.','Uma biblioteca de jogos e guias com atalhos por tema, categoria e tipo de leitura.'],
 trevo:['Um mapa para explorar jogos e conceitos.','Siga uma trilha de fichas, glossário e comparações para organizar a consulta.'],
 viva:['Jogos e ideias para uma leitura completa.','Catálogo, revista e perguntas frequentes conectados pelo assunto que você procura.']
};
const termFor=k=>/rtp|retorno-teorico/.test(k)?'rtp':/volatil/.test(k)?'volatilidade':/rng|aleator|melhor-horario|horario-pagante/.test(k)?'rng':/wild/.test(k)?'wild':/scatter/.test(k)?'scatter':/multiplicador/.test(k)?'multiplicador':/linhas|formas-de-ganhar|clusters/.test(k)?'linhas':/cascata/.test(k)?'cascata':/giros|rodadas-gratis/.test(k)?'giros':/maximo|ganho-max|premio-max/.test(k)?'maximo':/compra-de/.test(k)?'compra':/automatico|turbo/.test(k)?'autoplay':/provably/.test(k)?'provably':/carteira|saldo|pix|deposito|pagamento|saque/.test(k)?'carteira':/limites|autoexclusao|responsavel|pausas/.test(k)?'limites':/segur|fraude|golpe|senha|duas-etapas/.test(k)?'seguranca':/atualiz|versao|cache|nao-abre|conexao/.test(k)?'atualizacao':/bonus|recurso|recompensa|cashback/.test(k)?'bonus':/rolo|grade/.test(k)?'rolo':'simbolo';
const intentFor=e=>{
 const k=e.sourcePath;
 if(e.kind==='comparison')return e.gameNames.length===1&&/demo|treino|valendo/.test(k)?'demo':'compare';
 if(/boato|mito|melhor-horario|horario-pagante/.test(k))return 'myths';
 if(/erros/.test(k))return 'mistakes';
 if(/tema|historia|curiosidade|bastidores/.test(k))return 'visual';
 if(/analise|review|raio-x|vale-a-pena|e-para-voce|para-quem|por-que-faz|por-que-e-procurado/.test(k))return 'review';
 if(/rtp|volatil|ficha-tecnica|numeros|premio|o-que-paga|retorno-teorico/.test(k))return 'numbers';
 if(/banca|orcamento|pouco-saldo/.test(k))return 'budget';
 if(/sessao|primeiros-10|primeiros-giros|plano-de|roteiro/.test(k))return 'session';
 if(/demo|treino|valendo/.test(k))return 'demo';
 if(/como-encontrar|no-lobby|atalhos|jogos-parecidos|alternativas/.test(k))return 'discover';
 if(/baixar|download|instalar|instalacao|salvar-na-tela/.test(k))return 'install';
 if(e.kind==='mobile')return 'mobile';
 if(/login|entrar|registro|registrar|cadastro|perfil|conta/.test(k))return 'account';
 if(/pix|deposito|pagamento|saque|carteira/.test(k))return 'payments';
 if(/suporte|ajuda|atendimento|contato|feedback|reclam|chat/.test(k))return 'support';
 if(e.kind==='offer')return 'offers';
 if(/limites|pausas|responsavel|stop-loss/.test(k))return 'routine';
 if(/perguntas|duvidas|faq/.test(k))return 'faq';
 if(/recurso|mecanica|funciona|giros-gratis|simbolo/.test(k))return 'mechanics';
 return e.kind==='game'||/como-jogar|primeira-vez|guia-rapido|iniciantes/.test(k)?'start':'access';
};
const titleFor=(e,intent,term)=>{
 const names=e.gameNames,game=names[0]||'',k=e.sourcePath;
 if(e.kind==='home')return 'Explore a biblioteca '+e.brand;
 if(e.kind==='policy')return /privacidade/.test(k)?'Privacidade e dados de navegação':'Termos de uso da biblioteca';
 if(e.kind==='game')return game+': ficha de leitura e guias';
 if(e.kind==='comparison'&&names.length>1)return names[0]+' e '+names[1]+': diferenças para observar';
 if(e.kind==='studio'){const name=/pg/.test(k)?'PG Soft':/pragmatic/.test(k)?'Pragmatic Play':/tada/.test(k)?'TaDa Gaming':/bgaming/.test(k)?'BGaming':/spribe/.test(k)?'Spribe':'Estúdios';return name+': títulos e caminhos de consulta';}
 if(e.kind==='collection'){
  const months={janeiro:'janeiro',fevereiro:'fevereiro',marco:'março',abril:'abril',maio:'maio',junho:'junho',julho:'julho',agosto:'agosto',setembro:'setembro',outubro:'outubro',novembro:'novembro',dezembro:'dezembro'};
  const date=k.match(/(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)-(20\d\d)/);
  if(date)return 'Roteiro de leitura: '+months[date[1]]+' de '+date[2];
  if(/ranking|top/.test(k))return 'Destaques da biblioteca: títulos para conhecer';
  if(/jogos|lobby/.test(k)&&!game)return 'Catálogo de jogos e fichas';
  if(game)return 'Além de '+game+': leituras relacionadas';
  return /blog|revista|noticias|artigos/.test(k)?'Revista: guias e ideias por assunto':'Coleção temática: caminhos para explorar';
 }
 const labels={start:'primeiros passos para ler a interface',mechanics:'entenda a sequência dos recursos',visual:'tema, cenário e identidade visual',review:'como analisar a experiência',myths:'boatos, sinais e evidências',mistakes:'erros de interpretação e como evitá-los',faq:'perguntas para uma consulta mais clara',compare:'critérios para comparar as experiências',mobile:'controles e leitura no celular',install:'atalhos, instalação e origem do acesso',account:'conta, login e acesso com contexto',support:'como organizar uma dúvida de suporte',payments:'valores, estados e confirmação de operações',offers:'como conferir condições e restrições',routine:'organize pausas e tempo de consulta',budget:'valores, limites e decisões anteriores',discover:'como encontrar a ficha correta',demo:'demonstração e outros modos de uso',session:'um roteiro para acompanhar a tela',numbers:terms[term][0].toLowerCase(),access:'navegação e caminhos de consulta'};
 if(e.kind==='concept')return terms[term][0]+': significado e contexto';
 const specific=/checklist/.test(k)?'checklist para consultar a ficha':/rtp-oficial|numeros-oficiais/.test(k)?'como conferir a origem dos números':/rtp-e-volatilidade/.test(k)?'RTP e volatilidade: medidas diferentes':/premios|tabela-de-simbolos|o-que-paga/.test(k)?'como interpretar a tabela de símbolos':/ganho-maximo|premio-maximo/.test(k)?'como ler o limite indicado na ficha':/modo-automatico/.test(k)?'modo automático e controles de interrupção':/como-encontrar|no-lobby/.test(k)?'identifique o título no catálogo':/melhor-horario|horario-pagante/.test(k)?'por que um horário não prevê resultados':/banca-alta|banca-maior/.test(k)?'mais saldo não muda a regra de um sorteio':/banca-baixa|pouco-saldo/.test(k)?'leitura de valores sem promessas de recuperação':labels[intent];
 return game?game+': '+specific:specific.charAt(0).toUpperCase()+specific.slice(1);
};
const p=s=>'<p>'+esc(s)+'</p>',h=s=>'<h2>'+esc(s)+'</h2>';
for(const site of plans){
 const entries=[],newCategories=Object.entries(site.groups).map(([key,name])=>({id:'bench_cat_'+site.key+'_'+key,siteId:site.siteId,name,slug:groupSlugs[key],description:name+' · '+site.name}));
 categories.push(...newCategories);
 for(const original of site.entries){
  const e={...original,brand:site.name};
  if(e.kind==='comparison'&&!e.gameNames.length){const labels={'pg-soft':'PG Soft','pragmatic-play':'Pragmatic Play','tada-gaming':'TaDa Gaming','spribe':'Spribe','bgaming':'BGaming'};e.gameNames=Object.entries(labels).filter(([k])=>e.sourcePath.includes(k)).map(([,v])=>v);}
  const source=captured.find(s=>s.id===e.id),intent=intentFor(e),term=termFor(e.sourcePath.replace(/wild-(?:bandito|ace)/g,'')),focus=topicFocus(e),glossary=e.kind==='concept'?glossaryFor(e.sourcePath):(['mines','goal'].some(g=>e.gameKeys.includes(g))&&term==='simbolo'?glossaryFor('/o-que-e-minas.html'):null),baseTitle=titleFor(e,intent,term),seed=parseInt(hash(e.siteId+e.sourcePath).slice(0,8),16);
  let title=['home','game','policy','studio','concept','collection','comparison'].includes(e.kind)?baseTitle:focus.topic.replace(/^(.*?)( como | no celular| para | guia | tema | analise | review | rtp | ficha | checklist | recurso | duvidas | boatos | mitos | premios | banca | orcamento | ritmo | bastidores | primeiros | retorno | numeros | termos | pausas | atalhos | treino )/i,'$1: $2').replace(':  ',': ');
  if(glossary&&e.kind==='concept')title=glossary.name+': significado e consulta';
  if(e.kind==='collection'&&!/20\d\d/.test(e.sourcePath))title='Coleção: '+focus.topic;
  if(e.kind==='studio')title=baseTitle+(/iniciantes/.test(e.sourcePath)?' · primeira consulta':/perfil|provedor/.test(e.sourcePath)?' · perfil e documentação':' · catálogo de leituras');
  const theme=intents[intent],definition=glossary?[glossary.name,glossary.text,'Para conferir o contexto, identifique o produto, a edição e o documento que descreve a função. Um nome genérico não permite atribuir condições idênticas a produtos diferentes.','Uma consulta deve preservar a diferença entre a definição geral e sua aplicação concreta. Registre a condição que motivou a dúvida e volte à ficha correspondente antes de interpretar o exemplo.']:terms[term],game=e.gameNames[0],other=e.gameNames[1];
  const originalFact=gameContext[e.gameKeys[0]]||(game?initial.find(a=>a.siteId===site.siteId&&a.title.toLowerCase().includes(game.toLowerCase()))?.summary:'');
  const sourceRoot=path.join('E:/brazil_site_group/competitor-mirrors/2026-12-04',site.reference);
  const bytes=fs.readFileSync(path.join(sourceRoot,e.imageFile)),imageHash=hash(bytes),src='/benchmarks/source/'+site.key+'/'+imageHash.slice(0,16)+path.extname(e.imageFile);
  const imageTarget=path.join(root,'public',src);fs.mkdirSync(path.dirname(imageTarget),{recursive:true});if(!fs.existsSync(imageTarget))fs.writeFileSync(imageTarget,bytes);
  const intro=game?`${title}. A consulta reúne o contexto de ${game}, a identificação da edição e os pontos que merecem atenção ao acompanhar ${intent==='visual'?'sua apresentação visual':'as informações da tela'}.`:`${title}. Este guia da ${site.name} organiza a consulta em etapas e aproxima o assunto das informações que você pode conferir antes de seguir um caminho de navegação.`;
  let body=p(intro)+h(theme[0])+(seed%2?[theme[1],theme[2],theme[3]]:[theme[2],theme[1],theme[3]]).map(p).join('');
  body+=h(focus.heading)+p(focus.paragraph);
  if(originalFact)body+=h('Contexto de '+game)+p(originalFact);
  if(other)body+=h('Uma comparação com duas referências')+p(`A leitura coloca ${game} e ${other} lado a lado para observar critérios equivalentes. Confira o nome completo em cada ficha e compare somente informações que pertençam à edição descrita. Uma diferença de apresentação pode orientar uma preferência, mas não permite escolher previamente o resultado de uma rodada.`);
  if(other&&gameContext[e.gameKeys[1]])body+=p(gameContext[e.gameKeys[1]]);
  body+=h(definition[0])+p(definition[1])+p(definition[seed%2?2:3]);
  const checks=game?[`Identifique ${game} pelo nome completo e pela imagem da ficha.`,`Localize a explicação de ${definition[0].toLowerCase()} antes de comparar exemplos.`,`Registre a etapa que motivou a dúvida e retorne ao catálogo para consultar outro assunto.`]:['Confira o endereço e o título da página que você está consultando.','Separe a descrição de uma função e a confirmação de uma operação.','Use a categoria e a busca para encontrar uma explicação mais específica.'];
  body+=h('Um caminho de consulta')+'<ol>'+checks.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>';
  body+=h('Perguntas para continuar a leitura')+'<h3>'+esc(game?'Como evitar confundir '+game+' com outra edição?':'Como saber se a explicação se aplica à página atual?')+'</h3>'+p('Confira o nome completo, o endereço e o contexto da versão. Uma captura antiga ou uma explicação de outro produto pode mostrar elementos semelhantes com funções diferentes.')+'<h3>'+esc('Onde encontrar um assunto relacionado?')+'</h3>'+p(`A biblioteca ${site.name} reúne categorias, fichas e leituras relacionadas. Abra um assunto específico, compare o resumo com a sua dúvida e mantenha o caminho de retorno para a página anterior.`);
  if(e.kind==='collection')body=p('Esta é uma seleção editorial de caminhos de leitura, sem afirmar números de audiência, prêmios ou resultados de um período. O catálogo ajuda a aproximar títulos, conceitos e perguntas que podem ser consultados em conjunto.')+body;
  if(e.kind==='collection'){
   const candidates=site.entries.filter(r=>r.kind==='game'||r.kind==='guide'||r.kind==='concept'),start=seed%Math.max(1,candidates.length),chosen=Array.from({length:Math.min(6,candidates.length)},(_,i)=>candidates[(start+i*7)%candidates.length]);
   body+=h('Uma seleção para esta consulta')+'<ul>'+chosen.map((r,i)=>'<li><a href="'+esc(r.sourcePath)+'">'+esc(r.gameNames[0]||topicFocus(r).topic)+'</a>: '+esc(['identifique a apresentação antes de comparar regras','localize o termo que explica a dúvida','compare a legenda e o exemplo observado','acompanhe uma etapa de cada vez','confira a edição e o nome completo','retorne ao catálogo para ampliar o contexto'][i])+'.</li>').join('')+'</ul>';
  }
  if(e.kind==='studio')body+=h(/perfil|provedor/.test(e.sourcePath)?'Como consultar um perfil de estúdio':'Como explorar um catálogo por estúdio')+p(/perfil|provedor/.test(e.sourcePath)?'Um perfil reúne a identificação do responsável e os caminhos para consultar sua documentação. A relação entre nome do estúdio e nome do produto deve ser preservada, especialmente quando há continuações e edições diferentes. Um perfil editorial não confirma disponibilidade em uma plataforma específica.':'Uma coleção por estúdio aproxima fichas que podem compartilhar uma origem, mas não torna suas regras equivalentes. Abra o título completo, confira a edição e escolha a leitura relacionada ao recurso que motivou sua pergunta. A coleção organiza a navegação sem criar uma promessa sobre resultados.');
  if(e.kind==='home')body=p(profiles[site.key][1])+h('Uma biblioteca com diferentes pontos de partida')+p('Você pode começar pelo catálogo, por um termo do glossário ou pela pergunta que surgiu durante uma consulta. Cada tipo de página organiza o assunto de uma maneira: fichas aproximam os títulos de seus recursos, comparativos estabelecem critérios e guias apresentam uma sequência de leitura.')+h('Como organizar a consulta')+p('Escolha um assunto, confira a identificação da página e acompanhe os links relacionados quando precisar de mais contexto. A navegação não exige uma ordem obrigatória. O retorno ao catálogo e a busca permanecem disponíveis para iniciar outro caminho.')+h('O papel das imagens')+p('As imagens de referência ajudam a reconhecer jogos e assuntos. A legenda e as regras da edição continuam sendo necessárias para interpretar uma função. Um cenário, um personagem ou uma peça promocional não deve ser usado sozinho como explicação de uma condição.')+h('Informação e decisão')+p('Os conteúdos têm finalidade editorial. Eles não garantem resultados, não confirmam uma oferta ativa e não substituem o atendimento responsável por operações realizadas em outro serviço. Consulte as condições no destino correspondente antes de interpretar qualquer solicitação de dados ou de pagamento.');
  if(e.kind==='policy')body=/privacidade/.test(e.sourcePath)?h('Consulta e pesquisa')+p(`Os conteúdos da ${site.name} podem ser lidos sem criar uma conta. Quando você usa a busca, o termo informado faz parte do endereço da pesquisa e é utilizado para localizar leituras.`)+h('Estatísticas de navegação')+p('O portal utiliza um serviço de estatísticas para acompanhar visitas e páginas consultadas. A configuração de coleta identifica este domínio separadamente dos outros portais. Preferências de privacidade do navegador podem limitar o carregamento do recurso.')+h('Registros técnicos e links')+p('Informações técnicas necessárias à entrega das páginas podem constar nos registros do servidor. Um link externo leva a outro destino, que possui suas próprias condições de uso e de tratamento de dados. Confira o endereço antes de fornecer informações.')+h('Dados que não são solicitados para leitura')+p('O portal não exige senha, código de autenticação ou dados de pagamento para abrir estes guias. Se uma página externa solicitar essas informações, confirme sua identidade e sua finalidade antes de continuar.'):h('Finalidade editorial')+p(`A ${site.name} organiza fichas, conceitos e guias para consulta. Os textos explicam critérios de leitura e elementos de interface, sem garantir disponibilidade, resultados ou condições de serviços externos.`)+h('Uso das informações')+p('Uma explicação deve ser interpretada no contexto do título e da edição mencionados. Informações e apresentações podem mudar. Consulte a documentação do produto responsável quando precisar confirmar uma regra específica.')+h('Referências e imagens')+p('As imagens auxiliam a identificação dos assuntos e podem conter marcas de seus respectivos titulares. A presença de uma referência visual ou de um link não representa, por si só, operação conjunta ou confirmação de uma oferta.')+h('Navegação por outros destinos')+p('Ao sair do portal por um link, confira o endereço e as condições apresentadas no destino. Este conteúdo editorial não executa operações de conta, depósito ou retirada em nome de serviços externos.');
  const words=body.replace(/<[^>]+>/g,' ').replace(/&[^;]+;/g,' ').trim().split(/\s+/).length;
  const usefulSummary=e.kind==='home'?profiles[site.key][1]:e.kind==='game'&&originalFact?originalFact:glossary&&e.kind==='concept'?glossary.text:focus.paragraph;
  const article={id:e.id,siteId:site.siteId,title:title.slice(0,200),slug:e.slug||'inicio-da-biblioteca',categoryId:'bench_cat_'+site.key+'_'+e.group,summary:usefulSummary.split(/(?<=\.)\s+/).slice(0,2).join(' ').slice(0,600),body,language:'pt-BR',status:'ready',sourceUrl:e.sourceUrl,updatedAt:now};
  articles.push(article);
  entries.push({id:e.id,path:e.sourcePath,aliases:e.aliases,kind:e.kind,group:e.group,games:e.gameKeys,title:article.title,slug:article.slug,image:src,imageAlt:'Imagem de referência: '+(game||article.title),intent,term,focus:focus.heading,words,sourceWords:e.sourceWords});
  mediaLedger.push({siteId:site.siteId,domain:site.domain,articleId:e.id,sourceUrl:e.sourceUrl,captureFile:e.sourceFile,sourceSha256:e.sourceSha256,imageSourceUrl:e.imageSourceUrl,imageCaptureFile:e.imageFile,imageSha256:imageHash,src,words,sourceWords:e.sourceWords,contentSha256:hash(body),approach:'Original editorial sections written from a topic-specific knowledge bank; source prose is not copied.'});
 }
 runtime[site.siteId]={key:site.key,headline:profiles[site.key][0],intro:profiles[site.key][1],marker:'bench_full_home_'+site.key,groups:site.groups,entries,games:site.games.map(g=>{const game=entries.find(e=>e.kind==='game'&&e.games[0]===g.key),source=captured.find(e=>e.id===game?.id),provider=source?.sourceText.slice(0,350).match(/PG Soft|Pragmatic Play|TaDa Gaming|Spribe|BGaming|Hacksaw Gaming|Hacksaw|Play.n GO/i)?.[0]||'';return {key:g.key,name:g.name,path:game?.path||'',image:game?.image||'',provider};})};
}
const seed={version:1,sites:baseline,categories,articles,tasks:[],ads:[]};
fs.writeFileSync(path.join(folder,'seed.json'),JSON.stringify(seed,null,2)+'\n');
fs.writeFileSync(path.join(folder,'provenance.json'),JSON.stringify(mediaLedger,null,2)+'\n');
fs.writeFileSync(path.join(root,'src/generated/benchmark-expansion.json'),JSON.stringify(runtime,null,2)+'\n');
const audit={createdAt:now,sites:plans.length,sourcePages:plans.reduce((n,s)=>n+s.targetSourcePaths,0),articles:articles.length,sourceWords:mediaLedger.reduce((n,a)=>n+a.sourceWords,0),authoredWords:mediaLedger.reduce((n,a)=>n+a.words,0),uniqueBodies:new Set(mediaLedger.map(a=>a.contentSha256)).size,sourceImages:new Set(mediaLedger.map(a=>a.imageSha256)).size,perSite:plans.map(s=>({domain:s.domain,sourcePages:s.targetSourcePaths,authoredPages:articles.filter(a=>a.siteId===s.siteId).length,sourceWords:mediaLedger.filter(a=>a.siteId===s.siteId).reduce((n,a)=>n+a.sourceWords,0),authoredWords:mediaLedger.filter(a=>a.siteId===s.siteId).reduce((n,a)=>n+a.words,0)}))};
fs.writeFileSync(path.join(folder,'content-audit.json'),JSON.stringify(audit,null,2)+'\n');console.log(JSON.stringify(audit));
