from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
import base64,io,json,html
OUT=Path('E:/brazil_site_group/reports/per-site-ads-20261216/design-demos');ASSETS=OUT/'assets'
def uri(p):return 'data:image/'+('jpeg' if p.suffix=='.jpg' else 'png')+';base64,'+base64.b64encode(p.read_bytes()).decode()
logo=uri(ASSETS/'logo.png')
def artwork(concept,fmt,frame):
 remix=OUT/('R-'+concept+'-'+fmt+'-'+frame+'.png')
 return remix if remix.exists() else ASSETS/('game-3.jpg' if concept=='A' else 'game-1.jpg')
def document(concept,fmt,frame):
 mobile=fmt=='mobile';w,h=(640,640) if mobile else (1200,400)
 css='''*{box-sizing:border-box}body{margin:0;width:100vw;height:100vh;overflow:hidden;position:relative;font-family:Arial,"Nirmala UI",sans-serif}img{display:block}.art,.shade,.logo,.headline,.subtitle,.cta,.notice,.cards,.color-plane{position:absolute}.art{inset:0;width:100%;height:100%;object-fit:cover}.logo{object-fit:contain;object-position:left center;z-index:4}.headline{font-weight:800;line-height:1.08;z-index:3;margin:0}.subtitle{z-index:3;line-height:1.3}.cta{z-index:3;display:inline-flex;align-items:center;justify-content:center;gap:12px;font-weight:800;line-height:1.1;border:0;border-radius:6px}.cta svg{width:24px;height:24px}.notice{z-index:5;line-height:1.2}.cards{display:flex;z-index:2}.cards img{object-fit:cover;box-shadow:0 15px 28px #13276530;border-radius:8px}'''
 content='';subtitle='';heads={'A':'গেমের নতুন<br><span>দুনিয়া</span>','B':'দেখুন গেমের<br>সংগ্রহ','C':'নতুন গেমের<br>অভিজ্ঞতা'}
 headline='নতুন গেমের অভিজ্ঞতা' if concept=='C' and mobile else heads[concept]
 if concept=='A':
  content='<img class="art" src="'+uri(artwork('A',fmt,frame))+'"><div class="shade"></div>'
  css+='body{background:#061e16;color:#fff}.shade{inset:0;background:linear-gradient(90deg,#061e16f2,#061e16c9 38%,transparent 65%)}.headline span{color:#f5c363}.cta{background:#ffb12c;color:#18243c}.subtitle{color:#dde8fc}.notice{color:#b9c9df}'
  if mobile:
   css+='.art{height:470px;object-position:center top}.shade{background:linear-gradient(transparent 35%,#061e1633 49%,#061e16eb 68%,#061e16 91%)}.logo{left:30px;top:24px;width:210px;height:59px}.headline{left:30px;bottom:138px;font-size:57px;max-width:570px}.subtitle{left:32px;bottom:112px;font-size:18px}.cta{left:30px;bottom:36px;width:330px;height:62px;font-size:28px}.notice{right:30px;bottom:17px;font-size:14px}'
  else:
   css+='.art{left:540px;width:660px;object-position:center 27%}.logo{left:38px;top:24px;width:230px;height:65px}.headline{left:38px;top:108px;font-size:57px;max-width:500px}.subtitle{left:40px;top:242px;font-size:20px}.cta{left:38px;top:292px;width:290px;height:60px;font-size:27px}.notice{left:40px;bottom:18px;font-size:14px}'
  subtitle='600VIP-তে পছন্দের গেম খুঁজুন'
 elif concept=='B':
  ids=[0,1,2] if frame=='a' else [3,2,1]
  content='<div class="cards">'+''.join('<img src="'+uri(ASSETS/('game-'+str(i)+'.jpg'))+'">' for i in ids)+'</div>'
  css+='body{background:#f1f5ff;color:#14234b}.cta{background:#1b48d6;color:#fff}.subtitle{color:#495775}.notice{color:#546079}.cards img:nth-child(1){transform:rotate(-7deg)}.cards img:nth-child(2){transform:translateY(-22px)}.cards img:nth-child(3){transform:rotate(7deg)}'
  if mobile:
   css+='.logo{left:30px;top:25px;width:205px;height:57px}.headline{left:30px;top:105px;font-size:49px;line-height:1.05}.cards{left:35px;right:35px;top:260px;gap:25px}.cards img{width:173px;height:232px}.cards img:nth-child(2){transform:translateY(-22px)}.cta{left:30px;right:30px;bottom:42px;height:62px;font-size:28px}.notice{right:30px;bottom:17px;font-size:14px}.subtitle{right:35px;top:55px;font-size:17px;width:120px;text-align:right}'
  else:
   css+='.logo{left:38px;top:26px;width:218px;height:61px}.headline{left:38px;top:114px;font-size:52px;max-width:475px}.cards{left:591px;top:90px;gap:22px}.cards img{width:175px;height:234px}.cta{left:38px;top:292px;width:290px;height:60px;font-size:27px}.subtitle{left:40px;top:243px;font-size:20px}.notice{left:40px;bottom:18px;font-size:14px}'
  subtitle='600VIP গেম লবি'
 else:
  content='<img class="art" src="'+uri(artwork('C',fmt,frame))+'"><div class="color-plane"></div>'
  css+='body{background:#07152d;color:#0a1734}.color-plane{background:#efb96d}.cta{background:#07152d;color:#fff}.notice{color:#fff}'
  if mobile:
   css+='.art{top:100px;height:420px;object-position:center top}.logo{left:30px;top:24px;width:210px;height:59px}.color-plane{left:0;right:0;top:445px;height:195px}.headline{left:28px;top:466px;font-size:39px;line-height:1.2;max-width:590px}.cta{left:30px;right:30px;bottom:42px;height:62px;font-size:28px;background:#07152d;color:#fff}.notice{right:30px;bottom:17px;font-size:14px}'
  else:
   css+='.art{left:545px;width:655px;object-position:center 25%}.logo{left:38px;top:20px;width:218px;height:61px}.color-plane{left:0;top:100px;bottom:0;width:545px}.headline{left:36px;top:120px;font-size:51px;line-height:1.2;max-width:500px}.cta{left:38px;top:285px;width:290px;height:60px;font-size:27px}.notice{left:40px;bottom:18px;font-size:14px;color:#152242}'
 if frame=='b':css+=' .art{filter:brightness(1.12)}'
 if mobile:css+=' .notice{font-size:22px;bottom:5px}.subtitle{display:none}'
 if mobile and concept=='C':css+=' .notice{color:#152242}'
 content+='<img class="logo" src="'+logo+'"><h1 class="headline">'+headline+'</h1>'
 if subtitle:content+='<div class="subtitle">'+html.escape(subtitle)+'</div>'
 content+='<div class="cta">গেমগুলো দেখুন<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.3"/></svg></div><small class="notice">১৮+ · বিজ্ঞাপন</small>'
 return '<!doctype html><html lang="bn-BD"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>'+css+'</style></head><body>'+content+'</body></html>',w,h
