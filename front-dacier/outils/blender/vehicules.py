"""Front d'Acier — sculpte les unités modernes dans Blender (cloud), cuit l'occlusion, exporte pour Three.js.
  /home/claude/bpyenv/bin/python vehicules.py <sortie_dossier> [noms...]
Écrit <nom>.json (parties : positions int16, normales int8, couleurs uint8 + masque peinture) et <nom>.png (vignette).
Convention : Blender Z en haut, avant du véhicule vers -Y ; export en repère Three.js (x, z, -y) → avant = +Z.
Tout est fait de formes simples : aucune ressource téléchargée (CC0 de fait, œuvre du studio)."""
import bpy, bmesh, math, sys, os, json, base64, struct, time
from mathutils import Vector as V, Matrix as M

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/fda'
NOMS = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
def sortie(d):
    global OUT
    OUT = d; os.makedirs(d, exist_ok=True)

def vider():
    bpy.ops.wm.read_homefile(use_empty=True)

MATS = {}
def mat(nom, rgb, peint=False, metal=0.0, rough=0.7):
    k = nom
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    m['peint'] = 1 if peint else 0; m['rgb'] = list(rgb)
    MATS[k] = m; return m

def P(): return mat('peinture', (0.42, 0.44, 0.33), True)
CHENILLE = lambda: mat('chenille', (0.10, 0.10, 0.09), rough=0.9)
CAOUT = lambda: mat('caoutchouc', (0.06, 0.06, 0.06), rough=0.9)
ACIER = lambda: mat('acier', (0.28, 0.28, 0.27), metal=0.6, rough=0.5)
VITRE = lambda: mat('vitre', (0.08, 0.12, 0.14), rough=0.15)
FONCE = lambda: mat('fonce', (0.16, 0.17, 0.14), rough=0.8)
OPTI = lambda: mat('optique', (0.05, 0.10, 0.12), rough=0.1)
PEAU = lambda: mat('peau', (0.55, 0.40, 0.30))

def obj_from_bm(bm, nom, m, groupe):
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(m); o['groupe'] = groupe
    return o

