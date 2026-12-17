"""Typeset localized ad text with browser fonts, then encode exactly two GIF frames."""
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import base64,html,json
ROOT=Path(__file__).resolve().parents[1];assets=ROOT/'public/promotions-20261216';report=Path('E:/brazil_site_group/reports/promotion-enter-20261217');frames=report/'typeset-frames';frames.mkdir(parents=True,exist_ok=True)
dest=ROOT/'public/slots-20261217'
dest.mkdir(parents=True,exist_ok=True)
labels=json.loads((ROOT/'deploy/per-site-ads-20261216/copy.json').read_text(encoding='utf8'))
copy={code.lower():(data['brand'],data['headlines'][0],data['buttons'][0],data['notice']) for code,data in labels.items()}
sizes={'wide':(1200,400),'square':(640,640),'tall':(480,640)};manifest=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True)
 for country,(brand,headline,cta,notice) in copy.items():
  for fmt,(w,h) in sizes.items():
   rendered=[]
   for variant in ['a','b']:
    image=base64.b64encode((assets/(('ph' if country=='fil' else country)+'-'+fmt+'-'+variant+'.png')).read_bytes()).decode();wide=fmt=='wide'
    css='''*{box-sizing:border-box}body{margin:0;font-family:Arial,"Nirmala UI",sans-serif;color:white;width:100vw;height:100vh;position:relative;overflow:hidden}img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}.shade{position:absolute;inset:0;background:linear-gradient(90deg,#000b,transparent 72%)}.brand,.headline,.cta,.notice{position:absolute;margin:0;text-shadow:0 2px 6px #0009}.brand{font-weight:900;color:#ffe49b}.headline{font-weight:700}.cta{display:inline-block;background:linear-gradient(#ffeab2,#eab84c);color:#172336;text-shadow:none;font-weight:800;border-radius:12px;padding:14px 24px;border:2px solid #fff3c6;max-width:88%}.notice{font-size:14px}'''
    if wide:css+='''.brand{left:5%;top:10%;font-size:68px}.headline{left:5%;top:36%;font-size:54px;max-width:62%;line-height:1.3}.cta{left:5%;bottom:16%;font-size:32px}.notice{left:5%;bottom:5%;font-size:16px}'''
    else:css+='''.shade{background:linear-gradient(#000b,transparent 35%,transparent 54%,#030812ef 71%,#030812 100%)}.brand{top:5%;left:5%;right:5%;text-align:center;font-size:''' + ('54px' if fmt=='square' else '44px') + '''}.headline{bottom:24%;left:5%;right:5%;text-align:center;font-size:''' + ('46px' if fmt=='square' else '38px') + ''';line-height:1.25}.cta{left:8%;right:8%;bottom:9%;text-align:center;font-size:''' + ('30px' if fmt=='square' else '25px') + ''';padding:13px 12px}.notice{bottom:3%;left:3%;right:3%;text-align:center;font-size:16px}'''
    page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);page.set_content('<html lang="'+labels[country.upper()]['language']+'"><head><meta charset="utf-8"><style>'+css+'</style></head><body><img src="data:image/png;base64,'+image+'"><div class="shade"></div><strong class="brand">'+html.escape(brand)+'</strong><div class="headline">'+html.escape(headline)+'</div><div class="cta">'+html.escape(cta)+'</div><small class="notice">'+html.escape(notice)+'</small></body></html>');page.wait_for_function('document.images[0].complete');page.evaluate('document.fonts.ready');file=frames/(country+'-'+fmt+'-'+variant+'.png');boxes=[page.locator('.'+k).bounding_box() for k in ('brand','headline','cta','notice')]
    assert all(a['y']+a['height']<b['y'] and a['x']>=0 and a['x']+a['width']<=w+1 for a,b in zip(boxes,boxes[1:])),(country,fmt,boxes)
    page.screenshot(path=str(file));page.close()
    im=Image.open(file).convert('RGB');im.save(dest/(country+'-'+fmt+'-'+variant+'.webp'),quality=92,method=6);rendered.append(im.quantize(colors=256,method=Image.Quantize.MEDIANCUT))
   target=dest/(country+'-'+fmt+'.gif');rendered[0].save(target,save_all=True,append_images=rendered[1:],duration=[1200,1200],loop=0,optimize=False,disposal=2)
   with Image.open(target) as check:assert check.n_frames==2 and check.info['duration']==1200
   manifest.append({'country':country,'format':fmt,'width':w,'height':h,'frames':2,'durationMs':1200,'bytes':target.stat().st_size,'file':str(target.relative_to(ROOT))});print(json.dumps(manifest[-1]),flush=True)
 browser.close()
(dest/'gif-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
