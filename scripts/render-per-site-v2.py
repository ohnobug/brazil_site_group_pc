"""Render independent responsive ad compositions from approved game-cover directions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import base64,hashlib,html,io,json,random,sys,time
ROOT=Path(__file__).resolve().parents[1];ASSETS=ROOT/'public/per-site-ads-20261216';OUT=Path('E:/brazil_site_group/reports/promotion-enter-20261217');READY=ROOT/'public/slots-20261217/sites'
SITES=json.loads((ROOT/'deploy/per-site-ads-20261216/sites.json').read_text(encoding='utf8'));COPY=json.loads((ROOT/'deploy/per-site-ads-20261216/copy.json').read_text(encoding='utf8'))
args=dict(a[2:].split('=',1) for a in sys.argv[1:] if '=' in a);shard=int(args.get('shard','0'));shards=int(args.get('shards','1'));limit=int(args.get('limit','8'))
TOKENS={'ID':('#061a44','#ffd259','#143dac'),'PH':('#071934','#ffd561','#1d45bd'),'BD':('#052a1c','#f5c865','#0e6040'),'BR':('#260a1d','#f0bf61','#a12739')}
URI={}
def uri(path):
 if path not in URI:URI[path]='data:image/'+('jpeg' if path.suffix.lower()=='.jpg' else 'png')+';base64,'+base64.b64encode(path.read_bytes()).decode()
 return URI[path]
def make(site,fmt,frame):
 c=site['country'];copy=COPY[c];rng=random.Random(site['seed']);dark,accent,primary=TOKENS[c];mobile=fmt=='mobile';w,h=(640,640) if mobile else (1200,400);family=['hero','gallery','feature'][site['id']%3];layout=site['pcLayout'];right=bool(layout%2)
 references=ASSETS/'references'/c;source=json.loads((references/'sources.json').read_text(encoding='utf8'));covers=[references/a['file'] for a in source['assets'] if a['kind']=='game-cover'];hero=ASSETS/'masters'/(c.lower()+'-hero-v2.png')
 if not covers:covers=[hero,references/'logo.png',hero]
 chosen=rng.sample(covers,min(3,len(covers)));chosen=(chosen*3)[:3]
 if fmt=='mobile':chosen=chosen[1:]+chosen[:1]
 if frame=='b':chosen=chosen[-1:]+chosen[:-1]
 logo=references/('wordmark.png' if c=='ID' else 'logo.png');title=copy['headlines'][(site['id']//3)%len(copy['headlines'])];cta=copy['buttons'][site['seed']%len(copy['buttons'])];notice=copy['notice'];side='right' if right else 'left';artside='left' if right else 'right';radius=[3,6,12,20][site['seed']%4]
 # Every layout carries actual local-language copy, independent of the raw art-generation stage.
 css='''*{box-sizing:border-box}html,body{width:100%;height:100%;margin:0;overflow:hidden}body{position:relative;font-family:Arial,"Nirmala UI",sans-serif;color:#fff;background:VAR_DARK}.art,.shade,.logo,.headline,.cta,.notice,.cards,.plane{position:absolute}.logo{object-fit:contain;object-position:left center;z-index:5}.art{object-fit:cover}.headline{z-index:3;line-height:1.08;font-weight:800;margin:0;text-wrap:balance}.cta{z-index:4;display:flex;align-items:center;justify-content:center;font-weight:800;line-height:1.1;border:0;border-radius:VAR_RADIUSpx;background:VAR_ACCENT;color:#10203a}.notice{z-index:5;line-height:1.15}.cards{z-index:2;display:flex;align-items:center}.cards img{object-fit:cover;border-radius:8px;box-shadow:0 12px 26px #0003}.plane{z-index:1}.shade{z-index:1;inset:0;pointer-events:none}'''.replace('VAR_DARK',dark).replace('VAR_ACCENT',accent).replace('VAR_RADIUS',str(radius))
 if not mobile:css+=f'.logo{{{side}:38px;top:23px;width:250px;height:66px}}.headline{{{side}:38px;top:114px;width:465px;max-height:134px;font-size:{42+site["seed"]%5}px}}.cta{{{side}:38px;top:285px;min-width:285px;max-width:465px;height:61px;padding:0 22px;font-size:25px}}.notice{{{side}:40px;bottom:14px;font-size:14px;max-width:500px}}'
 else:css+=f'.logo{{left:28px;top:24px;width:{220+site["seed"]%25}px;height:66px}}.headline{{left:30px;right:30px;bottom:160px;font-size:{46+site["seed"]%5}px}}.cta{{left:30px;right:{30 if family=="gallery" else 115}px;bottom:70px;height:62px;font-size:{25 if c=="PH" else 28}px;padding:0 12px}}.notice{{left:28px;right:28px;bottom:9px;font-size:22px;text-align:right}}'
 art=''
 if family=='hero':
  art='<img class="art" src="'+uri(hero)+'"><div class="shade"></div>'
  if not mobile:
   css+=f'.art{{{artside}:0;top:0;width:72%;height:100%;object-position:70% {12+site["seed"]%20}%}}.shade{{background:linear-gradient({"270deg" if right else "90deg"},{dark} 25%,{dark}ba 41%,transparent 70%)}}'
   if right:css+='.art{transform:scaleX(-1)}'
   if layout in [2,3,6,7]:css+='.headline{font-size:47px;color:'+accent+';text-shadow:0 2px 0 #0008,0 4px 9px #0008}.cta{background:linear-gradient(#ffe5a0,'+accent+');box-shadow:0 3px 0 #71420c}'
  else:
   css+=f'.art{{inset:0;width:100%;height:100%;object-position:{60+site["seed"]%17}% top}}.shade{{background:linear-gradient(transparent 34%,{dark}20 45%,{dark}ee 65%,{dark} 94%)}}.headline{{text-shadow:0 2px 0 #0008,0 4px 9px #0008}}'
   if site['mobileLayout'] in [1,3]:css+='.headline{text-align:center}.cta{right:30px}.headline{color:'+accent+'}'
 elif family=='gallery':
  art='<div class="cards">'+''.join('<img src="'+uri(p)+'">' for p in chosen)+'</div>'
  css+='body{background:#f1f4fc;color:#15213e}.cta{background:'+primary+';color:#fff}.notice{color:#4b5670}.cards img:nth-child(1){transform:rotate(-6deg)}.cards img:nth-child(2){transform:translateY(-18px)}.cards img:nth-child(3){transform:rotate(6deg)}'
  if not mobile:css+=f'.cards{{{artside}:30px;top:{88+site["seed"]%14}px;gap:22px}}.cards img{{width:176px;height:236px}}'
  else:css+='.headline{top:113px;bottom:auto;font-size:45px;max-height:115px}.cards{left:36px;right:36px;top:260px;gap:23px}.cards img{width:174px;height:226px}.cta{right:30px}'
  if c=='ID':css+='.cards img{object-position:70% center}'
 else:
  feature=hero;art='<img class="art" src="'+uri(feature)+'"><div class="plane"></div>'
  css+='.plane{background:'+accent+'}.headline{color:#10203a}.cta{background:'+dark+';color:#fff}.notice{color:#10203a}'
  if not mobile:css+=f'.art{{{artside}:0;top:0;width:58%;height:100%;object-position:center {10+site["seed"]%19}%}}.plane{{{side}:0;top:102px;bottom:0;width:535px}}.headline{{font-size:43px}}'
  else:css+='.art{left:0;top:104px;width:100%;height:365px;object-position:center 14%}.plane{left:0;right:0;top:447px;bottom:0}.headline{top:461px;bottom:auto;font-size:34px;max-height:78px}.cta{left:30px;right:30px;bottom:62px;height:60px;font-size:27px}.notice{font-size:20px;bottom:7px}'
 if not mobile:
  css+='.headline{top:142px;width:max-content;max-width:465px}.cta{top:248px;font-size:29px}'
  if right:css+='.logo{object-position:right center}'
 if frame=='b':css+='.art{filter:brightness(1.12)}.cta{filter:brightness(1.08)}'
 # Slightly different visual framing and spacing are part of the site-specific design, not an identifier watermark.
 if family!='feature' or not mobile:
  css+='.headline{font-size:'+str(55 if not mobile else 56)+'px}'
 css+='.cta{white-space:nowrap}.headline{line-height:1.18}'
 if c=='BD':css+='.cta{line-height:1.35}'
 css+=f'.logo{{filter:drop-shadow(0 {site["seed"]%3}px 3px #0003)}}'
 body=art+'<img class="logo" src="'+uri(logo)+'"><h1 class="headline">'+html.escape(title)+'</h1><div class="cta">'+html.escape(cta)+'</div><small class="notice">'+html.escape(notice)+'</small>'
 production={'domain':site['domain'],'country':c,'countryName':copy['countryName'],'language':copy['language'],'brand':copy['brand'],'family':family,'pcLayout':site['pcLayout'],'mobileLayout':site['mobileLayout'],'headline':title,'cta':cta,'notice':notice,'sourceGames':[p.name for p in chosen],'productionPrompt':f"Independently compose a {fmt} campaign for adult viewers in {copy['countryName']}, language {copy['language']}. Use the actual brand logo and approved {family} direction. Exact text: {title}; CTA: {cta}; disclosure: {notice}. No fabricated bonuses or results. Mobile and desktop must have independent compositions."}
 return '<!doctype html><html lang="'+copy['language']+'"><head><meta charset="utf-8"><style>'+css+'</style></head><body>'+body+'</body></html>',w,h,production
def render(site,page):
 folder=READY/site['host']/site['domain'];folder.mkdir(parents=True,exist_ok=True);metadata={'revision':'slots-20261217','domain':site['domain'],'host':site['host'],'country':site['country'],'brand':COPY[site['country']]['brand'],'assets':{},'formats':{}}
 for fmt in ['pc','mobile']:
  images=[]
  for frame in ['a','b']:
   source,w,h,production=make(site,fmt,frame);page.set_viewport_size({'width':w,'height':h});page.set_content(source);page.wait_for_function('[...document.images].every(i=>i.complete&&i.naturalWidth>0)');page.evaluate('document.fonts.ready')
   boxes={sel:page.locator(sel).bounding_box() for sel in ['.logo','.headline','.cta','.notice']}
   for sel,box in boxes.items():assert box and box['x']>=0 and box['y']>=0 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(site['domain'],fmt,sel,box)
   assert boxes['.headline']['y']+boxes['.headline']['height']<boxes['.cta']['y']-2,(site['domain'],fmt,'headline/CTA overlap',boxes)
   assert boxes['.cta']['y']+boxes['.cta']['height']<boxes['.notice']['y']-1 or (boxes['.cta']['x']+boxes['.cta']['width']<boxes['.notice']['x']),(site['domain'],fmt,'CTA/disclosure overlap',boxes)
   image=Image.open(io.BytesIO(page.screenshot())).convert('RGB');images.append(image)
   if site['id']<8:
    previews=OUT/'previews-v2';previews.mkdir(exist_ok=True);image.save(previews/(site['domain']+'-'+fmt+'-'+frame+'.png'))
  images[0].save(folder/(fmt+'-a.webp'),quality=92,method=4);palette=[i.quantize(colors=256,method=Image.Quantize.MEDIANCUT) for i in images];target=folder/(fmt+'.gif');palette[0].save(target,save_all=True,append_images=palette[1:],duration=[1200,1200],loop=0,optimize=False,disposal=2)
  with Image.open(target) as gif:assert gif.n_frames==2 and gif.info['duration']==1200
  metadata['formats'][fmt]={**production,'width':w,'height':h,'frames':2,'frameDurationMs':1200}
  for name in [fmt+'.gif',fmt+'-a.webp']:
   raw=(folder/name).read_bytes();metadata['assets'][name]={'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)}
 (folder/'creative.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf8')
 print(json.dumps({'rendered':site['domain'],'family':metadata['formats']['pc']['family'],'shard':shard}),flush=True)
def main():
 status=json.loads((ROOT/'deploy/per-site-ads-20261216/direction-status.json').read_text(encoding='utf8'));assert status['approved'],'Direction approval required'
 sites=[s for s in SITES[:limit] if s['id']%shards==shard];done=0
 with sync_playwright() as p:
  browser=p.chromium.launch(channel='chrome',headless=True);page=browser.new_page(device_scale_factor=1)
  for site in sites:
   if '--force' in sys.argv or not (READY/site['host']/site['domain']/'creative.json').exists():render(site,page)
   done+=1;(OUT/('render-v2-status-'+str(shard)+'.json')).write_text(json.dumps({'shard':shard,'done':done,'total':len(sites),'updated':time.time()},indent=2),encoding='utf8')
  browser.close()
 if shards==1:
  for host in {s['host'] for s in sites}:
   items={}
   for site in sites:
    if site['host']!=host:continue
    item=json.loads((READY/host/site['domain']/'creative.json').read_text(encoding='utf8'))['formats']['pc']
    items[site['domain']]={k:item[k] for k in ('family','brand','country','headline')}
   (READY/host/'manifest.json').write_text(json.dumps(items,ensure_ascii=False),encoding='utf8')
if __name__=='__main__':main()
