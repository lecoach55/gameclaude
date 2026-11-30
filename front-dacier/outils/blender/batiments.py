"""Front d'Acier — bâtiments du champ de bataille sculptés dans Blender (maison, pavillon, immeuble, grange, église, hangar, silo).
  /home/claude/bpyenv/bin/python batiments.py <sortie> [noms...]
Même format que vehicules.py ; les murs sont « peints » (teinte variable par instance dans le jeu), toits et menuiseries fixes."""
import sys, os, math
sys.argv = [sys.argv[0]] + sys.argv[1:]
import vehicules as V
from vehicules import boite, cyl, mat

V.camo = lambda m, b: None
V.vignette = lambda nom, objs: None
MUR = lambda: V.P()                                       # murs : teinte par instance
TUILE = lambda: mat('tuile', (0.42, 0.17, 0.10), rough=0.8)
ARDOISE = lambda: mat('ardoise', (0.17, 0.18, 0.2), rough=0.6)
TOLE = lambda: mat('tole', (0.45, 0.47, 0.48), metal=0.4, rough=0.5)
TOLE_R = lambda: mat('tole_rouge', (0.38, 0.12, 0.08), metal=0.2, rough=0.6)
FEN = lambda: mat('fenetre', (0.05, 0.07, 0.08), rough=0.15)
BOIS = lambda: mat('bois', (0.24, 0.15, 0.08))
BETON = lambda: mat('beton', (0.55, 0.54, 0.5), rough=0.9)
SOCLE = lambda: mat('socle', (0.35, 0.33, 0.3), rough=0.9)

def toit2pans(w, d, z, h, m, deb=0.4):
    import bmesh
    bm = bmesh.new(); hw, hd = w / 2 + deb, d / 2 + deb
    vs = [bm.verts.new(p) for p in [(-hw, -hd, z), (hw, -hd, z), (hw, hd, z), (-hw, hd, z), (0, -hd, z + h), (0, hd, z + h)]]
    for f in [(0, 1, 4), (3, 5, 2), (0, 4, 5, 3), (1, 2, 5, 4)]: bm.faces.new([vs[i] for i in f])
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.15)
    return V.obj_from_bm(bm, 'toit', m, 'corps')

def fenetres(w, d, z0, etages, he, nx, ny, m=None):
    for e in range(etages):
        z = z0 + e * he + he * 0.55
        for i in range(nx):
            x = -w / 2 + (i + 0.5) * w / nx
            boite(0.9, 0.08, 1.2, (x, -d / 2 - 0.02, z), m or FEN(), chanfrein=0); boite(0.9, 0.08, 1.2, (x, d / 2 + 0.02, z), m or FEN(), chanfrein=0)
        for j in range(ny):
            y = -d / 2 + (j + 0.5) * d / ny
            boite(0.08, 0.9, 1.2, (-w / 2 - 0.02, y, z), m or FEN(), chanfrein=0); boite(0.08, 0.9, 1.2, (w / 2 + 0.02, y, z), m or FEN(), chanfrein=0)

def maison():
    w, d, h = 9, 7.5, 5.6
    boite(w + 0.3, d + 0.3, 0.6, (0, 0, 0.3), SOCLE(), chanfrein=0)
    boite(w, d, h, (0, 0, 0.6 + h / 2), MUR(), chanfrein=0.05)
    toit2pans(w, d, 0.6 + h, 3.2, TUILE())
    fenetres(w, d, 0.6, 2, 2.8, 3, 2)
    boite(1.1, 0.12, 2.1, (1.6, -d / 2 - 0.05, 1.65), BOIS(), chanfrein=0)
    boite(0.7, 0.7, 2.4, (-2.4, 1.5, 0.6 + h + 2.2), SOCLE())

def pavillon():
    w, d, h = 11, 8, 3.2
    boite(w, d, h, (0, 0, h / 2 + 0.3), MUR(), chanfrein=0.05)
    boite(w + 1, d + 1, 1.6, (0, 0, h + 1.1), ARDOISE(), haut=0.55, chanfrein=0)
    fenetres(w, d, 0.3, 1, 2.8, 4, 2)
    boite(5, 5, 2.7, (w / 2 + 2.6, 1.5, 1.35), MUR(), chanfrein=0.05)                  # garage
    boite(3, 0.1, 2.2, (w / 2 + 2.6, -1.05, 1.1), TOLE())

