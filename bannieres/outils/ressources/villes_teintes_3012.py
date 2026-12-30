"""30/12 (revue graphiste, Blender indisponible sur la machine ARM du jour) : retouches d'images de ville, UNE SEULE FOIS sur les images
sorties de sylve_peints.py et hutte2.py (réécrit les fichiers en place ; refaire depuis Blender les annule).
- Sylve (mv_v_cabane, _b) : houppiers « sucettes » trop clairs → feuillage (pixels verts) luminosité ×0,7, saturation ×0,85.
- Horde (mv_v_hutte, _b, _c) : défenses et crâne du totem blanc plastique → os vieilli (×0,67/0,62/0,58), socle de pierres claires −30 %.
Usage : python3 villes_teintes_3012.py"""
from PIL import Image
import numpy as np, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../jeu/imp/')
REP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'villes_teintes_3012.fait')  # repère : une seule passe (relecteur 30/12)
if os.path.exists(REP): raise SystemExit('déjà appliqué (' + REP + ') : refaire les images depuis Blender avant de relancer')
def charge(n):
    return np.array(Image.open(D + n + '.webp').convert('RGBA')).astype(np.float32)
def sauve(n, im):
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(D + n + '.webp', quality=90)
for n in ('mv_v_cabane', 'mv_v_cabane_b'):
    im = charge(n); r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mx = im[..., :3].max(-1); mn = im[..., :3].min(-1); s = (mx - mn) / np.maximum(mx, 1)
    m = (g > r * 1.05) & (g > b * 1.1) & (s > .18) & (im[..., 3] > 0)
    c = im[..., :3]; gr = c.mean(-1, keepdims=True); c2 = (gr + (c - gr) * .85) * .7
    im[..., :3] = np.where(m[..., None], c2, c); sauve(n, im)
for n in ('mv_v_hutte', 'mv_v_hutte_b', 'mv_v_hutte_c'):
    im = charge(n); c = im[..., :3]; lum = c.mean(-1)
    mx = c.max(-1); mn = c.min(-1); s = (mx - mn) / np.maximum(mx, 1)
    H = im.shape[0]; yy = np.mgrid[0:H, 0:im.shape[1]][0]
    os_ = (lum > 118) & (s < .34) & (yy < H * .86) & (im[..., 3] > 0)
    pierre = (lum > 120) & (s < .35) & (yy >= H * .86) & (im[..., 3] > 0)
    c = np.where(os_[..., None], c * np.array([.67, .62, .58]), c)
    l2 = c.mean(-1); c = np.where((os_ & (l2 > 92))[..., None], c * .82, c)  # graphiste v295 : pointes encore blanches en ville
    c = np.where(pierre[..., None], c * .7, c)
    im[..., :3] = c; sauve(n, im)
    pass
    print(n, 'os', int(os_.sum()), 'pierres', int(pierre.sum()))
open(REP, 'w').write('30/12\n')
