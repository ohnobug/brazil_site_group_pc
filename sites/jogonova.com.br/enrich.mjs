import fs from 'node:fs';
import path from 'node:path';
const root=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1'));
const definitions=`advertising|publicidade; propaganda
all right|tudo bem; certo
amongst|entre; no meio de
anger|raiva; ira
angrily|com raiva
annoyed|irritado; aborrecido
appoint|nomear; designar
approving|que demonstra aprovação
armed|armado
ashamed|envergonhado
attached|preso; anexado; apegado
awake|acordado; despertar
award|prêmio; premiar
awkwardly|de maneira desajeitada
bored|entediado
brand|marca
breathing|respiração; respirando
brightly|de forma brilhante
broadly|de modo geral; amplamente
businesswoman|empresária
carelessly|sem cuidado
chairwoman|presidente de uma reunião ou organização
cheerfully|alegremente
climbing|escalada; subindo
confused|confuso
confusing|que causa confusão
congratulations|parabéns
consist of|consistir em; ser composto de
cooker|fogão
cooking|culinária; cozinhando
cope|lidar com uma situação difícil
could|podia; poderia
crowded|lotado; cheio de pessoas
crucial|crucial; muito importante
curly|cacheado; encaracolado
data|dados
deserted|deserto; abandonado
determined|determinado; decidido
disappointed|decepcionado
disgusted|enojado; indignado
driving|direção de um veículo; dirigindo
embarrassed|constrangido; envergonhado
embarrassing|constrangedor
encouragement|incentivo; encorajamento
engaged|noivo; ocupado; envolvido
engineering|engenharia
entitle|dar direito a; intitular
etc|etcétera; e assim por diante
exam|prova; exame
excited|animado; empolgado
firmly|firmemente
fridge|geladeira
frightened|assustado
frightening|assustador
gamble|apostar; aposta
gently|suavemente; com delicadeza
genuinely|sinceramente; de verdade
goods|mercadorias; bens
grand|grandioso; importante
groceries|compras de supermercado
grocery|mercearia; produto de supermercado
hunting|caça; caçando
ice cream|sorvete
importantly|de maneira importante
independence|independência
indoor|de ambiente interno
indoors|dentro de casa; em ambiente fechado
instance|exemplo; caso
interested|interessado
invest|investir
irritate|irritar
irritated|irritado
irritating|irritante
jewellery|joias
junior|mais jovem; de nível inicial
kilometer|quilômetro
knitting|tricô; tricotando
labor|trabalho; mão de obra
latter|o último de dois mencionados
leading|principal; de destaque
least|o menor; menos
lightly|levemente
limited|limitado
living|vivo; modo de vida
mall|shopping; centro comercial
manufacturer|fabricante
marketing|marketing; divulgação comercial
mate|companheiro; colega
maths|matemática
me|me; mim
media|mídia; meios de comunicação
membership|associação; condição de membro
meter|metro; medidor
mid-|prefixo que indica meio ou metade
missing|desaparecido; que falta
mixed|misturado; variado
morally|moralmente
newly|recentemente
occupied|ocupado
oddly|de maneira estranha
off|desligado; afastado
ok|tudo bem; certo
onto|para cima de; sobre
organized|organizado
outdoors|ao ar livre
packaging|embalagem
pan|panela; frigideira
partnership|parceria
penny|unidade monetária; centavo em certos contextos
photocopy|fotocópia; fazer uma cópia
physically|fisicamente
politically|politicamente
producer|produtor
prospect|perspectiva; possibilidade
publishing|publicação; setor editorial
pupil|aluno; pupila
qualified|qualificado; habilitado
racing|corrida; competindo
reading|leitura; lendo
reception|recepção
regarding|a respeito de
relaxed|relaxado; tranquilo
relaxing|relaxante
rely|confiar; depender
remarkably|de maneira notável
repeated|repetido
reservation|reserva
resident|morador; residente
resort|local de férias; recorrer
revise|revisar
roughly|aproximadamente; de maneira brusca
rudely|de maneira grosseira
running|corrida; correndo
sailing|navegação à vela
scared|assustado; com medo
score|pontuação; marcar pontos
secretly|em segredo
separated|separado
sewing|costura; costurando
shaped|com determinado formato
shiny|brilhante
shocked|chocado
shocking|chocante
shopping|compras
shortly|em breve
singing|canto; cantando
skilled|habilidoso; qualificado
smoking|ato de fumar; fumando
software|programa de computador
sorry|desculpe; arrependido
spicy|picante; apimentado
spite|maldade; desejo de contrariar
strangely|estranhamente
stressed|estressado; acentuado
stretch|esticar; alongamento
suffering|sofrimento; sofrendo
suited|adequado; apropriado
supermarket|supermercado
surprised|surpreso
surrounding|ao redor; circundante
survey|pesquisa; levantamento
swimming|natação; nadando
swollen|inchado
tackle|enfrentar; lidar com
teaching|ensino; ensinando
tend|tender a; cuidar de
terribly|terrivelmente; muito
theater|teatro
theirs|deles; delas
thinking|pensamento; pensando
threatening|ameaçador
timetable|horário; cronograma
tire|pneu; cansar
tiring|cansativo
trading|comércio; negociação
training|treinamento
unemployed|desempregado
unemployment|desemprego
unexpected|inesperado
unfairly|injustamente
unfriendly|pouco amigável
unhappiness|infelicidade
unimportant|sem importância
unreasonable|irracional; injustificável
unwilling|sem disposição; relutante
upside down|de cabeça para baixo
waitress|garçonete
warmth|calor; carinho
washing|lavagem; lavando
wedding|casamento; cerimônia de casamento
winning|vencedor; ganhando
wooden|de madeira
working|trabalhando; em funcionamento
worried|preocupado
would|auxiliar usado para hipóteses, pedidos e hábitos passados
yours|seu; sua; seus; suas
college|faculdade
actually|na verdade; de fato
pretend|fingir
parents|pais
library|biblioteca
push|empurrar
pull|puxar
bus|ônibus
train|trem; treinar
file|arquivo; arquivar
girl|menina; garota
computer|computador
phone|telefone; telefonar
book|livro; reservar
learn|aprender
hello|olá
about|sobre; a respeito de
beautiful|bonito; belo
friend|amigo; amiga
work|trabalho; trabalhar
travel|viajar; viagem
water|água
coffee|café
house|casa
home|lar; casa
help|ajuda; ajudar
happy|feliz
knowledge|conhecimento
language|idioma; linguagem
practice|prática; praticar
welcome|bem-vindo; dar boas-vindas
world|mundo
yes|sim
zone|zona; área`;
const overrides=Object.fromEntries(definitions.split('\n').map(l=>l.split('|')));
const examples=`about|Let's talk about your trip.|Vamos conversar sobre sua viagem.
ability|Practice can improve your ability.|A prática pode melhorar sua habilidade.
abroad|She wants to study abroad.|Ela quer estudar no exterior.
accept|We accept payment by card.|Aceitamos pagamento com cartão.
afternoon|I study English in the afternoon.|Eu estudo inglês à tarde.
airport|The bus stops at the airport.|O ônibus para no aeroporto.
always|I always carry a bottle of water.|Eu sempre levo uma garrafa de água.
answer|Do you know the answer?|Você sabe a resposta?
apple|There is an apple in my bag.|Há uma maçã na minha bolsa.
ask|Can I ask a question?|Posso fazer uma pergunta?
beautiful|The beach is beautiful today.|A praia está linda hoje.
because|I am learning because I love languages.|Estou aprendendo porque adoro idiomas.
book|This book is in English.|Este livro está em inglês.
breakfast|We have breakfast at seven.|Tomamos café da manhã às sete.
bus|Which bus goes to the center?|Qual ônibus vai para o centro?
buy|I need to buy a ticket.|Preciso comprar uma passagem.
coffee|Can I have a coffee, please?|Pode me trazer um café, por favor?
come|Come and sit with us.|Venha se sentar com a gente.
day|Have a good day!|Tenha um bom dia!
different|Let's try a different way.|Vamos tentar de um jeito diferente.
eat|What would you like to eat?|O que você gostaria de comer?
English|I practice English every day.|Eu pratico inglês todos os dias.
family|My family lives in Brazil.|Minha família mora no Brasil.
food|The food here is delicious.|A comida daqui é deliciosa.
friend|My friend speaks Portuguese.|Minha amiga fala português.
go|Let's go to the park.|Vamos ao parque.
good|That is a good idea.|Essa é uma boa ideia.
happy|I am happy to see you.|Estou feliz em ver você.
help|Could you help me, please?|Você poderia me ajudar, por favor?
home|I am going home now.|Estou indo para casa agora.
house|Their house is near the station.|A casa deles fica perto da estação.
important|It is important to listen carefully.|É importante ouvir com atenção.
job|She has a new job.|Ela tem um novo emprego.
know|Do you know this word?|Você conhece esta palavra?
knowledge|Reading helps you build knowledge.|A leitura ajuda a desenvolver conhecimento.
language|Which language do you speak?|Qual idioma você fala?
learn|I want to learn something new.|Quero aprender algo novo.
listen|Listen to the word and repeat.|Ouça a palavra e repita.
love|I love learning new things.|Adoro aprender coisas novas.
money|How much money do I need?|De quanto dinheiro eu preciso?
morning|Good morning! How are you?|Bom dia! Como você está?
need|I need a little more time.|Preciso de um pouco mais de tempo.
new|I learn a new word every day.|Aprendo uma palavra nova todos os dias.
open|Is the museum open today?|O museu está aberto hoje?
people|Many people study here.|Muitas pessoas estudam aqui.
please|Two tickets, please.|Duas passagens, por favor.
practice|A little practice helps every day.|Um pouco de prática ajuda todos os dias.
question|I have a question about this word.|Tenho uma pergunta sobre esta palavra.
read|I read before I go to sleep.|Eu leio antes de dormir.
remember|Do you remember her name?|Você se lembra do nome dela?
school|The school is near my house.|A escola fica perto da minha casa.
small|I would like a small coffee.|Eu gostaria de um café pequeno.
speak|Could you speak more slowly?|Você poderia falar mais devagar?
study|We study together on Mondays.|Estudamos juntos às segundas-feiras.
thank|I want to thank you for your help.|Quero agradecer pela sua ajuda.
time|What time does the class start?|A que horas a aula começa?
today|What are you learning today?|O que você está aprendendo hoje?
travel|I want to travel around Brazil.|Quero viajar pelo Brasil.
understand|I understand the question.|Eu entendo a pergunta.
use|Can I use your phone?|Posso usar seu telefone?
visit|We want to visit the museum.|Queremos visitar o museu.
water|A glass of water, please.|Um copo de água, por favor.
welcome|Welcome to our home.|Seja bem-vindo à nossa casa.
where|Where is the nearest station?|Onde fica a estação mais próxima?
work|I work from home.|Eu trabalho de casa.
world|We can learn about the world.|Podemos aprender sobre o mundo.
year|She moved here last year.|Ela se mudou para cá no ano passado.
yes|Yes, I would love to join you.|Sim, eu adoraria ir com vocês.
young|He learned to swim when he was young.|Ele aprendeu a nadar quando era jovem.
zone|This is a quiet zone.|Esta é uma área de silêncio.
actually|Actually, I live in Recife.|Na verdade, eu moro em Recife.
library|I borrow books from the library.|Eu pego livros emprestados na biblioteca.
college|My sister is at college.|Minha irmã está na faculdade.
pretend|Let's pretend we are at the airport.|Vamos fingir que estamos no aeroporto.
push|Push the door to open it.|Empurre a porta para abri-la.
pull|Pull the handle gently.|Puxe a maçaneta com cuidado.
ice cream|Would you like some ice cream?|Você gostaria de um pouco de sorvete?
all right|Is everything all right?|Está tudo bem?`;
const usage=Object.fromEntries(examples.split('\n').map(l=>{const [w,en,pt]=l.split('|');return [w.toLowerCase(),{en,pt}];}));
const ipaFix={'all right':'/ɔl ˈɹaɪt/','consist of':'/kənˈsɪst əv/','ice cream':'/ˈaɪs kɹim/','jewellery':'/ˈdʒuəlɹi/','maths':'/mæθs/','mid-':'/mɪd/','offence':'/əˈfɛns/','upside down':'/ˌʌpˈsaɪd daʊn/'};
const words=JSON.parse(fs.readFileSync(path.join(root,'data','words.json'),'utf8'));
const supplements=[['a','/ə/, /eɪ/','um; uma'],['an','/ən/, /æn/','um; uma (antes de som de vogal)'],['I','/aɪ/','eu'],['be','/bi/','ser; estar'],['am','/æm/, /əm/','sou; estou (usado com I)'],['is','/ɪz/','é; está'],['are','/ɑɹ/, /ɚ/','são; estão; é; está (com you, we e they)'],['was','/wɑz/, /wəz/','era; estava; foi'],['were','/wɝ/, /wɚ/','eram; estavam; foram'],['and','/ænd/, /ən/','e'],['the','/ðə/, /ði/','o; a; os; as'],['on','/ɑn/','em cima de; sobre; ligado'],['at','/æt/, /ət/','em; a (local ou horário específico)'],['we','/wi/','nós'],['thank you','/ˈθæŋk ju/','obrigado; obrigada'],['English','/ˈɪŋɡlɪʃ/','inglês'],['Portuguese','/ˌpɔɹtʃəˈɡiz/','português'],['Brazil','/bɹəˈzɪl/','Brasil']];
for(const [word,ipa,meaning] of supplements){if(!words.some(w=>w.slug===word.toLowerCase().replaceAll(' ','-')))words.push({word,slug:word.toLowerCase().replaceAll(' ','-'),letter:word[0].toUpperCase(),meaning,ipa,pos:'',dictionary:false,editorial:true,reference:null});}
Object.assign(overrides,Object.fromEntries(`appointment|compromisso; horário marcado; nomeação
basic|básico
box|caixa; boxear
breakfast|café da manhã
camp|acampamento; acampar
confident|confiante
dare|ousar; ter coragem de
emerge|surgir; emergir
grow|crescer; cultivar
happen|acontecer
lift|levantar; elevador
perform|realizar; executar; apresentar
pink|rosa; cor-de-rosa
powder|pó
refuse|recusar; rejeitar
reject|rejeitar; recusar
relate|relacionar; contar
remind|lembrar alguém de algo
retire|aposentar-se
rise|subir; aumentar; levantar-se
sink|afundar; pia
staff|equipe; funcionários
stand|ficar de pé; suportar; estande
stop|parar; parada
sufficiently|suficientemente; em quantidade suficiente
use|usar; uso
wait|esperar; aguardar
withdraw|retirar; sacar; desistir
good|bom; boa
need|precisar; necessidade
please|por favor; agradar
thank|agradecer
time|tempo; hora; vez
question|pergunta; questão
different|diferente
accept|aceitar
afternoon|tarde
airport|aeroporto
always|sempre
answer|resposta; responder
apple|maçã
ask|perguntar; pedir
because|porque
buy|comprar
come|vir
day|dia
eat|comer
family|família
food|comida; alimento
go|ir
important|importante
job|emprego; trabalho
know|saber; conhecer
listen|ouvir com atenção
love|amar; amor
money|dinheiro
morning|manhã
new|novo
open|abrir; aberto
people|pessoas
read|ler
remember|lembrar-se
school|escola
small|pequeno
speak|falar
study|estudar; estudo
today|hoje
understand|entender
visit|visitar; visita
where|onde
year|ano
young|jovem`.split('\n').map(l=>l.split('|'))));
for(const w of words){w.meaning=overrides[w.word.toLowerCase()]||w.meaning;w.ipa=ipaFix[w.word.toLowerCase()]||w.ipa;w.example=usage[w.word.toLowerCase()]||null;
 w.meaning=w.meaning.replace(/\bcomboio\b/g,'trem').replace(/\bautocarro\b/g,'ônibus').replace(/\brapariga\b/g,'garota').replace(/\bficheiro\b/g,'arquivo').replace(/\bpequeno-almoço\b/g,'café da manhã').replace(/\btelemóvel\b/g,'celular').replace(/\becrã\b/g,'tela');
 if(!w.meaning||!w.ipa)throw Error('Incomplete entry: '+w.word);
}
words.sort((a,b)=>a.word.toLowerCase().localeCompare(b.word.toLowerCase()));
fs.writeFileSync(path.join(root,'data','words.json'),JSON.stringify(words,null,2));
console.log(JSON.stringify({words:words.length,examples:words.filter(w=>w.example).length,incomplete:0}));
