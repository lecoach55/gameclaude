"""31/12 (graphiste : lanternes des maisons-arbres de la Sylve en carrés blanc pur en plein jour) : UNE SEULE FOIS sur
jeu/imp/mv_v_cabane*.webp — pixels très clairs (L > 0,82) vers une lueur chaude (230,180,110) × 0,85. Repère lanternes_sylve.fait."""
from PIL import Image
import numpy as np, os
ICI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(ICI, '../../jeu/imp/'); REP = os.path.join(ICI, 'lanternes_sylve.fait')
if os.path.exists(REP): raise SystemExit('déjà appliqué')
for n in ('mv_v_cabane', 'mv_v_cabane_b'):
    im = np.array(Image.open(D + n + '.webp').convert('RGBA')).astype(np.float32); c = im[..., :3]
    m = (c.mean(-1) > 209) & (im[..., 3] > 0)
    im[..., :3] = np.where(m[..., None], np.array([230, 180, 110], np.float32) * .85, c)
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(D + n + '.webp', quality=90); print(n, int(m.sum()))
open(REP, 'w').write('31/12\n')
