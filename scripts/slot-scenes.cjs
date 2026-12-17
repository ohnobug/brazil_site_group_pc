// Render the production banner templates from full-bleed ImageGen scenery.
// Run with Node, Playwright and FFmpeg. Image sources stay unchanged.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const root=path.resolve(__dirname,'..')
const source=path.join(root,'public/slot-scenes-20261217'), output=path.join(root,'public/festival-20261217')
const report=path.resolve(process.argv[2]), proofs=path.join(report,'proofs')
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'))
const selected=read('deploy/per-site-ads-20261216/selected.json'), copy=read('deploy/per-site-ads-20261216/copy.json')
const theme={
 'koinseroja.com':'ox','agilaslots.com':'elephant','agosslots.com':'dog','perlasslots.com':'rabbit',
 'khulnaslots.com':'goat','akashslots.com':'dragon','akashslotsbd.com':'monkey','fichacarioca.com':'tiger'
}
const zodiac=["rat","ox","tiger","rabbit","dragon","snake","horse","goat","monkey","rooster","dog","pig","panda","leopard","lion","elephant"]
const colors={panda:'#240053',leopard:'#0d124e',lion:'#410632',ox:'#003530',rabbit:'#10124d',tiger:'#471025',elephant:'#300532',dragon:'#002838',snake:'#1d2813',pig:'#4b0a19',rat:'#001c39',horse:'#231828',monkey:'#162b16',rooster:'#350e24',goat:'#0b1543',dog:'#06234a'}
function input(file){return 'data:image/png;base64,'+fs.readFileSync(file).toString('base64')}
function video(args){cp.execFileSync('ffmpeg',['-loglevel','error','-nostdin','-y',...args],{windowsHide:true})}
const dims={wide:[1200,400],square:[640,640],tall:[480,640],icon:[144,144]}
async function make(page,code,scene,fmt,site,folder,stem){
 const data=copy[code],wide=fmt==='wide',icon=fmt==='icon',tall=fmt==='tall'
 const [w,h]=dims[fmt],dark=colors[scene],name=site?site.domain+'-'+stem:stem
 const art=wide?(['ox','rabbit'].includes(scene)?scene+'wide':scene):scene+'mob'
 const img=input(path.join(source,art+'.png'))
 const mark=site?'<img src="'+input(path.join(root,'public/per-site-ads-20261216/references',code,code==='ID'?'wordmark.png':'logo.png'))+'">':'<span>'+data.brand+'</span>'
 const headline=data.headlines[0],cta=data.buttons[0]
 const focus={ox:'54% 32%',rabbit:'60% 36%',tiger:'63% 35%',elephant:'59% 37%',rat:'53% 36%',pig:'55% 38%',rooster:'52% 33%'}[scene]||'50% 35%'
 const tone=['rabbit','pig','lion','horse','rooster','tiger'].includes(scene)?['#9b112b','#ff531f','#ffeb65','#ffb235']:['panda','leopard','goat','rat','dog'].includes(scene)?['#4b127e','#842cee','#73faff','#1dc4ff']:['#064a43','#13925f','#fff69b','#83ff9a']
 const style=`
 *{box-sizing:border-box}body{width:100vw;height:100vh;margin:0;color:white;overflow:hidden;background:${dark};font-family:Arial,"Nirmala UI",sans-serif}
 .scene,.shade{position:absolute;width:100%;height:100%;inset:0;object-fit:cover}
 .brand,h1,.cta,small{position:absolute;white-space:nowrap;margin:0;line-height:1.2}
 .brand{font-weight:900;color:#ffde89;letter-spacing:-1px;text-shadow:0 3px 0 #743400,0 7px 14px #000b}
 .brand img{display:block;width:100%;height:100%;object-fit:contain;object-position:left center;filter:drop-shadow(0 3px 4px #000b)}
 h1{font-weight:900;text-shadow:0 4px 1px #030313,0 2px 16px #000b;letter-spacing:${code==='BD'?0:-1.5}px}
 .cta{display:flex;align-items:center;justify-content:center;gap:16px;line-height:1;font-weight:900;border:2px solid #fff7c0;border-radius:14px;color:#28180a;background:linear-gradient(#fff1af,#ffc64c 70%,#ffb12b);box-shadow:0 5px #a45605,0 9px 19px #0009;overflow:hidden}
 .cta:after{content:"";display:block;width:12px;height:12px;border-top:5px solid;border-right:5px solid;transform:rotate(45deg)}
 .lit .cta{background:linear-gradient(#ffea87,#ffbd26 60%,#ffe282);box-shadow:0 4px #ad5d05,0 0 30px #ffb538c2}
 small{font-weight:500;text-shadow:0 2px 4px #000,0 1px 8px #000}
 ${wide?`
 .shade{background:linear-gradient(90deg,${dark}da,${dark}9c 21%,${dark}00 42%)}
 .brand,h1,.cta,small{left:46px}
 .brand{top:39px;height:75px;width:288px;font-size:${code==='BD'?52:60}px}
 h1{top:129px;font-size:${code==='BR'?48:code==='BD'?65:52}px}
 .cta{top:235px;padding:0 22px;height:68px;font-size:28px}
 small{top:345px;font-size:17px}
 `:`
 .shade{background:linear-gradient(transparent 47%,${dark}2b 53%,${dark}b8 69%,${dark}ee 100%)}
 .brand,h1,.cta,small{left:50%;transform:translateX(-50%);text-align:center}
 .brand{top:367px;height:55px;width:240px;font-size:41px}
 .brand img{object-position:center}
 h1{top:426px;font-size:${tall?42:49}px}
 .cta{top:505px;height:72px;padding:0 20px;font-size:${tall?25:30}px;min-width:64%}
 small{top:598px;font-size:${tall?17:19}px}
 ${scene==='elephant'&&tall?'.scene{object-position:52% center}':''}
 `}
 .brand,h1{font-family:"Segoe UI Black","Arial Black","Nirmala UI",sans-serif;font-weight:900;letter-spacing:-.025em;isolation:isolate}
 .brand{font-style:italic;font-size:${wide?68:46}px;color:#fff2ae;text-shadow:0 3px #ba4602,0 7px #571432,0 9px 12px #000c;transform:${wide?'':'translateX(-50%)'} rotate(-3deg)}
 .brand:not(:has(img)),h1{color:transparent;text-shadow:none}.brand span,h1 span{display:block;position:relative;background:linear-gradient(#fff 12%,#fffbd6 33%,#ffcf40 51%,#ffa629 55%,#fff57e 84%);background-clip:text;color:transparent;text-shadow:none}
 .brand:not(:has(img)):before,h1:before{content:attr(data-word);position:absolute;inset:0;z-index:-1;color:transparent;-webkit-text-stroke:7px ${tone[0]};text-shadow:0 6px 0 ${tone[0]},0 9px 0 #381026,0 11px 13px #100223d9}
 h1{font-style:${code==='BD'?'normal':'italic'};font-size:${wide?66:tall?47:53}px;transform:${wide?'':'translateX(-50%)'} rotate(-3deg)}h1 span{background-image:linear-gradient(#fff 22%,#fffddd 43%,${tone[2]} 59%,${tone[3]} 80%,#fffbee 91%)}h1{padding-inline:10px;overflow:visible}
 .brand{padding-inline:10px;width:max-content}
 .brand:has(img){width:${wide?290:235}px}
 .brand:not(:has(img)):before,h1:before{padding-inline:10px}
 .cta{border-radius:40px;border:3px solid #fff79b;color:white;background:linear-gradient(${tone[1]},${tone[0]});box-shadow:0 4px #e38716,0 7px 1px #4a1406,0 9px 24px #180329;text-shadow:0 2px 3px #30052a}
 .lit .cta{color:#381630;text-shadow:none}
 ${wide?'.brand{left:36px;top:29px}h1{left:36px;top:126px}.cta{top:242px}':'.brand{top:343px;transform:translateX(-50%) rotate(-2deg)}h1{top:412px;transform:translateX(-50%) rotate(-2deg)}'}
 `
 await page.setViewportSize({width:w,height:h})
 await page.setContent('<!DOCTYPE html><html lang="'+data.language+'"><meta charset="utf-8"><style>'+style+'</style><body><img class="scene" src="'+img+'">'+(icon?'':'<div class="shade"></div><div class="brand" data-word="'+data.brand+'">'+mark+'</div><h1 data-word="'+headline+'"><span>'+headline+'</span></h1><div class="cta">'+cta+'</div><small>'+data.notice+'</small>'))
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode()))})
 if(!icon){
  if(!wide&&!['panda','leopard','lion'].includes(scene))await page.addStyleTag({content:'.scene{object-position:center 34%;transform-origin:center 34%;transform:scale('+(['rat','goat','snake','horse','monkey','rooster','pig'].includes(scene)?(tall?1.18:1.30):(tall?1:1.11))+')}'})
  const fits=await page.evaluate(({wide,code})=>{
   for(const sel of ['h1','.cta','.brand','small']){
    const el=document.querySelector(sel)
    const max=wide?(code==='BR'?433:code==='BD'?440:456):innerWidth-44
    for(let s=parseFloat(getComputedStyle(el).fontSize);s>=15&&(el.getBoundingClientRect().width>max||el.scrollWidth>max);s--){el.style.fontSize=s+'px'}
   }
   const boxes=['.brand','h1','.cta','small'].map(sel=>document.querySelector(sel).getBoundingClientRect())
   return boxes.every((box,i)=>box.left>=0&&box.right<=innerWidth+1&&box.bottom<=innerHeight&&(!i||box.top>boxes[i-1].bottom))
  },{wide,code})
  if(!fits)throw Error('Overlap: '+name+' '+await page.evaluate(()=>['.brand','h1','.cta','small'].map(k=>{let r=document.querySelector(k).getBoundingClientRect();return [r.top,r.bottom]})))
 }
 if(icon&&!['panda','leopard','lion'].includes(scene))await page.addStyleTag({content:'.scene{transform-origin:'+focus+';transform:scale('+(1.5)+')}'})
 const tmp=path.join(proofs,name+'-')
 await page.screenshot({path:tmp+'0.png'})
 video(['-i',tmp+'0.png','-c:v','libwebp','-quality','93',path.join(folder,stem+'-a.webp')])
 if(icon)return
 await page.evaluate(()=>document.body.classList.add('lit'))
 await page.screenshot({path:tmp+'1.png'})
 video(['-framerate','5/6','-i',tmp+'%d.png','-filter_complex','split[a][b];[a]palettegen=reserve_transparent=0[palette];[b][palette]paletteuse=dither=bayer:bayer_scale=3','-loop','0','-final_delay','120',path.join(folder,stem+'.gif')])
}
async function run(){
 fs.mkdirSync(proofs,{recursive:true});fs.mkdirSync(output,{recursive:true})
 const b=await chromium.launch({channel:'msedge'}),page=await b.newPage()
 try{
  const jobs=[]
  for(const scene of zodiac){
   for(const code of Object.keys(copy)){
    for(const fmt of ['wide','square','tall'])jobs.push([code,scene,fmt,null,output,code.toLowerCase()+'-'+scene+'-'+fmt])
   }
   jobs.push(['PH',scene,'icon',null,output,scene+'-icon'])
  }
  const manifests={}
  for(const s of selected){
   const scene=theme[s.domain],folder=path.join(output,'sites',s.host,s.domain)
   fs.mkdirSync(folder,{recursive:true})
   const entries=manifests[s.host]??={}
   entries[s.domain]={family:['hero','gallery','feature'][s.id%3],country:s.country,brand:copy[s.country].brand,scene}
   for(const [fmt,stem] of [['wide','pc'],['square','mobile'],['icon','icon']])jobs.push([s.country,scene,fmt,s,folder,stem])
  }
  const shard=Number(process.argv[3]||0),count=Number(process.argv[4]||1)
  for(let j=shard;j<jobs.length;j+=count){
   const job=jobs[j]
   if(process.env.ONLY_SCENE&&!process.env.ONLY_SCENE.split(',').includes(job[1]))continue
   await make(page,...job)
   if(j%16<count)console.log(j,job[1])
  }
  if(shard===0)for(const [host,entries] of Object.entries(manifests))fs.writeFileSync(path.join(output,'sites',host,'manifest.json'),JSON.stringify(entries))
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