def boite(sx, sy, sz, loc=(0,0,0), m=None, g='corps', haut=1.0, avant=0.0, rot=None, chanfrein=None):
    if chanfrein is None: chanfrein = min(sx, sy, sz) * 0.08 if min(sx, sy, sz) > 0.09 else 0.0
    """Boîte (taille pleine), haut rétréci (haut<1), face avant inclinée (avant>0 recule le haut avant)."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        x, y, z = v.co
        dy = 0.0
        if z > 0:
            x *= haut
            if y < 0: dy = avant
        v.co = V((x * sx, y * sy + dy, z * sz))
    if chanfrein > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=chanfrein, segments=1, affect='EDGES')
    if rot: bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=M.Rotation(math.radians(rot[1]), 3, rot[0]))
    bmesh.ops.translate(bm, verts=bm.verts, vec=V(loc))
    return obj_from_bm(bm, 'b', m or P(), g)

def cyl(r, h, loc=(0,0,0), axe='Z', m=None, g='corps', n=12, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if axe == 'X': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=M.Rotation(math.pi/2, 3, 'Y'))
    if axe == 'Y': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0,0,0), matrix=M.Rotation(math.pi/2, 3, 'X'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=V(loc))
    return obj_from_bm(bm, 'c', m or P(), g)

def sphere(r, loc, m=None, g='corps', sz=1.0, n=10):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n//2), radius=r)
    for v in bm.verts: v.co.z *= sz
    bmesh.ops.translate(bm, verts=bm.verts, vec=V(loc))
    return obj_from_bm(bm, 's', m or P(), g)

# ---------- chenilles et roues ----------
def train_chenilles(L, ecart, rr=0.36, n=6, z=0.36, larg=0.62, g='corps'):
    for s in (-1, 1):
        x = s * ecart
        boite(larg, L, 0.12, (x, 0, z + rr + 0.02), CHENILLE(), g)            # brin supérieur
        boite(larg, L - 0.6, 0.12, (x, 0, 0.06), CHENILLE(), g)               # brin au sol
        cyl(rr + 0.06, larg, (x, -L/2 + 0.35, z), 'X', CHENILLE(), g, 14)     # barbotin avant (patin)
        cyl(rr + 0.06, larg, (x, L/2 - 0.35, z), 'X', CHENILLE(), g, 14)
        for i in range(n):
            y = -L/2 + 0.9 + i * (L - 1.8) / (n - 1)
            cyl(rr, larg + 0.04, (x, y, rr), 'X', ACIER(), g, 12)
            cyl(rr * 0.45, larg + 0.08, (x, y, rr), 'X', FONCE(), g, 8)

def roues(pos, r=0.55, l=0.42, g='corps'):
    for (x, y) in pos:
        cyl(r, l, (x, y, r), 'X', CAOUT(), g, 14)
        cyl(r * 0.55, l + 0.03, (x, y, r), 'X', FONCE(), g, 10)

# ---------- unités ----------
def char():
    L, W = 7.2, 3.6
    train_chenilles(L, 1.35, n=6)
    boite(2.3, L - 0.2, 0.9, (0, 0, 1.05), haut=0.92, avant=0.9, chanfrein=0.05)       # caisse
    boite(0.25, L - 1.2, 0.55, (-1.62, 0, 0.82), haut=1.0, avant=0.25)                  # jupes
    boite(0.25, L - 1.2, 0.55, (1.62, 0, 0.82), haut=1.0, avant=0.25)
    boite(3.5, 1.3, 0.12, (0, L/2 - 0.75, 1.5))                                          # garde-boue arrière
    for i in range(5): boite(0.55, 0.14, 0.06, (-0.9 + i * 0.45, L/2 - 0.4, 1.55), FONCE())  # grilles moteur
    # tourelle
    T = 'tourelle'
    boite(2.9, 3.4, 0.75, (0, 0.35, 1.88), haut=0.86, avant=0.9, g=T, chanfrein=0.04)
    boite(2.6, 1.0, 0.55, (0, 2.3, 1.84), haut=0.9, g=T)                                 # nuque (rangement)
    for s in (-1, 1):
        boite(0.5, 1.6, 0.45, (s * 1.55, 0.1, 1.86), haut=0.8, avant=0.5, g=T)           # blindage additionnel
    cyl(0.2, 1.4, (0, -1.5, 1.95), 'Y', ACIER(), T, 12)                                   # masque
    cyl(0.085, 5.2, (0, -4.3, 1.95), 'Y', ACIER(), T, 10)                                 # canon
    cyl(0.15, 0.8, (0, -3.8, 1.95), 'Y', P(), T, 12)                                      # manchon thermique
    cyl(0.12, 0.35, (0, -6.7, 1.95), 'Y', ACIER(), T, 10)                                 # bouche
    boite(0.45, 0.45, 0.4, (0.75, -0.4, 2.45), g=T)                                       # viseur chef
    boite(0.35, 0.05, 0.25, (0.75, -0.63, 2.48), OPTI(), T)
    cyl(0.38, 0.12, (-0.55, 0.5, 2.3), 'Z', P(), T, 14)                                   # tourelleau
    cyl(0.03, 1.2, (-0.55, -0.2, 2.5), 'Y', FONCE(), T, 6)                                # mitrailleuse
    for i in range(3):
        cyl(0.07, 0.4, (1.25, -0.8 + i * 0.17, 2.1), 'Y', FONCE(), T, 6)                 # lance-pots
        cyl(0.07, 0.4, (-1.25, -0.8 + i * 0.17, 2.1), 'Y', FONCE(), T, 6)
    cyl(0.015, 2.2, (-1.0, 1.6, 3.3), 'Z', FONCE(), T, 4)                                 # antenne
    for s in (-1, 1):
        boite(0.45, 0.7, 0.4, (s * 1.0, 2.3, 2.3), FONCE(), T)                                 # caisses de rangement
        boite(0.18, 0.4, 0.5, (s * 1.55, 1.1, 1.95), P(), T)                                   # jerricans
        boite(0.9, 0.25, 0.1, (s * 1.2, -3.35, 1.42), P())                                     # garde-boue avant
    boite(1.9, 0.1, 0.35, (0, -3.55, 1.15), P(), rot=('X', 35))                                # glacis bas
    for i in range(4): boite(0.3, 0.08, 0.3, (-0.6 + i * 0.4, -3.5, 1.35), FONCE())              # phares, crochets
    return {'tourelle_pivot': (0, 0.35, 1.9)}

def vbci():
    L = 7.6
    roues([(s * 1.28, -2.7 + i * 1.6) for s in (-1, 1) for i in (0, 1, 2.2, 3.2)], 0.6, 0.45)
    boite(2.9, L, 1.4, (0, 0, 1.55), haut=0.88, avant=1.3, chanfrein=0.05)
    boite(2.9, 1.2, 0.7, (0, -L/2 + 0.55, 0.95), haut=1.0, avant=0.6)                  # nez
    for s in (-1, 1): boite(0.12, L - 0.8, 0.3, (s * 1.46, 0, 1.2), FONCE())            # passages de roue
    boite(0.8, 0.06, 0.35, (0.6, -L/2 + 1.3, 2.05), VITRE())                             # épiscopes pilote
    boite(1.2, 0.08, 1.0, (0, L/2 + 0.01, 1.6), FONCE())                                 # porte arrière
    T = 'tourelle'
    boite(1.6, 1.8, 0.6, (0.2, -0.2, 2.55), haut=0.8, avant=0.5, g=T, chanfrein=0.03)
    cyl(0.06, 2.6, (0.2, -2.3, 2.6), 'Y', ACIER(), T, 8)                                  # canon 25 mm
    cyl(0.1, 0.5, (0.2, -1.2, 2.6), 'Y', ACIER(), T, 8)
    boite(0.35, 0.35, 0.3, (-0.45, -0.6, 3.0), g=T)
    boite(0.28, 0.04, 0.2, (-0.45, -0.78, 3.0), OPTI(), T)
    cyl(0.015, 1.8, (-1.1, 2.6, 3.0), 'Z', FONCE(), 'corps', 4)
    return {'tourelle_pivot': (0.2, -0.2, 2.6)}

def artillerie():
    L = 10.0
    roues([(s * 1.05, y) for s in (-1, 1) for y in (-3.2, 1.6, 3.0)], 0.55, 0.4)
    boite(2.5, 2.4, 1.9, (0, -3.6, 1.95), haut=0.95, avant=0.35, chanfrein=0.06)         # cabine blindée
    boite(2.3, 0.05, 0.7, (0, -4.83, 2.2), VITRE())                                       # pare-brise
    for s in (-1, 1): boite(0.05, 1.0, 0.55, (s * 1.25, -3.8, 2.25), VITRE())
    boite(1.6, 7.0, 0.5, (0, 0.9, 1.15), FONCE())                                         # châssis
    boite(2.4, 4.0, 0.5, (0, 1.6, 1.5))                                                   # plateau
    boite(0.6, 0.8, 0.6, (0, 4.6, 0.7), ACIER())                                          # bêche
    T = 'tourelle'
    boite(1.4, 2.4, 0.8, (0, 1.6, 2.1), g=T)                                              # berceau
    cyl(0.12, 8.0, (0, -2.4, 2.25), 'Y', ACIER(), T, 10)                                  # tube 155
    cyl(0.18, 0.55, (0, -6.3, 2.25), 'Y', ACIER(), T, 10)                                 # frein de bouche
    cyl(0.22, 1.3, (0, 0.5, 2.25), 'Y', ACIER(), T, 10)
    for s in (-1, 1): cyl(0.08, 1.6, (s * 0.35, 0.9, 1.95), 'Y', FONCE(), T, 6)           # vérins
    return {'tourelle_pivot': (0, 1.6, 2.1), 'tourelle_fixe': 1}

def dca():
    L = 6.6
    train_chenilles(L, 1.25, n=5, rr=0.32, z=0.32, larg=0.55)
    boite(2.2, L - 0.2, 0.9, (0, 0, 1.0), haut=0.9, avant=0.8, chanfrein=0.05)
    T = 'tourelle'
    boite(2.0, 2.2, 1.0, (0, 0.6, 1.95), haut=0.85, g=T, chanfrein=0.04)
    for s in (-1, 1):
        for k in range(2):
            cyl(0.16, 1.8, (s * 1.25, 0.2, 2.1 + k * 0.36), 'Y', P(), T, 10)              # tubes missiles
            cyl(0.12, 0.03, (s * 1.25, -0.71, 2.1 + k * 0.36), 'Y', FONCE(), T, 10)
    cyl(0.06, 0.9, (0, 1.2, 2.9), 'Z', ACIER(), T, 6)                                     # mât
    boite(1.6, 0.12, 0.7, (0, 1.2, 3.45), FONCE(), T, rot=('X', 15))                       # radar
    return {'tourelle_pivot': (0, 0.6, 2.0)}

def reco():
    roues([(s * 0.9, y) for s in (-1, 1) for y in (-1.25, 1.25)], 0.45, 0.34)
    boite(2.0, 3.9, 1.0, (0, 0, 1.05), haut=0.92, avant=0.5, chanfrein=0.05)
    boite(1.8, 2.0, 0.6, (0, 0.2, 1.85), haut=0.85, avant=0.35, chanfrein=0.03)
    boite(1.5, 0.05, 0.38, (0, -0.83, 1.88), VITRE(), rot=('X', -20))
    for s in (-1, 1): boite(0.05, 1.2, 0.3, (s * 0.88, 0.2, 1.9), VITRE())
    T = 'tourelle'
    cyl(0.3, 0.25, (0, 0.5, 2.3), 'Z', P(), T, 12)
    cyl(0.035, 1.3, (0, -0.2, 2.45), 'Y', FONCE(), T, 6)
    cyl(0.012, 1.6, (-0.8, 1.6, 2.6), 'Z', FONCE(), 'corps', 4)
    return {'tourelle_pivot': (0, 0.5, 2.3)}

def helico():
    # fuselage étroit biplace en tandem
    boite(1.1, 5.2, 1.3, (0, -0.6, 1.6), haut=0.75, avant=1.2, chanfrein=0.12)
    boite(0.9, 1.6, 0.6, (0, -2.0, 2.45), VITRE(), haut=0.7, avant=0.5, chanfrein=0.1)   # verrière
    boite(0.8, 1.4, 0.55, (0, -0.4, 2.5), VITRE(), haut=0.7, chanfrein=0.1)
    boite(1.3, 2.4, 0.9, (0, 0.5, 2.55), haut=0.75, chanfrein=0.1)                        # moteurs
    boite(0.5, 6.5, 0.5, (0, 4.4, 2.05), haut=0.7)                                        # poutre de queue
    boite(0.12, 1.2, 1.7, (0, 7.4, 2.7), avant=0.6)                                       # dérive
    boite(2.2, 0.6, 0.08, (0, 6.6, 2.1))                                                  # empennage
    boite(3.6, 0.9, 0.12, (0, 0.0, 1.7), haut=0.9)                                        # ailerons
    for s in (-1, 1):
        cyl(0.22, 1.5, (s * 1.5, -0.2, 1.4), 'Y', FONCE(), 'corps', 10, 0.18)              # paniers roquettes
        cyl(0.09, 1.8, (s * 1.05, -0.1, 1.45), 'Y', P(), 'corps', 8)                       # missiles
        boite(0.06, 0.3, 0.6, (s * 0.5, -0.8, 0.75), FONCE())                              # train
        boite(0.1, 1.8, 0.08, (s * 0.55, -0.8, 0.45), FONCE())
    cyl(0.25, 0.4, (0, -3.0, 1.1), 'Z', OPTI(), 'corps', 10)                              # boule optronique
    cyl(0.12, 0.5, (0, 0.6, 3.1), 'Z', ACIER(), 'corps', 8)                               # mât rotor
    R = 'rotor'
    for k in range(4):
        a = k * math.pi / 2
        boite(0.32, 6.5, 0.05, (math.sin(a) * 3.25, 0.6 + math.cos(a) * 3.25, 3.35), FONCE(), R, rot=('Z', -math.degrees(a)))
    cyl(0.3, 0.2, (0, 0.6, 3.35), 'Z', ACIER(), R, 10)
    A = 'anticouple'
    for k in range(2):
        boite(0.04, 0.18, 1.3, (0.12, 7.6, 2.7), FONCE(), A, rot=('X', k * 90))
    return {'rotor_pivot': (0, 0.6, 3.35), 'anticouple_pivot': (0.12, 7.6, 2.7), 'vol': 1}

def soldat():
    # silhouette en position de marche, fusil tenu
    boite(0.36, 0.22, 0.62, (0, 0, 1.15), haut=1.1, chanfrein=0.03)                       # torse (gilet)
    boite(0.38, 0.26, 0.22, (0, 0, 0.8), FONCE())                                          # ceinture
    for s in (-1, 1):
        boite(0.15, 0.16, 0.8, (s * 0.1, 0, 0.42), FONCE(), haut=0.8)                      # jambes
        boite(0.15, 0.26, 0.1, (s * 0.1, -0.04, 0.05), CAOUT())                            # rangers
        boite(0.1, 0.11, 0.3, (s * 0.21, -0.03, 1.25), rot=('X', -20))                       # bras
        boite(0.09, 0.28, 0.09, (s * 0.15, -0.22, 1.08), rot=('Z', s * 25))                   # avant-bras
    sphere(0.12, (0, -0.01, 1.58), PEAU(), n=8)
    sphere(0.15, (0, 0.01, 1.66), P(), sz=0.65, n=10)                                       # casque
    boite(0.05, 0.85, 0.07, (0.05, -0.35, 1.12), FONCE(), rot=('X', -6))                     # fusil
    boite(0.04, 0.1, 0.16, (0.05, -0.3, 1.03), FONCE())                                    # chargeur
    boite(0.3, 0.16, 0.36, (0, 0.18, 1.2))                                                 # sac
    return {}

UNITES = {'char': char, 'vbci': vbci, 'artillerie': artillerie, 'dca': dca, 'reco': reco, 'helico': helico, 'soldat': soldat}

# ---------- cuisson et export ----------
def cuire(objs, dist, ech=24):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ech
    sc.world = sc.world or bpy.data.worlds.new('monde'); sc.world.light_settings.distance = dist
    sc.render.bake.target = 'VERTEX_COLORS'
    for o in objs:
        ca = o.data.color_attributes; ao = ca.new('AO', 'FLOAT_COLOR', 'CORNER'); ca.active_color = ao
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

def b64(b): return base64.b64encode(b).decode()

def exporter(nom, objs, meta):
    groupes = {}
    for o in objs: groupes.setdefault(o['groupe'], []).append(o)
    mn = V((1e9,) * 3); mx = V((-1e9,) * 3)
    for o in objs:
        for v in o.data.vertices:
            p = o.matrix_world @ v.co
            for i in range(3): mn[i] = min(mn[i], p[i]); mx[i] = max(mx[i], p[i])
    parties = []; tri = 0
    for g, lst in groupes.items():
        piv = V(meta.get(g + '_pivot', (0, 0, 0)))
        pos = []; nor = []; col = []
        for o in lst:
            me = o.data; me.calc_loop_triangles()
            ao = me.color_attributes['AO'].data
            m = me.materials[0]; rgb = m['rgb']; pe = m['peint']
            for t in me.loop_triangles:
                fn = t.normal
                for li in t.loops:
                    lo = me.loops[li]; p = o.matrix_world @ me.vertices[lo.vertex_index].co - piv
                    a = ao[li].color[0]; a = 0.25 + 0.75 * max(0.0, min(1.0, a))
                    pos += [p.x, p.z, -p.y]; nor += [fn.x, fn.z, -fn.y]
                    c = (a, a, a) if pe else (rgb[0] * a, rgb[1] * a, rgb[2] * a)
                    col += [int(min(255, c[0] ** (1/2.2) * 255)), int(min(255, c[1] ** (1/2.2) * 255)), int(min(255, c[2] ** (1/2.2) * 255)), 255 if pe else 0]
                tri += 1
        ech = max(max(abs(x) for x in pos), 0.01)
        q = struct.pack(f'<{len(pos)}h', *[int(round(x / ech * 32767)) for x in pos])
        n = struct.pack(f'<{len(nor)}b', *[int(round(x * 127)) for x in nor])
        parties.append({'nom': g, 'ech': ech, 'pivot': [piv.x, piv.z, -piv.y], 'pos': b64(q), 'nor': b64(n), 'col': b64(bytes(col))})
    info = {'nom': nom, 'triangles': tri, 'boite': [[mn.x, mn.z, -mx.y], [mx.x, mx.z, -mn.y]], 'parties': parties,
            'meta': {k: v for k, v in meta.items() if not k.endswith('_pivot')}}
    with open(os.path.join(OUT, nom + '.json'), 'w') as f: json.dump(info, f, separators=(',', ':'))
    return tri

def camo(m, base):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.55; nz.inputs['Detail'].default_value = 3
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'
    e = cr.color_ramp.elements; e[0].position = 0.0; e[0].color = (base[0] * 0.55, base[1] * 0.55, base[2] * 0.5, 1)
    e[1].position = 0.45; e[1].color = (*base, 1)
    e2 = e.new(0.62); e2.color = (base[0] * 0.75 + 0.04, base[1] * 0.7 + 0.03, base[2] * 0.55, 1)
    nt.links.new(nz.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.8

def vignette(nom, objs, peinture=(0.30, 0.33, 0.22)):
    sc = bpy.context.scene
    mn = V((1e9,) * 3); mx = V((-1e9,) * 3)
    for o in objs:
        for v in o.data.vertices:
            p = o.matrix_world @ v.co
            for i in range(3): mn[i] = min(mn[i], p[i]); mx[i] = max(mx[i], p[i])
    c = (mn + mx) / 2; r = (mx - mn).length / 2
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 70
    d = V((-0.75, -1.0, 0.55)).normalized() * r * 4.9
    cam.location = c + d
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    for (rot, en, cl) in [((50, 0, -30), 4.0, (1, .93, .82)), ((60, 0, 150), 1.2, (.7, .8, 1))]:
        l = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); sc.collection.objects.link(l)
        l.data.energy = en; l.data.color = cl; l.rotation_euler = [math.radians(x) for x in rot]; l.data.angle = 0.1
    sc.world.use_nodes = True
    nt = sc.world.node_tree; bg = nt.nodes['Background']; bg.inputs[1].default_value = 0.45
    hdr = '/home/claude/peint/ciel.hdr'
    if os.path.exists(hdr):
        env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(hdr); nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    else: bg.inputs[0].default_value = (0.5, 0.55, 0.6, 1)
    camo(MATS['peinture'], peinture)
    sc.render.film_transparent = True; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    sc.render.resolution_x = 320; sc.render.resolution_y = 200
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    sc.view_settings.exposure = -0.7
    sc.render.filepath = os.path.join(OUT, nom + '.png')
    bpy.ops.render.render(write_still=True)

def fabriquer(table, noms, ao_dist=None):
  for nom in noms:
    t = time.time(); vider(); MATS.clear()
    meta = table[nom]() or {}
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    cuire(objs, ao_dist or (1.2 if nom != 'soldat' else 0.3))
    tri = exporter(nom, objs, meta)
    vignette(nom, objs)
    print(f'✓ {nom} : {tri} triangles, {time.time() - t:.1f} s', flush=True)

if __name__ == '__main__':
    fabriquer(UNITES, NOMS or list(UNITES))
