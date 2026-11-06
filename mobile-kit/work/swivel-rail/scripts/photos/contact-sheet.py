import sys, os
from PIL import Image, ImageDraw
D = sys.argv[4] if len(sys.argv) > 4 else "t"
lo, hi, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
files = [f for f in sorted(os.listdir(D)) if lo <= int(f[:3]) < hi]
cw, ch, cols = 130, 165, 12
rows = (len(files)+cols-1)//cols
S = Image.new("RGB", (cols*cw, rows*ch), "white"); d = ImageDraw.Draw(S)
for k, f in enumerate(files):
    im = Image.open(D+"/"+f).convert("RGB"); im.thumbnail((cw-6, ch-22))
    x, y = (k%cols)*cw, (k//cols)*ch
    S.paste(im, (x+3, y+3)); d.text((x+4, y+ch-17), f[:3], fill="red")
S.save(out); print(out, len(files))
