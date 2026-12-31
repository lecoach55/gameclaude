"""31/12 (graphiste : la boule blanche au sommet de la tour des mages fait une « deuxième lune » à la Nécropole et un lampadaire
le jour) : UNE SEULE FOIS sur jeu/imp/mv_v_tourmage*.webp — pixels clairs peu saturés du haut de l'image (orbe) recolorés en
cristal à cœur sombre : saphir (Bastion), vert spectral (_n, Nécropole), jade (_s, Sylve). Alpha inchangé. Repère orbe_mages.fait."""
from PIL import Image
import numpy as np, os
ICI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(ICI, '../../jeu/imp/'); REP = os.path.join(ICI, 'orbe_mages.fait')
if os.path.exists(REP): raise SystemExit('déjà appliqué')
for n, col in (('mv_v_tourmage', (70, 110, 170)), ('mv_v_tourmage_n', (88, 152, 120)), ('mv_v_tourmage_s', (120, 170, 130))):
    im = np.array(Image.open(D + n + '.webp').convert('RGBA')).astype(np.float32); H, W = im.shape[:2]; c = im[..., :3]
    lum = c.mean(-1) / 255.; mx = c.max(-1); mn = c.min(-1); s = (mx - mn) / np.maximum(mx, 1)
    yy = np.mgrid[0:H, 0:W][0]; m = (yy < H * .12) & (lum > .5) & (s < .2) & (im[..., 3] > 0)
    k = np.clip((lum - .5) / .5, 0, 1) ** 1.6  # reflet clair gardé au bord haut, cœur sombre
    nv = np.array(col, np.float32)[None, None, :] * (.4 + .7 * k[..., None])
    im[..., :3] = np.where(m[..., None], nv, c)
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(D + n + '.webp', quality=90); print(n, int(m.sum()))
open(REP, 'w').write('31/12\n')
