const one=(s)=>document.querySelector(s), all=(s)=>[...document.querySelectorAll(s)];
const store=document.body.dataset.site+':reading';
const fetchList=()=>{try{return JSON.parse(localStorage.getItem(store)||'[]')}catch{return []}};
const save=one('[data-save]');
if(save){
 const sync=()=>{const yes=fetchList().includes(save.dataset.save);save.textContent=yes?save.dataset.remove:save.dataset.add;save.setAttribute('aria-pressed',String(yes))};
 save.onclick=()=>{const id=save.dataset.save;const list=new Set(fetchList());if(list.has(id))list.delete(id);else list.add(id);try{localStorage.setItem(store,JSON.stringify([...list]));sync()}catch{save.textContent=save.dataset.error}};
 sync()
}
const search=one('input[type=search]');
const update=()=>{
 const q=search?.value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()||'';
 const saved=one('[data-saved]')?fetchList():null;
 const rows=all('[data-doc]');
 rows.forEach(el=>el.hidden=(saved&&!saved.includes(el.dataset.doc))||!el.textContent.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q));
 if(one('[data-none]'))one('[data-none]').hidden=rows.some(el=>!el.hidden);
};
if(search)search.addEventListener('input',update);
window.addEventListener('pageshow',update);update();
if(one('[data-saved]'))window.addEventListener('storage',update);
const controls=all('[data-selector]');
if(controls.length){
 const params=new URLSearchParams(location.search);
 const refresh=()=>{
  const chosen=controls.map(c=>c.value);
  controls.forEach((c,i)=>{
   Array.from(c.options).forEach(o=>o.disabled=o.value===chosen[1-i]);
   const clone=document.getElementById('slot-'+chosen[i]).content.cloneNode(true);
   one('[data-column="'+i+'"]').replaceChildren(clone);
  });
  all('[data-refs]').forEach(a=>a.hidden=!chosen.some(k=>a.dataset.refs.split(' ').includes(k)));
 };
 controls.forEach((c,i)=>{
  if(Array.from(c.options).some(o=>o.value===params.get(i?'b':'a')))c.value=params.get(i?'b':'a');
  c.onchange=refresh
 });
 if(controls[0].value===controls[1].value)controls[1].selectedIndex=(controls[0].selectedIndex+1)%controls[0].length;
 refresh()
}
const tones=one('[data-gray]');
if(tones)tones.onclick=()=>{
 const active=tones.getAttribute('aria-pressed')!=='true';
 tones.setAttribute('aria-pressed',String(active));
 tones.textContent=active?tones.dataset.color:tones.dataset.gray;
};
