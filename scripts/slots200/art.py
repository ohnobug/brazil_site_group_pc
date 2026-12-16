from inventory import *
from PIL import Image, ImageOps

games = load(WORK / "inventory.json")
d = WORK / "art"
d.mkdir(exist_ok=True)
for k, g in games.items():
    with Image.open(g["file"]) as im:
        im.save(d / (k + ".webp"), quality=92, method=5)
print(len(list(d.glob("*.webp"))))
