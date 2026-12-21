"""Package first-party SVGs/wordmarks as browser ICO resources. Offline canvas."""
import json,base64,struct,sys,re
from pathlib import Path
from lxml import html
from playwright.sync_api import sync_playwright

def build():
    records={}
    for k in ('br','asia','new'):
        data=json.loads(Path(k+'-baseline.json').read_bytes())['pages']
        assets=json.loads(Path(k+'-icons.json').read_bytes())
        for d,v in data.items():
            x=html.fromstring(v['live'])
            body=x.xpath('string(//body/@style)')
            color=re.search(r'--(?:accent|ink|a):\s*(#[a-fA-F0-9]{6})',body)
            bgcolor=color[1]if color else '#18344c'
            svg=assets.get(d)
            if not svg:
                nodes=x.xpath('//header//a[1]//svg')
                if nodes:
                    svg=html.tostring(nodes[0],encoding='unicode',method='xml',with_tail=False)
                    svg=re.sub('viewbox=', 'viewBox=',svg,flags=re.I)
                    if 'xmlns='not in svg:svg=svg.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"',1)
                    svg=svg.replace('currentColor','#fff')
            if svg:assert '<svg'in svg and not re.search(r'<script|href=|url\(|onload',svg,re.I)
            records[d]=dict(svg=svg or '',bg=bgcolor,monogram=d[0].upper(),native=d in assets)
    assert len(records)==150
    out=Path('icons')
    out.mkdir(exist_ok=True)
    with sync_playwright()as p:
        b=p.chromium.launch()
        pg=b.new_page()
        pg.context.set_offline(True)
        for d,v in records.items():
            pngs=pg.evaluate("""async ({svg,bg,monogram,native})=>{
              let image;
              if(svg){
                image=new Image(128,128);
                image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
                await image.decode()
              }
              return [16,32,48,64].map(n=>{
                const c=document.createElement('canvas'); c.width=c.height=n;
                const g=c.getContext('2d');g.scale(n/64,n/64);
                if(!native){
                  g.fillStyle=bg;g.beginPath();g.roundRect(0,0,64,64,13);g.fill();
                }
                if(image){
                  const pad=native?0:7;g.drawImage(image,pad,pad,64-2*pad,64-2*pad);
                }else{
                  g.fillStyle='white';g.font='bold 48px Arial';g.textAlign='center';
                  g.fillText(monogram,32,49)
                }
                let data=g.getImageData(0,0,n,n).data;
                if(!data.some((v,i)=>i%4===3 && v>0))throw Error("Empty icon");
                return [n,c.toDataURL().split(',')[1]]
              })
            }""",v)
            hdr=struct.pack('<HHH',0,1,len(pngs))
            body=b''
            for size,enc in pngs:
                stream=base64.b64decode(enc)
                hdr+=struct.pack('<BBBBHHII',size,size,0,0,1,32,len(stream),6+16*len(pngs)+len(body))
                body+=stream
            (out/(d+'.ico')).write_bytes(hdr+body)
        b.close()
    print('icons',len(records))
if __name__=='__main__':build()