def immeuble():
    w, d, et, he = 22, 12, 5, 3.0
    boite(w, d, et * he, (0, 0, et * he / 2), MUR(), chanfrein=0.06)
    boite(w + 0.4, d + 0.4, 0.6, (0, 0, et * he + 0.3), BETON(), chanfrein=0)
    boite(3, 3, 2.2, (5, 2, et * he + 1.4), BETON())
    for e in range(et):
        z = e * he + 1.7
        boite(w - 1.5, 0.1, 1.4, (0, -d / 2 - 0.03, z), FEN(), chanfrein=0); boite(w - 1.5, 0.1, 1.4, (0, d / 2 + 0.03, z), FEN(), chanfrein=0)
        for i in range(7): boite(0.35, 0.16, 1.5, (-w / 2 + 1.4 + i * (w - 2.8) / 6, -d / 2 - 0.08, z), MUR(), chanfrein=0)
        boite(0.1, d - 2, 1.4, (w / 2 + 0.03, 0, z), FEN(), chanfrein=0); boite(0.1, d - 2, 1.4, (-w / 2 - 0.03, 0, z), FEN(), chanfrein=0)
        if e > 0:
            for i in range(3): boite(3.2, 1.2, 0.15, (-6 + i * 6, -d / 2 - 0.6, e * he + 0.1), BETON(), chanfrein=0)
    boite(2.2, 0.2, 2.4, (0, -d / 2 - 0.1, 1.2), FEN(), chanfrein=0)

def grange():
    w, d, h = 12, 20, 5
    boite(w, d, h, (0, 0, h / 2), MUR(), chanfrein=0.05)
    toit2pans(w, d, h, 4.2, TOLE_R(), deb=0.5)
    boite(5, 0.15, 4.2, (0, -d / 2 - 0.05, 2.1), BOIS(), chanfrein=0)
    for i in range(3): cyl(0.9, 1.3, (-w / 2 - 2.5, -6 + i * 2.2, 0.9), 'Y', mat('foin', (0.6, 0.5, 0.25)), 'corps', 12)

def eglise():
    boite(10, 22, 9, (0, 2, 4.5), MUR(), chanfrein=0.08)
    toit2pans(10, 22, 9, 5.5, ARDOISE())
    boite(5.5, 5.5, 20, (0, -11, 10), MUR(), chanfrein=0.08)
    boite(6.2, 6.2, 7, (0, -11, 23), ARDOISE(), haut=0.05, chanfrein=0)
    for z in (5, 13): boite(1.2, 0.1, 3, (0, -13.8, z), FEN(), chanfrein=0)
    for i in range(4): boite(0.1, 1.2, 3.5, (5.05, -4 + i * 4.5, 5), FEN(), chanfrein=0); boite(0.1, 1.2, 3.5, (-5.05, -4 + i * 4.5, 5), FEN(), chanfrein=0)

def hangar():
    w, d, h = 24, 36, 8
    boite(w, d, h, (0, 0, h / 2), MUR(), chanfrein=0.06)
    for i in range(4): boite(w / 4 * 0.98, d, 2.2, (-w / 2 + w / 8 + i * w / 4, 0, h + 1.1), TOLE(), haut=0.1, chanfrein=0)
    for i in range(3): boite(5, 0.15, 5.5, (-7 + i * 7, -d / 2 - 0.05, 2.75), TOLE(), chanfrein=0)
    boite(w - 2, 0.1, 1.0, (0, -d / 2 - 0.05, h - 1), FEN(), chanfrein=0)

def silo():
    for i, x in enumerate((-3.2, 3.2)):
        cyl(3, 16, (x, 0, 8), 'Z', TOLE(), 'corps', 20); cyl(3.05, 1.6, (x, 0, 16.8), 'Z', TOLE(), 'corps', 20, 0.4)
    boite(4, 4, 6, (0, 5, 3), MUR())

