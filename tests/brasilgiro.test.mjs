import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createApp } = require('../dist/src/main.js');
let upstream, app, port;

const content = domain => ({
  site:{id:'auto',name:'BrasilGiro',domain,language:'pt-BR',description:'Carros em português'},
  categories:[{id:'market',siteId:'auto',name:'Mercado',slug:'mercado'},{id:'video',siteId:'auto',name:'Vídeos',slug:'videos'},{id:'photo',siteId:'auto',name:'Fotos',slug:'fotos'}],
  articles:[...Array.from({length:15},(_,i)=>({id:'news-'+i,title:'Notícia publicada '+i,slug:'noticia-'+i,categoryId:'market',summary:'Resumo de mercado',body:'<p><img src="https://images.example.org/news.jpg" alt="Carro"></p><p>Reportagem publicada em português.</p>',language:'pt-BR',publishedAt:'2026-12-01T09:00:00Z',sourceUrl:'https://www.pcauto.com.cn/news/1.html'})),
    {id:'v',slug:'video-publicado',title:'Vídeo publicado',summary:'Vídeo de teste',body:'<p><img src="https://images.example.org/video.jpg" alt="Vídeo"></p><p>Descrição do vídeo.</p>',categoryId:'video',language:'pt-BR',publishedAt:'2026-12-01T09:00:00Z',sourceUrl:'https://pcauto.pcvideo.com.cn/video-1.html'},
    {id:'p',slug:'foto-publicada',title:'Galeria publicada',summary:'Imagens do modelo',body:'<p><img src="https://images.example.org/photo.jpg" alt="Modelo"></p>',categoryId:'photo',language:'pt-BR',publishedAt:'2026-12-01T09:00:00Z',sourceUrl:'https://price.pcauto.com.cn/cars/sg1/'}],
  catalogs:{cars:[{id:'managed-car',title:'Modelo administrado',brand:'Marca local',vehicleType:'SUV',powertrain:'other',imageUrl:'',summary:'Resumo gerido no painel'}],novels:[],comics:[]},ads:[],
});
before(async()=>{
  process.env.NODE_ENV='test';
  upstream=http.createServer((req,res)=>{const domain=new URL(req.url,'http://local').searchParams.get('domain');res.setHeader('Content-Type','application/json');res.end(JSON.stringify(content(domain)));});
  await new Promise(resolve=>upstream.listen(0,'127.0.0.1',resolve));
  process.env.API_BASE='http://127.0.0.1:'+upstream.address().port;
  app=await createApp();await app.listen(0,'127.0.0.1');port=app.getHttpServer().address().port;
});
after(async()=>{await app?.close();await new Promise(resolve=>upstream.close(resolve));});
async function request(path,domain='brasilgiro.com') {
  return new Promise((resolve,reject)=>{const req=http.get({host:'127.0.0.1',port,path,headers:{Host:domain}},res=>{let body='';res.setEncoding('utf8');res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve({status:res.statusCode,body}));});req.on('error',reject);});
}

test('automotive channels have distinct SSR layouts and working model galleries',async()=>{
  for(const [url,marker] of [['/carros','bg-car-grid'],['/carros/car-1','bg-model-hero'],['/noticias','bg-news-list'],['/videos','bg-video-feature'],['/fotos','bg-photo-grid'],['/fotos/car-1','bg-gallery-stage'],['/videos/video-publicado','bg-watch-stage']]) {
    const r=await request(url);assert.equal(r.status,200,url);assert.ok(r.body.includes(marker),url);assert.match(r.body,/<html lang="pt-BR">/);
  }
  const car=await request('/carros/managed-car');assert.equal(car.status,200);assert.match(car.body,/Resumo gerido no painel/);assert.doesNotMatch(car.body,/<img[^>]+src=""/);
  assert.equal((await request('/fotos/managed-car')).status,404);
  assert.equal((await request('/videos/noticia-1')).status,404);
  assert.equal((await request('/fotos/car-1','other.example.com')).status,404);
  const sitemap=await request('/sitemap.xml');assert.match(sitemap.body,/\/fotos\/car-1/);assert.match(sitemap.body,/\/videos\/video-publicado/);
  const media=require('../src/generated/brasilgiro-media.json');
  assert.match((await request('/fotos/car-1')).body,/\/images\/models\/car-1.webp/);
  for(const file of Object.values(media)) assert.equal((await request(file.image)).status,200,file.image);
});

test('published pipeline categories route to news, videos and photos; article covers render once',async()=>{
  const news=await request('/noticias?categoria=market');assert.match(news.body,/Notícia publicada/);
  const byName=await request('/noticias?categoria=Mercado');assert.match(byName.body,/Notícia publicada/);
  const video=await request('/videos');assert.match(video.body,/href="\/videos\/video-publicado"/);
  const photos=await request('/fotos');assert.match(photos.body,/Galeria publicada/);assert.match(photos.body,/photo\.jpg/);
  const article=await request('/articles/noticia-1');assert.match(article.body,/Reportagem publicada em português/);assert.match(article.body,/Fonte:/);
  const mainArticle=article.body.split('<article class="bg-article">')[1].split('</article>')[0];
  assert.equal((mainArticle.match(/<img[^>]+news\.jpg/g)||[]).length,1);
  const home=await request('/');assert.match(home.body,/news\.jpg/);
});

test('SSR search, filters and pagination preserve query state and useful empty states',async()=>{
  const news=await request('/noticias?categoria=Mercado');assert.match(news.body,/categoria=Mercado&amp;pagina=2/);
  assert.equal((await request('/noticias?categoria=Mercado&pagina=2')).status,200);
  assert.match((await request('/noticias?pagina=2')).body,/canonical" href="https:\/\/brasilgiro.com\/noticias\?pagina=2"/);
  assert.equal((await request('/noticias?pagina=999')).status,404);
  const cars=await request('/carros?marca=Toyota');assert.match(cars.body,/Toyota RAV4/);assert.match(cars.body,/Toyota<\/option>/);
  const empty=await request('/buscar?q=NO_MATCH_123');assert.match(empty.body,/Nenhum resultado encontrado/);
  const escaped=await request('/buscar?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E');assert.doesNotMatch(escaped.body,/<script>alert\(1\)/);
});
