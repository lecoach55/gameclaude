"""Cartes de compétences d'Écluse n°3 (façon cartes de Disco Elysium) : un emblème par compétence, dessiné en formes
simples, modelé par la distance au bord (effet de volume), puis peint comme les portraits « affiche » (rampe de couleurs
propre à l'attribut, contours à l'encre, fond à grandes touches).
Usage : python3 outils/cartes.py jeu/img        → crée c_<compétence>.webp (160 × 220) pour les 24 compétences
        python3 outils/cartes.py /tmp/x planche → planche de contrôle /tmp/x/planche.jpg
"""
import sys, os, math
import numpy as np, cv2

sys.path.insert(0, os.path.dirname(__file__))
from peinture import kuwahara, touches
from affiche import H, rampe

W, HH = 480, 660
ATTR = {   # fond, rampe (encre → lumière)
    'esprit': ('#2f6f8f', ['#0e1a26', '#28506b', '#7fb4cf', '#eef1e4']),
    'ame':    ('#6a4f96', ['#160f24', '#4a3a6e', '#b19ad6', '#f3e9f2']),
    'chair':  ('#9c3a32', ['#1e0d0c', '#6a2a24', '#d98466', '#f7e1c8']),
    'geste':  ('#a87d2a', ['#1c160b', '#5e4a22', '#d6b066', '#f8edcc']),
}
COMP_A = {
    'deduction': 'esprit', 'memoire': 'esprit', 'eloquence': 'esprit', 'comedie': 'esprit', 'imagination': 'esprit', 'geometrie': 'esprit',
    'volonte': 'ame', 'brume': 'ame', 'compassion': 'ame', 'autorite': 'ame', 'instinct': 'ame', 'persuasion': 'ame',
    'endurance': 'chair', 'cuir': 'chair', 'carrure': 'chair', 'chimie': 'chair', 'pave': 'chair', 'frisson': 'chair',
    'oeil': 'geste', 'perception': 'geste', 'reflexes': 'geste', 'panache': 'geste', 'mecanique': 'geste', 'sangfroid': 'geste',
}
CX, CY = W // 2, int(HH * .46)
AA = cv2.LINE_AA


def P(pts):
    return np.array([[int(x), int(y)] for x, y in pts], np.int32)


def poly(m, pts, v=255):
    cv2.fillPoly(m, [P(pts)], v, AA)


def etoile(cx, cy, r1, r2, n=5, rot=-90):
    return [(cx + (r1 if i % 2 == 0 else r2) * math.cos(math.radians(rot + i * 180 / n)),
             cy + (r1 if i % 2 == 0 else r2) * math.sin(math.radians(rot + i * 180 / n))) for i in range(2 * n)]


