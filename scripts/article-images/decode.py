from PIL import Image,ImageStat
from pathlib import Path
import hashlib,json,collections
base=Path('/imgs')
wanted=set(json.load(open('/checks.json')).values())
errors=[]
sizes=[]
for h in sorted(wanted):
 p=base/h
 if not p.is_file():
  p=next((f for f in Path('/test-render').glob('*.webp') if hashlib.sha256(f.read_bytes()).hexdigest()==h),None)
 try:
  assert p and hashlib.sha256(p.read_bytes()).hexdigest()==h
  im=Image.open(p);im.load();sizes.append(min(im.size))
  if im.mode=='RGBA' and im.getextrema()[3][1]==0:errors.append((h,'transparent'))
  elif max(ImageStat.Stat(im.convert('RGB')).stddev)<3:errors.append((h,'flat'))
  elif min(im.size)<50:errors.append((h,'tiny',im.size))
 except Exception as e:errors.append((h,str(e)[:140]))
print(json.dumps(dict(total=len(wanted),decoded=len(sizes),smallest=min(sizes),errors=errors)))

