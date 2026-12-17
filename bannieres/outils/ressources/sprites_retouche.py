"""16/12 (graphiste : créatures « jouet ») : retouche de couleur de quelques images pré-rendues de sprites3d.js, sans toucher au reste du fichier.
  gobelin   : peau jaune vif → olive, manche orange → bois
  treant    : feuillage orange vif → vert olive sombre (feuilles du Bois-Ancien)
  h_rodeur  : cheval orange « plastique » → bai (saturation ×0,6, plus sombre)
  elfe, dragonvert : vert pomme et couleurs de dessin animé adoucis (saturation ×0,68-0,7, plus sombres)
Usage : python3 sprites_retouche.py sprites3d_origine.js sprites3d.js  (origine : git show f543405:bannieres/jeu/sprites3d.js)"""
import sys, json, base64, io
import numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
s = open(src).read(); i = s.index('var SPR3D=') + len('var SPR3D='); d, end = json.JSONDecoder().raw_decode(s[i:])
def lire(k): return np.array(Image.open(io.BytesIO(base64.b64decode(d[k]['img'].split(',')[1]))).convert('RGBA')).astype(np.float32)
def ecrire(k, im):
    b = io.BytesIO(); Image.fromarray(np.clip(im, 0, 255).astype(np.uint8), 'RGBA').save(b, 'WEBP', quality=90, method=6)
    d[k]['img'] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def masques(im):
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; mx = im[..., :3].max(2); S = (mx - im[..., :3].min(2)) / (mx + 1); l = .3 * r + .59 * g + .11 * b
    return r, g, b, S, l
# gobelin
im = lire('gobelin'); r, g, b, S, l = masques(im)
jaune = np.clip(((np.minimum(r, g) - b) - 50) / 40, 0, 1) * np.clip(1 - np.abs(r - g) / 60, 0, 1)
orange = np.clip(((r - g) - 40) / 40, 0, 1) * np.clip((g - b) / 40, 0, 1)
out = im[..., :3] * (1 - jaune[..., None]) + np.stack([l * .78, l * .88, l * .52], -1) * jaune[..., None]
out = out * (1 - orange[..., None]) + np.stack([l * 1.05, l * .78, l * .55], -1) * orange[..., None]
im[..., :3] = out; ecrire('gobelin', im)
# treant et rôdeur : désaturer les orangés vifs
im = lire('treant'); r, g, b, S, l = masques(im)
yy = np.arange(im.shape[0])[:, None] / d['treant']['h']
m = np.clip((S - .25) / .2, 0, 1) * (r > g) * (g > b * .9) * (l > 70) * np.clip((.5 - (yy % 1)) / .08, 0, 1)   # feuillage : moitié haute de chaque image
im[..., :3] = im[..., :3] * (1 - m[..., None]) + np.stack([l * .62, l * .74, l * .4], -1) * m[..., None]
r, g, b, S, l = masques(im)
m2 = np.clip((140 - S * 255 * 1.2 - (200 - l)) / 60, 0, 1) * np.clip((l - 120) / 40, 0, 1) * np.clip((.5 - (yy % 1)) / .08, 0, 1)   # 17/12 (graphiste) : feuilles crème pâles au bord du feuillage → vert-olive
im[..., :3] = im[..., :3] * (1 - m2[..., None]) + np.stack([l * .5, l * .62, l * .34], -1) * m2[..., None]; ecrire('treant', im)
for k, ks, kl in (('h_rodeur', .6, .8),):
    im = lire(k); r, g, b, S, l = masques(im)
    m = np.clip((S - .45) / .2, 0, 1) * (r > g) * (g > b * .9)
    gris = np.stack([l, l, l], -1)
    nv = (gris + (im[..., :3] - gris) * ks) * kl
    im[..., :3] = im[..., :3] * (1 - m[..., None]) + nv * m[..., None]; ecrire(k, im)
for k, ks, kl in (('elfe', .68, .9), ('dragonvert', .7, .82)):
    im = lire(k); r, g, b, S, l = masques(im); gris = np.stack([l, l, l], -1)
    im[..., :3] = (gris + (im[..., :3] - gris) * ks) * kl; ecrire(k, im)
open(dst, 'w').write(s[:i] + json.dumps(d, separators=(',', ':'), ensure_ascii=False) + s[i + end:])
print('fait')
