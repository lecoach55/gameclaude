"""17/12 (harmonie : décor « découpé au couteau » sur un sol flou — netteté des montagnes 22-35 contre 16-20 pour le sol) :
flou gaussien 0,6 px sur la couleur des montagnes (alpha intact). Une seule fois. Usage : python3 montagnes_douces.py jeu/imp"""
import sys, glob, os, numpy as np
from PIL import Image, ImageFilter
for p in sorted(glob.glob(os.path.join(sys.argv[1], 'mont_*_h.webp'))):
    im = Image.open(p).convert('RGBA'); a = np.array(im)
    # flou sur la couleur prémultipliée (les bords ne prennent pas le noir du fond transparent)
    al = a[..., 3:4].astype(np.float32) / 255; pm = Image.fromarray(np.clip(a[..., :3] * al, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))
    ab = Image.fromarray(a[..., 3]).filter(ImageFilter.GaussianBlur(.6)); abf = np.maximum(np.array(ab).astype(np.float32) / 255, 1e-3)[..., None]
    c = np.clip(np.array(pm).astype(np.float32) / abf, 0, 255); a[..., :3] = np.where(al > .02, c, a[..., :3]).astype(np.uint8)
    Image.fromarray(a, 'RGBA').save(p, 'WEBP', quality=84, method=6); print(p)
