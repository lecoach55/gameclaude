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
    'heros': dict(manteau=((.36, .31, .23), 'long'), chapeau=None, cibles={'caucasian-male-young': 1, 'universal-male-young-averagemuscle-maxweight': .8},
                  peau=(.78, .52, .42), cheveux=('ebouriffe', (.22, .17, .13)), barbe=('courte', (.25, .2, .17)),
                  habit=((.35, .27, .2), (.75, .72, .65)), cravate=(.5, .1, .3), rouge=.5, yeux=(.25, .35, .4),
                  traits={'nez': .6, 'nez_l': .4, 'machoire': .5, 'affaisse': 1, 'joues': .5, 'arcade': .8, 'long': .3}),
    'iris': dict(lacet=2.6, cote=-1, manteau=((.1, .13, .2), 'court'), cibles={'asian-male-young': .0, 'caucasian-female-young': .4, 'universal-female-young-averagemuscle-minweight': .6},
                 asiat=.9, peau=(.82, .64, .5), cheveux=('carre', (.05, .04, .04)), habit=((.12, .17, .26), (.85, .85, .82)),
                 lunettes=True, yeux=(.12, .08, .05), traits={'machoire': -.6, 'menton': -.3, 'nez': -.3, 'joues': -.2, 'yeux_ecart': .4, 'long': -.2}),
    'odile': dict(lacet=-1.5, hauteur_cam=-.6, cibles={'caucasian-female-young': 1, 'universal-female-young-averagemuscle-maxweight': 1},
                  peau=(.85, .62, .52), cheveux=('chignon', (.55, .28, .16)), habit=((.42, .12, .14), (.78, .74, .64)),
                  rouge=.35, yeux=(.3, .25, .15), age=.7, traits={'joues': 1.2, 'machoire': .6, 'affaisse': .8, 'nez': .2, 'long': -.4}),
    'lulu': dict(lacet=1.8, hauteur_cam=.8, cote=-1, cibles={'caucasian-male-young': .6, 'universal-male-young-averagemuscle-minweight': 1},
                 peau=(.84, .6, .48), cheveux=('ebouriffe', (.5, .32, .16)), habit=((.25, .3, .22), (.55, .2, .15)),
                 jeune=True, yeux=(.3, .3, .2), traits={'machoire': -.5, 'nez': -.4, 'menton': -.4, 'long': -.5, 'joues': .3}),
    'morel': dict(lacet=-4.5, hauteur_cam=-1.2, manteau=((.1, .11, .14), 'court'), cibles={'caucasian-male-young': .7, 'universal-male-young-maxmuscle-maxweight': 1},
                  peau=(.72, .48, .38), cheveux=None, chapeau='fishermans_hat', barbe=('courte', (.05, .035, .03)), barbe_force=.7, habit=((.16, .17, .2), (.4, .35, .3)),
                  yeux=(.2, .15, .1), rouge=.3, traits={'machoire': 1.2, 'menton': .5, 'nez_l': .8, 'nez': .3, 'arcade': 1.2, 'joues': .3}),
    'castagne': dict(lacet=3.5, hauteur_cam=-.5, cote=-1, manteau=((.38, .37, .38), 'long'), cibles={'caucasian-female-young': 1, 'universal-female-young-averagemuscle-minweight': .7},
                     peau=(.88, .7, .6), cheveux=('tire', (.42, .32, .2)), habit=((.45, .45, .47), (.92, .9, .86)),
                     yeux=(.25, .4, .45), levres=(.5, .25, .25), traits={'nez': .5, 'nez_l': -.5, 'machoire': -.3, 'joues': -.8, 'menton': .3, 'long': .5, 'arcade': .3}),
    'marthe': dict(cibles={'caucasian-female-young': .8, 'universal-female-young-averagemuscle-maxweight': .7},
                   peau=(.8, .6, .5), cheveux=('foulard', (.3, .13, .1)), habit=((.2, .22, .2), (.5, .45, .4)),
                   yeux=(.35, .45, .5), age=1.0, traits={'joues': -1.2, 'affaisse': 1.5, 'nez': .7, 'machoire': -.2, 'long': .4, 'arcade': .6}),
    'simone': dict(lacet=1.0, cibles={'caucasian-female-young': 1, 'universal-female-young-averagemuscle-minweight': .9},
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


def meches(nom, V, N, F, masque, coul, style, dy, dz, graine=1, densite=26000):
    """Vrais cheveux : des milliers de mèches (courbes de cheveux Blender) plantées sur le cuir chevelu, peignées selon le style,
    tombant avec la gravité et repoussées hors du crâne. Rendu Principled Hair BSDF (Cycles)."""
    rng = np.random.default_rng(graine)
    faces = np.array([f[:3] for f in F if all(masque[i] for i in f)])
    if not len(faces):
        return None
    A, B, C = V[faces[:, 0]], V[faces[:, 1]], V[faces[:, 2]]
    aire = np.linalg.norm(np.cross(B - A, C - A), axis=1); aire /= aire.sum()
    k = rng.choice(len(faces), densite, p=aire)
    u, v = rng.random(densite), rng.random(densite)
    m = u + v > 1; u[m], v[m] = 1 - u[m], 1 - v[m]
    P0 = A[k] + (B[k] - A[k]) * u[:, None] + (C[k] - A[k]) * v[:, None]
    Nn = N[faces[k, 0]] + N[faces[k, 1]] + N[faces[k, 2]]; Nn /= np.linalg.norm(Nn, axis=1)[:, None] + 1e-9
    centre = np.array([0, 7.25 + dy, .2 + dz]); rayon = np.array([.86, 1.12, 1.08])
    # direction de peigne : vers l'arrière et le bas, projetée sur la surface
    vers = {'barbe': (0, -1, .2), 'court': (0, -.4, -1), 'ebouriffe': (0, -.2, -.6), 'carre': (0, -1, -.25), 'chignon': (0, .15, -1), 'tire': (0, .1, -1)}.get(style, (0, -1, -.4))
    L = {'court': .26, 'ebouriffe': .36, 'carre': 1.05, 'chignon': .34, 'tire': .32, 'barbe': .07}.get(style, .4)
    grav = {'court': .12, 'ebouriffe': .14, 'carre': .45, 'chignon': .02, 'tire': .06, 'barbe': .3}.get(style, .15)
    hasard = {'court': .18, 'ebouriffe': .42, 'carre': .08, 'chignon': .02, 'tire': .02, 'barbe': .3}.get(style, .2)
    v_ = np.array(vers, float) + np.array([0, 0, -.35])
    d = v_[None, :] - Nn * (Nn @ v_)[:, None]
    # raie / frange : sur le devant du crâne, les mèches partent vers l'avant-bas (frange) pour le carré et l'ébouriffé
    devant = (P0[:, 2] - dz) > .55
    if style in ('carre', 'ebouriffe'):
        d[devant] = np.array([0, -1, .6])
    d = d / (np.linalg.norm(d, axis=1)[:, None] + 1e-9)
    # mèches groupées : chaque cheveu suit le bruit de sa mèche (quelques centaines), plus un léger bruit propre
    K = 260
    ck = rng.choice(densite, K, replace=False)
    dist = ((P0[:, None, :] - P0[None, ck, :]) ** 2).sum(-1)
    grp = dist.argmin(1)
    bruit_m = rng.normal(0, .5, (K, 3))
    kn = .02 if style in ('tire', 'chignon') else .12
    d = kn * Nn + (1 - kn) * d + hasard * bruit_m[grp] + .06 * rng.normal(0, .5, d.shape)
    d /= np.linalg.norm(d, axis=1)[:, None]
    npts = 6
    Ls = L * rng.uniform(.7, 1.15, densite)
    if style == 'carre':
        Ls[devant] *= rng.uniform(.14, .28, devant.sum())
    if style == 'ebouriffe':
        Ls[devant] *= rng.uniform(.45, .9, devant.sum())
    pts = np.zeros((densite, npts, 3)); pts[:, 0] = P0 + Nn * .015
    dd = d.copy()
    for j in range(1, npts):
        dd = dd + np.array([0, -grav, 0]) * j / npts
        dd /= np.linalg.norm(dd, axis=1)[:, None]
        q = pts[:, j - 1] + dd * (Ls / (npts - 1))[:, None]
        r = (q - centre) / rayon; nr = np.linalg.norm(r, axis=1)
        dedans = (nr < 1.04) & (style != 'barbe')
        q[dedans] = centre + (r[dedans] / nr[dedans][:, None] * 1.04) * rayon
        pts[:, j] = q
    cu = bpy.data.hair_curves.new(nom)
    cu.add_curves([npts] * densite)
    bl = np.stack([pts[..., 0], -pts[..., 2], pts[..., 1]], -1).reshape(-1)
    cu.position_data.foreach_set('vector', bl)
    rad = cu.attributes.new('radius', 'FLOAT', 'POINT')
    rr = np.tile(np.linspace(.0045, .0012, npts), densite)
    rad.data.foreach_set('value', rr)
    o = bpy.data.objects.new(nom, cu)
    bpy.context.collection.objects.link(o)
    mh = bpy.data.materials.new(nom + '_mat'); mh.use_nodes = True
    nt = mh.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); hb = nt.nodes.new('ShaderNodeBsdfHairPrincipled')
    hb.parametrization = 'COLOR'
    hb.inputs['Color'].default_value = (*coul, 1)
    hb.inputs['Roughness'].default_value = .6
    if 'Radial Roughness' in hb.inputs: hb.inputs['Radial Roughness'].default_value = .9
    if 'Coat' in hb.inputs: hb.inputs['Coat'].default_value = 0.0
    nt.links.new(hb.outputs[0], out.inputs[0])
    o.data.materials.append(mh)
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
            a = math.radians(-30 if corps_entier else -26) * sx   # dans les décors : bras plus près du corps
            w = np.clip((sx * V[:, 0] - 1.25) / .35, 0, 1) * (V[:, 1] > -1.5)
            dx, dyy = V[:, 0] - piv[0], V[:, 1] - piv[1]
            ang = a * w
            V[:, 0] = piv[0] + dx * np.cos(ang) - dyy * np.sin(ang)
            V[:, 1] = piv[1] + dx * np.sin(ang) + dyy * np.cos(ang)
    if corps_entier:   # jambes un peu resserrées (la pose de base est écartée en A)
        for sx in (-1, 1):
            piv = np.array([sx * .75, -.3, 0])
            w = np.clip((-.3 - V[:, 1]) / 1.2, 0, 1) * (sx * V[:, 0] > .05)
            ang = -math.radians(6) * sx * w
            dx, dyy = V[:, 0] - piv[0], V[:, 1] - piv[1]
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
    if corps_entier and spec.get('manteau'):
        # manteau : coque épaisse sur le buste et les bras, puis une jupe de manteau (surface tournée) de la taille aux genoux
        coul_m, longueur = spec['manteau']
        buste = (y < 6.05) & (y > 1.0 - dy)
        pts, ff = coque(V, N, F, buste, .26, .0)
        maillage('manteau', pts, ff, mat('manteau', coul_m, .8))
        hanche = (np.abs(V[:, 1] - 0.0) < .15) & (np.abs(V[:, 0]) < 1.45)   # sans les mains (bras rapprochés)
        hx = np.abs(V[hanche, 0]).max() + .2; zc = (V[hanche, 2].max() + V[hanche, 2].min()) / 2; hz = (V[hanche, 2].max() - V[hanche, 2].min()) / 2 + .25
        bas = -4.4 if longueur == 'long' else -1.6
        seg, ptc, fac = 36, [], []
        etages = [(1.3, .95), (0.0, 1.08), (-2.0, 1.18), (bas, 1.27)]
        etages = [e for e in etages if e[0] >= bas - 1e-6]
        for (hy, k) in etages:
            for i in range(seg):
                a_ = 2 * math.pi * i / seg
                fente = .9 if (abs(a_ - math.pi / 2) < .25 and hy < 0) else 1.0   # légère ouverture devant
                ptc.append((math.cos(a_) * hx * k, hy, zc + math.sin(a_) * hz * k * fente))
        for j in range(len(etages) - 1):
            for i in range(seg):
                fac.append([j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i])
        om = maillage('manteau_jupe', ptc, fac, mat('manteau_j', coul_m, .8))
        md = om.modifiers.new('sub', 'SUBSURF'); md.levels = 1; md.render_levels = 2
    if corps_entier:
        jambes = y < 3.6 - dy
        pts, ff = coque(V, N, F, jambes, .2)
        maillage('pantalon', pts, ff, mat('pantalon', spec.get('pantalon', tuple(np.array(habit) * .6)), .85))
        pieds = y < .55 - dy
        pts, ff = coque(V, N, F, pieds, .23)   # juste au-dessus du pantalon (.2) : des souliers, pas des sabots
        maillage('chaussures', pts, ff, mat('chaussures', (.04, .03, .03), .4))
    # col roulé lisse (remplace les cols en coque, aux bords en escalier) : surface tournée autour du cou
    anneau = np.abs(y - 6.15) < .06
    cx, cz = V[anneau, 0].mean(), V[anneau, 2].mean()
    rcou = np.sqrt((V[anneau, 0] - cx) ** 2 + (V[anneau, 2] - cz) ** 2).mean()
    seg, prof = 40, [(5.72, 1.5), (5.88, 1.38), (6.02, 1.3), (6.13, 1.32), (6.19, 1.27)]
    ptc, fac = [], []
    for j, (hy, k) in enumerate(prof):
        for i in range(seg):
            a_ = 2 * math.pi * i / seg
            devant_c = max(0.0, math.cos(a_ - math.pi / 2))   # devant (z+) : le col descend un peu
            ptc.append((cx + math.cos(a_) * rcou * k * 1.02, hy + dy - devant_c * .12 * (j / len(prof)), cz + math.sin(a_) * rcou * k))
    for j in range(len(prof) - 1):
        for i in range(seg):
            fac.append([j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i])
    oc = maillage('col', ptc, fac, mat('col', tuple(np.array(chemise if spec.get('col_chemise') else habit) * .8), .9))
    md = oc.modifiers.new('sub', 'SUBSURF'); md.levels = 2; md.render_levels = 2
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
        mc = mat('cheveux', coul, .55 if style != 'foulard' else .9)
        if style != 'foulard' and os.environ.get('MECHES', '1') == '1' and not corps_entier:   # mèches : portraits seulement (trop fines à l'échelle du décor)
            pts, ff = coque(V, N, F, (m_ & (z < .6)) if style in ('chignon', 'tire') else m_, .012, 0)   # cuir chevelu teinté sous les mèches (pas au bord du front)
            maillage('cheveux', pts, ff, mat('cuir_chevelu', tuple(c * .55 for c in coul), .8))
            meches('meches', V, N, F, m_, coul, style, dy, dz, graine=len(nom))
        elif style == 'foulard' and os.environ.get('MECHES', '1') == '1' and not corps_entier:
            # cheveux gris qui dépassent du foulard, puis le foulard plissé, noué derrière (plus de « casque »)
            meches('meches', V, N, F, m_ & (z > .35), (.52, .5, .47), 'court', dy, dz, graine=7, densite=14000)
            m2 = m_ & (z < .95)
            pts, ff = coque(V, N, F, m2, .15, .1, graine=4)   # plis plus marqués : le foulard faisait casque
            o_ = maillage('cheveux', pts, ff, mc)
            md = o_.modifiers.new('sub', 'SUBSURF'); md.levels = 1; md.render_levels = 2
        elif corps_entier:   # à l'échelle du décor : une vraie masse de cheveux, plus épaisse, mate et plus sombre (sinon la lampe du haut la blanchit : crâne chauve)
            mc = mat('cheveux', tuple(c * .7 for c in coul), .8)
            pts, ff = coque(V, N, F, m_ | ((y > 7.4) & (z < 1.25)), ep * 2.2, br * 2.5, graine=len(nom))
            maillage('cheveux', pts, ff, mc)
        else:
            pts, ff = coque(V, N, F, m_, ep, br)
            maillage('cheveux', pts, ff, mc)
        if style == 'chignon':
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.46, location=(0, -(-.75 + dz), 7.95 + dy))   # chignon derrière la tête (au sommet, il faisait boule de bonbon)
            bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mc)
        if style == 'tire':
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.3, location=(0, -(-.75 + dz), 7.55 + dy))
            bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mc)
        if style == 'foulard':
            bpy.ops.mesh.primitive_cone_add(radius1=.5, depth=.9, location=(0, -(-.9 + dz), 6.6 + dy), rotation=(math.radians(-30), 0, 0))
            bpy.context.object.data.materials.append(mc)
    # barbe de trois jours en vrais poils courts (en plus de la teinte de peau)
    if spec.get('barbe') and spec['barbe'][0] == 'courte' and os.environ.get('MECHES', '1') == '1' and not corps_entier:
        bouche = (np.abs(x) < .3) & (np.abs(y - 6.76) < .09) & (z > 1.2)
        m_ = (y < 6.95) & (y > 6.2) & (z > .5) & ~bouche
        meches('barbe_poils', V, N, F, m_, tuple(spec['barbe'][1]), 'barbe', dy, dz, graine=3, densite=int(5000 * spec.get('barbe_force', .5) / .5))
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
    if False and spec.get('levres'):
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
    # éclairage de tableau : clé chaude rasante sur le côté, contre-jour froid net, presque pas de débouchage (clair-obscur)
    cote = spec.get('cote', 1)
    lum('cle', (-6 * cote, -4.5, 9.0 + dy), 240, (1, .78, .55), 2.2)
    lum('contre', (5 * cote, 6, 9.5 + dy), 260, (.45, .7, .95), 1.5)
    lum('debouche', (4 * cote, -7, 6 + dy), 3, (.8, .85, 1), 6)
    w = bpy.data.worlds.new('w'); w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (.2, .2, .22, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = .07
    sc.world = w
    cam = bpy.data.cameras.new('cam'); cam.lens = 85
    co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co)
    lacet = spec.get('lacet', -3.4)   # chaque personnage vu sous un angle un peu différent
    co.location = (lacet, -11.0 - dz, 7.9 + dy + spec.get('hauteur_cam', 0))
    co.rotation_euler = (mathutils.Vector((0.05, -dz, 6.95 + dy)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
    sc.render.film_transparent = True
    hd = int(os.environ.get('PORTRAIT_HD', '0'))   # 1 : 960×1200 pour l'app Mac
    sc.render.resolution_x = 960 if hd else 480; sc.render.resolution_y = 1200 if hd else 600
    sc.view_settings.view_transform = 'AgX'
    sc.render.filepath = os.path.join(OUT, nom + '.png')
    bpy.ops.render.render(write_still=True)


# figurants (corps entiers dans les décors)
P['habitue'] = dict(manteau=((.28, .26, .24), 'long'), chapeau='fishermans_hat', cibles={'caucasian-male-young': 1, 'universal-male-young-averagemuscle-maxweight': .6}, peau=(.75, .55, .45),
                    cheveux=('court', (.3, .28, .26)), habit=((.25, .22, .2), (.6, .55, .5)), traits={'affaisse': 1, 'nez': .5})
P['docker1'] = dict(manteau=((.12, .16, .24), 'court'), chapeau='fishermans_hat', cibles={'african-male-young': 1, 'universal-male-young-maxmuscle-averageweight': .8}, peau=(.38, .25, .18),
                    cheveux=('court', (.05, .04, .04)), habit=((.15, .2, .3), (.5, .45, .4)), traits={'machoire': .5})
P['docker2'] = dict(manteau=((.3, .2, .14), 'court'), cibles={'caucasian-male-young': 1, 'universal-male-young-maxmuscle-maxweight': .5}, peau=(.78, .56, .45),
                    cheveux=('ebouriffe', (.4, .25, .12)), habit=((.35, .25, .18), (.6, .25, .2)), traits={'nez': .4})

P['vigile'] = dict(manteau=((.03, .03, .035), 'long'), cibles={'caucasian-male-young': 1, 'universal-male-young-maxmuscle-maxweight': .7}, peau=(.72, .55, .45),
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
