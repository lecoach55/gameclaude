"""17/12 (harmonie : sapins enneigés « trop bruités et trop nets », netteté 38 contre 11 pour le sol) : filtre médian 3 px sur la couleur,
contraste des taches claires ×0,6 vers la moyenne locale, alpha intact. Une seule fois. Usage : python3 sapins_neige_doux.py jeu/imp"""
import sys, glob, os, numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1]
for p in sorted(glob.glob(os.path.join(D, 'sapin_?N_[hb].webp'))):
    im = Image.open(p).convert('RGBA'); a = np.array(im).astype(np.float32)
    rgb = Image.fromarray(a[..., :3].astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    loc = np.array(rgb.filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32); m = np.array(rgb).astype(np.float32)
    a[..., :3] = loc + (m - loc) * .6
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=88, method=6); print(p)
