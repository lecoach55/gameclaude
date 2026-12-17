"""17/12 (graphiste : tas d'or « éponges » jaune-vert saturés) : or plus chaud et plus contrasté — teinte tirée vers l'orangé,
saturation ×0,85, ombres plus sombres, reflets plus clairs. À lancer une seule fois. Usage : python3 or_teinte.py jeu/imp/lv_pile_or*.webp"""
import sys, numpy as np
from PIL import Image
for p in sys.argv[1:]:
    a = np.array(Image.open(p).convert('RGBA')).astype(np.float32); c = a[..., :3] / 255
    L = (c * [.3, .59, .11]).sum(2, keepdims=True)
    Lc = np.clip((L - .5) * 1.3 + .6, 0, 1)                      # contraste
    or_ = np.concatenate([Lc ** .6 * 1.0, Lc ** .85 * .86, Lc ** 1.6 * .4], 2)   # rampe or : ombres brun-rouge, lumières jaune pâle
    hi = np.clip((Lc - .75) / .25, 0, 1); or_ = or_ * (1 - hi) + np.array([1, .95, .78]) * hi
    s = (c.max(2) - c.min(2))[..., None]; m = np.clip(s * 3, 0, 1)   # seulement les pixels dorés (pas le sol ni les ombres neutres)
    a[..., :3] = np.clip((c * (1 - m) + or_ * m) * 255, 0, 255)
    Image.fromarray(a.astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=88, method=6); print(p)
