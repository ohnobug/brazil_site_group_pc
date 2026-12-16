"""Compose per-site desktop/mobile artwork, then encode two-frame GIF and WebP 92."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import base64,hashlib,html,json,sys,time
ROOT=Path(__file__).resolve().parents[1]
OUT=Path('E:/brazil_site_group/reports/per-site-ads-20261216')
SITES=json.loads((ROOT/'deploy/per-site-ads-20261216/sites.json').read_text(encoding='utf8'))
args=dict(a[2:].split('=',1) for a in sys.argv[1:] if '=' in a)
shard=int(args.get('shard','0'));shards=int(args.get('shards','1'));limit=int(args.get('limit','615'))
sites=[s for s in SITES[:limit] if s['id']%shards==shard]
watch='--watch' in sys.argv
COPY={
 'ID':('K234.TOP',['Jelajahi pilihan permainan','Temukan suasana permainan baru','Kenali pilihan favorit Anda','Buka koleksi permainan'],['LIHAT PERMAINAN','JELAJAHI PLATFORM'],'21+ · Iklan · Platform eksternal'),
 'PH':('A45.APP',['Tuklasin ang mga laro','Silipin ang game lobby','Hanapin ang bagong paborito','Tingnan ang koleksiyon ng laro'],['TINGNAN ANG MGA LARO','BISITAHIN ANG PLATFORM'],'21+ · Patalastas · Panlabas na platform'),
 'BD':('600VIP.COM',['গেমের সংগ্রহ দেখুন','নতুন গেমের জগৎ ঘুরে দেখুন','আপনার পছন্দের গেম খুঁজুন','গেমের তালিকা দেখুন'],['গেম দেখুন','প্ল্যাটফর্ম দেখুন'],'১৮+ · বিজ্ঞাপন · বাহ্যিক প্ল্যাটফর্ম'),
 'BR':('H456.COM',['Explore o catálogo de jogos','Descubra novas experiências','Encontre seu próximo favorito','Conheça a coleção de jogos'],['VER JOGOS','EXPLORAR PLATAFORMA'],'21+ · Publicidade · Plataforma externa')}
def compose(site,fmt,variant,page):
 brand,heads,buttons,notice=COPY[site['country']];i=site['id'];mobile=fmt=='mobile';w,h=(640,640) if mobile else (1200,400)
 art=OUT/'raw'/site['domain']/(fmt+'-'+variant+'.png')
 data=base64.b64encode(art.read_bytes()).decode();dark,accent=site['palette'];layout=site['mobileLayout'] if mobile else site['pcLayout'];right=not mobile and layout%2
 headline=heads[(i+(1 if variant=='b' else 0))%len(heads)];cta=buttons[variant=='b'];radius=site['radius'];serif=i%5 in (2,4)
 css='''*{box-sizing:border-box}html,body{width:100%;height:100%;margin:0;overflow:hidden}body{position:relative;color:#fff;font-family:Arial,"Nirmala UI",sans-serif;background:VAR_DARK}img.art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.shade{position:absolute;inset:0}.panel{position:absolute;z-index:1}.brand,.headline,.cta,.notice{position:relative}.brand{font-weight:900;letter-spacing:-1px;line-height:1.05;color:VAR_ACCENT}.headline{font-weight:700;line-height:1.18}.cta{display:inline-block;color:#122131;background:VAR_ACCENT;font-weight:800;border:2px solid #fff5;text-align:center;text-decoration:none;text-shadow:none}.notice{position:absolute;bottom:16px;font-size:12px;line-height:1.35;color:#fff}.rule{width:72px;height:4px;background:VAR_ACCENT;position:relative;margin:14px 0}.brand,.headline{text-shadow:0 2px 7px #0006}.decoration{position:absolute;z-index:0;pointer-events:none;border:1px solid #fff4}.headline{font-family:VAR_FONT}'''.replace('VAR_DARK',dark).replace('VAR_ACCENT',accent).replace('VAR_FONT','Georgia,"Nirmala UI",serif' if serif else 'Arial,"Nirmala UI",sans-serif')
 if not mobile:
  side='right' if right else 'left';other='left' if right else 'right'
  css+=f'.shade{{background:linear-gradient({"270deg" if right else "90deg"},#000d,#0004 48%,transparent 72%)}}.panel{{{side}:5%;top:10%;width:44%;height:78%}}.brand{{font-size:54px}}.headline{{font-size:30px;margin-top:14px;max-width:100%;min-height:76px}}.cta{{font-size:22px;padding:13px 23px;border-radius:{radius}px;margin-top:10px}}.notice{{{side}:5%;max-width:49%}}'
  if layout in (2,3):css+=f'.panel{{padding:20px 24px;{side}:3.5%;top:5%;height:85%;border:1px solid {accent}88;border-radius:{radius}px;background:{dark}dd}}.brand{{font-size:48px}}.headline{{font-size:28px;margin-top:10px}}.rule{{margin:10px 0}}.cta{{margin-top:2px}}'
  if layout in (4,5):css+='.brand{font-size:47px;letter-spacing:2px}.headline{font-size:32px;max-width:95%}.cta{background:transparent;color:#fff;border-width:2px}.rule{width:112px;height:2px}'
  if layout in (6,7):css+=f'.panel{{border-{side}:5px solid {accent};padding-{side}:22px}}.brand{{font-size:49px}}.headline{{font-size:29px}}.decoration{{{side}:0;bottom:0;width:36%;height:13px;background:{accent};border:0}}'
 else:
  css+=f'.shade{{background:linear-gradient(#000d,transparent 37%,transparent 46%,#000e 76%)}}.panel{{inset:0}}.brand{{position:absolute;left:6%;right:6%;top:5%;text-align:center;font-size:52px}}.headline{{position:absolute;left:7%;right:7%;bottom:28%;font-size:29px;text-align:center}}.rule{{position:absolute;left:44%;bottom:24%;margin:0}}.cta{{position:absolute;left:7%;right:7%;bottom:10%;font-size:22px;padding:16px 12px;border-radius:{radius}px}}.notice{{left:4%;right:4%;bottom:3%;text-align:center}}'
  if layout==1:css+='.brand{text-align:left;font-size:47px;top:6%}.headline{text-align:left;bottom:29%;font-size:31px}.rule{left:7%;width:100px}.cta{right:18%;text-align:left;padding-left:22px}'
  if layout==2:css+=f'.brand{{top:5%;left:7%;right:7%;padding:12px 8px;background:{dark}e6;border:1px solid {accent}88;font-size:46px;border-radius:{radius}px}}.headline{{font-size:28px;bottom:29%}}.cta{{background:#fff;color:{dark};border-color:{accent}}}.decoration{{inset:16px;border:2px solid {accent}66;border-radius:{radius}px}}'
  if layout==3:css+=f'.brand{{font-size:45px;letter-spacing:2px;top:7%}}.headline{{font-size:30px;bottom:29%}}.cta{{left:10%;right:10%;background:{dark};border-color:{accent};color:#fff}}.rule{{width:130px;left:40%}}'
 body='<img class="art" src="data:image/png;base64,'+data+'"><div class="shade"></div><div class="decoration"></div><div class="panel"><div class="brand">'+html.escape(brand)+'</div><div class="headline">'+html.escape(headline)+'</div><div class="rule"></div><div class="cta">'+html.escape(cta)+'</div></div><small class="notice">'+html.escape(notice)+'</small>'
 page.set_viewport_size({'width':w,'height':h});page.set_content('<html lang="'+{'ID':'id','PH':'fil','BD':'bn-BD','BR':'pt-BR'}[site['country']]+'"><head><meta charset="utf-8"><style>'+css+'</style></head><body>'+body+'</body></html>');page.wait_for_function('document.images[0].complete');page.evaluate('document.fonts.ready')
 for selector in ['.brand','.headline','.cta','.notice']:
  box=page.locator(selector).bounding_box();assert box and box['x']>=0 and box['y']>=0 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(site['domain'],fmt,selector,box)
 return Image.open(__import__('io').BytesIO(page.screenshot())).convert('RGB')
def render(site,page):
 folder=OUT/'ready'/site['host']/site['domain'];folder.mkdir(parents=True,exist_ok=True);manifest={**site,'revision':'per-site-v1','frames':2,'frameDurationMs':1200,'assets':{}}
 for fmt in ['pc','mobile']:
  images=[compose(site,fmt,v,page) for v in ['a','b']]
  images[0].save(folder/(fmt+'-a.webp'),quality=92,method=4)
  frames=[im.quantize(colors=256,method=Image.Quantize.MEDIANCUT) for im in images]
  target=folder/(fmt+'.gif');frames[0].save(target,save_all=True,append_images=frames[1:],duration=[1200,1200],loop=0,optimize=False,disposal=2)
  with Image.open(target) as gif:assert gif.n_frames==2 and gif.info['duration']==1200
  for name in [fmt+'.gif',fmt+'-a.webp']:
   raw=(folder/name).read_bytes();manifest['assets'][name]={'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)}
  if site['id']<4:
   sample=OUT/'previews';sample.mkdir(exist_ok=True);images[0].save(sample/(site['domain']+'-'+fmt+'.png'))
 (folder/'creative.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
 return manifest
def main():
 direction=json.loads((ROOT/'deploy/per-site-ads-20261216/direction-status.json').read_text(encoding='utf8'))
 if (not direction['approved'] or direction.get('generator')!='flux-generic-draft') and '--draft' not in sys.argv:raise SystemExit('Batch paused pending design review; rejected drafts cannot be encoded for publication.')
 with sync_playwright() as p:
  browser=p.chromium.launch(channel='chrome',headless=True);page=browser.new_page(device_scale_factor=1)
  while True:
   pending=[];completed=0
   for site in sites:
    target=OUT/'ready'/site['host']/site['domain']/'creative.json'
    if target.exists():completed+=1;continue
    if all((OUT/'raw'/site['domain']/(fmt+'.json')).exists() for fmt in ['pc','mobile']):
     render(site,page);completed+=1;print(json.dumps({'rendered':site['domain'],'shard':shard,'completed':completed}),flush=True)
    else:pending.append(site)
   (OUT/('encoding-status-'+str(shard)+'.json')).write_text(json.dumps({'shard':shard,'requested':len(sites),'completed':completed,'pending':len(pending),'updated':time.time()},indent=2),encoding='utf8')
   if not pending or not watch:break
   time.sleep(3)
  browser.close()
if __name__=='__main__':main()
