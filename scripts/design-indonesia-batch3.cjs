const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),profiles=Object.values(require(root+'/reports/indonesia-batch3-2026-12-12/mapping.json').sites);
for(const dir of ['public/nusantara3/brands','views/nusantara3'])fs.mkdirSync(root+'/'+dir,{recursive:true});
let layout=fs.readFileSync(root+'/views/nusantara2/layout.ejs','utf8').replaceAll('nusantara2','nusantara3').replaceAll("designFamily==='journal'","designFamily==='dispatch'").replaceAll("designFamily!=='journal'","designFamily!=='dispatch'").replaceAll("designFamily==='catalog'","designFamily==='botanical'").replaceAll("designFamily!=='catalog'","designFamily!=='botanical'");
layout=layout.replace('src="<%= spotlight.image %>"','src="/nusantara3/brands/<%= profile.key %>.svg"').replace('alt="<%= spotlight.gameName||spotlight.title %>"','alt=""');
layout=layout.replace("ui.featured %></h2>","'Pilihan bacaan' %></h2>").replace('max-width:','max-width:');
fs.writeFileSync(root+'/views/nusantara3/layout.ejs',layout);
// A compact, original visual identity; no source CSS, JS or logos.
for(const [i,p] of profiles.entries()){
 const colors=['#153d52','#5d362b','#243c6b','#144e48','#663345','#3c4a27'],color=colors[i%6];
 const motif=i%3===0?'<path d="M16 44 32 15l16 29M22 35h20M16 49h32"/>':i%3===1?'<path d="M32 51V31M32 34C7 33 15 9 32 25c17-16 25 8 0 9Z"/><path d="M32 43c-13 0-17-7-17-7 13-5 17 7 17 7Zm0 0c13 0 17-7 17-7-13-5-17 7-17 7Z"/>':'<circle cx="32" cy="32" r="17"/><path d="m32 12 5 15 15 5-15 5-5 15-5-15-15-5 15-5Z"/>';
 const angle=(i*17)%90;
 fs.writeFileSync(root+'/public/nusantara3/brands/'+p.key+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>'+p.name+'</title><rect width="64" height="64" rx="'+[18,32,4][i%3]+'" fill="'+color+'"/><g fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" transform="rotate('+angle+' 32 32)">'+motif+'</g></svg>\n');
}
let s=fs.readFileSync(root+'/src/nusantara3.ts','utf8');
if(!s.includes('const warmThemes='))s=s.replace('  const nocturne=profile.layout%3===0;', "  const warmThemes=[['#71452f','#c29661','#fbf4e8','#30251d'],['#70433e','#bf956c','#f9f0ea','#382623'],['#5e4e27','#be864c','#f9f5e7','#302c1e'],['#5e3349','#c69388','#fbf1f3','#36242c'],['#3c5945','#c09255','#f4f5e9','#273127']];\n  const nocturne=profile.layout%3===0;");
s=s.replace('theme:nocturne?darkThemes[profile.palette%darkThemes.length]:themes[profile.palette%themes.length]', 'theme:nocturne?darkThemes[profile.palette%darkThemes.length]:profile.layout%3===1?warmThemes[profile.palette%warmThemes.length]:themes[profile.palette%themes.length]');
s=s.replace("['arcade','catalog','journal']","['observatory','botanical','dispatch']").replace("assetVersion:'20261212-grid1'","assetVersion:'20261212-batch3-1'");
s=s.replace("items=games.length?games:articles.filter(e=>e.kind==='collection');","items=games.length?games:articles.filter(e=>e.kind==='collection').length?articles.filter(e=>e.kind==='collection'):articles;");
s=s.replace("featured:\"Jelajahi permainan\"","featured:\"Pilihan bacaan\"");
// Sources in this batch are guides and catalogues, rather than individual game pages.
s=s.replace("featured\":\"Jelajahi permainan\"","featured\":\"Pilihan bacaan\"");
fs.writeFileSync(root+'/src/nusantara3.ts',s);
const q=root+'/scripts/qa-indonesia-batch3.cjs';
let qa=fs.readFileSync(q,'utf8').replace("const version=['intanspin','rasiwin','pinangspin'].includes(p.key)?'20261212-4':'20261212-3';","const version='20261212-batch3-1';").replace('body.r-family-arcade,body.r-family-catalog,body.r-family-journal','body.r-family-observatory,body.r-family-botanical,body.r-family-dispatch');
fs.writeFileSync(q,qa);
const luminance=h=>{const c=h.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const themes=[...s.matchAll(/\['(#[a-f0-9]{6})','(#[a-f0-9]{6})','(#[a-f0-9]{6})','(#[a-f0-9]{6})'\]/gi)].map(m=>m.slice(1));
const contrast=themes.map(t=>({theme:t,textOnBackground:ratio(t[3],t[2]),primaryOnBackground:ratio(t[0],t[2]),onPrimary:ratio(t[0],t[2].startsWith('#1')||t[2]==='#211b23'?t[2]:'#ffffff')}));
fs.writeFileSync(root+'/reports/indonesia-batch3-2026-12-12/contrast.json',JSON.stringify({checkedAt:new Date().toISOString(),pairs:contrast},null,2)+'\n');
console.log(JSON.stringify({brands:profiles.length,styleFamilies:3,contrastPairs:contrast.length}));
