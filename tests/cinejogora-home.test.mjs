import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{homeSections,homeHero,isAmerican}=require('../dist/src/cinejogora.com/home-sections.js');
const film=(id,genres=[],updatedAt='2026-01-01')=>({id,slug:id,title:id,kind:'movie',genres,updatedAt});

test('homepage spreads recommendations and recent additions across different films without duplicates within a section',()=>{
 const works=Array.from({length:48},(_,i)=>film('film-'+i,[],i>=16?'2026-12-02':'2026-01-01'));
 const rows=homeSections([...works,works[0]]),first=rows.find(row=>row.id==='destaques'),recent=rows.find(row=>row.id==='recentes');
 assert.equal(first.items.length,16);assert.equal(recent.items.length,16);
 assert.equal(recent.items.some(item=>first.items.some(other=>other.id===item.id)),false);
 assert.ok(recent.items.every(item=>item.updatedAt==='2026-12-02'));
 for(const row of rows)assert.equal(new Set(row.items.map(item=>item.id)).size,row.items.length);
});

test('genre sections use real matching works, include later catalog entries and omit empty categories',()=>{
 const works=Array.from({length:100},(_,i)=>film('drama-'+i,['Drama']));
 works.push(film('late-action',['Ação']),film('late-comedy',['Comédia']),film('late-animation',['Animação']));
 const rows=homeSections(works);
 assert.deepEqual(rows.find(row=>row.id==='acao').items.map(item=>item.id),['late-action']);
 assert.deepEqual(rows.find(row=>row.id==='comedia').items.map(item=>item.id),['late-comedy']);
 assert.deepEqual(rows.find(row=>row.id==='animacao').items.map(item=>item.id),['late-animation']);
 assert.equal(rows.some(row=>row.id==='terror'),false);
 assert.equal(rows.some(row=>row.id==='series'),false);
 assert.equal(rows.find(row=>row.id==='acao').href,'/catalogo?genero=A%C3%A7%C3%A3o');
});

test('small and empty catalogs are usable without inventing films or mutating source order',()=>{
 assert.deepEqual(homeSections([]),[]);
 const works=[{...film('series',['Animação']),kind:'series'},film('movie',['Drama'])],original=structuredClone(works);
 const rows=homeSections(works);
 assert.ok(rows.every(row=>row.items.length>0&&row.items.length<=16));
 assert.deepEqual(rows.find(row=>row.id==='series').items.map(item=>item.id),['series']);
 assert.deepEqual(works,original);
});

test('American productions and co-productions are prioritized without treating other countries as American',()=>{
 const korean={...film('korean',['Drama']),country:'Coreia do Sul',featured:true};
 const documentary={...film('us-doc',['Documentário']),country:'Estados Unidos'};
 const american={...film('us-film',['Ação']),country:'Canadá / Estados Unidos'};
 const rows=homeSections([korean,documentary,american]);
 assert.equal(rows[0].id,'cinema-americano');
 assert.ok(rows[0].items.every(isAmerican));
 assert.equal(homeHero([korean,documentary,american]).id,'us-film');
 assert.equal(homeHero([]),undefined);
 for(const country of ['Estados Unidos','United States','EUA','U.S.A.','USA / Reino Unido'])assert.ok(isAmerican({...american,country}));
 for(const country of ['Austrália','Estados Unidos Mexicanos','Reino Unido',''])assert.equal(isAmerican({...american,country}),false);
});

test('an editor-selected American landscape stays in the hero instead of enlarging a newer portrait poster',()=>{
 const landscape={...film('landscape',['Ação'],'2026-10-01'),country:'Estados Unidos',featured:true,sortOrder:5,backdropUrl:'/images/landscape.jpg'};
 const posterOnly={...film('new-poster',['Ação'],'2026-12-02'),country:'Estados Unidos',featured:true,sortOrder:0,backdropUrl:''};
 assert.equal(homeHero([posterOnly,landscape]).id,'landscape');
 assert.ok(homeSections([posterOnly,landscape]).find(row=>row.id==='recentes').items.some(work=>work.id==='new-poster'));
});
