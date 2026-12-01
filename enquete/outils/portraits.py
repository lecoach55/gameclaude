"""Portraits peints d'« Écluse n°3 » : têtes MakeHuman (CC0) + cibles de corps, cheveux, barbe et vêtements
en « coques » (sommets poussés le long des normales), chapeaux simples ; rendu Cycles en buste 3/4, fond transparent.
Repeindre ensuite avec peinture.py --alpha.

Usage : /home/claude/bpyenv/bin/python outils/portraits.py /tmp/mh /tmp/portraits [nom…]
(/tmp/mh rempli par cage-et-gloire/outils/mh_dl.py + cibles universal-* / ethniques, voir README)
"""
import math, os, sys, random
import numpy as np
import bpy, mathutils

MH = os.environ.get('MH', '/tmp/mh')

if __name__ == '__main__':
    MH, OUT = sys.argv[1], sys.argv[2]
    QUI = sys.argv[3:]
V0 = []; G = {}; g = None
for l in open(os.path.join(MH, 'base.obj')):
    if l.startswith('v '):
        V0.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):
        g = l.split()[1]
    elif l.startswith('f '):
        G.setdefault(g, []).append([int(t.split('/')[0]) - 1 for t in l.split()[1:]])
V0 = np.array(V0)


def cible(nom):
    d = np.zeros_like(V0)
    p = os.path.join(MH, nom + '.target')
    if not os.path.exists(p):
        print('cible absente', nom); return d
    for l in open(p):
        if l[0] in '#\n':
            continue
        t = l.split()
        d[int(t[0])] = [float(t[1]), float(t[2]), float(t[3])]
    return d


# Personnages : cibles (poids), peau, cheveux, barbe, vêtements, chapeau, regard, lumière
P = {
    'heros': dict(cibles={'caucasian-male-young': 1, 'universal-male-young-averagemuscle-maxweight': .8},
                  peau=(.78, .52, .42), cheveux=('ebouriffe', (.22, .17, .13)), barbe=('courte', (.25, .2, .17)),
                  habit=((.35, .27, .2), (.75, .72, .65)), cravate=(.5, .1, .3), rouge=.5, yeux=(.25, .35, .4),
                  traits={'nez': .6, 'nez_l': .4, 'machoire': .5, 'affaisse': 1, 'joues': .5, 'arcade': .8, 'long': .3}),
    'iris': dict(cibles={'asian-male-young': .0, 'caucasian-female-young': .4, 'universal-female-young-averagemuscle-minweight': .6},
                 asiat=.9, peau=(.82, .64, .5), cheveux=('carre', (.05, .04, .04)), habit=((.12, .17, .26), (.85, .85, .82)),
                 lunettes=True, yeux=(.12, .08, .05), traits={'machoire': -.6, 'menton': -.3, 'nez': -.3, 'joues': -.2, 'yeux_ecart': .4, 'long': -.2}),
    'odile': dict(cibles={'caucasian-female-young': 1, 'universal-female-young-averagemuscle-maxweight': 1},
                  peau=(.85, .62, .52), cheveux=('chignon', (.55, .28, .16)), habit=((.42, .12, .14), (.78, .74, .64)),
                  rouge=.35, yeux=(.3, .25, .15), age=.7, traits={'joues': 1.2, 'machoire': .6, 'affaisse': .8, 'nez': .2, 'long': -.4}),
    'lulu': dict(cibles={'caucasian-male-young': .6, 'universal-male-young-averagemuscle-minweight': 1},
                 peau=(.84, .6, .48), cheveux=('ebouriffe', (.5, .32, .16)), habit=((.25, .3, .22), (.55, .2, .15)),
                 jeune=True, yeux=(.3, .3, .2), traits={'machoire': -.5, 'nez': -.4, 'menton': -.4, 'long': -.5, 'joues': .3}),
    'morel': dict(cibles={'caucasian-male-young': .7, 'universal-male-young-maxmuscle-maxweight': 1},
                  peau=(.72, .48, .38), cheveux=None, barbe=('courte', (.12, .08, .06)), barbe_force=.7, habit=((.16, .17, .2), (.4, .35, .3)),
                  yeux=(.2, .15, .1), rouge=.3, traits={'machoire': 1.2, 'menton': .5, 'nez_l': .8, 'nez': .3, 'arcade': 1.2, 'joues': .3}),
    'castagne': dict(cibles={'caucasian-female-young': 1, 'universal-female-young-averagemuscle-minweight': .7},
                     peau=(.88, .7, .6), cheveux=('tire', (.72, .58, .38)), habit=((.45, .45, .47), (.92, .9, .86)),
                     yeux=(.25, .4, .45), levres=(.5, .25, .25), traits={'nez': .5, 'nez_l': -.5, 'machoire': -.3, 'joues': -.8, 'menton': .3, 'long': .5, 'arcade': .3}),
    'marthe': dict(cibles={'caucasian-female-young': .8, 'universal-female-young-averagemuscle-maxweight': .7},
                   peau=(.8, .6, .5), cheveux=('foulard', (.18, .22, .3)), habit=((.2, .22, .2), (.5, .45, .4)),
                   yeux=(.35, .45, .5), age=1.0, traits={'joues': -1.2, 'affaisse': 1.5, 'nez': .7, 'machoire': -.2, 'long': .4, 'arcade': .6}),
    'simone': dict(cibles={'caucasian-female-young': 1, 'universal-female-young-averagemuscle-minweight': .9},
                   peau=(.86, .66, .56), cheveux=('carre', (.28, .16, .09)), habit=((.22, .3, .2), (.88, .84, .76)),
                   yeux=(.3, .22, .12), levres=(.55, .2, .2), rouge=.2, traits={'nez': .3, 'machoire': -.2, 'joues': -.4, 'menton': .2, 'long': .2, 'arcade': .2}),
}