manifest=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True);page=browser.new_page(device_scale_factor=1)
 for concept in ['A','B','C']:
  for fmt in ['pc','mobile']:
   frames=[]
   for frame in ['a','b']:
    source,w,h=document(concept,fmt,frame);file=OUT/(concept+'-'+fmt+'-'+frame+'.html');file.write_text(source,encoding='utf8');page.set_viewport_size({'width':w,'height':h});page.goto(file.as_uri());page.evaluate('document.fonts.ready');page.wait_for_function('[...document.images].every(i=>i.complete&&i.naturalWidth>0)')
    boxes={}
    for selector in ['.headline','.logo','.cta','.notice']:
     box=page.locator(selector).bounding_box();assert box and box['x']>=0 and box['y']>=0 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(concept,fmt,selector,box);boxes[selector]=box
    assert boxes['.headline']['y']+boxes['.headline']['height']<boxes['.cta']['y']-2,(concept,fmt,'headline overlaps CTA')
    raw=page.screenshot();(OUT/(concept+'-'+fmt+'-'+frame+'-final.png')).write_bytes(raw);im=Image.open(io.BytesIO(raw)).convert('RGB');frames.append(im.quantize(colors=256,method=Image.Quantize.MEDIANCUT))
    if frame=='a':im.save(OUT/(concept+'-'+fmt+'.webp'),quality=92,method=4)
   target=OUT/(concept+'-'+fmt+'.gif');frames[0].save(target,save_all=True,append_images=frames[1:],duration=[1200,1200],loop=0,optimize=False,disposal=2)
   with Image.open(target) as gif:assert gif.n_frames==2
   manifest.append({'concept':concept,'format':fmt,'frames':2,'frameDuration':1200,'width':w,'height':h,'bytes':target.stat().st_size})
 browser.close()
(OUT/'render-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf8')
board=Image.new('RGB',(1328,800),'#e8ebf1');draw=ImageDraw.Draw(board);font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',27)
for i,c in enumerate(['A','B','C']):
 x=24+i*440;draw.text((x,15),c,fill='#13203a',font=font)
 pc=Image.open(OUT/(c+'-pc-a-final.png')).convert('RGB');pc.thumbnail((416,139));board.paste(pc,(x,62))
 mobile=Image.open(OUT/(c+'-mobile-a-final.png')).convert('RGB');mobile.thumbnail((416,416));board.paste(mobile,(x,225))
 draw.text((x,665),{'A':'SUPER ACE COVER HERO','B':'REAL GAME GALLERY','C':'WESTERN COVER FEATURE'}[c],fill='#13203a',font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',20))
board.save(OUT/'three-directions.jpg',quality=95)
print(json.dumps({'directions':3,'sizesPerDirection':2,'framesPerGif':2,'imageFile':'three-directions.jpg'}))
