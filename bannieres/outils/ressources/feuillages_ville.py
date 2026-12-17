"""17/12 (harmonie, villes) : feuillages vert clair « chou-fleur » des cabanes de la Sylve et des buissons de ville assombris et
désaturés (vert olive comme les forêts de la carte). Une seule fois. Usage : python3 feuillages_ville.py jeu/imp mv_v_cabane buisson_a_b …"""
import sys, os, numpy as np
from PIL import Image
D = sys.argv[1]
for n in sys.argv[2:]:
    p = os.path.join(D, n + '.webp'); a = np.array(Image.open(p).convert('RGBA')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.clip((g - np.maximum(r, b)) / 25, 0, 1)[..., None]       # pixels verts
    L = (a[..., :3] * [.299, .587, .114]).sum(2, keepdims=True); c = (L + (a[..., :3] - L) * .72) * .8 * np.array([.98, 1, .9])
    a[..., :3] = a[..., :3] * (1 - m) + c * m
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=88, method=6); print(p)