def voisins_normales(V, F):
    n = np.zeros_like(V)
    for f in F:
        a, b, c = V[f[0]], V[f[1]], V[f[2]]
        nn = np.cross(b - a, c - a)
        for i in f:
            n[i] += nn
    l = np.linalg.norm(n, axis=1)[:, None]
    l[l == 0] = 1
    return n / l


def coque(V, N, F, masque, epaisseur, bruit=0.0, graine=0):
    """Faces dont tous les sommets sont dans le masque, sommets poussés de `epaisseur` (+ bruit) le long des normales."""
    rng = np.random.default_rng(graine)
    faces = [f for f in F if all(masque[i] for i in f)]
    idx = sorted({i for f in faces for i in f})
    remap = {o: n for n, o in enumerate(idx)}
    e = epaisseur if np.isscalar(epaisseur) else epaisseur[idx]
    pts = V[idx] + N[idx] * (np.asarray(e)[..., None] if not np.isscalar(e) else e)
    if bruit:   # mèches : bruit lisse (ondulations croisées) plutôt que des pointes
        P_ = V[idx]
        n = np.sin(P_[:, 0] * 6.1 + P_[:, 1] * 2.3) * np.sin(P_[:, 1] * 7.3 + P_[:, 2] * 3.1) + .5 * np.sin(P_[:, 2] * 11 + P_[:, 0] * 5)
        pts = pts + N[idx] * (bruit * 2.2 * n)[:, None]
    return pts, [[remap[i] for i in f] for f in faces]


def maillage(nom, pts, faces, m, lisse=True):
    me = bpy.data.meshes.new(nom)
    # MakeHuman : y en haut, z vers l'avant → Blender : z en haut, face vers -Y
    me.from_pydata([(p[0], -p[2], p[1]) for p in pts], [], faces)
    me.update()
    o = bpy.data.objects.new(nom, me)
    bpy.context.collection.objects.link(o)
    if lisse:
        for p in me.polygons:
            p.use_smooth = True
    o.data.materials.append(m)
    return o


def mat(nom, c, rugo=.6, sss=0.0, emission=0.0):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rugo
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (.4, .15, .08)
        b.inputs['Subsurface Scale'].default_value = .08
    if emission:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = emission
    return m


