const fs=require('node:fs');
const {createCanvas,ImageData}=require('@napi-rs/canvas');
const psd=require('ag-psd');
psd.initializeCanvas(createCanvas,undefined,(w,h)=>new ImageData(w,h));
const width=400,height=240;
function canvas(fill){const c=createCanvas(width,height),ctx=c.getContext('2d');if(fill){ctx.fillStyle=fill;ctx.fillRect(0,0,width,height)}return c;}
const background=canvas('#183c2f'),shape=canvas(),text=canvas();
shape.getContext('2d').fillStyle='#f6c644';shape.getContext('2d').fillRect(25,105,350,100);
const mask=canvas('#ffffff');mask.getContext('2d').fillStyle='#000000';mask.getContext('2d').fillRect(210,100,190,140);
const ctx=text.getContext('2d');ctx.font='36px Arial';ctx.fillStyle='#ffffff';ctx.fillText('Brasil',40,72);
const composite=canvas('#183c2f');const cctx=composite.getContext('2d');cctx.fillStyle='#f6c644';cctx.fillRect(25,105,185,100);cctx.drawImage(text,0,0);
const document={width,height,canvas:composite,children:[{name:'Texto editável',canvas:text,text:{text:'Brasil',transform:[1,0,0,1,40,72],style:{font:{name:'ArialMT'},fontSize:36,fillColor:{r:255,g:255,b:255}}}},{name:'Forma com máscara',canvas:shape,mask:{top:0,left:0,bottom:height,right:width,canvas:mask,defaultColor:255}},{name:'Fundo',canvas:background}]};
const buffer=psd.writePsdBuffer(document);fs.mkdirSync(__dirname+'/fixtures',{recursive:true});fs.writeFileSync(__dirname+'/fixtures/brasil-camadas.psd',buffer);fs.writeFileSync(__dirname+'/fixtures/brasil-original.png',composite.toBuffer('image/png'));
const parsed=psd.readPsd(buffer,{skipLayerImageData:true,skipCompositeImageData:true});console.log({bytes:buffer.length,layers:parsed.children.map(x=>({name:x.name,text:x.text?.text,mask:!!x.mask}))});
