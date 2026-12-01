#!/usr/bin/env python3
"""Étalonnage d'après une référence : copier la LUMIÈRE et les COULEURS d'un jeu modèle (images de vidéo, captures) avec des chiffres.

Principe : on compare la répartition des couleurs des images de référence à celle de captures du jeu (pas besoin que ce soient les
mêmes scènes), dans l'espace Lab (luminosité L, axes vert-rouge a et bleu-jaune b) :
  - L : la courbe de luminosité du jeu est recalée sur celle de la référence (appariement des histogrammes cumulés, lissé) ;
  - a, b : moyenne et écart-type recalés (méthode de Reinhard), donc teinte générale et saturation ;
  - « force » 0-1 : on ne va qu'une partie du chemin (0,5 par défaut : le jeu garde son identité).
Le résultat est une table de correspondance de couleurs (LUT 3D, 33³) qu'on applique partout de la même façon.

usage :
  python3 outils-communs/etalonnage_ref.py REFS JEU sortie/ [--force 0.5] [--taille 33] [--zone x,y,l,h] [--sans-L] [--sans-ab]
    REFS = images de référence (dossier ou fichiers séparés par des virgules ; jamais copiées dans la sortie)
    JEU  = captures du jeu (dossier ou fichiers) : celles qui servent à mesurer ET à faire l'aperçu
    --zone : fractions de l'image à mesurer (ex. 0,0,1,.85 pour ignorer une barre d'interface en bas), pour les deux séries
sortie/ : lut.png (bande 33×33 tuiles côte à côte = 1089×33, R en x dans la tuile, G en y, B = numéro de tuile), lut.cube (format
  standard, lisible par Blender, DaVinci, ffmpeg), etalonnage.json (chiffres avant/après/référence, réglages), apercu_<nom>.jpg
  (AVANT | APRÈS pour chaque capture) et apercu.jpg (planche).
Appliquer dans un jeu : outils-communs/etalonnage.js (canvas une fois, ou shader Three.js) ; vérifier ensuite avec gros_plan.py.
Aperçu seul avec une LUT existante : python3 outils-communs/etalonnage_ref.py --appliquer lut.png image.png [sortie.png] [--force 1]
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from skimage import color
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from video_refs import police  # noqa: E402

EXT = ('.png', '.jpg', '.jpeg', '.webp')


def lister(arg):
    out = []
    for a in arg.split(','):
        if os.path.isdir(a):
            out += [os.path.join(a, f) for f in sorted(os.listdir(a)) if f.lower().endswith(EXT) and not f.startswith(('planche', 'apercu'))]
        elif os.path.isfile(a):
            out.append(a)
    return out


def pixels_lab(fichiers, zone, maxpx=400_000):
    tout = []
    for f in fichiers:
        im = Image.open(f).convert('RGB')
        if zone:
            x, y, l, h = zone; W, H = im.size
            im = im.crop((int(x * W), int(y * H), int((x + l) * W), int((y + h) * H)))
        k = (maxpx / len(fichiers) / (im.width * im.height)) ** .5
        if k < 1:
            im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))))
        tout.append(color.rgb2lab(np.asarray(im) / 255.).reshape(-1, 3))
    return np.concatenate(tout)


def courbe_L(Ls, Lt, n=256):
    """Fonction L_jeu -> L_ref par appariement des quantiles, monotone et lissée."""
    q = np.linspace(0, 1, 101)
    qs, qt = np.quantile(Ls, q), np.quantile(Lt, q)
    xs = np.linspace(0, 100, n)
    ys = np.interp(xs, qs, qt)
    ys = np.convolve(np.pad(ys, 6, mode='edge'), np.ones(13) / 13, mode='valid')  # lissage : pas de marches
    ys = np.maximum.accumulate(ys)
    return xs, ys


def fabriquer(src, ref, force, avecL=True, avecAB=True):
    mus, sds = src.mean(0), src.std(0) + 1e-6
    mut, sdt = ref.mean(0), ref.std(0) + 1e-6
    xs, ys = courbe_L(src[:, 0], ref[:, 0])

    def transfo(lab):
        out = lab.copy()
        if avecL:
            out[..., 0] = lab[..., 0] + force * (np.interp(lab[..., 0], xs, ys) - lab[..., 0])
        if avecAB:
            for c in (1, 2):
                v = (lab[..., c] - mus[c]) / sds[c] * sdt[c] + mut[c]
                out[..., c] = lab[..., c] + force * (v - lab[..., c])
        return out
    reg = {'force': force, 'L_courbe': [[round(float(a), 2), round(float(b), 2)] for a, b in zip(xs[::16], ys[::16])],
           'ab_jeu': {'moy': [round(float(v), 2) for v in mus[1:]], 'ecart': [round(float(v), 2) for v in sds[1:]]},
           'ab_ref': {'moy': [round(float(v), 2) for v in mut[1:]], 'ecart': [round(float(v), 2) for v in sdt[1:]]}}
    return transfo, reg


def lut_depuis(transfo, n):
    g = np.linspace(0, 1, n)
    b, gg, r = np.meshgrid(g, g, g, indexing='ij')  # ordre : B lent, G, R rapide
    rgb = np.stack([r, gg, b], -1).reshape(-1, 3)
    lab = color.rgb2lab(rgb.reshape(1, -1, 3)).reshape(-1, 3)
    out = np.clip(color.lab2rgb(transfo(lab).reshape(1, -1, 3)).reshape(-1, 3), 0, 1)
    return out.reshape(n, n, n, 3)  # [b][g][r]


def ecrire_lut(L, d):
    n = L.shape[0]
    strip = np.zeros((n, n * n, 3), np.uint8)
    for bi in range(n):
        strip[:, bi * n:(bi + 1) * n] = np.round(L[bi] * 255)  # tuile bi : lignes = G, colonnes = R
    Image.fromarray(strip).save(os.path.join(d, 'lut.png'))
    with open(os.path.join(d, 'lut.cube'), 'w') as f:
        f.write(f'TITLE "etalonnage_ref"\nLUT_3D_SIZE {n}\n')
        for bi in range(n):
            for gi in range(n):
                for ri in range(n):
                    r, g, b = L[bi, gi, ri]
                    f.write(f'{r:.5f} {g:.5f} {b:.5f}\n')


def lire_lut(chemin):
    a = np.asarray(Image.open(chemin).convert('RGB')).astype(np.float32) / 255
    n = a.shape[0]
    return np.stack([a[:, bi * n:(bi + 1) * n] for bi in range(n)])  # [b][g][r][3]


def appliquer(im, L, force=1.0):
    """Interpolation trilinéaire de la LUT (numpy) ; force mélange avec l'original."""
    n = L.shape[0]
    x = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    p = x * (n - 1); i0 = np.floor(p).astype(int).clip(0, n - 2); f = p - i0
    r0, g0, b0 = i0[..., 0], i0[..., 1], i0[..., 2]; fr, fg, fb = f[..., 0:1], f[..., 1:2], f[..., 2:3]
    def v(db, dg, dr): return L[b0 + db, g0 + dg, r0 + dr]
    c00 = v(0, 0, 0) * (1 - fr) + v(0, 0, 1) * fr; c01 = v(0, 1, 0) * (1 - fr) + v(0, 1, 1) * fr
    c10 = v(1, 0, 0) * (1 - fr) + v(1, 0, 1) * fr; c11 = v(1, 1, 0) * (1 - fr) + v(1, 1, 1) * fr
    c0 = c00 * (1 - fg) + c01 * fg; c1 = c10 * (1 - fg) + c11 * fg
    out = c0 * (1 - fb) + c1 * fb
    out = x + force * (out - x)
    res = Image.fromarray(np.round(out.clip(0, 1) * 255).astype(np.uint8))
    if im.mode == 'RGBA':
        res.putalpha(im.getchannel('A'))
    return res


