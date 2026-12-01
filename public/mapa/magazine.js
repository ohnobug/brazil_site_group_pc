/* Accessible progressive enhancement. Every article link and panel is server rendered. */
(() => {
  document.documentElement.classList.add('js');
  const all=(s,r=document)=>Array.from(r.querySelectorAll(s));
  let uid=0;
  function disclosure(buttonId,panelId){
    const button=document.querySelector(buttonId),panel=document.getElementById(panelId);if(!button||!panel)return;
    const close=()=>{button.setAttribute('aria-expanded','false');panel.hidden=true;};
    button.addEventListener('click',()=>{const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));panel.hidden=!open;if(open&&panelId==='header-search')panel.querySelector('input')?.focus();});
    panel.addEventListener('keydown',e=>{if(e.key==='Escape'){close();button.focus();}});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){close();button.focus();}});
  }
  disclosure('.search-toggle','header-search');disclosure('.menu-toggle','site-menu');
  all('.toggle-ul').forEach(bar=>{
    const container=bar.nextElementSibling;if(!container?.classList.contains('toggle-con-ul'))return;
    const panels=all(':scope > .toggle-con-li',container);let sourceTabs=all(':scope > .toggle-li',bar);
    if(sourceTabs.length<panels.length){all(':scope > span:not(.toggle-li)',bar).filter(e=>e.textContent.trim()).forEach(e=>e.classList.add('toggle-li'));sourceTabs=all(':scope > .toggle-li',bar);}
    if(panels.length<2||sourceTabs.length<panels.length)return;
    const id='mapa-tabs-'+(++uid);bar.setAttribute('role','tablist');bar.setAttribute('aria-label',bar.closest('.directory-group')?.querySelector('summary')?.textContent||'Selecionar assunto');
    const tabs=panels.map((panel,i)=>{
      const original=sourceTabs[i];const button=document.createElement('button');button.type='button';button.className='toggle-li';
      button.innerHTML=original.innerHTML;
      // Preserve source destinations as real links inside the associated panel, outside the tab button.
      all('a',button).forEach(a=>a.replaceWith(document.createTextNode(a.textContent)));
      const links=all('a',original);if(links.length){const related=document.createElement('div');related.className='tab-related';links.forEach(link=>related.append(link));panel.prepend(related);}
      original.replaceWith(button);button.id=id+'-tab-'+i;button.setAttribute('role','tab');button.setAttribute('aria-controls',id+'-panel-'+i);
      panel.id=id+'-panel-'+i;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',button.id);return button;
    });
    const show=n=>tabs.forEach((button,i)=>{const selected=i===n;button.classList.toggle('active',selected);button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;panels[i].hidden=!selected;panels[i].setAttribute('aria-hidden',String(!selected));});
    tabs.forEach((button,i)=>{button.addEventListener('click',()=>show(i));button.addEventListener('keydown',e=>{let n=i;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();show(n);tabs[n].focus();});});show(0);
  });
  all('.s1-bottom-toggle').forEach(original=>{
    const parent=original.parentElement,groups=all('.rdzx-li,.dxh-li,.new-hh-ul,.zxgl-li',parent);if(groups.length<2){original.remove();return;}
    const controls=document.createElement('div');controls.className='edition-controls';controls.setAttribute('role','group');controls.setAttribute('aria-label','Seleções da edição');
    const caption=document.createElement('span');caption.className='edition-caption';caption.textContent='Seleções da edição';controls.append(caption);
    const buttons=groups.map((group,i)=>{const b=document.createElement('button');b.type='button';b.textContent=String(i+1);b.setAttribute('aria-label','Mostrar seleção '+(i+1));b.addEventListener('click',()=>show(i));controls.append(b);return b;});
    const show=n=>groups.forEach((g,i)=>{g.hidden=i!==n;buttons[i].setAttribute('aria-pressed',String(i===n));});original.replaceWith(controls);show(0);
  });
  // Rankings retain all facts. A named button expands each game's metadata with keyboard support.
  all('.ranking-container').forEach(container=>{
    all('.ranking-li',container).forEach((item,i)=>{
      const panel=item.querySelector('.ranking-con'),head=item.querySelector('.ranking-head');if(!panel||!head)return;
      const button=document.createElement('button');button.className='ranking-expand';button.type='button';button.textContent='+';button.setAttribute('aria-label','Detalhes de '+(head.querySelector('.game-name')?.textContent||'jogo'));const id='mapa-ranking-'+(++uid);panel.id=id;button.setAttribute('aria-controls',id);
      const toggle=open=>{item.classList.toggle('active',open);button.setAttribute('aria-expanded',String(open));button.textContent=open?'−':'+';panel.hidden=!open;};button.addEventListener('click',()=>toggle(button.getAttribute('aria-expanded')!=='true'));head.append(button);toggle(i===0);
    });
  });
  [['.s1-r-newdown-li','.newdown-content'],['.s3-p3-r-li','.sell-content']].forEach(([rowSelector,panelSelector])=>{
    all(rowSelector).forEach((row,i)=>{const panel=row.querySelector(panelSelector);if(!panel)return;const button=document.createElement('button');button.className='game-expand';button.type='button';button.textContent='Detalhes +';button.setAttribute('aria-label','Mostrar detalhes de '+(row.querySelector('a')?.textContent||'jogo'));panel.id='mapa-game-'+(++uid);button.setAttribute('aria-controls',panel.id);row.prepend(button);const show=open=>{panel.hidden=!open;button.setAttribute('aria-expanded',String(open));button.textContent=open?'Fechar detalhes −':'Detalhes +';};button.addEventListener('click',()=>show(panel.hidden));show(i===0);});
  });
  // Fit independent modules into columns without capping text height or adding nested scrolling.
  const grid=document.querySelector('.editorial-grid');
  if(grid&&'ResizeObserver'in window){let frame;const layout=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const style=getComputedStyle(grid),row=parseFloat(style.gridAutoRows),gap=parseFloat(style.rowGap);const masonry=matchMedia('(min-width:1100px)').matches;all(':scope > *',grid).forEach(item=>{if(!masonry){item.style.gridRowEnd='';return;}const height=item.getBoundingClientRect().height;item.style.gridRowEnd='span '+Math.ceil((height+gap)/(row+gap));});});};const observer=new ResizeObserver(layout);observer.observe(grid);all(':scope > *',grid).forEach(item=>observer.observe(item));layout();}
  // Imported rating labels and obsolete source controls are static text, not dead buttons.
  all('[role="button"]:not(button)').forEach(element=>{element.removeAttribute('role');element.removeAttribute('tabindex');element.removeAttribute('aria-label');});
  all('.s1-toggle-container,.s1-left,.s1-right,.s1-4-toggle,.s1-4-left,.s1-4-right').forEach(e=>e.remove());
})();
