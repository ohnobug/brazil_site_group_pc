// Rebuild offline copies only. Exact rendered DOM, response HTML and screenshots stay intact.
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const {load} = createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('cheerio');
const root = 'E:/brazil_site_group/design-reference-mirrors/DouPHP/2026-12-08';
const plan = JSON.parse(fs.readFileSync(root + '/plan.json','utf8'));
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
const normalize = (value,base) => {
  try { const u = new URL(value,base); if (!['https:','http:'].includes(u.protocol)) return null; for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$|yclid$)/i.test(k)) u.searchParams.delete(k); u.searchParams.sort(); if (!/^#!?\//.test(u.hash)) u.hash=''; return u.href; } catch { return null; }
};
const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const report = {checkedAt:new Date().toISOString(),templates:[],notCompleted:[]};
for (const item of plan.templates) {
  if (only && !only.includes(item.id)) continue;
  const host = new URL(item.url).hostname;
  const dir = path.join(root,item.id,host), manifest = path.join(dir,'_mirror/manifest.json');
  let m;try {m=JSON.parse(fs.readFileSync(manifest,'utf8'));}catch {report.notCompleted.push(item.id);continue;}
  if (!m.completed || !m.robots?.archiveMode) {report.notCompleted.push(item.id);continue;}
  const pages = [...new Map(m.pages.filter(p=>p.file).map(p=>[p.file,p])).values()];
  const mapping = new Map();
  for (const p of m.pages.filter(p=>p.file)) {mapping.set(normalize(p.url),p.file);mapping.set(normalize(p.finalUrl),p.file);}
  for (let i=0;i<8;i++) for (const r of m.redirects || []) if (mapping.has(normalize(r.to))) mapping.set(normalize(r.from),mapping.get(normalize(r.to)));
  for (const a of m.assets) mapping.set(normalize(a.url),a.file);
  const local = (value,base,current) => {
    if (!value || /^(?:data:|blob:|javascript:|mailto:|tel:|#(?![!/]))/i.test(value)) return value;
    const normalized = normalize(value,base), target = mapping.get(normalized);
    if (!target) {try {return new URL(value,base).href;}catch{return value;}}
    let relative = path.posix.relative(path.posix.dirname(current),target) || path.posix.basename(target);
    if (!relative.startsWith('.')) relative = './' + relative;
    const fragment = new URL(value,base).hash;
    return relative + (fragment && !/^#!?\//.test(fragment) ? fragment : '');
  };
  const css = (text,base,current) => text.replace(/url\(\s*(["']?)(.*?)\1\s*\)/gi,(_,q,value)=>`url("${local(value.trim(),base,current)}")`).replace(/(@import\s+)["']([^"']+)["']/gi,(_,prefix,value)=>prefix+'"'+local(value,base,current)+'"');
  const summary = {id:item.id,pages:pages.length,assets:m.assets.length,jsLinksResolved:0,jsLinksFrozen:0,staticLoadersRemoved:0,settledHomesUsed:0,missingFiles:[],localReferencesChecked:0,missingLocalReferences:[]};
  for (const asset of m.assets.filter(a=>/css/i.test(a.type))) {
    const raw = path.join(dir,'_mirror/raw-assets',asset.file);
    if (fs.existsSync(raw)) fs.writeFileSync(path.join(dir,asset.file),css(fs.readFileSync(raw,'utf8'),asset.url,asset.file));
  }
  for (const p of pages) {
    const raw = path.join(dir,'_mirror/rendered',p.file);
    if (!fs.existsSync(raw)) {summary.missingFiles.push(raw);continue;}
    const homeRecord=m.pages.find(x=>x.url===item.url&&x.file)||pages[0];
    const settled=path.join(dir,'_mirror/settled-home/rendered.html');
    const useSettled=p.file===homeRecord?.file&&m.settledHomeReference&&fs.existsSync(settled);
    const $ = load(fs.readFileSync(useSettled?settled:raw,'utf8'));if(useSettled)summary.settledHomesUsed++;
    const base = normalize($('base[href]').attr('href') || p.finalUrl,p.finalUrl) || p.finalUrl;
    const interactions = (m.interactions || []).filter(i=>normalize(i.page)===normalize(p.finalUrl));
    $('base').remove();
    $('meta[http-equiv]').each((_,el)=>{if(/content-security-policy|refresh/i.test($(el).attr('http-equiv')||''))$(el).remove();});
    $('script').each((_,el)=>{if(!/ld\+json|application\/json/i.test($(el).attr('type')||''))$(el).remove();});
    $('form').each((_,el)=>{$(el).attr('data-original-action',$(el).attr('action')||'').attr('action','#');});
    $('button[type=submit],input[type=submit]').attr('disabled','disabled');
    if($('body').text().length>300)$('.preloader,#preloader,.pre-loader,.page-loader,#page-loader,#loader-wrapper,.loading-overlay').each((_,el)=>{const node=$(el);if(node.text().trim().length<120&&!node.find('main,article,section,h1').length){node.remove();summary.staticLoadersRemoved++;}});
    $('a,area').each((_,el)=>{
      const node=$(el), href=node.attr('href')||'', code=node.attr('onclick')||'';
      if (!/^javascript:/i.test(href) && !code && !interactions.some(i=>i.href===href)) return;
      const text=node.text().trim().slice(0,100);
      const matches=interactions.filter(i=>i.href===href && i.code===code.slice(0,300) && i.text===text);
      let destinations=[...new Set(matches.flatMap(i=>i.destinations||[]).map(u=>normalize(u,base)).filter(u=>mapping.has(u)))];
      if (!destinations.length) {
        for (const found of (href+' '+code).matchAll(/(?:location(?:\.href)?\s*=|(?:location\.(?:assign|replace)|window\.open)\s*\()\s*["'`]([^"'`]+)["'`]/g)) {
          const candidate=normalize(found[1],base);if(mapping.has(candidate))destinations.push(candidate);
        }
        destinations=[...new Set(destinations)];
      }
      if (destinations.length===1) {node.attr('data-original-href',href).attr('href',destinations[0]);summary.jsLinksResolved++;}
      else if (/^javascript:/i.test(href)) {node.attr('data-original-href',href).attr('href','#');summary.jsLinksFrozen++;}
    });
    $('*').each((_,el)=>{for (const [attr,value] of Object.entries(el.attribs||{})) {
      if (/^on/i.test(attr)||['integrity','crossorigin','nonce'].includes(attr)) {$(el).removeAttr(attr);continue;}
      if (['href','src','poster','data-src','data-href','data-url','data-link'].includes(attr)) $(el).attr(attr,local(value,base,p.file));
      else if (['srcset','data-srcset'].includes(attr)) $(el).attr(attr,value.split(',').map(v=>{const parts=v.trim().split(/\s+/);parts[0]=local(parts[0],base,p.file);return parts.join(' ');}).join(', '));
      else if (attr==='style') $(el).attr(attr,css(value,base,p.file));
    }});
    $('style').each((_,el)=>$(el).text(css($(el).text(),base,p.file)));
    fs.writeFileSync(path.join(dir,p.file),$.html());
    for (const prefix of ['', '_mirror/rendered/', '_mirror/raw/', '_mirror/screenshots/']) {
      const file=path.join(dir,prefix,p.file+(prefix.includes('screenshots')?'.png':''));
      if (!fs.existsSync(file) && !(prefix.includes('screenshots') && fs.existsSync(file.replace(/\.png$/,'.jpg')))) summary.missingFiles.push(file);
    }
    $('[href],[src],[poster]').each((_,el)=>{for (const attr of ['href','src','poster']) {
      const value=$(el).attr(attr); if(!value||/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value))continue;
      let decoded;try{decoded=decodeURIComponent(value.split(/[?#]/)[0]);}catch{decoded=value.split(/[?#]/)[0];}
      const target=path.resolve(dir,path.dirname(p.file),decoded);
      if(!target.startsWith(path.resolve(dir)+path.sep))continue;
      summary.localReferencesChecked++;
      if(!fs.existsSync(target))summary.missingLocalReferences.push({page:p.file,attribute:attr,reference:value});
    }});
  }
  const home=m.pages.find(p=>p.url===item.url&&p.file)||pages[0];
  if(home&&home.file!=='index.html')fs.writeFileSync(path.join(dir,'index.html'),`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./${escape(home.file)}"><a href="./${escape(home.file)}">Open captured preview</a>`);
  m.offlinePostprocess={at:report.checkedAt,jsLinksResolved:summary.jsLinksResolved,jsLinksFrozen:summary.jsLinksFrozen,staticLoadersRemoved:summary.staticLoadersRemoved,settledHomesUsed:summary.settledHomesUsed,missingFiles:summary.missingFiles.length,localReferencesChecked:summary.localReferencesChecked,missingLocalReferences:summary.missingLocalReferences.length};
  fs.writeFileSync(manifest,JSON.stringify(m,null,2));
  report.templates.push(summary);
}
report.totals=report.templates.reduce((a,s)=>{for(const k of ['pages','assets','jsLinksResolved','jsLinksFrozen','localReferencesChecked'])a[k]=(a[k]||0)+s[k];a.missingFiles+=s.missingFiles.length;a.missingLocalReferences+=s.missingLocalReferences.length;return a;},{templates:report.templates.length,missingFiles:0,missingLocalReferences:0});
fs.writeFileSync(root+(only?'/offline-validation-selected.json':'/offline-validation.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({totals:report.totals,notCompleted:report.notCompleted}));
