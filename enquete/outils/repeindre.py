"""Repeint un dossier de rendus Blender (décors + calques de personnages) vers jeu/img avec la chaîne v4 :
huile.py (touches de pinceau) puis peinture.py --deja-peint (étalonnage d'après ART.md, brume, toile, vignette),
puis contour.py sur les calques (encre + ombre de contact).
Usage : python3 outils/repeindre.py /tmp/rendus [scène,scène…]   (sans liste : toutes les scènes trouvées)
"""
import os, sys, subprocess, glob
ICI = os.path.dirname(os.path.abspath(__file__))
JEU = os.environ.get('IMG_SORTIE') or os.path.join(ICI, '..', 'jeu', 'img')   # IMG_SORTIE=jeu/img_hd pour l'app Mac
ECH = float(os.environ.get('ECHELLE', '1'))   # rendus 1,5× plus grands : touches 1,5× plus larges
Q = os.environ.get('QUALITE')
R = lambda *v: ','.join(str(max(2, round(x * ECH))) for x in v)
SRC = sys.argv[1]
SCENES = sys.argv[2].split(',') if len(sys.argv) > 2 else sorted({os.path.basename(f)[:-4] for f in glob.glob(os.path.join(SRC, '*.png')) if '_' not in os.path.basename(f)})
GAIN = {'quai': 1.5, 'piquet': 1.72, 'chambre': 1.35, 'bar': 1.42, 'syndicat': 1.25, 'maison': 1.32, 'gazette': 1.4}
CIBLE = {'piquet': .24, 'quai': .26, 'quai_jour': .33, 'piquet_jour': .31}
SAT = {'bar_nuit': .85, 'quai_jour': .7, 'piquet_jour': .7, 'maison': .72, 'piquet': .8, 'bar': .82, 'gazette': .85}   # réglés sur les chiffres d'ART.md (luminance ~0,27, saturation ~0,25)
py = sys.executable


def run(*a):
    subprocess.run([py, *a], check=True, stdout=subprocess.DEVNULL)


FEU = {'piquet': (.75, .40), 'piquet_jour': (.75, .40), 'maison': (.855, .61)}
for s in SCENES:
    base = os.path.join(SRC, s + '.png')
    if not os.path.exists(base):
        continue
    tmp = '/tmp/_huile_%s.png' % s
    run(os.path.join(ICI, 'huile.py'), base, tmp, '--rayons', R(14, 7, 3), '--seuil', '20')
    # gain automatique : vise la luminance moyenne d'ART.md (0,27), dans les bornes [0,9 ; 1,8]
    import cv2, numpy as np
    im = cv2.imread(tmp).astype(np.float32) / 255
    lum = float((im[..., 0] * .114 + im[..., 1] * .587 + im[..., 2] * .299).mean())
    g = str(round(float(np.clip(CIBLE.get(s, .27) / max(lum, .02) * .78, .9, 1.8)), 2))
    run(os.path.join(ICI, 'peinture.py'), tmp, os.path.join(JEU, s + '.jpg'), '--deja-peint', '--gain', g, '--sat', str(SAT.get(s, .9)), '--qualite', Q or '82')
    if s in FEU:   # cœur du braséro : un blanc pur se lit comme une ampoule ; on le ramène à l'orange des braises
        from PIL import Image
        import numpy as np
        f = os.path.join(JEU, s + '.jpg'); im = np.asarray(Image.open(f).convert('RGB')).astype(float)
        H_, W_ = im.shape[:2]; fx, fy = FEU[s]
        yy, xx = np.mgrid[0:H_, 0:W_]; d = np.hypot(xx - fx * W_, yy - fy * H_) / (.05 * W_)
        lum = im.mean(2) / 255; k = (np.clip((lum - .62) / .3, 0, 1) * np.clip(1.4 - d, 0, 1))[..., None]
        im = im * (1 - k) + np.array([255, 150, 60]) * (.55 + .45 * lum[..., None]) * k
        Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(f, quality=int(Q or 82))
    for c in sorted(glob.glob(os.path.join(SRC, s + '_*.png'))):
        nom = os.path.basename(c)[:-4]
        if nom.endswith('_p') or 'grille' in nom or (nom[len(s):].startswith(('_jour', '_nuit')) and not s.endswith(('_jour', '_nuit'))):   # les variantes jour/nuit ne sont pas des calques de la scène de base
            continue
        t2 = '/tmp/_huile_%s.png' % nom
        run(os.path.join(ICI, 'huile.py'), c, t2, '--alpha', '--rayons', R(10, 5, 3))
        out = os.path.join(JEU, nom + '.webp')
        run(os.path.join(ICI, 'peinture.py'), t2, out, '--alpha', '--deja-peint', '--brume', '0', '--gain', str(round(float(g) * .82, 2)), '--sat', str(SAT.get(s, .9)), '--qualite', Q or '80')
        run(os.path.join(ICI, 'contour.py'), out)
    print('repeint', s)
