"""17/12 (refaits le même jour en ROC2 : VAR=s ROC2=1 rochers_peints.py, puis ce script) (graphiste : rochers du désert « chocolat » en combat et sur la carte) : grès des rochers roc_?s_h désaturé (×0,62) et éclairci (×1,08).
À lancer une seule fois sur les images d'origine (git show 61b3bdc:bannieres/jeu/imp/roc_as_h.webp …). Usage : python3 rocs_sable_doux.py jeu/imp"""
import sys, numpy as np
from PIL import Image
d = sys.argv[1]
for l in 'abcd':
    p = f'{d}/roc_{l}s_h.webp'; im = np.array(Image.open(p).convert('RGBA')).astype(np.float32)
    c = im[..., :3]; L = (c * [.3, .59, .11]).sum(2, keepdims=True)
    im[..., :3] = np.clip((L + (c - L) * .62) * 1.08, 0, 255)
    Image.fromarray(im.astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=90, method=6); print(p)