def peau_couleurs(o, V, base, spec):
    """Couleurs de sommets : joues et nez plus rouges, barbe naissante, cernes."""
    me = o.data
    ca = me.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT')
    rouge = spec.get('rouge', .2)
    for i, p in enumerate(V):
        x, y, z = p
        c = np.array(base, float)
        joue = math.exp(-(((abs(x) - .42) / .2) ** 2 + ((y - 6.98) / .18) ** 2 + ((z - 1.15) / .3) ** 2))
        nez = math.exp(-((x / .12) ** 2 + ((y - 7.0) / .2) ** 2 + ((z - 1.55) / .2) ** 2))
        c = c * (1 - .25 * rouge * (joue + nez)) + np.array([.75, .3, .25]) * .25 * rouge * (joue + nez)
        cerne = math.exp(-(((abs(x) - .3) / .15) ** 2 + ((y - 7.17) / .06) ** 2 + ((z - 1.25) / .3) ** 2))
        c = c * (1 - .25 * cerne * spec.get('age', .4))
        if spec.get('barbe') and spec['barbe'][0] == 'courte':
            b = min(1, max(0, (6.78 - y) / .14)) * min(1, max(0, (y - 6.2) / .1)) * min(1, max(0, (z - .5) / .3)) * (1 - math.exp(-((x / .22) ** 2 + ((y - 6.74) / .06) ** 2)) * (z > 1.3))
            k = spec.get('barbe_force', .38) * b
            c = c * (1 - k) + np.array(spec['barbe'][1]) * k
        # sourcils (couleur des cheveux ou sombre), lèvres, narines
        sc_ = spec.get('cheveux')
        csour = np.array(sc_[1]) * .8 if sc_ and sc_[0] != 'foulard' else np.array([.12, .09, .07])
        ax = abs(x)
        if 7.4 < y < 7.56 and .1 < ax < .58 and z > 1.0:
            k = .75 * math.exp(-(((y - 7.48 - .04 * (ax - .3)) / .045) ** 2))
            c = c * (1 - k) + csour * k
        if ax < .27 and abs(y - 6.74) < .07 and z > 1.3:
            k = .45 * (1 - ax / .27)
            c = c * (1 - k) + np.array(spec.get('levres', (.55, .25, .22))) * k
        if ax < .2 and abs(y - 6.92) < .04 and 1.35 < z < 1.6:
            c = c * .65
        ca.data[i].color = (*c, 1)
    m = o.data.materials[0]
    nt = m.node_tree
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'teinte'
    nt.links.new(at.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])


def construire(nom, spec):
    bpy.ops.wm.read_homefile(use_empty=True)
    sc = bpy.context.scene
    dy, dz = fabrique(nom, spec)
    portrait_rendu(nom, spec, dy, dz)