def chiffres(lab):
    L = lab[:, 0] / 100; C = np.hypot(lab[:, 1], lab[:, 2])
    return {'luminance': round(float(L.mean()), 3), 'contraste': round(float(L.std()), 3), 'noirs_5pc': round(float(np.quantile(L, .05)), 3),
            'blancs_95pc': round(float(np.quantile(L, .95)), 3), 'chroma': round(float(C.mean()), 2), 'a_moy': round(float(lab[:, 1].mean()), 2), 'b_moy': round(float(lab[:, 2].mean()), 2)}


def main(a):
    if not a or a[0] in ('-h', '--help'):
        print(__doc__); return 0
    if a[0] == '--appliquer':
        L = lire_lut(a[1]); im = Image.open(a[2]); force = float(a[a.index('--force') + 1]) if '--force' in a else 1.0
        dst = a[3] if len(a) > 3 and not a[3].startswith('--') else os.path.splitext(a[2])[0] + '_etal.png'
        appliquer(im, L, force).save(dst); print('écrit', dst); return 0
    opt = {'--force': .5, '--taille': 33, '--zone': None}; drap = set(); pos = []; i = 0
    while i < len(a):
        if a[i] in ('--sans-L', '--sans-ab'): drap.add(a[i]); i += 1
        elif a[i] in opt: opt[a[i]] = a[i + 1]; i += 2
        else: pos.append(a[i]); i += 1
    if len(pos) < 3:
        print(__doc__); return 2
    refs, jeu, d = lister(pos[0]), lister(pos[1]), pos[2]
    if not refs or not jeu:
        sys.exit('etalonnage_ref : images de référence ou du jeu introuvables')
    os.makedirs(d, exist_ok=True)
    zone = [float(v) for v in opt['--zone'].split(',')] if opt['--zone'] else None
    force = float(opt['--force']); n = int(opt['--taille'])
    ref, src = pixels_lab(refs, zone), pixels_lab(jeu, zone)
    transfo, reg = fabriquer(src, ref, force, '--sans-L' not in drap, '--sans-ab' not in drap)
    L = lut_depuis(transfo, n); ecrire_lut(L, d)
    apres = transfo(src)
    rapport = {'references': len(refs), 'captures': len(jeu), 'zone': zone, 'reglages': reg,
               'chiffres': {'reference': chiffres(ref), 'jeu_avant': chiffres(src), 'jeu_apres': chiffres(apres)}}
    json.dump(rapport, open(os.path.join(d, 'etalonnage.json'), 'w'), ensure_ascii=False, indent=1)
    vign = []
    for f in jeu:
        im = Image.open(f).convert('RGB'); ap = appliquer(im, L, 1.0)
        W = 640; h = round(W * im.height / im.width); A, B = im.resize((W, h)), ap.resize((W, h))
        P = Image.new('RGB', (W * 2 + 6, h), (20, 20, 20)); P.paste(A, (0, 0)); P.paste(B, (W + 6, 0))
        nom = os.path.splitext(os.path.basename(f))[0]; P.save(os.path.join(d, f'apercu_{nom}.jpg'), quality=88); vign.append(P)
    if vign:
        H = sum(v.height for v in vign[:6]) + 30 * len(vign[:6]); Pl = Image.new('RGB', (vign[0].width, H), (20, 20, 20)); D = ImageDraw.Draw(Pl); y = 0
        for v, f in zip(vign[:6], jeu):
            D.text((6, y + 8), f'{os.path.basename(f)} : AVANT | APRÈS (force {force})', fill=(240, 220, 160), font=police(14)); Pl.paste(v, (0, y + 30)); y += v.height + 30
        Pl.save(os.path.join(d, 'apercu.jpg'), quality=86)
    c = rapport['chiffres']
    for k in ('reference', 'jeu_avant', 'jeu_apres'):
        print(f"{k:11s} " + ' · '.join(f'{kk} {vv}' for kk, vv in c[k].items()))
    print(f"LUT {n}³ → {d}/lut.png, lut.cube · aperçu {d}/apercu.jpg")
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
