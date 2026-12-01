"""Prepare verified full-size versions of the existing PCauto catalog photos.

Offline maintenance tool: requires Pillow. Homepage thumbnails remain separate.
"""
import hashlib
import io
import json
import re
import time
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
AGENT = 'SiteGroupCollector/1.0'
catalog = json.loads((ROOT/'src/generated/catalog.json').read_text(encoding='utf-8'))
sources = json.loads((ROOT/'public/images/sources.json').read_text(encoding='utf-8'))
source_by_name = {Path(row['file']).stem:row['source'] for row in sources}
out = ROOT/'public/images/models'
out.mkdir(exist_ok=True)
media = {}
parser = RobotFileParser('https://img.pcauto.com.cn/robots.txt')
try:
    with urllib.request.urlopen(urllib.request.Request(parser.url,headers={'User-Agent':AGENT}),timeout=20) as response:
        parser.parse(response.read(100000).decode('utf-8',errors='replace').splitlines())
except urllib.error.HTTPError as error:
    if error.code not in (404,410):
        raise
    parser.parse(['User-agent: *','Allow: /'])

for car in catalog['cars']:
    source = source_by_name[car['id']]
    source = re.sub(r'_\d+x\d+(?=\.[a-zA-Z]+$)','',source)
    parts = urlsplit(source)
    if parts.scheme != 'https' or parts.hostname != 'img.pcauto.com.cn' or not parser.can_fetch(AGENT,source):
        raise ValueError('Unexpected or disallowed image source')
    path = out/(car['id']+'.webp')
    if not path.exists():
        delay = parser.crawl_delay(AGENT) or 1
        if delay > 60:
            raise ValueError('Image source crawl delay requires manual handling')
        time.sleep(delay)
        with urllib.request.urlopen(urllib.request.Request(source,headers={'User-Agent':AGENT}),timeout=25) as response:
            if urlsplit(response.url).hostname != parts.hostname:
                raise ValueError('Image source redirected to another host')
            raw = response.read(2_000_001)
        if len(raw)>2_000_000:
            raise ValueError('Image exceeds 2 MB')
        image = Image.open(io.BytesIO(raw))
        if min(image.size)<500 or image.width*image.height>16_000_000:
            raise ValueError('Full-size image has unexpected dimensions')
        rgba = image.convert('RGBA')
        canvas = Image.new('RGB',rgba.size,'white')
        canvas.paste(rgba,mask=rgba.getchannel('A'))
        canvas.thumbnail((1200,900))
        canvas.save(path,'WEBP',quality=88)
    with Image.open(path) as image:
        media[car['id']] = {'image':'/images/models/'+path.name,'source':source,'width':image.width,'height':image.height,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
    print(car['id'],media[car['id']]['width'],media[car['id']]['height'],flush=True)
(ROOT/'src/generated/brasilgiro-media.json').write_text(json.dumps(media,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
