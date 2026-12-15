"""Teintes des entrées de mine de la carte (15/12, art-bannieres-13 : « pierre gris-bleu froide sur terre rouge, mousse vert vif plate »).
Part du rendu Blender d'origine (mine_peinte.py → lv_mine_entree.webp) et écrit :
  - lv_mine_entree.webp   : mousse olive sombre au lieu du vert vif, pierre à peine réchauffée (prairie, lande) ;
  - lv_mine_entree_t.webp : grès ocre et mousse sèche (terre battue rouge).
Usage : python3 mine_teintes.py rendu_origine.webp dossier_imp   (rendu d’origine : git show b3a20b9:bannieres/jeu/imp/lv_mine_entree.webp)"""
import sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert('RGBA')).astype(np.float32)
rgb = im[:, :, :3]; r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
l = .3 * r + .59 * g + .11 * b
mousse = np.clip((g - np.maximum(r, b) + 2) / 16, 0, 1)                      # pixels verts
gris = np.clip(1 - (np.max(rgb, 2) - np.min(rgb, 2) - 15) / 55, 0, 1)        # pierre peu saturée


def fait(moss_col, chaud, nom, moss_k, gk):
    out = rgb * (1 - mousse[..., None] * moss_k) + np.stack([l * c for c in moss_col], -1) * (mousse[..., None] * moss_k)
    lum = (.3 * out[..., 0] + .59 * out[..., 1] + .11 * out[..., 2])[..., None]
    G = (gris * gk)[..., None]
    out = out * (1 - G) + lum * np.array(chaud)[None, None, :] * G
    Image.fromarray(np.dstack([np.clip(out, 0, 255), im[..., 3]]).astype(np.uint8), 'RGBA').save(f'{dst}/{nom}', 'WEBP', quality=88, method=6)


fait((1.02, 1.06, .62), (1.05, 1.0, .93), 'lv_mine_entree.webp', .7, .8)
fait((1.22, .93, .62), (1.24, .98, .74), 'lv_mine_entree_t.webp', 1, 1)
print('fait')
