"""31/12 (graphiste : graffitis à la bombe sur la crypte photogrammétrique de la Nécropole, anachronisme répété 5 fois) :
UNE SEULE FOIS sur jeu/imp/mv_crypte.webp — porte en ogive repeinte en vieux chêne à planches et ferrures (le modelé d'origine est
gardé, très flouté), tags noirs des piliers effacés par inpainting (cv2, TELEA). Alpha inchangé (zones cliquables identiques).
Repère crypte_sans_tags.fait."""
from PIL import Image, ImageFilter
import numpy as np, os, cv2
ICI = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(ICI, '../../jeu/imp/mv_crypte.webp')
REP = os.path.join(ICI, 'crypte_sans_tags.fait')
if os.path.exists(REP): raise SystemExit('déjà appliqué')
im0 = Image.open(F).convert('RGBA'); im = np.array(im0).astype(np.float32); H, W = im.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# porte : ogive équilatérale (naissance y=470, x 250..372)
xa, xb, yn = 249., 373., 470.; R = xb - xa
porte = (xx >= xa) & (xx <= xb) & (yy <= 682) & ((yy >= yn) | ((np.hypot(xx - xb, yy - yn) <= R) & (np.hypot(xx - xa, yy - yn) <= R)))
lum = im[..., :3].mean(-1)
mod = np.array(Image.fromarray(np.clip(lum, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(18))).astype(np.float32)
mod = np.clip(mod / max(1, mod[porte].mean()), .6, 1.35)
rng = np.random.default_rng(31)
pl = ((xx - xa) // 17).astype(int); var = rng.random(64)[np.clip(pl, 0, 63)]
grain = np.array(Image.fromarray((rng.random((H, W // 3 + 1)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1))) / 255.
bois = np.stack([58 + 0 * xx, 41 + 0 * xx, 29 + 0 * xx], -1) * (.82 + .3 * var)[..., None] * (.88 + .24 * grain)[..., None]
joint = (((xx - xa) % 17) < 1.4); bois[joint] *= .55
for yb in (520, 620):
    bande = np.abs(yy - yb) < 4; bois[bande] = np.array([34, 32, 32]) * (.9 + .2 * grain[bande])[..., None]
bois *= mod[..., None]
g0 = bois.mean(-1, keepdims=True); bois = (g0 + (bois - g0) * .55) * .62  # vieux chêne gris-brun, pas orange
ombre = np.clip((yy - 360) / 140., 0, 1) * .55 + .45; bois *= ombre[..., None]  # ombre de l'arc en haut
tache = np.array(Image.fromarray((rng.random((H // 10 + 2, W // 10 + 2)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(4))) / 255.; bois *= (.8 + .4 * tache)[..., None]
im[..., :3] = np.where(porte[..., None], bois, im[..., :3])
# tags noirs des piliers
rgb = np.clip(im[..., :3], 0, 255).astype('uint8'); L = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
med = cv2.medianBlur(L.astype('uint8'), 15).astype(np.float32)
zone = np.zeros((H, W), bool)
for x0, y0, x1, y1 in ((126, 545, 192, 605), (434, 530, 502, 630)): zone[y0:y1, x0:x1] = True
m = (zone & (L < med - 16)).astype('uint8') * 255; m = cv2.dilate(m, np.ones((3, 3), np.uint8))
rgb = cv2.inpaint(rgb, m, 3, cv2.INPAINT_TELEA)
im[..., :3] = rgb.astype(np.float32); im[..., 3] = np.array(im0)[..., 3]
Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(F, quality=90)
open(REP, 'w').write('31/12\n'); print('porte', int(porte.sum()), 'tags', int((m > 0).sum()))
