import type sourceHome from './generated/farol-home.json';
import sources from './generated/farol-sources.json';
import type { PublicArticle } from '../shared/types/content';

type Offer = typeof sourceHome.offers[number];
type Guide = typeof sourceHome.guides[number];
export const referenceSources: Record<string, string> = sources;
export const guideGroups = [
  {id:'comparacao',title:'Como comparar',description:'Critérios para conhecer e comparar os serviços.',href:'/guias/brazil'},
  {id:'bonus',title:'Bônus e condições',description:'Requisitos, percentuais e limites das promoções.',href:'/guias/bonus'},
  {id:'giros',title:'Rodadas grátis',description:'Quantidade de rodadas, jogos participantes e prazos.',href:'/guias/giros-gratis'},
  {id:'sem-deposito',title:'Sem depósito',description:'Elegibilidade e condições além do valor anunciado.',href:'/guias/bonus-sem-deposito'},
  {id:'pagamentos',title:'Pagamentos',description:'Métodos, moedas, verificação e limites de movimentação.',href:'/guias/metodos-de-pagamento'},
  {id:'jogos',title:'Jogos e fornecedores',description:'Formatos, estúdios e regras de cada título.',href:'/guias/caca-niqueis'},
  {id:'perfis',title:'Perfis e novidades',description:'Informações do catálogo e pontos para verificar.',href:'/guias/novos-cassinos'},
];
export const normalized = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function groupFor(path: string) {
  if (/rodadas|giros|free-spins/.test(path)) return 'giros';
  if (/sem-deposito|no-deposit/.test(path)) return 'sem-deposito';
  if (/bonus/.test(path)) return 'bonus';
  if (/pagamento|visa|trustly|skrill|revolut|pix|payz|neteller|muchbetter|mifinity|mastercard|google-pay|astropay|crypto|apple-pay/.test(path)) return 'pagamentos';
  if (/caca-niqueis|gaming|askmeslot|gamzix|neko-games|spinoro|splitthepot|simpleplay/.test(path)) return 'jogos';
  if (/casino|arcanebet|novos-cassinos/.test(path)) return 'perfis';
  return 'comparacao';
}
const content: Record<string,{heading:string;text:string}[]> = {
 'comparacao':[{heading:'Comece pela identificação',text:'Confira quem opera o serviço, o domínio e os canais de atendimento. Um nome conhecido ou uma interface em português não substitui a verificação das informações oficiais.'},{heading:'Use os mesmos critérios',text:'Leia regras, limites de movimentação, suporte e funcionamento no celular. Compare os pontos verificáveis de cada serviço e guarde as condições consultadas.'},{heading:'Compare sem pressa',text:'Uma posição no catálogo não garante um resultado. Confira disponibilidade e elegibilidade antes de compartilhar documentos ou valores.'}],
 'bonus':[{heading:'Leia além do percentual',text:'Um percentual depende do valor elegível e pode ter um teto. Confira o depósito mínimo, os meios de pagamento participantes e se a ativação exige um código.'},{heading:'Entenda os requisitos de apostas',text:'Verifique sobre qual saldo o requisito é calculado, quais jogos contribuem e qual é a aposta máxima. Esses pontos devem ser lidos em conjunto com o prazo.'},{heading:'Confira o que pode ser sacado',text:'Saldo promocional e saldo em dinheiro podem ter tratamentos diferentes. Leia os limites de conversão, as verificações e as regras de cancelamento antes de aceitar.'}],
 'giros':[{heading:'Quantidade não conta toda a história',text:'Confira o valor por rodada, os títulos participantes e a forma de liberação. Um pacote pode ser distribuído por dias e não estar disponível de uma só vez.'},{heading:'Validade e tratamento dos resultados',text:'Consulte a data de expiração, os requisitos aplicáveis aos resultados e possíveis limites de conversão. Rodadas promocionais não equivalem automaticamente a dinheiro para saque.'},{heading:'Elegibilidade da oferta',text:'Verifique se a promoção exige conta nova, depósito, código ou verificação de identidade. Leia os termos específicos do pacote consultado.'}],
 'sem-deposito':[{heading:'O que a condição descreve',text:'Sem depósito se refere à ativação de uma promoção. Ainda podem existir condições de identificação, prazo, jogos elegíveis e movimentação de resultados.'},{heading:'Antes de usar um código',text:'Confira a origem do código, a validade, os critérios de participação e os limites. Nunca forneça uma senha ou efetue um pagamento a alguém que prometa liberar um bônus.'},{heading:'Entenda os limites de retirada',text:'Créditos promocionais podem ter regras de conversão e saque próprias. Consulte os termos do operador; não trate um valor anunciado como dinheiro já disponível.'}],
 'pagamentos':[{heading:'Depósito e saque são verificações diferentes',text:'A presença de um meio de pagamento em uma lista não comprova que ele pode ser usado nas duas direções. Confira disponibilidade, limites e titularidade em cada operação.'},{heading:'Moeda, prazo e custo',text:'Consulte a moeda da conta, possíveis conversões, taxas e tempo de processamento. O prazo de análise de uma retirada pode ser diferente do tempo da transferência.'},{heading:'Proteja seus dados',text:'Use apenas os canais oficiais. Não compartilhe senhas ou códigos de autenticação e guarde os comprovantes das operações.'}],
 'jogos':[{heading:'Identifique o jogo e sua versão',text:'O nome de um estúdio ajuda a identificar um título, mas não descreve todas as suas regras. Confira a versão, os valores por rodada e os recursos que alteram o custo.'},{heading:'Leia as regras publicadas',text:'Procure a tabela de pagamentos e as informações disponíveis no próprio jogo. Modelos de retorno de longo prazo não preveem o resultado de uma sessão individual.'},{heading:'Disponibilidade e limites pessoais',text:'Um jogo pode não estar disponível em todos os serviços ou regiões. Defina limites antes de participar e faça pausas ao longo da sessão.'}],
 'perfis':[{heading:'O que o catálogo apresenta',text:'Os perfis organizam as informações disponíveis sobre cada serviço. Imagens e valores de referência não garantem disponibilidade, autorização ou elegibilidade.'},{heading:'O que conferir diretamente',text:'Identifique a empresa, leia as condições das promoções e confira os canais de suporte. Consulte limites e verificações antes de fornecer dados ou movimentar valores.'},{heading:'Sua decisão precisa de contexto',text:'Não escolha apenas pela aparência ou por um valor em destaque. Compare as condições e respeite seus limites de tempo e gastos.'}],
};
export function guidePage(guide: Guide, offers: Offer[], guides: Guide[]) {
 const id=groupFor(guide.path); const group=guideGroups.find(g=>g.id===id)!;
 const slug=guide.path.split('/').pop()!;
 let matching=offers;
 if (id==='giros') { const count=slug.match(/^(\d+)-rodadas/); matching=offers.filter(o=>new RegExp((count ? '\\b'+count[1]+'\\s+' : '\\b\\d+\\s+')+'(?:rodadas|giros)').test(normalized(o.bonus+' '+o.facts.join(' ')))); }
 else if(id==='sem-deposito') matching=offers.filter(o=>/sem deposito|no cadastro|no registro/.test(normalized(o.bonus)));
 else if(id==='bonus') {const percent=slug.match(/bonus-de-cassino-(\d+)/); matching=offers.filter(o=>percent ? new RegExp('\\b'+percent[1]+'%').test(o.bonus+' '+o.facts.join(' ')) : /%|bonus/i.test(normalized(o.bonus)));}
 else if(id==='pagamentos') matching=offers.filter(o=>slug==='metodos-de-pagamento' ? /pix|pagamento/i.test(o.facts.join(' ')) : normalized(o.facts.join(' ')).includes(slug.replaceAll('-',' ')));
 else if(id==='jogos') matching=[];
 return {...guide,group,sections:content[id]!.map((s,i)=>({...s,id:'leitura-'+(i+1)})),offers:matching,related:guides.filter(g=>g.path!==guide.path&&groupFor(g.path)===id).slice(0,8),faq:[{q:'As informações garantem que uma oferta está disponível?',a:'Não. As condições e a elegibilidade são definidas pelo operador e podem mudar. Confira os detalhes diretamente na origem.'},{q:'O Farol dos Slots recebe apostas ou depósitos?',a:'Não. O portal organiza informações e conteúdos editoriais. Não abrimos contas de jogo nem processamos pagamentos.'},{q:'Onde posso encontrar orientações sobre limites?',a:'Consulte a página de jogo responsável e as ferramentas de pausa e limites oferecidas pelo serviço escolhido.'}]};
}
export function sourcePath(article: PublicArticle) {
 try {const url=new URL(article.sourceUrl || ''); if(url.protocol!=='https:'||url.hostname!=='zamsino.com') return undefined;return Object.entries(referenceSources).find(([,source])=>new URL(source).pathname.replace(/\/$/,'')===url.pathname.replace(/\/$/,''))?.[0];}catch{return undefined;}
}
