const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),root=path.resolve(__dirname,'..');
let s=execFileSync('git',['show','checkpoint/indonesia-batch3-redesign-20261212:src/nusantara3.ts'],{cwd:root,encoding:'utf8'}).replace(/\r\n/g,'\n');
s=s.replace("  const profile=Object.values(profiles).find", "  const configured=Object.values(profiles).find").replace("  if(!profile)return next();", "  if(!configured)return next();\n  const profile={...configured};");
s=s.replace("  if(data.site.id!==profile.id)", "  profile.name=data.site.name||profile.name;\n  if(data.site.id!==profile.id)");
s=s.replace("assetVersion:'20261212-batch3-1'","assetVersion:'20261212-polish1'");
const before="  return res.status(status).render('nusantara3/layout',{";
const helpers=String.raw`
  const visual=(entry:{group?:string})=>{
   const key=entry.group==='mobile'?'mobile':entry.group==='account'||entry.group==='policy'?'account':'reading';
   const alt={reading:'Controller permainan dan buku panduan',mobile:'Ponsel dan bahan bacaan',account:'Ponsel, buku catatan, dan gembok'}[key];
   return {key,alt,src:'/nusantara3/editorial/'+key+'-v2.webp',small:'/nusantara3/editorial/'+key+'-v2-small.webp'};
  };
  const excerpt=(entry:{body?:string;summary:string},limit=155)=>{
   const paragraphs=[...(entry.body||'').matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>m[1].replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim());
   const text=paragraphs.find(p=>p.length>55)||entry.summary;
   return text.length>limit?text.slice(0,limit).replace(/\s+\S*$/,'')+'…':text;
  };
  const topicName=(entry:{categoryId:string})=>groups.find(g=>g.id===entry.categoryId)?.name||'Panduan';
`;
s=s.replace(before,helpers+"\n"+before+"visual,excerpt,topicName,");
// Editorial palettes retain per-site variation, while each family has a coherent reading surface.
s=s.replace("const warmThemes=[", "const warmThemes=["); // stable marker, values below replace the full declaration
s=s.replace(/  const warmThemes=\[[\s\S]*?;\n  const nocturne=/,"  const warmThemes=[['#254e7c','#b8c9dd','#fcfcfa','#1b2835'],['#305948','#b6cbbb','#fafbf7','#23312a'],['#704d38','#cebba9','#fdfbf7','#322a24'],['#4c476d','#c5c0d6','#fcfbfe','#292637'],['#37596b','#bdcdd4','#fafcfc','#243039']];\n  const nocturne=");
s=s.replace(/  const darkThemes=\[[\s\S]*?;\n/,"  const darkThemes=[['#c1dfcf','#d8b777','#101b19','#f1f5ef'],['#bbd8e0','#deb784','#111d23','#eef4f5'],['#dfd1ac','#bcceb8','#211f18','#f5f2e8'],['#c4d1ef','#d3bd9a','#171f30','#f1f3f9'],['#c8d9cc','#d7b4a0','#17241d','#f0f4ed']];\n");
fs.writeFileSync(root+'/src/nusantara3.ts',s);
console.log('Prepared editorial assets, readable summaries and CMS-managed site names');
