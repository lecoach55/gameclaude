"""01/01 (revue graphiste : ville de la Horde « filtre sépia », chaume qui se lit comme du carton gris) : retouche UNE SEULE FOIS
des huttes rendues (mv_v_hutte, _b, _c ; réécrit les fichiers en place, les originaux sont dans l'historique git) :
chaume (pixels beige-gris peu saturés, au-dessus du pied de la hutte) tiré vers la paille dorée, avec de fines stries de paille
(bruit orienté à graine fixe, numpy) ; murs, défenses et socle inchangés.
Usage : python3 chaume_dore.py"""
from PIL import Image
import numpy as np, os, colorsys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../jeu/imp/')
REP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'chaume_dore.fait')
if os.path.exists(REP): raise SystemExit('déjà appliqué (' + REP + ')')
rng = np.random.default_rng(101)
for n in ('mv_v_hutte', 'mv_v_hutte_b', 'mv_v_hutte_c'):
    im = np.array(Image.open(D + n + '.webp').convert('RGBA')).astype(np.float32)
    c = im[..., :3]; r, g, b = c[..., 0], c[..., 1], c[..., 2]
    mx = c.max(-1); mn = c.min(-1); s = (mx - mn) / np.maximum(mx, 1); lum = c.mean(-1)
    H, W = lum.shape; yy = np.mgrid[0:H, 0:W][0]
    # chaume : beige-brun peu saturé (r > g > b, pas le bois rouge sombre des murs), pas le socle de pierres
    m = (im[..., 3] > 0) & (r >= g) & (g >= b * 1.02) & (s > .12) & (s < .5) & (lum > 55) & (r < g * 1.32) & (yy < H * .84)
    k = np.clip((lum - 55) / 40, 0, 1) * m  # fondu sur les bords sombres
    # stries de paille : bruit étiré verticalement
    nz = rng.random((H // 6 + 2, W + 2)).astype(np.float32)
    nz = np.array(Image.fromarray((nz * 255).astype('uint8')).resize((W, H), Image.BILINEAR)).astype(np.float32) / 255
    st = .9 + .2 * nz
    paille = np.stack([r * 1.14, g * 1.04, b * .74], -1) * st[..., None]
    gr = paille.mean(-1, keepdims=True); paille = gr + (paille - gr) * 1.16
    c2 = c * (1 - k[..., None]) + paille * k[..., None]
    im[..., :3] = c2
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(D + n + '.webp', quality=90)
    print(n, 'pixels de chaume', int(m.sum()))
open(REP, 'w').write('fait le 01/01/2027\n')
