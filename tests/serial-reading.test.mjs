import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const { createApp }=require('../dist/src/main.js');
let api,app,port;
const work={id:'book-a',title:'História em capítulos',author:'Autora',summary:'Uma história para ler.',imageUrl:'',category:'Fantasia',serialization:'ongoing'};
const comic={...work,id:'comic-a',title:'Quadrinhos em capítulos'};
const one={id:'one',number:1,title:'A primeira parte',wordCount:8,imageCount:0,updatedAt:'2026-12-01T00:00:00Z'};
const two={...one,id:'two',number:2,title:'A segunda parte'};
before(async()=>{
  process.env.NODE_ENV='test';
  api=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://local');const domain=url.searchParams.get('domain');
    res.setHeader('Content-Type','application/json');
    if(url.pathname==='/v1/public/site')return res.end(JSON.stringify({site:{id:'site',name:domain==='jogosradar.com'?'Jogos Radar':'Central do Giro',domain,language:'pt-BR',description:'Leitura no Brasil',umami:{websiteId:'website-one',scriptUrl:'https://stats.example.com/script.js',domain}},articles:[],categories:[],ads:[],catalogs:{cars:[],novels:[{...work,slug:'book-a'}],comics:[{...comic,slug:'comic-a'}]}}));
    const manga=url.pathname.includes('/comics/');const selected=manga?comic:work;
    if(url.pathname.endsWith('/draft'))return res.writeHead(404).end('{}');
    if(url.pathname.endsWith('/one')||url.pathname.endsWith('/two')){
      const last=url.pathname.endsWith('/two');const chapter={...(last?two:one),body:manga?'':'Primeiro parágrafo.\n\n<script>alert("unsafe")</script>',images:manga?['https://images.example.com/first.jpg','/images/second.jpg']:[]};
      return res.end(JSON.stringify({work:selected,chapter,previous:last?one:null,next:last?null:two}));
    }
    res.end(JSON.stringify({work:selected,items:[one,two],total:2,page:1,pageSize:100}));
  });
  await new Promise(resolve=>api.listen(0,'127.0.0.1',resolve));process.env.API_BASE='http://127.0.0.1:'+api.address().port;
  app=await createApp();await app.listen(0,'127.0.0.1');port=app.getHttpServer().address().port;
});
after(async()=>{await app?.close();await new Promise(resolve=>api.close(resolve));});
function request(path,host='jogosradar.com'){return new Promise((resolve,reject)=>{http.get({host:'127.0.0.1',port,path,headers:{Host:host}},res=>{let body='';res.setEncoding('utf8');res.on('data',part=>body+=part);res.on('end',()=>resolve({status:res.statusCode,body,headers:res.headers}));}).on('error',reject);});}
test('managed novels have a chapter directory and independent pages with next and previous links',async()=>{
  const overview=await request('/livros/book-a');assert.equal(overview.status,200);assert.match(overview.body,/capitulos\/one/);
  const directory=await request('/livros/book-a/capitulos');assert.equal(directory.status,200);assert.match(directory.body,/A primeira parte/);assert.match(directory.body,/A segunda parte/);
  const first=await request('/livros/book-a/capitulos/one');assert.equal(first.status,200);assert.match(first.body,/Primeiro parágrafo/);assert.match(first.body,/&lt;script&gt;/);assert.doesNotMatch(first.body,/<script>alert/);assert.match(first.body,/rel="next"[^>]*href="\/livros\/book-a\/capitulos\/two"/);
  assert.match(first.body,/lang="pt-BR"/);assert.match(first.body,/serial-tracker/);assert.equal(first.headers['cache-control'],'no-store');
  const last=await request('/livros/book-a/capitulos/two');assert.match(last.body,/rel="prev"[^>]*href="\/livros\/book-a\/capitulos\/one"/);
  assert.equal((await request('/livros/book-a/capitulos/draft')).status,404);
});
test('comic chapters preserve image order and use chapter navigation',async()=>{
  const result=await request('/manga/comic-a/capitulos/one','centraldogiro.com');assert.equal(result.status,200);
  assert.ok(result.body.indexOf('https://images.example.com/first.jpg')<result.body.indexOf('/images/second.jpg'));
  assert.match(result.body,/class="comic-pages"/);assert.match(result.body,/\/manga\/comic-a\/capitulos\/two/);assert.doesNotMatch(result.body,/Primeiro parágrafo/);
  assert.equal((await request('/serial/reader.css')).status,200);
  assert.equal((await request('/serial/reader.js')).status,200);
});
