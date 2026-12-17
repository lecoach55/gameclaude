"""17/12 (harmonie : sapins enneigés « papier peint plat », sans cœur sombre comme les sapins de l'herbe) : dégradé vertical
multiplicatif, ×0,68 au pied → ×1 aux deux tiers de la hauteur. Une seule fois. Usage : python3 sapins_neige_pied.py jeu/imp"""
import sys, glob, os, numpy as np
from PIL import Image
for p in sorted(glob.glob(os.path.join(sys.argv[1], 'sapin_?N_[hb].webp'))):
    a = np.array(Image.open(p).convert('RGBA')).astype(np.float32); al = a[..., 3] > 20
    ys = np.where(al.any(1))[0]; y0, y1 = ys.min(), ys.max(); y = np.arange(a.shape[0])[:, None]
    t = np.clip((y1 - y) / max(1, (y1 - y0) * .66), 0, 1); k = .68 + .32 * t * t * (3 - 2 * t)
    a[..., :3] *= k[..., None]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=88, method=6); print(p)
