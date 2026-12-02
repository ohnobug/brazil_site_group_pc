(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimer;function tell(message){const node=$('#toast');node.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.textContent='',5500);}
const keys={favorites:'jogonova:english:favorites:v1',learned:'jogonova:english:learned:v1',rate:'jogonova:english:rate:v1'};
const memory={};let storageOK=true;
function read(key,fallback=[]){try{const value=JSON.parse(localStorage.getItem(keys[key])||'null');return Array.isArray(fallback)?(Array.isArray(value)?value.filter(x=>typeof x==='string'&&/^[a-z0-9-]+$/.test(x)):fallback):(typeof value==='number'?value:fallback);}catch{storageOK=false;return memory[key]||fallback;}}
function store(key,value){memory[key]=value;try{localStorage.setItem(keys[key],JSON.stringify(value));}catch{storageOK=false;tell('Não foi possível salvar neste navegador. Suas alterações valem apenas nesta página.');}}
let favorites=new Set(read('favorites')),learned=new Set(read('learned'));
const sound='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m11 4-6 5H2v6h3l6 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';
const heart='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
const speaker=(text,label='Ouvir')=>`<button class="listen" type="button" data-speak="${escape(text)}" aria-label="${escape(label+': '+text)}">${sound}<span>${escape(label)}</span></button>`;
const card=w=>`<article class="word-card"><div class="word-card-top"><a href="/palavra/${w.slug}/" lang="en">${escape(w.word)}</a><button type="button" class="save" data-save="${w.slug}" aria-label="Salvar ${escape(w.word)}" aria-pressed="false">${heart}</button></div><span class="ipa" lang="en-fonipa">${escape(w.ipa)}</span><p>${escape(w.meaning)}</p><div class="word-card-bottom">${speaker(w.word)}<a class="text-link" href="/palavra/${w.slug}/">Estudar palavra</a></div></article>`;
let dictionary;function data(){if(!dictionary)dictionary=fetch('/dados/words.json').then(r=>{if(!r.ok)throw Error();return r.json();}).catch(e=>{dictionary=null;throw e;});return dictionary;}
function sync(){ $$('[data-saved-count]').forEach(n=>n.textContent=favorites.size);$$('[data-learned-count]').forEach(n=>n.textContent=learned.size);$$('[data-save]').forEach(b=>{const on=favorites.has(b.dataset.save);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'Remover dos favoritos: ':'Salvar palavra: ')+b.dataset.save.replaceAll('-',' '));});$$('[data-learned]').forEach(b=>{const on=learned.has(b.dataset.learned);b.setAttribute('aria-pressed',String(on));b.innerHTML=on?'✓ Palavra aprendida':'✓ Marcar como aprendida';});}
sync();
document.addEventListener('click',event=>{
 const save=event.target.closest('[data-save]');if(save){const slug=save.dataset.save;if(favorites.has(slug)){favorites.delete(slug);tell('Palavra removida dos favoritos.');}else{favorites.add(slug);tell('Palavra salva nos favoritos.');}store('favorites',[...favorites]);sync();if($('#personal-results'))renderPersonal();}
 const mark=event.target.closest('[data-learned]');if(mark){const slug=mark.dataset.learned;if(learned.has(slug)){learned.delete(slug);tell('Palavra removida da lista de aprendidas.');}else{learned.add(slug);tell('Mais uma palavra aprendida. Continue assim!');}store('learned',[...learned]);sync();}
 const speak=event.target.closest('[data-speak]');if(speak)say(speak.dataset.speak,speak);
});
const menu=$('.menu-toggle'),nav=$('#navigation');menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');nav.classList.toggle('open',open);});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav?.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Abrir menu');menu.focus();}});
window.addEventListener('storage',event=>{if(Object.values(keys).includes(event.key)){favorites=new Set(read('favorites'));learned=new Set(read('learned'));sync();if($('#personal-results'))renderPersonal();}});
let rate=read('rate',.85);if(![.6,.85].includes(rate))rate=.85;
const rateInput=$('#speech-rate');if(rateInput){rateInput.value=String(rate);rateInput.addEventListener('change',()=>{rate=Number(rateInput.value);store('rate',rate);});}
let currentSpeech=null;
async function say(text,button){
 if(!('speechSynthesis'in window)){tell('Este navegador não oferece leitura em voz alta. Você pode estudar pela transcrição IPA.');return;}
 const synth=window.speechSynthesis;let voices=synth.getVoices();
 if(!voices.length)voices=await new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;synth.removeEventListener('voiceschanged',finish);resolve(synth.getVoices());};synth.addEventListener('voiceschanged',finish);setTimeout(finish,1000);});
 const voice=voices.find(v=>/^en[-_]US$/i.test(v.lang))||voices.find(v=>/^en[-_]/i.test(v.lang));
 if(!voice){tell('Não há uma voz em inglês disponível neste aparelho. Ative uma voz em inglês nas configurações de fala.');return;}
 synth.cancel();if(currentSpeech){currentSpeech.removeAttribute('aria-busy');currentSpeech.classList.remove('speaking');}
 const utterance=new SpeechSynthesisUtterance(text);utterance.lang=voice.lang;utterance.voice=voice;utterance.rate=rate;
 currentSpeech=button;button.setAttribute('aria-busy','true');button.classList.add('speaking');
 const finish=()=>{button.removeAttribute('aria-busy');button.classList.remove('speaking');if(currentSpeech===button)currentSpeech=null;};
 utterance.onend=finish;utterance.onerror=event=>{finish();if(!['interrupted','canceled'].includes(event.error))tell('A voz não conseguiu iniciar. Tente novamente ou confira as configurações de fala.');};
 synth.speak(utterance);
}
window.addEventListener('pagehide',()=>window.speechSynthesis?.cancel());
const reveal=$('[data-reveal]');reveal?.addEventListener('click',()=>{const answer=$('#recall-answer');const show=answer.hidden;answer.hidden=!show;reveal.setAttribute('aria-expanded',String(show));reveal.textContent=show?'Ocultar significado':'Mostrar significado';});
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
if($('#search-results')){
 const q=new URLSearchParams(location.search).get('q')?.trim().slice(0,100)||'';$('#word-search').value=q;
 let results=[],limit=24;
 const render=()=>{$('#search-results').innerHTML=results.slice(0,limit).map(card).join('');$('#more-search').hidden=limit>=results.length;sync();};
 if(q){$('#search-status').textContent='Buscando palavras…';data().then(words=>{const n=normalize(q);const rank=w=>normalize(w.word)===n?3:w.meaning.split(';').some(x=>normalize(x.trim())===n)?2:normalize(w.word).startsWith(n)?1:0;results=words.filter(w=>normalize(w.word+' '+w.meaning).includes(n)).sort((a,b)=>rank(b)-rank(a)||a.word.localeCompare(b.word));$('#search-status').textContent=results.length?`${results.length.toLocaleString('pt-BR')} resultados para “${q}”.`:`Nenhuma palavra encontrada para “${q}”. Tente outra escrita ou procure pelo significado em português.`;render();}).catch(()=>{$('#search-status').textContent='Não foi possível carregar o vocabulário. Recarregue a página ou explore as letras.';});}
 $('#more-search').addEventListener('click',()=>{limit+=24;render();});
}
let personalType='favorites',personalLimit=24;
async function renderPersonal(){
 const target=$('#personal-results');if(!target)return;
 try{const all=await data(),selection=personalType==='favorites'?favorites:learned;const selected=all.filter(w=>selection.has(w.slug));
 $('#personal-status').textContent=selected.length?`${selected.length} ${selected.length===1?(personalType==='favorites'?'palavra favorita':'palavra aprendida'):(personalType==='favorites'?'palavras favoritas':'palavras aprendidas')} neste navegador.`:personalType==='favorites'?'Sua lista começa com uma palavra. Toque no coração de um verbete para salvar.':'Ainda não há palavras aprendidas. Abra uma palavra e marque quando se sentir confiante.';
 target.innerHTML=selected.slice(0,personalLimit).map(card).join('')+(selected.length?'':'<div class="empty"><a class="button" href="/vocabulario/">Escolher palavras</a></div>');
 $('#more-personal').hidden=personalLimit>=selected.length;sync();
 }catch{$('#personal-status').textContent='Não foi possível carregar suas palavras. Recarregue a página para tentar de novo.';}
}
if($('#personal-results')){renderPersonal();$$('[data-list]').forEach(b=>b.addEventListener('click',()=>{personalType=b.dataset.list;personalLimit=24;$$('[data-list]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));renderPersonal();}));$('#more-personal').addEventListener('click',()=>{personalLimit+=24;renderPersonal();});$('#clear-personal').addEventListener('click',()=>{if(!confirm('Apagar todas as palavras favoritas e aprendidas deste navegador?'))return;favorites.clear();learned.clear();store('favorites',[]);store('learned',[]);renderPersonal();tell('Suas listas foram apagadas.');});}
const quiz=$('#quiz');let pool=[],round=[],question=0,score=0,answered=false,answers=[];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function questionView(){answered=false;const w=round[question],alternatives=shuffle([w,...shuffle(pool.filter(x=>x.slug!==w.slug&&x.meaning!==w.meaning)).slice(0,3)]);
 quiz.innerHTML=`<div class="quiz-meta"><span>Pergunta ${question+1} de 10</span><span>${score} ${score===1?'acerto':'acertos'}</span></div><div class="quiz-word"><div><h2 tabindex="-1" lang="en">${escape(w.word)}</h2><span class="ipa" lang="en-fonipa">${escape(w.ipa)}</span></div>${speaker(w.word)}</div><p>Qual é o significado em português?</p><div class="quiz-options">${alternatives.map(x=>`<button type="button" data-answer="${x.slug}">${escape(x.meaning)}</button>`).join('')}</div><p class="quiz-feedback" role="status"></p><button class="button quiz-next" type="button" hidden>${question===9?'Ver resultado':'Próxima palavra'}</button>`;
 quiz.querySelector('h2').focus({preventScroll:true});
 quiz.querySelectorAll('[data-answer]').forEach(button=>button.addEventListener('click',()=>{if(answered)return;answered=true;const correct=button.dataset.answer===w.slug;if(correct)score++;answers.push({word:w,correct});
 quiz.querySelectorAll('[data-answer]').forEach(b=>{b.disabled=true;if(b.dataset.answer===w.slug)b.classList.add('correct');});if(!correct)button.classList.add('wrong');
 quiz.querySelector('.quiz-feedback').textContent=correct?'✓ Isso mesmo! '+w.word+' significa '+w.meaning+'.':'Vamos lembrar: '+w.word+' significa '+w.meaning+'.';
 const next=quiz.querySelector('.quiz-next');next.hidden=false;next.focus({preventScroll:true});
 }));
 quiz.querySelector('.quiz-next').addEventListener('click',()=>{if(!answered)return;question++;if(question<10)questionView();else resultView();});
}
function resultView(){quiz.innerHTML=`<div class="quiz-intro"><span class="eyebrow">PRÁTICA CONCLUÍDA</span><h2 tabindex="-1">Cada tentativa ensina.</h2><strong class="result-score">${score}/10</strong><p>${score===10?'Você acertou todas! Continue ampliando seu vocabulário.':'Agora você tem novas palavras para revisar. Volte a elas e tente novamente quando quiser.'}</p><div class="quiz-review"><ul>${answers.map(a=>`<li><a href="/palavra/${a.word.slug}/"><span>${a.correct?'✓':'Revisar:'} ${escape(a.word.word)}</span><span>${escape(a.word.meaning)}</span></a></li>`).join('')}</ul></div><button class="button" type="button" id="restart-quiz">Praticar de novo</button></div>`;quiz.querySelector('h2').focus({preventScroll:true});$('#restart-quiz').addEventListener('click',startQuiz);}
async function startQuiz(){quiz.setAttribute('aria-busy','true');try{const words=await data();pool=words.filter(w=>w.example&&w.meaning&&w.word.length<18);round=shuffle(pool).slice(0,10);question=0;score=0;answers=[];questionView();}catch{quiz.innerHTML='<h2>Não foi possível começar.</h2><p>Confira sua conexão e recarregue a página para tentar novamente.</p><a class="button" href="/praticar/">Tentar novamente</a>';}finally{quiz.removeAttribute('aria-busy');}}
$('#start-quiz')?.addEventListener('click',startQuiz);
if(!storageOK&&$('.local-note'))tell('O armazenamento está indisponível. As listas podem não ser preservadas ao fechar a página.');
})();
