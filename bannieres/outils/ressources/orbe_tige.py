"""01/01 (2e revue graphiste : boule de la tour des mages posée en équilibre sur la pointe, avec un jour entre les deux) : UNE SEULE FOIS
sur jeu/imp/mv_v_tourmage*.webp — une tige de bronze sombre et une bague relient la pointe du toit à l'orbe (le vide entre
les deux est comblé). Cherche l'orbe et la pointe dans l'alpha (première ligne vide sous l'orbe). Repère orbe_tige.fait.
Usage : python3 orbe_tige.py"""
from PIL import Image, ImageDraw
import numpy as np, os
ICI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(ICI, '../../jeu/imp/'); REP = os.path.join(ICI, 'orbe_tige.fait')
if os.path.exists(REP): raise SystemExit('déjà appliqué')
for n in ('mv_v_tourmage', 'mv_v_tourmage_n', 'mv_v_tourmage_s'):
    im = Image.open(D + n + '.webp').convert('RGBA'); a = np.array(im)[..., 3]; H, W = a.shape
    vide = [y for y in range(1, int(H * .2)) if (a[y] > 128).sum() == 0 and (a[y - 1] > 128).sum() > 0]
    if not vide: print(n, 'pas de jour entre orbe et pointe'); continue
    y0 = vide[0]; y1 = y0
    while y1 < H and (a[y1] > 128).sum() == 0: y1 += 1
    xs = np.where(a[y1] > 128)[0]; cx = (xs.min() + xs.max()) / 2
    d = ImageDraw.Draw(im)
    nuit = n.endswith('_n'); tige = (46, 44, 52, 255) if nuit else (58, 48, 36, 255); bague = (96, 90, 104, 255) if nuit else (150, 118, 66, 255)
    d.rectangle((cx - 1.6, y0 - 4, cx + 1.6, y1 + 3), fill=tige)
    d.ellipse((cx - 5, y0 - 1.5, cx + 5, y0 + 2.5), fill=bague)
    d.line((cx - 3.5, y0 - .5, cx + 2, y0 - .5), fill=(210, 190, 140, 200) if not nuit else (150, 150, 170, 200), width=1)
    im.save(D + n + '.webp', quality=90); print(n, 'tige', y0, y1, cx)
open(REP, 'w').write('fait le 01/01/2027\n')