def sacs():
    # muret de sacs de sable en arc (6 m), trois rangs
    SAC = lambda: mat('sac', (0.48, 0.42, 0.3), rough=0.95)
    for rang in range(3):
        for i in range(9):
            a = -0.5 + (i + (rang % 2) * 0.5) / 9
            x = math.sin(a) * 6; y = -math.cos(a) * 6 + 6
            o = V.sphere(0.32, (x, y, 0.22 + rang * 0.36), SAC(), sz=0.55, n=8); o.scale = (1.6, 1.0, 1.0)
            o.rotation_euler = (0, 0, -a); import bpy as _b; _b.context.view_layer.update(); o.data.transform(o.matrix_world); o.matrix_world = V.M.Identity(4)

def herisson():
    ACIERR = lambda: mat('rouille', (0.24, 0.16, 0.1), metal=0.5, rough=0.7)
    for ax, ang in (('X', 55), ('Y', 55), ('Z', 0)):
        o = boite(0.18, 0.18, 2.2, (0, 0, 0.8), ACIERR(), chanfrein=0)
        if ax == 'X': o.rotation_euler = (math.radians(ang), 0, 0)
        elif ax == 'Y': o.rotation_euler = (0, math.radians(ang), 0)
        else: o.rotation_euler = (math.radians(90), 0, math.radians(45)); o.location = (0, 0, 0.5)
        import bpy as _b; _b.context.view_layer.update(); o.data.transform(o.matrix_world); o.matrix_world = V.M.Identity(4)

BLANC = lambda: mat('blanc', (0.78, 0.79, 0.78), rough=0.45)
def eolienne():
    # mât conique de 80 m, nacelle ; les pales sont un modèle à part (« pales ») qui tourne dans le jeu
    cyl(2.2, 80, (0, 0, 40), 'Z', BLANC(), 'corps', 16, 1.3)
    cyl(3.2, 1.2, (0, 0, 0.6), 'Z', BETON(), 'corps', 16)
    boite(3.0, 9.0, 3.4, (0, 1.5, 81.6), BLANC(), chanfrein=0.4)
    cyl(1.6, 2.2, (0, -3.9, 81.6), 'Y', BLANC(), 'corps', 12, 0.5)

def pales():
    # trois pales de 38 m autour du moyeu (origine), dans le plan XZ, axe de rotation Y
    import bpy as _b
    for k in range(3):
        a = k * 2 * math.pi / 3
        o = V.prisme([(0, 1.2), (0.9, 2.4), (2.6, 2.6), (38, 0.6), (38, 0.1), (2.6, -0.3), (0, -0.8)], 0.35, axe='Z', loc=(0, 0, 0), m=BLANC(), chanfrein=0)
        o.data.transform(V.M.Rotation(-a, 4, 'Y') @ V.M.Rotation(math.pi / 2, 4, 'X'))

def poteau():
    # poteau électrique en bois (9 m), traverse et trois isolateurs
    P_BOIS = lambda: mat('poteau', (0.11, 0.08, 0.055), rough=0.9)
    cyl(0.14, 9.0, (0, 0, 4.5), 'Z', P_BOIS(), 'corps', 8, 0.11)
    boite(1.8, 0.12, 0.12, (0, 0, 8.5), P_BOIS(), chanfrein=0)
    for x in (-0.8, 0.0, 0.8): cyl(0.05, 0.25, (x, 0, 8.7 + (0.25 if x == 0 else 0)), 'Z', mat('isolateur', (0.55, 0.6, 0.6), rough=0.3), 'corps', 6)

BATIMENTS = {'poteau': poteau, 'eolienne': eolienne, 'pales': pales, 'maison': maison, 'pavillon': pavillon, 'immeuble': immeuble, 'grange': grange, 'eglise': eglise, 'hangar': hangar, 'silo': silo, 'sacs': sacs, 'herisson': herisson}
if __name__ == '__main__':
    V.sortie(sys.argv[1] if len(sys.argv) > 1 else '/tmp/fda_bat')
    V.fabriquer(BATIMENTS, sys.argv[2:] or list(BATIMENTS), ao_dist=2.5)
