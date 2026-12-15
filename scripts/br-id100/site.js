const catalog=document.querySelector('#catalog');
if(catalog){
const q=(new URLSearchParams(location.search).get('q')||'').slice(0,80);
const field=document.querySelector('input'),list=[...catalog.children],sort=document.querySelector('#sort');
let asc=false;
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function match(){
 let term=normalize(field.value.trim());for(const c of list)c.hidden=!normalize(c.textContent).includes(term);
 let n=list.filter(x=>!x.hidden).length;document.querySelector('#num').textContent=n;document.querySelector('#none').hidden=n>0;
}
field.value=q;field.addEventListener('input',match);match();
sort.onclick=()=>{asc=!asc;list.sort((a,b)=>(asc?1:-1)*a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent,document.documentElement.lang));catalog.append(...list);sort.textContent=asc?'Z → A':'A → Z'};
}
