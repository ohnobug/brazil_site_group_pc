const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),base='http://192.168.204.206:8188';
const output='E:/brazil_site_group/reports/per-site-ads-20261216';fs.mkdirSync(output,{recursive:true});
const all=JSON.parse(fs.readFileSync(root+'/deploy/per-site-ads-20261216/sites.json'));
const copy=JSON.parse(fs.readFileSync(root+'/deploy/per-site-ads-20261216/copy.json'));
const limit=Number(process.argv.find(a=>a.startsWith('--limit='))?.split('=')[1]||all.length),sites=all.slice(0,limit);
const start=Date.now(),metrics=[];
async function api(url,body){const response=await fetch(base+url,{...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(120000)});if(!response.ok)throw Error('Flux '+response.status);return response.json()}
function graph(prompt,w,h,seed,name){return {'1':{class_type:'UNETLoader',inputs:{unet_name:'flux-2-klein-9b-fp8.safetensors',weight_dtype:'default'}},'2':{class_type:'CLIPLoader',inputs:{clip_name:'qwen_3_8b.safetensors',type:'flux2',device:'default'}},'3':{class_type:'VAELoader',inputs:{vae_name:'flux2-vae.safetensors'}},'4':{class_type:'CLIPTextEncode',inputs:{text:prompt,clip:['2',0]}},'5':{class_type:'EmptyFlux2LatentImage',inputs:{width:w,height:h,batch_size:2}},'6':{class_type:'RandomNoise',inputs:{noise_seed:seed}},'7':{class_type:'BasicGuider',inputs:{model:['1',0],conditioning:['4',0]}},'8':{class_type:'KSamplerSelect',inputs:{sampler_name:'euler'}},'9':{class_type:'Flux2Scheduler',inputs:{steps:4,width:w,height:h}},'10':{class_type:'SamplerCustomAdvanced',inputs:{noise:['6',0],guider:['7',0],sampler:['8',0],sigmas:['9',0],latent_image:['5',0]}},'11':{class_type:'VAEDecode',inputs:{samples:['10',0],vae:['3',0]}},'12':{class_type:'SaveImage',inputs:{images:['11',0],filename_prefix:'per-site-20261216/'+name}}}}
async function make(site,format){
 const folder=output+'/raw/'+site.domain;fs.mkdirSync(folder,{recursive:true});const metadata=folder+'/'+format+'.json';
 if(fs.existsSync(metadata)&&['a','b'].every(v=>fs.existsSync(folder+'/'+format+'-'+v+'.png'))){return}
 const [w,h]=format==='pc'?[1344,448]:[768,768];
 const space=format==='pc'?(site.pcLayout%2?'objects on the LEFT half; RIGHT half clean dark negative space':'objects on the RIGHT half; LEFT half clean dark negative space'):'one central sculptural object, clean dark space along the upper 22 percent and lower 30 percent';
 const prompt=`An original ${site.style}. A ${site.theme} setting, with unbranded jewel game reels, card-suit sculptures and a sophisticated unmarked smartphone displaying only large gem icons. ${space}. Palette ${site.palette.join(' and ')} with harmonious material highlights. ${format==='pc'?'Ultrawide panoramic framing':'Square mobile-first close-up framing'}. Premium playful composition, detailed materials, elegant lighting, legible visual hierarchy, ample quiet space. Strictly no text, lettering, captions, inscriptions, logos, watermarks, people or numbers. This is a clean art image, not a poster or flyer.`;
 let task=fs.existsSync(metadata+'.pending')?JSON.parse(fs.readFileSync(metadata+'.pending')):null;
 if(!task){const queued=await api('/prompt',{prompt:graph(prompt,w,h,site.seed+(format==='mobile'?1:0),site.domain+'-'+format),client_id:'per-site-ads-20261216'});if(!queued.prompt_id)throw Error(JSON.stringify(queued));const local=copy[site.country],finalCopy={brand:local.brand,headline:local.headlines[site.id%local.headlines.length],button:local.buttons[0],notice:local.notice};task={...site,format,width:w,height:h,prompt,countryName:local.countryName,language:local.language,finalCopy,productionPrompt:`Create a finished advertisement for adult visitors in ${local.countryName}, language ${local.language}. Independently compose the ${format} version. Include the following exact local-language copy, using correct native-script typography: ${JSON.stringify(finalCopy)}. Brand names and actual game titles retain their original spelling. Never invent bonus values, winnings or partner endorsements.`,promptId:queued.prompt_id,started:Date.now()};fs.writeFileSync(metadata+'.pending',JSON.stringify(task,null,2))}
 let images;
 for(let i=0;i<600;i++){const history=await api('/history/'+task.promptId),item=history[task.promptId];if(item?.status?.status_str==='error')throw Error(JSON.stringify(item.status).slice(0,2000));if(item?.outputs?.['12']?.images?.length>=2){images=item.outputs['12'].images;break}await new Promise(r=>setTimeout(r,1000))}
 if(!images)throw Error('Timed out '+site.domain+' '+format);
 for(let i=0;i<2;i++){const response=await fetch(base+'/view?'+new URLSearchParams(images[i]),{signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error('PNG download failed');const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length<10000)throw Error('Invalid PNG');fs.writeFileSync(folder+'/'+format+'-'+'ab'[i]+'.png',bytes)}
 task.completed=Date.now();task.model='FLUX.2-klein-9B-fp8';task.batchSize=2;fs.writeFileSync(metadata,JSON.stringify(task,null,2));fs.unlinkSync(metadata+'.pending');metrics.push(task.completed-task.started);
 console.log(JSON.stringify({domain:site.domain,format,seconds:(task.completed-task.started)/1000}));
}
async function main(){
 const direction=JSON.parse(fs.readFileSync(root+'/deploy/per-site-ads-20261216/direction-status.json'));
 if((!direction.approved||direction.generator!=='flux-generic-draft')&&!(process.argv.includes('--draft')&&limit<=4))throw Error('Full batch paused pending review of real game-cover directions; rejected generic drafts must not be published.');
 for(let i=0;i<sites.length;i++){
  for(const format of ['pc','mobile']){let error;for(let retry=0;retry<3;retry++){try{await make(sites[i],format);error=null;break}catch(e){error=e;console.error('Retry '+(retry+1)+' '+e.message);await new Promise(r=>setTimeout(r,3000))}}if(error)throw error}
  const status={totalSites:all.length,requestedSites:sites.length,processedSites:i+1,lastDomain:sites[i].domain,updated:new Date().toISOString(),elapsedSeconds:(Date.now()-start)/1000,jobMeanSeconds:metrics.length?metrics.reduce((a,b)=>a+b,0)/metrics.length/1000:null};fs.writeFileSync(output+'/generation-status.json',JSON.stringify(status,null,2));
 }
}
module.exports={graph,api};
if(require.main===module)main().catch(e=>{fs.writeFileSync(output+'/generation-error.txt',e.stack);console.error(e.stack);process.exitCode=1});
