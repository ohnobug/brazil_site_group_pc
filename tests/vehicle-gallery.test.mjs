import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createRequire} from 'node:module';
const {createApp}=createRequire(import.meta.url)('../dist/src/main.js');
let upstream,app,port,lastQuery;
const photo=(id,variant=10)=>({id,variantId:variant,year:2026,category:'exterior',categoryLabel:'Exterior',label:id===1?'Dianteira':'Lateral',url:`https://img.pcauto.com.cn/images/${id}.jpg`,thumbnail:`https://img.pcauto.com.cn/images/${id}-small.jpg`,sourceUrl:`https://price.pcauto.com.cn/cars/m${variant}-o1-1/`,index:id,previousId:id===1?null:1,nextId:id===1?2:null});
before(async()=>{
 process.env.NODE_ENV='test';
 upstream=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://test');res.setHeader('Content-Type','application/json');
  if(url.pathname.endsWith('/gallery')){
   assert.equal(url.pathname,'/v1/public/cars/pcauto-sg-4313/gallery');assert.equal(url.searchParams.get('domain'),'brasilgiro.com');lastQuery=url.searchParams;
   if(lastQuery.get('image')==='999'){res.statusCode=404;return res.end('{}');}
   const variant=Number(lastQuery.get('variant'))||10,items=[photo(1,variant),photo(2,variant)],selected=items.find(row=>row.id===Number(lastQuery.get('image')))||items[0];
   return res.end(JSON.stringify({items,selected,variants:[{id:10,title:'2026 2.0T · Álbum 1',year:2026,count:2},{id:20,title:'2025 · Álbum 2',year:2025,count:2}],variantId:variant,variantTitle:variant===10?'2026 2.0T · Álbum 1':'2025 · Álbum 2',categories:[{id:'all',label:'Todas',count:2},{id:'exterior',label:'Exterior',count:2}],total:2,totalPhotos:4,page:1,pages:1,status:'ready',updatedAt:1796100000}));
  }
  if(url.pathname.endsWith('/parameters'))return res.end('{"items":[]}');
  res.end(JSON.stringify({site:{id:'auto',name:'BrasilGiro',domain:'brasilgiro.com',language:'pt-BR',description:''},categories:[],articles:[],ads:[],managedCarCatalog:true,catalogs:{cars:[{id:'pcauto-sg-4313',title:'Audi A6L',brand:'Audi',vehicleType:'Executivo',powertrain:'other',sourceModelId:4313,imageUrl:'https://img.pcauto.com.cn/images/cover.jpg',summary:''}],novels:[],comics:[]}}));
 });
 await new Promise(resolve=>upstream.listen(0,'127.0.0.1',resolve));process.env.API_BASE=`http://127.0.0.1:${upstream.address().port}`;
 app=await createApp();await app.listen(0,'127.0.0.1');port=app.getHttpServer().address().port;
});
after(async()=>{await app?.close();await new Promise(resolve=>upstream.close(resolve));});
const read=path=>new Promise((resolve,reject)=>http.get({host:'127.0.0.1',port,path,headers:{Host:'brasilgiro.com'}},res=>{let body='';res.setEncoding('utf8');res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve({status:res.statusCode,body,location:res.headers.location}));}).on('error',reject));
test('gallery SSR uses real independent images and retains canonical model aliases',async()=>{
 const response=await read('/fotos/car-2');assert.equal(response.status,200);assert.match(response.body,/4 fotos/);assert.match(response.body,/data-gallery-photo="1"/);assert.match(response.body,/data-gallery-photo="2"/);assert.match(response.body,/data-full="https:\/\/img.pcauto.com.cn\/images\/2.jpg"/);assert.match(response.body,/data-source="https:\/\/price.pcauto.com.cn\/cars\/m10-o1-1\//);
 const alias=await read('/fotos/pcauto-sg-4313');assert.equal(alias.status,301);assert.equal(alias.location,'/fotos/car-2');
});
test('gallery forwards configuration/category/image selection and renders selected original',async()=>{
 const response=await read('/fotos/car-2?versao=20&categoria=exterior&imagem=2');assert.equal(response.status,200);
 assert.equal(lastQuery.get('variant'),'20');assert.equal(lastQuery.get('category'),'exterior');assert.equal(lastQuery.get('image'),'2');
 assert.match(response.body,/data-gallery-main src="https:\/\/img.pcauto.com.cn\/images\/2.jpg"/);assert.match(response.body,/2025 · Álbum 2/);assert.match(response.body,/versao=20&amp;categoria=exterior&amp;imagem=1/);
});
test('model detail previews real gallery images and links to selected configuration',async()=>{
 const response=await read('/carros/car-2');assert.equal(response.status,200);assert.equal(lastQuery.get('preview'),'true');assert.match(response.body,/Ver 4 fotos/);assert.match(response.body,/\/fotos\/car-2\?versao=10&(?:amp;)?imagem=2/);
});
test('a missing photo never becomes a cover-only gallery',async()=>{assert.equal((await read('/fotos/car-2?imagem=999')).status,404);});