def fabrique(nom, spec, echelle=1.0, pos=(0, 0, 0), rot=0.0, bras=False, corps_entier=False):
    """Crée le personnage dans la scène courante. echelle .1 = mètres (MakeHuman est en décimètres).
    bras=True : bras le long du corps (la pose de base est en A). Rend (dy, dz) des repères de tête."""
    avant = set(bpy.data.objects)
    V = V0.copy()
    for t, w in spec['cibles'].items():
        V = V + w * cible(t)
    if spec.get('asiat'):
        V = V + spec['asiat'] * .35 * cible('asian-male-young')
    rng = np.random.default_rng(abs(hash(nom)) % 1000)
    F = G['body']
    if bras:   # bras le long du corps : rotation autour de l'épaule, fondue près de l'aisselle
        for sx in (-1, 1):
            piv = np.array([sx * 1.45, 6.1, .15])
            a = math.radians(-26) * sx
            w = np.clip((sx * V[:, 0] - 1.25) / .35, 0, 1) * (V[:, 1] > -1.5)
            dx, dyy = V[:, 0] - piv[0], V[:, 1] - piv[1]
            ang = a * w
            V[:, 0] = piv[0] + dx * np.cos(ang) - dyy * np.sin(ang)
            V[:, 1] = piv[1] + dx * np.sin(ang) + dyy * np.cos(ang)
    N = voisins_normales(V, F)
    oeil = V[np.unique(np.array(G['helper-l-eye']).ravel())].mean(0)
    dy, dz = oeil[1] - 7.28, oeil[2] - 1.25
    x, y, z = V[:, 0], V[:, 1] - dy, V[:, 2] - dz   # repères relatifs aux yeux (les cibles de corps déplacent la tête)
    # tête plus grande pour l'ado
    if spec.get('jeune'):
        c = np.array([0, 7.1 + dy, .7 + dz])
        tete = y > 6.3
        V[tete] = c + (V[tete] - c) * 1.05
    # traits du visage : déformations douces (repères relatifs aux yeux)
    def bosse(cx, cy, cz, rx, ry, rz):
        return np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2))
    tr = spec.get('traits', {})
    tete = (y > 6.2).astype(float)
    if 'nez' in tr:      # longueur / avancée du nez
        w = bosse(0, 7.0, 1.55, .2, .28, .3); V[:, 2] += w * tr['nez'] * .18; V[:, 1] -= w * tr['nez'] * .05
    if 'nez_l' in tr:    # largeur du nez
        w = bosse(0, 6.95, 1.5, .25, .15, .3); V[:, 0] *= 1 + w * tr['nez_l'] * .35
    if 'machoire' in tr:  # mâchoire large / étroite
        w = np.clip((6.95 - y) / .5, 0, 1) * (y > 6.2) * np.clip((z + .2) / 1.2, 0, 1); V[:, 0] *= 1 + w * tr['machoire'] * .18
    if 'menton' in tr:
        w = bosse(0, 6.45, 1.3, .3, .2, .4); V[:, 2] += w * tr['menton'] * .15; V[:, 1] -= w * tr['menton'] * .06
    if 'joues' in tr:     # joues pleines / creuses
        for sx in (-1, 1):
            w = bosse(sx * .52, 6.85, 1.05, .3, .3, .4); V[:, 0] += sx * w * tr['joues'] * .1; V[:, 2] += w * tr['joues'] * .04
    if 'arcade' in tr:    # arcades sourcilières
        w = bosse(0, 7.5, 1.3, .7, .12, .3); V[:, 2] += w * tr['arcade'] * .08
    if 'long' in tr:      # visage long / court
        V[:, 1] += tete * (y - 7.0) * tr['long'] * .08
    if 'yeux_ecart' in tr:
        for sx in (-1, 1):
            w = bosse(sx * .3, 7.28, 1.2, .2, .15, .3); V[:, 0] += sx * w * tr['yeux_ecart'] * .05
    if 'affaisse' in tr:  # âge : bas du visage qui tombe, cernes
        w = np.clip((7.05 - y) / .6, 0, 1) * (y > 6.25) * np.clip((z - .3) / 1.0, 0, 1); V[:, 1] -= w * tr['affaisse'] * .06
        for sx in (-1, 1):
            w = bosse(sx * .3, 7.12, 1.3, .16, .06, .2); V[:, 2] += w * tr['affaisse'] * .025
    if tr:
        N = voisins_normales(V, F)
    # corps (peau)
    peau = mat('peau', spec['peau'], .5, sss=.25)
    o = maillage('corps', V, F, peau)
    peau_couleurs(o, V - np.array([0, dy, dz]), spec['peau'], spec)
    # yeux : blanc + iris + pupille
    for cote in ('l', 'r'):
        idx = np.unique(np.array(G['helper-%s-eye' % cote]).ravel())
        cen = V[idx].mean(0)
        r = (V[idx].max(0) - V[idx].min(0)).max() / 2 * .95
        for (rr, av, col, nm) in ((r, 0, (.8, .76, .7), 'blanc'), (r * .46, r * .74, spec.get('yeux', (.3, .3, .3)), 'iris'), (r * .22, r * .9, (.01, .01, .01), 'pupille')):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=rr, location=(cen[0], -(cen[2] + av), cen[1]), segments=16, ring_count=8)
            s = bpy.context.object
            s.scale = (1, .62 if nm != 'blanc' else 1, 1)
            bpy.ops.object.shade_smooth()
            s.data.materials.append(mat(nm + cote, col, .15))
    # vêtements : coque sous le cou, col et chemise
    habit, chemise = spec['habit']
    masque = (y < 6.12)
    pts, ff = coque(V, N, F, masque, .16, .0)
    maillage('veste', pts, ff, mat('veste', habit, .85))
    if corps_entier:
        jambes = y < 3.6 - dy
        pts, ff = coque(V, N, F, jambes, .2)
        maillage('pantalon', pts, ff, mat('pantalon', spec.get('pantalon', tuple(np.array(habit) * .6)), .85))
        pieds = y < .55 - dy
        pts, ff = coque(V, N, F, pieds, .26)
        maillage('chaussures', pts, ff, mat('chaussures', (.04, .03, .03), .4))
    # col de chemise : bande juste sous le cou, à l'avant
    col = (y < 6.2) & (y > 5.7) & (z > 0.6)
    pts, ff = coque(V, N, F, col, .09)
    maillage('chemise', pts, ff, mat('chemise', chemise, .7))
    # col relevé du manteau (coque plus épaisse sur les côtés et l'arrière du cou)
    revers = (y < 6.4) & (y > 5.75) & (z < 1.0)
    pts, ff = coque(V, N, F, revers, .28)
    maillage('col', pts, ff, mat('col', tuple(np.array(habit) * .85), .85))
    if False and spec.get('cravate'):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0.05, -1.55, 5.35), rotation=(math.radians(-12), math.radians(8), 0))
        cr = bpy.context.object
        cr.scale = (.22, .05, .9)
        cr.data.materials.append(mat('cravate', spec['cravate'], .5))
    # cheveux
    ch = spec.get('cheveux')
    if ch:
        style, coul = ch
        front = 7.62
        if style == 'ebouriffe':
            m_ = (y > front) | ((y > 6.85) & (z < .65)) | ((y > 7.15) & (np.abs(x) > .72) & (z < 1.0))
            ep, br = .12, .03
        elif style == 'carre':
            m_ = (y > front - .05) | ((y > 6.45) & (z < .75)) | ((y > 6.55) & (np.abs(x) > .7) & (z < 1.25))
            ep, br = .2, .015
        elif style == 'chignon':
            m_ = (y > front) | ((y > 6.75) & (z < .6)) | ((y > 7.1) & (np.abs(x) > .75) & (z < 1.0))
            ep, br = .12, .02
        elif style == 'court':
            m_ = (y > front + .05) | ((y > 6.95) & (z < .55))
            ep, br = .1, .03
        elif style == 'tire':
            m_ = (y > front - .03) | ((y > 6.8) & (z < .6)) | ((y > 7.2) & (np.abs(x) > .74) & (z < 1.0))
            ep, br = .08, .01
        elif style == 'foulard':
            m_ = (y > front - .15) | ((y > 6.4) & (z < .85)) | ((y > 6.5) & (np.abs(x) > .66) & (z < 1.3))
            ep, br = .16, .01
        pts, ff = coque(V, N, F, m_, ep, br)
        mc = mat('cheveux', coul, .55 if style != 'foulard' else .9)
        maillage('cheveux', pts, ff, mc)
        if style == 'chignon':
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.42, location=(0, -(-.05 + dz), 8.35 + dy))
            bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mc)
        if style == 'tire':
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.3, location=(0, -(-.75 + dz), 7.55 + dy))
            bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mc)
        if style == 'foulard':
            bpy.ops.mesh.primitive_cone_add(radius1=.5, depth=.9, location=(0, -(-.9 + dz), 6.6 + dy), rotation=(math.radians(-30), 0, 0))
            bpy.context.object.data.materials.append(mc)
    # barbe pleine
    if spec.get('barbe') and spec['barbe'][0] == 'pleine':
        bouche = (np.abs(x) < .36) & (np.abs(y - 6.74) < .13) & (z > 1.15)
        m_ = (y < 6.98) & (y > 6.25) & (z > .45) & ~bouche
        pts, ff = coque(V, N, F, m_, .07, .012)
        maillage('barbe', pts, ff, mat('barbe', spec['barbe'][1], .8))
        m_ = (np.abs(y - 6.88) < .045) & (np.abs(x) < .36) & (z > 1.3)
        pts, ff = coque(V, N, F, m_, .07, .02)
        maillage('moustache', pts, ff, mat('moust', spec['barbe'][1], .8))
    # casquette
    if spec.get('casquette'):
        mcas = mat('casq', spec['casquette'], .85)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.98, location=(0, -.2 - dz, 7.85 + dy))
        o = bpy.context.object; o.scale = (1.05, 1.08, .55); bpy.ops.object.shade_smooth(); o.data.materials.append(mcas)
        bpy.ops.mesh.primitive_cylinder_add(radius=.62, depth=.05, location=(0, -1.05 - dz, 7.72 + dy), rotation=(math.radians(8), 0, 0))
        o = bpy.context.object; o.scale = (1.1, 1, 1); o.data.materials.append(mcas)
    if spec.get('lunettes'):
        mf = mat('monture', (.05, .04, .04), .3)
        for sx in (-.31, .31):
            bpy.ops.mesh.primitive_torus_add(major_radius=.22, minor_radius=.025, location=(sx, -1.55 - dz, 7.27 + dy), rotation=(math.radians(90), 0, 0))
            bpy.context.object.data.materials.append(mf)
        bpy.ops.mesh.primitive_cylinder_add(radius=.02, depth=.2, location=(0, -1.6 - dz, 7.3 + dy), rotation=(0, math.radians(90), 0))
        bpy.context.object.data.materials.append(mf)
    if spec.get('levres'):
        m_ = (np.abs(x) < .28) & (np.abs(y - 6.78) < .08) & (z > 1.38)
        pts, ff = coque(V, N, F, m_, .012)
        maillage('levres', pts, ff, mat('levres', spec['levres'], .35))
    nouveaux = [o for o in bpy.data.objects if o not in avant]
    if echelle != 1.0 or pos != (0, 0, 0) or rot:
        piv = bpy.data.objects.new('perso_' + nom, None)
        bpy.context.collection.objects.link(piv)
        for o in nouveaux:
            o.parent = piv
        piv.scale = (echelle, echelle, echelle)
        piv.location = (pos[0], pos[1], pos[2] - V[:, 1].min() * echelle)
        piv.rotation_euler = (0, 0, rot)
    return dy, dz


