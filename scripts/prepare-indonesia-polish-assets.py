"""Copy original generated assets into this project and export lighter WebP sizes."""
from pathlib import Path
from PIL import Image
import hashlib,json,shutil
root=Path(__file__).resolve().parents[1];report=root/'reports/indonesia-batch3-polish-2026-12-12'
source=Path('C:/Users/22815/.codex/generated_images/01a25485-3f37-7ad0-8436-efa2532c45ba')
files={'reading':'exec-ebb69259-a4b3-4cb1-960e-29edd3d85729.png','mobile':'exec-9d48d09f-f711-4f92-97fb-fbd33852cc96.png','account':'exec-c252bb97-7402-4190-8538-992d3eca4046.png'}
originals=report/'image-originals';originals.mkdir(exist_ok=True)
output=root/'public/nusantara3/editorial';output.mkdir(parents=True,exist_ok=True)
rows=[]
for name,file in files.items():
 original=originals/(name+'-v2.png');shutil.copy2(source/file,original)
 with Image.open(original) as image:
  image=image.convert('RGB')
  for suffix,width in [('',1200),('-small',600)]:
   size=image.copy();size.thumbnail((width,800),Image.Resampling.LANCZOS)
   target=output/(name+'-v2'+suffix+'.webp');size.save(target,'WEBP',quality=84,method=6)
   rows.append({'path':target.relative_to(root).as_posix(),'width':size.width,'height':size.height,'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'generatedOriginal':original.relative_to(root).as_posix()})
skills={}
for name in ['huashu-design','design-slop']:
 p=Path('C:/Users/22815/.codex/skills')/name/'SKILL.md'
 skills[name]={'path':str(p),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'installed':p.is_file()}
(report/'assets.json').write_text(json.dumps({'mode':'built-in image_gen','assets':rows,'skills':skills},ensure_ascii=False,indent=2),encoding='utf-8')
(report/'.gitignore').write_text('*.log\nscreenshots/\nimage-originals/\n',encoding='utf-8')
print(json.dumps({'assets':len(rows),'totalBytes':sum(x['bytes'] for x in rows),'bothSkillsInstalled':all(s['installed'] for s in skills.values())}))
