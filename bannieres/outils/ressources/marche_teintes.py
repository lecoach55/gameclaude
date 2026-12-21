"""21/12 (graphiste : auvents pastel du marché du Bastion « jouet ») : toiles et fruits de jeu/imp/mv_v_marche.webp foncés et saturés
(courbe ^2,7, saturation ×1,1) → garance, ocre, bleu guède. Seulement les pixels clairs des toiles (y < 62) et des fruits (88 < y < 118).
Usage : python3 marche_teintes.py  — UNE SEULE FOIS sur l'image sortie de ville_peints.py (réécrit le fichier en place)."""
from PIL import Image
import numpy as np, os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../jeu/imp/mv_v_marche.webp')
im = np.array(Image.open(F).convert('RGBA')).astype(np.float32)
yy = np.mgrid[0:im.shape[0], 0:im.shape[1]][0]; rgb = im[..., :3]; lum = rgb.mean(-1)
m = ((yy < 62) & (lum > 105)) | ((yy > 88) & (yy < 118) & (lum > 110))
c = 255 * (rgb / 255) ** 2.7; g = c.mean(-1, keepdims=True); c = (g + (c - g) * 1.1) * 1.1
im[..., :3] = np.clip(np.where(m[..., None], c, rgb), 0, 255)
Image.fromarray(im.astype('uint8')).save(F, quality=90)