def dessin(k):
    """Masque de l'emblème (0-255) et masque des détails creusés (traits sombres internes)."""
    m = np.zeros((HH, W), np.uint8)
    d = np.zeros((HH, W), np.uint8)
    c = (CX, CY)
    if k == 'deduction':   # loupe
        cv2.circle(m, (CX - 30, CY - 40), 120, 255, -1, AA); cv2.circle(m, (CX - 30, CY - 40), 88, 0, -1, AA)
        cv2.circle(d, (CX - 55, CY - 70), 30, 255, 6, AA)
        cv2.line(m, (CX + 55, CY + 45), (CX + 165, CY + 175), 255, 46, AA)
    elif k == 'memoire':   # livre ouvert
        poly(m, [(CX, CY - 60), (CX - 190, CY - 110), (CX - 190, CY + 110), (CX, CY + 150)])
        poly(m, [(CX, CY - 60), (CX + 190, CY - 110), (CX + 190, CY + 110), (CX, CY + 150)])
        cv2.line(d, (CX, CY - 60), (CX, CY + 150), 255, 6, AA)
        for i in range(5):
            y = CY - 60 + i * 34
            cv2.line(d, (CX - 160, y - 30), (CX - 30, y + 2), 255, 4, AA); cv2.line(d, (CX + 30, y + 2), (CX + 160, y - 30), 255, 4, AA)
    elif k == 'eloquence':   # bulle de parole
        cv2.ellipse(m, (CX, CY - 30), (190, 130), 0, 0, 360, 255, -1, AA)
        poly(m, [(CX - 90, CY + 70), (CX - 150, CY + 190), (CX - 20, CY + 90)])
        for i in (-1, 0, 1):
            cv2.circle(d, (CX + i * 80, CY - 30), 20, 255, -1, AA)
    elif k == 'comedie':   # masque de théâtre
        cv2.ellipse(m, (CX, CY - 20), (150, 190), 0, 0, 360, 255, -1, AA)
        cv2.ellipse(d, (CX - 60, CY - 70), (42, 26), -15, 0, 360, 255, -1, AA)
        cv2.ellipse(d, (CX + 60, CY - 70), (42, 26), 15, 0, 360, 255, -1, AA)
        cv2.ellipse(d, (CX, CY + 40), (90, 60), 0, 10, 170, 255, 16, AA)
    elif k == 'imagination':   # lune et étoiles
        cv2.circle(m, (CX - 20, CY), 150, 255, -1, AA); cv2.circle(m, (CX + 50, CY - 50), 130, 0, -1, AA)
        for (x, y, r) in [(CX + 120, CY - 150, 38), (CX + 160, CY + 30, 24), (CX + 60, CY + 140, 18), (CX - 150, CY - 170, 22)]:
            poly(m, etoile(x, y, r, r * .4, 4))
    elif k == 'geometrie':   # équerre et trajectoire
        poly(m, [(CX - 170, CY + 160), (CX + 170, CY + 160), (CX - 170, CY - 170)])
        poly(m, [(CX - 120, CY + 110), (CX + 30, CY + 110), (CX - 120, CY - 40)], 0)
        for t in range(0, 12):
            a = t / 11
            x = CX - 160 + a * 340; y = CY - 210 + (a * 2 - .6) ** 2 * 120
            if t % 2 == 0: cv2.circle(m, (int(x), int(y)), 11, 255, -1, AA)
    elif k == 'volonte':   # colonne
        cv2.rectangle(m, (CX - 70, CY - 150), (CX + 70, CY + 150), 255, -1)
        cv2.rectangle(m, (CX - 110, CY - 200), (CX + 110, CY - 150), 255, -1)
        cv2.rectangle(m, (CX - 120, CY + 150), (CX + 120, CY + 200), 255, -1)
        for i in (-40, 0, 40):
            cv2.line(d, (CX + i, CY - 140), (CX + i, CY + 140), 255, 7, AA)
    elif k == 'brume':   # spirale
        pts = [(CX + (6 + t * 5.2) * math.cos(t * .42), CY + (6 + t * 5.2) * math.sin(t * .42)) for t in range(0, 36)]
        cv2.polylines(m, [P(pts)], False, 255, 26, AA)
    elif k == 'compassion':   # cœur et main
        cv2.circle(m, (CX, CY + 60), 120, 255, -1, AA)   # larme
        poly(m, [(CX - 112, CY + 20), (CX, CY - 200), (CX + 112, CY + 20)])
        cv2.ellipse(d, (CX - 45, CY + 50), (22, 50), 15, 0, 360, 255, 7, AA)
    elif k == 'autorite':   # couronne
        poly(m, [(CX - 170, CY + 100), (CX - 190, CY - 110), (CX - 90, CY - 10), (CX, CY - 160), (CX + 90, CY - 10), (CX + 190, CY - 110), (CX + 170, CY + 100)])
        cv2.rectangle(m, (CX - 175, CY + 110), (CX + 175, CY + 160), 255, -1)
        for x in (-100, 0, 100): cv2.circle(d, (CX + x, CY + 55), 18, 255, -1, AA)
    elif k == 'instinct':   # insigne de police
        poly(m, [(CX, CY - 200), (CX + 160, CY - 130), (CX + 140, CY + 60), (CX, CY + 190), (CX - 140, CY + 60), (CX - 160, CY - 130)])
        poly(d, etoile(CX, CY - 10, 95, 40, 5))
        poly(m, etoile(CX, CY - 10, 70, 28, 5))
    elif k == 'persuasion':   # rose
        for i, r in enumerate([110, 80, 50]):
            cv2.circle(m, (CX, CY - 70), r, 255, -1, AA); cv2.ellipse(d, (CX + (i - 1) * 10, CY - 70), (r - 8, r - 30), i * 50, 200, 340, 255, 7, AA)
        cv2.line(m, (CX, CY + 30), (CX - 20, CY + 220), 255, 18, AA)
        cv2.ellipse(m, (CX + 50, CY + 110), (55, 22), -30, 0, 360, 255, -1, AA)
    elif k == 'endurance':   # cœur battant
        cv2.circle(m, (CX - 70, CY - 50), 85, 255, -1, AA); cv2.circle(m, (CX + 70, CY - 50), 85, 255, -1, AA)
        poly(m, [(CX - 150, CY - 15), (CX + 150, CY - 15), (CX, CY + 170)])
        cv2.polylines(d, [P([(CX - 200, CY), (CX - 60, CY), (CX - 30, CY - 80), (CX + 10, CY + 70), (CX + 40, CY), (CX + 200, CY)])], False, 255, 12, AA)
    elif k == 'cuir':   # pièce de cuir cousue
        poly(m, [(CX - 160, CY - 150), (CX + 150, CY - 170), (CX + 170, CY + 150), (CX - 150, CY + 170)])
        for t in range(14):
            a = t / 13
            for (x0, y0, x1, y1) in [(-130, -125, 125, -140), (140, -140, 140, 125), (130, 140, -125, 145), (-130, 140, -130, -120)]:
                x = CX + x0 + (x1 - x0) * a; y = CY + y0 + (y1 - y0) * a
                cv2.line(d, (int(x - 8), int(y - 8)), (int(x + 8), int(y + 8)), 255, 6, AA)
        cv2.line(d, (CX - 80, CY - 60), (CX + 90, CY + 70), 255, 9, AA)
    elif k == 'carrure':   # enclume
        poly(m, [(CX - 200, CY - 120), (CX + 150, CY - 120), (CX + 190, CY - 80), (CX + 80, CY - 40), (CX + 70, CY + 40), (CX - 70, CY + 40), (CX - 80, CY - 40), (CX - 130, CY - 60)])
        poly(m, [(CX - 110, CY + 40), (CX + 110, CY + 40), (CX + 150, CY + 140), (CX - 150, CY + 140)])
    elif k == 'chimie':   # bouteille et cigarette
        cv2.rectangle(m, (CX - 90, CY - 30), (CX + 50, CY + 200), 255, -1)
        poly(m, [(CX - 90, CY - 30), (CX - 40, CY - 110), (CX, CY - 110), (CX + 50, CY - 30)])
        cv2.rectangle(m, (CX - 40, CY - 190), (CX, CY - 110), 255, -1)
        cv2.rectangle(d, (CX - 70, CY + 40), (CX + 30, CY + 120), 255, 6)
        cv2.line(m, (CX + 70, CY + 170), (CX + 200, CY + 70), 255, 26, AA)
        for i in range(3):
            cv2.ellipse(m, (CX + 200 + i * 6, CY + 30 - i * 50), (14, 28), 20, 0, 360, 255, 6, AA)
    elif k == 'pave':   # pavés
        for r in range(4):
            for q in range(4):
                x = CX - 170 + q * 80 + (r % 2) * 40; y = CY - 150 + r * 76
                pts = [(x + 8, y + 7), (x + 72, y + 3), (x + 74, y + 68), (x + 5, y + 71)]
                if x < CX + 150: poly(m, pts)
    elif k == 'frisson':   # éclair et frissons
        poly(m, [(CX + 30, CY - 220), (CX - 110, CY + 10), (CX - 10, CY + 10), (CX - 60, CY + 220), (CX + 110, CY - 40), (CX + 10, CY - 40), (CX + 80, CY - 220)])
        for s in (-1, 1):
            for i in range(3):
                cv2.ellipse(m, (CX, CY), (140 + i * 26, 175 + i * 28), 0, 90 - s * 90 - 25, 90 - s * 90 + 25, 255, 9, AA)
    elif k == 'oeil':   # cible
        for r, v in [(190, 255), (150, 0), (110, 255), (70, 0), (32, 255)]:
            cv2.circle(m, c, r, v, -1, AA)
        cv2.line(m, (CX + 260, CY - 260), (CX + 10, CY - 10), 255, 14, AA)
    elif k == 'perception':   # œil grand ouvert
        cv2.ellipse(m, c, (200, 110), 0, 0, 360, 255, -1, AA)
        cv2.circle(d, c, 78, 255, -1, AA); cv2.circle(m, (CX - 25, CY - 28), 18, 255, -1, AA)
        for i in range(-3, 4):
            a = math.radians(-90 + i * 22)
            cv2.line(m, (int(CX + 140 * math.cos(a)), int(CY - 10 + 140 * math.sin(a))), (int(CX + 210 * math.cos(a)), int(CY - 10 + 210 * math.sin(a))), 255, 10, AA)
    elif k == 'reflexes':   # flèche en zigzag
        cv2.polylines(m, [P([(CX - 190, CY + 170), (CX - 40, CY + 40), (CX + 20, CY + 110), (CX + 150, CY - 110)])], False, 255, 34, AA)
        poly(m, [(CX + 190, CY - 180), (CX + 80, CY - 140), (CX + 180, CY - 60)])
        for i in range(3):
            cv2.line(m, (CX - 200 + i * 20, CY + 60 + i * 40), (CX - 120 + i * 20, CY + 20 + i * 40), 255, 8, AA)
    elif k == 'panache':   # chapeau à plume
        cv2.ellipse(m, (CX, CY + 80), (210, 55), 0, 0, 360, 255, -1, AA)
        poly(m, [(CX - 110, CY + 80), (CX - 100, CY - 70), (CX, CY - 40), (CX + 100, CY - 70), (CX + 110, CY + 80)])
        cv2.rectangle(d, (CX - 108, CY + 20), (CX + 108, CY + 46), 255, -1)
        cv2.ellipse(m, (CX + 120, CY - 100), (130, 30), -55, 0, 360, 255, -1, AA)
        cv2.line(d, (CX + 50, CY + 0), (CX + 190, CY - 200), 255, 5, AA)
    elif k == 'mecanique':   # roue dentée
        cv2.circle(m, c, 150, 255, -1, AA)
        for i in range(10):
            a = math.radians(i * 36)
            pts = [(CX + r * math.cos(a + o), CY + r * math.sin(a + o)) for r, o in [(140, -.16), (200, -.1), (200, .1), (140, .16)]]
            poly(m, pts)
        cv2.circle(m, c, 55, 0, -1, AA)
        cv2.circle(d, c, 105, 255, 7, AA)
    elif k == 'sangfroid':   # flocon
        for i in range(6):
            a = math.radians(i * 60 - 90)
            x1, y1 = CX + 200 * math.cos(a), CY + 200 * math.sin(a)
            cv2.line(m, c, (int(x1), int(y1)), 255, 22, AA)
            for t, l in [(.55, 60), (.8, 40)]:
                x0, y0 = CX + 200 * t * math.cos(a), CY + 200 * t * math.sin(a)
                for s in (-1, 1):
                    b = a + s * math.radians(40)
                    cv2.line(m, (int(x0), int(y0)), (int(x0 + l * math.cos(b)), int(y0 + l * math.sin(b))), 255, 14, AA)
        cv2.circle(m, c, 40, 255, -1, AA)
    return m, d


