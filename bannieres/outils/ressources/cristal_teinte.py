"""31/12 (graphiste : cristaux « rose bonbon » sur la carte) : UNE SEULE FOIS sur jeu/imp/lv_pile_cristal*.webp (sorties de piles.py) :
pixels rouges/roses saturés → saturation ×0,88 puis courbe ^1,5 (rubis profond plutôt que rose). Repère cristal_teinte.fait."""
from PIL import Image
import numpy as np, os, glob
ICI = os.path.dirname(os.path.abspath(__file__)); REP = os.path.join(ICI, 'cristal_teinte.fait')
if os.path.exists(REP): raise SystemExit('déjà appliqué')
for f in glob.glob(os.path.join(ICI, '../../jeu/imp/lv_pile_cristal*.webp')):
    im = np.array(Image.open(f).convert('RGBA')).astype(np.float32); c = im[..., :3]
    mx = c.max(-1); mn = c.min(-1); s = (mx - mn) / np.maximum(mx, 1)
    m = (c[..., 0] > c[..., 1] * 1.35) & (c[..., 0] > c[..., 2] * 1.2) & (s > .35) & (im[..., 3] > 0)
    g = c.mean(-1, keepdims=True); c2 = 255 * ((g + (c - g) * .88) / 255) ** 1.5 * .95
    im[..., :3] = np.where(m[..., None], c2, c)
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(f, quality=90); print(os.path.basename(f), int(m.sum()))
open(REP, 'w').write('31/12\n')
