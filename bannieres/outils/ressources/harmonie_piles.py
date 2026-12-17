"""17/12 (harmonie : couleurs « jouet ») : or vieilli et gemmes moins vives — saturation et luminance réduites. Une seule fois.
Usage : python3 harmonie_piles.py jeu/imp"""
import sys, glob, os, numpy as np
from PIL import Image
D = sys.argv[1]
for motif, ks, kl in (('lv_pile_or*.webp', .78, .9), ('lv_pile_gemmes*.webp', .78, .95)):
    for p in sorted(glob.glob(os.path.join(D, motif))):
        a = np.array(Image.open(p).convert('RGBA')).astype(np.float32); c = a[..., :3]
        L = (c * [.299, .587, .114]).sum(2, keepdims=True); a[..., :3] = np.clip((L + (c - L) * ks) * kl, 0, 255)
        Image.fromarray(a.astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=88, method=6); print(p)