def carte(k, graine=3):
    fond_hex, ramp = ATTR[COMP_A[k]]
    m, d = dessin(k)
    a = (m > 127).astype(np.uint8)
    # volume : distance au bord (bombé) + lumière venue d'en haut à gauche
    dist = cv2.distanceTransform(a, cv2.DIST_L2, 5)
    vol = np.clip(dist / 40.0, 0, 1) ** .6
    yy, xx = np.mgrid[0:HH, 0:W].astype(np.float32)
    gx = cv2.Sobel(vol, cv2.CV_32F, 1, 0, ksize=5); gy = cv2.Sobel(vol, cv2.CV_32F, 0, 1, ksize=5)
    lum = .35 + .45 * vol + np.clip(-(gx + gy) * .02, -.25, .25) + .15 * (1 - yy / HH)
    lum = lum * (1 - (d > 127) * .75)
    lum = np.clip(cv2.GaussianBlur(lum.astype(np.float32), (0, 0), 2), 0, 1)
    rng = np.random.default_rng(graine + len(k))
    tex = cv2.GaussianBlur(touches(HH, W, 18, graine + len(k)), (0, 0), 2)
    tex = (tex - tex.mean()) / (tex.std() + 1e-6)
    lum = np.clip(lum + .05 * tex, 0, 1)
    peint = rampe(lum, ramp)
    peint = kuwahara((peint * 255).astype(np.uint8), 5) / 255.0
    # contour à l'encre
    bord = cv2.morphologyEx(a, cv2.MORPH_GRADIENT, np.ones((7, 7), np.uint8)).astype(np.float32)
    bord = cv2.GaussianBlur(bord, (0, 0), 1.2)[..., None]
    peint = peint * (1 - bord * .9) + H(ramp[0]) * bord * .9
    # fond : aplat d'attribut, halo clair derrière l'emblème, grandes touches, vignette
    fond = np.ones((HH, W, 3), np.float32) * H(fond_hex)
    halo = np.exp(-(((xx - CX) / (W * .42)) ** 2 + ((yy - CY) / (HH * .36)) ** 2))
    fond = fond * (.75 + .45 * halo[..., None])
    t = cv2.GaussianBlur(touches(HH, W, 46, graine), (0, 0), 4)
    t = ((t - t.mean()) / (t.std() + 1e-6))[..., None]
    fond = fond * (1 + .08 * t)
    fond *= (1 - np.clip(((xx / W - .5) ** 2 + (yy / HH - .46) ** 2) ** .5 - .28, 0, 1) * 1.1)[..., None]
    # ombre portée de l'emblème
    om = cv2.GaussianBlur(np.roll(np.roll(a.astype(np.float32), 14, 0), 10, 1), (0, 0), 9)[..., None]
    fond = fond * (1 - om * .45)
    al = cv2.GaussianBlur(a.astype(np.float32), (0, 0), .9)[..., None]
    out = fond * (1 - al) + peint * al
    out = out * (1 + .035 * rng.standard_normal((HH, W, 1)).astype(np.float32))
    out = np.clip(out * 255, 0, 255).astype(np.uint8)
    from huile import peindre_touches   # touches de pinceau, comme les décors et les portraits (v4)
    out = peindre_touches(out, (12, 6, 3), 16, graine + len(k))
    return cv2.resize(out, (160, 220), interpolation=cv2.INTER_AREA)


if __name__ == '__main__':
    dst = sys.argv[1]
    os.makedirs(dst, exist_ok=True)
    cartes = []
    for k in COMP_A:
        im = carte(k)
        cartes.append(im)
        if len(sys.argv) < 3:
            cv2.imwrite(os.path.join(dst, 'c_' + k + '.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 82])
    if len(sys.argv) > 2:
        lignes = [np.hstack(cartes[i:i + 6]) for i in range(0, 24, 6)]
        cv2.imwrite(os.path.join(dst, 'planche.jpg'), np.vstack(lignes), [cv2.IMWRITE_JPEG_QUALITY, 85])
    print(len(cartes), 'cartes →', dst)
