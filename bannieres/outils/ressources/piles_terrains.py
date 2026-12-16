"""16/12 (art-bannieres-12 n°5 : « rocher moussu vert pâle au milieu de la lave ») : variantes par terrain du socle des piles de ressources.
Les piles rendues par outils/blender/piles.py reposent sur un rocher moussu : sur la lave il devient du basalte sombre, sur le sable du grès,
sur la neige un rocher enneigé. Seuls le vert (mousse) et le gris peu saturé (pierre) changent ; la ressource elle-même est épargnée.
Usage : python3 piles_terrains.py dossier_imp   → lv_pile_<res>_l/_s/_n.webp"""
import sys, os
import numpy as np
from PIL import Image
D = sys.argv[1]
VAR = {  # (couleur de la mousse, teinte de la pierre, éclaircissement)
    '_l': ((.55, .5, .47), (.78, .72, .68), 0),
    '_s': ((1.18, .98, .7), (1.2, 1.02, .8), 0),
    '_n': ((1.55, 1.6, 1.7), (1.02, 1.04, 1.1), .25),
}
SAUF = {('gemmes', '_n'), ('mercure', '_l'), ('mercure', '_s'), ('mercure', '_n')}  # la fiole et les émeraudes en souffrent
for res in ['minerai', 'soufre', 'cristal', 'gemmes', 'mercure']:
    f = f'{D}/lv_pile_{res}.webp'
    if not os.path.exists(f): continue
    im = np.array(Image.open(f).convert('RGBA')).astype(np.float32)
    r, g, b, a = [im[..., i] for i in range(4)]
    l = .3 * r + .59 * g + .11 * b
    mousse = np.clip((g - np.maximum(r, b) + 3) / 14, 0, 1)
    mx = np.max(im[..., :3], 2); S = (mx - np.min(im[..., :3], 2)) / (mx + 1)   # saturation relative (les gemmes sombres restent saturées)
    mousse *= (b < g * .85) * (S < .5)          # ni la fiole de mercure ni les émeraudes
    if res == 'soufre': mousse *= (r < g * .92)   # le soufre jaune-vert n'est pas de la mousse
    gris = np.clip(1 - (S - .12) / .18, 0, 1) * (1 - mousse)
    if res == 'mercure': gris *= (b < r + 25)      # garder la fiole bleu-vert
    for s, (mc, pc, ecl) in VAR.items():
        if (res, s) in SAUF: continue
        out = im[..., :3].copy()
        lm = l + (255 - l) * ecl * mousse
        out = out * (1 - mousse[..., None]) + np.stack([lm * c for c in mc], -1) * mousse[..., None]
        lum = (.3 * out[..., 0] + .59 * out[..., 1] + .11 * out[..., 2])[..., None]
        out = out * (1 - gris[..., None]) + lum * np.array(pc) * gris[..., None]
        Image.fromarray(np.dstack([np.clip(out, 0, 255), a]).astype(np.uint8), 'RGBA').save(f'{D}/lv_pile_{res}{s}.webp', 'WEBP', quality=88, method=6)
print('fait')
