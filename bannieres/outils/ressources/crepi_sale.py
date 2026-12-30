"""30/12 (graphiste : crépi des maisons du Bastion crème uniforme, « plastique ») : retouche UNE SEULE FOIS des images Blender
jeu/imp/mv_col_a/b/c/hv.webp (réécrites en place, repère crepi_sale.fait) :
- crépi (pixels clairs peu saturés) −10 % de luminosité, saturation ×0,9 ;
- coulures sous les poutres et les fenêtres : assombrissement qui décroît vers le bas (≈ 14 px, jusqu’à −34 %), plus fort sur des colonnes tirées
  au hasard (graine fixe, générateur numpy à part : rien à voir avec le jeu) ;
- salissure à grande échelle (bruit lissé) ±10 %.
Usage : python3 crepi_sale.py"""
from PIL import Image, ImageFilter
import numpy as np, os
ICI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(ICI, '../../jeu/imp/')
REP = os.path.join(ICI, 'crepi_sale.fait')
if os.path.exists(REP): raise SystemExit('déjà appliqué (' + REP + ')')
rng = np.random.default_rng(3012)
for n in ('mv_col_a', 'mv_col_b', 'mv_col_c', 'mv_col_hv'):
    im = np.array(Image.open(D + n + '.webp').convert('RGBA')).astype(np.float32)
    c = im[..., :3]; a = im[..., 3]; H, W = a.shape
    lum = c.mean(-1); mx = c.max(-1); mn = c.min(-1); s = (mx - mn) / np.maximum(mx, 1)
    crepi = (lum > 120) & (s < .3) & (a > 200)
    sombre = (lum < 70) & (a > 200)
    d = np.full((H, W), 99.)
    run = np.full(W, 99.)
    for y in range(H):
        run = np.where(sombre[y], 0., run + 1); d[y] = run
    col = .35 + .65 * rng.random(W) ** 2
    col = np.convolve(col, np.ones(3) / 3, 'same')
    coul = .34 * np.exp(-d / 14.) * col[None, :]
    bru = rng.random((H // 8 + 2, W // 8 + 2)).astype(np.float32)
    bru = np.array(Image.fromarray((bru * 255).astype('uint8')).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))) / 255.
    k = .9 * (1 - coul) * (1 + (bru - .5) * .2)
    g = c.mean(-1, keepdims=True); c2 = (g + (c - g) * .9) * k[..., None]
    im[..., :3] = np.where(crepi[..., None], c2, c)
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(D + n + '.webp', quality=90)
    print(n, 'crépi', int(crepi.sum()))
open(REP, 'w').write('30/12\n')