def portrait_rendu(nom, spec, dy, dz):
    sc = bpy.context.scene
    # lumière : clé chaude latérale, contre-jour froid, débouchage faible
    def lum(nom, pos, e, c, taille):
        d = bpy.data.lights.new(nom, 'AREA'); d.energy = e; d.color = c; d.size = taille
        ob = bpy.data.objects.new(nom, d); ob.location = pos; bpy.context.collection.objects.link(ob)
        ob.rotation_euler = (mathutils.Vector((0, 0, 7.0 + dy)) - mathutils.Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    lum('cle', (-5, -6, 9.5 + dy), 170, (1, .8, .6), 3)
    lum('contre', (5, 5, 9 + dy), 160, (.45, .75, .9), 2)
    lum('debouche', (4, -7, 6 + dy), 5, (.8, .85, 1), 6)
    w = bpy.data.worlds.new('w'); w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (.2, .2, .22, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = .25
    sc.world = w
    cam = bpy.data.cameras.new('cam'); cam.lens = 85
    co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co)
    co.location = (-3.4, -11.0 - dz, 7.9 + dy)
    co.rotation_euler = (mathutils.Vector((0.05, -dz, 6.95 + dy)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
    sc.render.film_transparent = True
    sc.render.resolution_x = 480; sc.render.resolution_y = 600
    sc.view_settings.view_transform = 'AgX'
    sc.render.filepath = os.path.join(OUT, nom + '.png')
    bpy.ops.render.render(write_still=True)


# figurants (corps entiers dans les décors)
P['habitue'] = dict(cibles={'caucasian-male-young': 1, 'universal-male-young-averagemuscle-maxweight': .6}, peau=(.75, .55, .45),
                    cheveux=('court', (.3, .28, .26)), habit=((.25, .22, .2), (.6, .55, .5)), traits={'affaisse': 1, 'nez': .5})
P['docker1'] = dict(cibles={'african-male-young': 1, 'universal-male-young-maxmuscle-averageweight': .8}, peau=(.38, .25, .18),
                    cheveux=('court', (.05, .04, .04)), habit=((.15, .2, .3), (.5, .45, .4)), traits={'machoire': .5})
P['docker2'] = dict(cibles={'caucasian-male-young': 1, 'universal-male-young-maxmuscle-maxweight': .5}, peau=(.78, .56, .45),
                    cheveux=('ebouriffe', (.4, .25, .12)), habit=((.35, .25, .18), (.6, .25, .2)), traits={'nez': .4})

P['vigile'] = dict(cibles={'caucasian-male-young': 1, 'universal-male-young-maxmuscle-maxweight': .7}, peau=(.72, .55, .45),
                  cheveux=('court', (.08, .07, .06)), habit=((.04, .04, .05), (.06, .06, .07)), traits={'machoire': .6})

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for nom, spec in P.items():
        if QUI and nom not in QUI:
            continue
        if not QUI and nom in ('habitue', 'docker1', 'docker2', 'vigile'):
            continue
        construire(nom, spec)
        print('portrait', nom)
