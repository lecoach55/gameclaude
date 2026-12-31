"""31/12 (graphiste : sapins « vert d'été » sous les sommets enneigés de la carte) : UNE SEULE FOIS sur jeu/imp/sapin_?N_*.webp
(sorties de sapins_neige.py) — vert résiduel désaturé de 35 %, neige renforcée : les pixels déjà clairs (le haut des branches)
sont tirés vers un blanc froid (235,240,245) selon leur clarté relative. Repère sapins_neige2.fait."""
from PIL import Image
import numpy as np, os, glob
ICI = os.path.dirname(os.path.abspath(__file__)); REP = os.path.join(ICI, 'sapins_neige2.fait')
if os.path.exists(REP): raise SystemExit('déjà appliqué')
for f in sorted(glob.glob(os.path.join(ICI, '../../jeu/imp/sapin_?N_*.webp'))):
    im = np.array(Image.open(f).convert('RGBA')).astype(np.float32); c = im[..., :3]; a = im[..., 3]
    lum = c.mean(-1); vis = a > 20
    g = lum[..., None]; c = g + (c - g) * .65
    q = np.percentile(lum[vis], [40, 92]); t = np.clip((lum - q[0]) / max(1, q[1] - q[0]), 0, 1) ** 1.3
    c = c * (1 - .62 * t[..., None]) + np.array([235, 240, 245]) * .62 * t[..., None]
    im[..., :3] = c; Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(f, quality=90); print(os.path.basename(f))
open(REP, 'w').write('31/12\n')
