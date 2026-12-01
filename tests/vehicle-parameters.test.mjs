import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createApp}=require('../dist/src/main.js');
let upstream,app,port,requests=0,visible=true;
before(async()=>{
 process.env.NODE_ENV='test';
 upstream=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://test');res.setHeader('Content-Type','application/json');
  if(url.pathname.endsWith('/parameters')){
   requests++;assert.equal(url.pathname,'/v1/public/cars/pcauto-sg-4313/parameters');assert.equal(url.searchParams.get('domain'),'brasilgiro.com');
   return res.end(JSON.stringify({items:[{id:139561,title:'Audi A6L 2026 2.0T Select',year:2026,sourceUrl:'https://price.pcauto.com.cn/sg4313/config.html',updatedAt:1796100000,fields:[{key:'wcZj',label:'Entre-eixos',group:'Dimensões',value:'3066',unit:'mm'}]},{id:139562,title:'Audi A6L 2026 2.0T quattro',year:2026,sourceUrl:'https://price.pcauto.com.cn/sg4313/config.html',updatedAt:1796100000,fields:[{key:'wcZj',label:'Entre-eixos',group:'Dimensões',value:'3068',unit:'mm'}]}]}));
  }
  res.end(JSON.stringify({site:{id:'auto',name:'BrasilGiro',domain:'brasilgiro.com',language:'pt-BR',description:''},categories:[],articles:[],ads:[],managedCarCatalog:true,catalogs:{cars:visible?[{id:'pcauto-sg-4313',title:'Audi A6L',brand:'Audi',vehicleType:'Executivo',powertrain:'other',imageUrl:'',summary:'Dados verificados',sourceModelId:4313}]:[],novels:[],comics:[]}}));
 });
 await new Promise(resolve=>upstream.listen(0,'127.0.0.1',resolve));process.env.API_BASE='http://127.0.0.1:'+upstream.address().port;
 app=await createApp();await app.listen(0,'127.0.0.1');port=app.getHttpServer().address().port;
});
after(async()=>{await app?.close();await new Promise(resolve=>upstream.close(resolve));});
const read=path=>new Promise((resolve,reject)=>{http.get({host:'127.0.0.1',port,path,headers:{Host:'brasilgiro.com'}},res=>{let body='';res.setEncoding('utf8');res.on('data',part=>body+=part);res.on('end',()=>resolve({status:res.statusCode,body}));}).on('error',reject);});
test('specifications use managed aliases, preserve canonical links and isolate each configuration',async()=>{
 const first=await read('/carros/car-2');assert.equal(first.status,200);assert.match(first.body,/Ficha técnica/);assert.match(first.body,/3066 mm/);assert.doesNotMatch(first.body,/3068 mm/);
 const second=await read('/carros/car-2?versao=139562');assert.equal(second.status,200);assert.match(second.body,/3068 mm/);assert.doesNotMatch(second.body,/3066 mm/);assert.match(second.body,/mercado chinês/);
 assert.equal((await read('/carros/pcauto-sg-4313')).status,301);assert.equal(requests,1);
});


test('hidden cars disappear from direct pages, galleries and sitemap without returning as references',async()=>{
 visible=false;for(const path of ['/carros/car-2','/carros/pcauto-sg-4313','/fotos/car-2'])assert.equal((await read(path)).status,404,path);
 const listing=await read('/carros');assert.equal(listing.status,200);assert.match(listing.body,/0 modelos encontrados/);
 const home=await read('/');assert.equal(home.status,200);assert.doesNotMatch(home.body,/href="\/carros\/car-2"/);
 const sitemap=await read('/sitemap.xml');assert.doesNotMatch(sitemap.body,/\/carros\/car-2/);
});
