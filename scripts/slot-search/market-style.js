(() => {
  'use strict';
  const tag = document.currentScript;
  if (!tag || !['/', '/index.html'].includes(location.pathname)) return;
  const region = tag.dataset.marketLayout;
  const country = document.documentElement.lang.split('-').pop();
  if (region !== country || !['ID','BD','PH','BR'].includes(region)) return;
  const body = document.body;
  const get = (s,p=document) => p.querySelector(s);
  const all = (s,p=document) => [...p.querySelectorAll(s)];
  const make = (name,cls,label) => {
    const n = document.createElement(name);
    n.className = cls;
    if (label) n.textContent = label;
    return n;
  };
  const text = n => n?.textContent.trim().replace(/\s+/g,' ') || '';
  const hash = [...location.hostname].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,37);
  const variant = hash % 4;
  const main = get('main');
  const front = get('.ed-front');
  const local = a => a?.origin === location.origin && a.pathname !== '/' && !a.closest('[data-country-promotion],.cp-entry,.cp-extra,form,[data-promotion-placement]') && !a.hasAttribute('download');
  const locale = document.documentElement.lang;
  const ui = {
    'id-ID':['Cari judul','Jelajahi','Semua','Tidak ada judul yang cocok','Lihat panduan'],
    'en-PH':['Find a title','Browse','All','No matching titles','Read guide'],
    'fil-PH':['Maghanap ng pamagat','Tuklasin','Lahat','Walang katugmang pamagat','Basahin ang gabay'],
    'bn-BD':['নাম দিয়ে খুঁজুন','গেম বাছাই','সব','কোনো শিরোনাম পাওয়া যায়নি','নির্দেশিকা পড়ুন'],
    'pt-BR':['Buscar por título','Em destaque','Todos','Nenhum título encontrado','Ler guia']
  }[locale];
  if (!ui) return;
  const [hint,browse,reset,empty,read] = ui;
  body.dataset.market = region;
  body.dataset.mkVariant = variant;
  body.style.setProperty('--mk-corner', [6,12,16,9][hash%4]+'px');
  body.style.setProperty('--mk-tone', [3,6,9,5][(hash>>>5)%4]+'%');
  const special = tag.dataset.special;
  // The original portals own their navigation, search handlers and data.
  if (special || !main || !front) {
    body.dataset.mkPortal = body.dataset.edition || 'native';
    return;
  }
  function filter(container, group, cards) {
    if (cards.length<5 || group.querySelector('.mk-find')) return;
    const field=make('input','mk-field');
    field.type='search';field.placeholder=hint;field.setAttribute('aria-label',hint);
    const status=make('output','mk-status');
    status.setAttribute('aria-live','polite');
    const clear=make('button','mk-reset',reset);
    clear.type='button';
    const refresh=()=>{
      const query=field.value.trim().toLocaleLowerCase(locale);
      let n=0;
      for (const a of cards) {
        const found=(text(a)+' '+(a.title||'')).toLocaleLowerCase(locale).includes(query);
        a.hidden=!found;
        if (found) n++;
      }
      status.textContent=n? n.toLocaleString(locale)+' / '+cards.length.toLocaleString(locale) : empty;
      clear.hidden=!query;
      container.classList.toggle('mk-query',!!query);
    };
    field.addEventListener('input',refresh);
    clear.onclick=()=>{field.value='';refresh();field.focus()};
    const box=make('div','mk-find');
    box.append(field,clear,status);group.append(box);refresh();
  }
  function prepareSelection() {
    const collection=get('.mk-guide',main), grid=get('.mk-list',collection);
    const cards=all(':scope > a[href]',grid).filter(local);
    if (cards.length<2 || !cards.every(a=>get('img',a))) return;
    // Retain the original form, archive, sponsorship units and local glossary.
    const title=make('div','mk-head');
    const label=make('span','mk-kicker',text(get('[data-slot-reading] h2'))||browse);
    const headline=make('h1','mk-heading',text(get('strong',cards[0])));
    const intro=make('p','mk-summary',get('meta[name="description"]')?.content||'');
    if (/Brasil|arsip|arquivo|\.com\.br|R\$|\bPIX\b/i.test(intro.textContent)) intro.textContent='';
    const action=make('a','mk-action',read+' ↗');action.href=cards[0].href;
    title.append(label,headline);
    if (intro.textContent) title.append(intro);
    title.append(action);
    const showcase=make('div','mk-show');
    const count=Math.min(cards.length, (region==='PH' && cards.length>=4) ? 4 : (region==='BD'?2:3));
    for (const a of cards.slice(0,count)) {
      const card=a.cloneNode(true);
      const img=get('img',card);
      img.loading='eager';img.alt='';
      card.className='mk-shot';
      showcase.append(card);
    }
    showcase.dataset.size=count;
    front.className='mk-feature';
    front.replaceChildren(title,showcase);
    if (cards.length<=4) {
      const line=get('.mk-line',collection);
      const more=get('a',line);
      if (more) {more.classList.add('mk-all');title.append(more)}
      grid.remove();
      collection.remove();
    } else filter(grid,get('.mk-line',collection),cards);
    // The stock cover script otherwise adds another, unrelated image to each link.
    main.dataset.illustrated='true';
  }
  if (main.hasAttribute('data-mk-selection')) prepareSelection();
  function finish() {
    const head=get('[data-ed-header]');
    const nav=head && get('nav.ed-nav',head);
    const search=head && get('input:not([type=hidden])',head);
    if (search && region==='ID') {
      search.placeholder='Cari permainan atau panduan';
      search.setAttribute('aria-label',search.placeholder);
    }
    if (nav) {
      const anchors=all('a[href]',nav).filter(local);
      for (const a of anchors) {
        const p=a.pathname;
        const type=/compare|banding|tulona|compar/.test(p)?'compare':/game|jogos|permainan|laro/.test(p)?'game':/guide|panduan|guia|gabay/.test(p)?'guide':/account|akun|seguran/.test(p)?'shield':/mobile|ponsel/.test(p)?'phone':'book';
        a.dataset.mkIcon=type;
      }
    }
    for (const im of all('.mk-list img,.mk-shot img')) {
      const fail=()=>{im.hidden=true;im.closest('a').classList.add('mk-no-art')};
      if (im.complete && !im.naturalWidth) fail();else im.addEventListener('error',fail,{once:true});
    }
    if (front.matches('.mk-feature')) return;
    // Reuse the site's own illustrations and destinations, including custom interactive layouts.
    for(const group of all('.ed-prints,.ed-cards,.rc-band,.ed-columns,.ed-list',front)){
      const cards=all(':scope > a[href]',group).filter(local);
      if(cards.length<2||!cards.every(a=>get('img',a)))continue;
      group.dataset.mkTiles=String(cards.length);
      if (region==='BD' && !get('input',front) && cards.length>=5 && group.matches('.ed-list')) {
        const tools=make('div','mk-filter-tools');
        group.before(tools);filter(group,tools,cards);
      }
    }
    if (region==='BR') {
      const cells=all('.ed-print,.rc-tile,.ed-story',front).filter(a=>local(a)&&get('img',a));
      const group=cells.find(a=>a.parentElement.hasAttribute('data-mk-tiles'))?.parentElement;
      if(group && group.children.length>=3)group.classList.add('mk-strip');
    }
    if (region==='BD') {
      const pair=get('[data-mk-tiles="2"],.ed-prints[data-mk-tiles]',front);
      if(pair && pair.children.length>=2)pair.classList.add('mk-pair');
    }
    if (region==='ID' && search?.form) {
      const form=search.form;
      const submit=get('button',form);
      if(submit && !submit.getAttribute('aria-label'))submit.setAttribute('aria-label','Cari');
    }
  }
  if (document.readyState==='loading'||document.readyState==='interactive') document.addEventListener('DOMContentLoaded',finish,{once:true});
  else finish();
})();
