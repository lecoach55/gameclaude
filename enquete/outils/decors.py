"""Décors d'« Écluse n°3 » : scènes construites en 3D dans Blender (bpy, cloud), rendues depuis une caméra
isométrique fixe, puis repeintes par peinture.py (filtre « huile »). Recette de Disco Elysium : 3D → rendu → repeint.

Usage : /home/claude/bpyenv/bin/python outils/decors.py <scene> <sortie_dossier> [largeur] [echantillons]
Scènes : quai, chambre, bar, syndicat. Sorties : <scene>.png (couleur) et <scene>_z.png (profondeur 0-1 pour la brume).
Textures Poly Haven (CC0) attendues dans $TEX (défaut /home/claude/art/tex, voir README).
"""
import math, os, sys, random
import bpy, mathutils

V = mathutils.Vector
TEX = os.environ.get('TEX', '/home/claude/art/tex')
random.seed(7)


def vider():
    bpy.ops.wm.read_homefile(use_empty=True)
    return bpy.context.scene


_mats = {}


def mat(nom, couleur=(.5, .5, .5), tex=None, echelle=1.0, rugo=.8, emission=0, teinte=1.0, metal=0.0):
    """Matériau principe : couleur unie ou texture en projection « boîte » (pas d'UV), multipliée par la couleur."""
    cle = (nom, tex)
    if cle in _mats:
        return _mats[cle]
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rugo
    b.inputs['Metallic'].default_value = metal
    if tex:
        im = nt.nodes.new('ShaderNodeTexImage')
        im.image = bpy.data.images.load(os.path.join(TEX, tex + '_Diffuse.jpg'))
        im.projection = 'BOX'
        im.projection_blend = .25
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (echelle, echelle, echelle)
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        nt.links.new(mp.outputs['Vector'], im.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        mx.blend_type = 'MULTIPLY'
        mx.inputs['Factor'].default_value = teinte
        nt.links.new(im.outputs['Color'], mx.inputs[6])
        mx.inputs[7].default_value = (*couleur, 1)
        nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = (*couleur, 1)
    if emission:
        b.inputs['Emission Color'].default_value = (*couleur, 1)
        b.inputs['Emission Strength'].default_value = emission
    _mats[cle] = m
    return m


def _fin(o, m, nom):
    o.name = nom
    if m:
        o.data.materials.append(m)
    return o


def boite(nom, taille, pos, m=None, rot=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=(0, 0, rot))
    o = bpy.context.object
    o.scale = taille
    bpy.ops.object.transform_apply(scale=True)
    return _fin(o, m, nom)


def cyl(nom, r, h, pos, m=None, rot=(0, 0, 0), n=24):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=pos, rotation=rot, vertices=n)
    return _fin(bpy.context.object, m, nom)


def sphere(nom, r, pos, m=None, sx=1, sy=1, sz=1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=pos, segments=24, ring_count=12)
    o = bpy.context.object
    o.scale = (sx, sy, sz)
    bpy.ops.object.shade_smooth()
    return _fin(o, m, nom)


def plan(nom, taille, pos, m=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=pos, rotation=rot)
    o = bpy.context.object
    o.scale = (taille[0], taille[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    return _fin(o, m, nom)


def lampe(nom, pos, energie, couleur=(1, .75, .45), r=.15, typ='POINT'):
    d = bpy.data.lights.new(nom, typ)
    d.energy = energie
    d.color = couleur
    if typ == 'POINT':
        d.shadow_soft_size = r
    o = bpy.data.objects.new(nom, d)
    o.location = pos
    bpy.context.collection.objects.link(o)
    return o


def soleil(rot, energie, couleur):
    d = bpy.data.lights.new('soleil', 'SUN')
    d.energy = energie
    d.color = couleur
    d.angle = math.radians(8)
    o = bpy.data.objects.new('soleil', d)
    o.rotation_euler = [math.radians(a) for a in rot]
    bpy.context.collection.objects.link(o)


def ciel(couleur, force, fond=None):
    """Lumière du ciel ; « fond » = couleur vue directement par la caméra (le vide autour des pièces)."""
    w = bpy.data.worlds.new('ciel')
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes['Background']
    bg.inputs['Color'].default_value = (*couleur, 1)
    bg.inputs['Strength'].default_value = force
    if fond is not None:
        lp = nt.nodes.new('ShaderNodeLightPath')
        bg2 = nt.nodes.new('ShaderNodeBackground')
        bg2.inputs['Color'].default_value = (*fond, 1)
        mx = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs['Fac'])
        nt.links.new(bg.outputs['Background'], mx.inputs[1])
        nt.links.new(bg2.outputs['Background'], mx.inputs[2])
        nt.links.new(mx.outputs['Shader'], nt.nodes['World Output'].inputs['Surface'])
    bpy.context.scene.world = w


def camera(cible, distance, echelle_ortho, angle_z=45, angle_x=58):
    """Caméra orthographique isométrique qui regarde « cible »."""
    c = bpy.data.cameras.new('cam')
    c.type = 'ORTHO'
    c.ortho_scale = echelle_ortho
    c.clip_end = 400
    o = bpy.data.objects.new('cam', c)
    bpy.context.collection.objects.link(o)
    az, ax = math.radians(angle_z), math.radians(angle_x)
    d = V((math.sin(az) * math.sin(ax), -math.cos(az) * math.sin(ax), math.cos(ax)))
    o.location = V(cible) + d * distance
    o.rotation_euler = (ax, 0, az)
    bpy.context.scene.camera = o
    return o


def fenetre_lumineuse(nom, pos, taille, rot=0.0, couleur=(1, .7, .4), force=6):
    """Vitre éclairée de l'intérieur (émissive) + lumière d'appoint devant."""
    boite(nom, (taille[0], .04, taille[1]), pos, mat('vitre_' + nom, couleur, emission=force), rot)


# ---------------------------------------------------------------- objets récurrents
def caisse(pos, s=1.0, rot=0.0):
    boite('caisse', (s, s, s), (pos[0], pos[1], pos[2] + s / 2), mat('caisse', (.75, .62, .45), 'brown_planks_05', 1.2), rot)


def tonneau(pos, couleur=(.35, .3, .25)):
    cyl('tonneau', .32, .9, (pos[0], pos[1], .45), mat('tonneau%.2f' % couleur[0], couleur, 'rusty_metal_02', 2, metal=.3))


def lampadaire(pos, allume=True, h=4.2):
    noir = mat('fonte', (.05, .05, .055), rugo=.5, metal=.6)
    cyl('fut', .07, h, (pos[0], pos[1], h / 2), noir)
    boite('bras', (.7, .06, .06), (pos[0] + .3, pos[1], h), noir)
    sphere('globe', .2, (pos[0] + .62, pos[1], h - .2), mat('globe', (1, .78, .5), emission=25 if allume else 0))
    if allume:
        lampe('lamp', (pos[0] + .62, pos[1], h - .5), 650, (1, .72, .42), .3)


def bollard(pos):
    m = mat('bollard', (.08, .08, .09), 'rusty_metal_02', 3, metal=.4)
    cyl('bollard', .18, .6, (pos[0], pos[1], .3), m)
    cyl('bollard_t', .26, .1, (pos[0], pos[1], .62), m)


sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_P = None


def figure(qui, pos, rot=0.0, taille=1.0):
    """Personnage MakeHuman habillé, debout, bras le long du corps (portraits.py), à l'échelle du décor (mètres)."""
    global _P
    if _P is None:
        import portraits as _P
    _P.fabrique(qui, _P.P[qui], echelle=.1 * taille, pos=(pos[0], pos[1], 0), rot=rot, bras=True, corps_entier=True)


def silhouette(nom, pos, couleur_manteau=(.2, .2, .22), h=1.75, chapeau=False, rot=0.0):
    """Silhouette peinte de loin (manteau, tête) — pour les figurants du décor."""
    m = mat('manteau_' + nom, couleur_manteau, 'fabric_pattern_05' if False else None, rugo=.9)
    bpy.ops.mesh.primitive_cone_add(radius1=.32, radius2=.2, depth=h * .72, location=(pos[0], pos[1], h * .36), vertices=16)
    o = bpy.context.object
    o.scale = (1, .75, 1)
    _fin(o, m, nom)
    sphere(nom + '_tete', .12, (pos[0], pos[1], h * .8), mat('peau', (.75, .55, .45), rugo=.6), sz=1.15)
    if chapeau:
        cyl(nom + '_ch', .2, .03, (pos[0], pos[1], h * .88), mat('feutre', (.08, .07, .07)))
        cyl(nom + '_ch2', .12, .14, (pos[0], pos[1], h * .94), mat('feutre', (.08, .07, .07)))


# ---------------------------------------------------------------- scènes
def scene_quai(vue='ecluse'):
    pave = mat('pave', (.62, .6, .58), 'cobblestone_floor_04', .45, rugo=.45)
    pierre = mat('pierre', (.55, .55, .52), 'concrete_block_wall', .5)
    brique = mat('brique', (.7, .55, .48), 'brick_4', .45)
    brique_peinte = mat('brique_p', (.72, .78, .8), 'painted_worn_brick', .5)
    bois_sombre = mat('bois_s', (.5, .42, .35), 'dark_wooden_planks', .8)
    tole = mat('tole', (.6, .45, .35), 'rusty_corrugated_iron', .6, metal=.2)
    eau = mat('eau', (.1, .2, .19), rugo=.18)
    # péniche « La Constance » amarrée dans le sas (coque, rouf, bâche de cale)
    coque = mat('coque', (.12, .16, .2), 'rusty_metal_02', 1.2, metal=.3)
    boite('coque', (13, 4.2, 1.4), (-6.5, -1.5, -1.7), coque)
    boite('pont', (12.6, 3.9, .1), (-6.5, -1.5, -.95), mat('pont', (.5, .4, .3), 'brown_planks_05', 1.2))
    boite('cale', (8, 3.2, .7), (-8, -1.5, -.6), mat('bache_cale', (.25, .3, .22), rugo=.8))
    boite('rouf', (2.6, 3, 1.8), (-1.6, -1.5, -.1), mat('rouf', (.65, .62, .55), 'peeling_painted_wall', .8))
    fenetre_lumineuse('hublot', (-1.6, -3.02, .2), (.8, .5), force=5)
    cyl('mat_p', .06, 4, (-11, -1.5, 1), mat('fonte', (.05, .05, .055)))
    # quai : deux plateformes de part et d'autre du sas (sas orienté selon X)
    boite('quai_nord', (40, 14, 1), (0, 9.5, -.5), pave)
    boite('quai_sud', (40, 10, 1), (0, -10.5, -.5), pave)
    # murs du sas
    boite('mur_n', (40, .6, 4), (0, 2.3, -2.5), pierre)
    boite('mur_s', (40, .6, 4), (0, -5.3, -2.5), pierre)
    boite('fond_sas', (40, 8, .4), (0, -1.5, -4.4), pierre)
    plan('eau_sas', (40, 7.6), (0, -1.5, -2.1), eau)
    # bordures de quai en pierre de taille
    boite('bord_n', (40, .5, .18), (0, 2.75, .09), mat('margelle', (.7, .68, .64), 'concrete_block_wall', 1.2))
    boite('bord_s', (40, .5, .18), (0, -5.75, .09), mat('margelle', (.7, .68, .64), 'concrete_block_wall', 1.2))
    # portes d'écluse (bois sombre) en V, de part et d'autre
    for x in (-7.5, 7.5):
        boite('porte_a', (.35, 4.3, 3.6), (x, -.15, -1.8), bois_sombre, math.radians(12 if x < 0 else -12))
        boite('porte_b', (.35, 4.3, 3.6), (x, -2.85, -1.8), bois_sombre, math.radians(-12 if x < 0 else 12))
    # passerelle sur la porte aval (x = 7.5) : planches + garde-corps, chaîne décrochée
    boite('passerelle', (1.1, 8.6, .12), (7.5, -1.5, .05), mat('planches', (.7, .6, .5), 'brown_planks_05', 1.5))
    fer = mat('fer', (.06, .06, .06), rugo=.5, metal=.7)
    for y in (-5.6, -3.5, -1.5, .5, 2.6):
        cyl('poteau', .04, 1.0, (7.0, y, .55), fer)
    cyl('rampe', .03, 8.4, (7.0, -1.5, 1.05), fer, rot=(math.radians(90), 0, 0))
    # côté libre : chaîne décrochée qui pend
    cyl('chaine', .025, 1.1, (8.0, 2.6, .35), mat('chaine', (.25, .2, .15), metal=.8, rugo=.4), rot=(0, math.radians(25), 0))
    # mécanisme : cabestans à manivelle sur les deux rives
    for k, (x, y) in enumerate(((9.2, 3.8), (5.8, -7.2), (-9.2, 3.8))):
        cyl('cabestan_aval' if k == 0 else 'cabestan', .35, .9, (x, y, .45), mat('cab', (.12, .2, .16), 'rusty_metal_02', 2, metal=.4))
        cyl('roue', .5, .08, (x, y, 1.0), fer)
        boite('manivelle', (.9, .07, .07), (x + .4, y, 1.08), fer)
    # maison de l'éclusière (rive nord, à droite)
    boite('maison', (5, 4, 3.2), (12.5, 8.5, 1.6), brique_peinte)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=3.9, depth=1.6, location=(12.5, 8.5, 4.0), rotation=(0, 0, math.radians(45)))
    o = bpy.context.object
    o.scale = (1.0, .82, 1)
    _fin(o, tole, 'toit')
    boite('porte_maison', (1.0, .08, 2.0), (11.2, 6.47, 1.0), mat('porte_verte', (.15, .3, .25), 'peeling_painted_wall', 1.0))
    fenetre_lumineuse('fen_maison', (13.6, 6.47, 1.7), (1.1, .9), force=9)
    lampe('lum_maison', (13.6, 5.6, 1.7), 60, (1, .65, .35), .5)
    cyl('cheminee', .3, 1.6, (13.8, 9.5, 4.4), brique)
    # entrepôt de la Compagnie (fond gauche) avec banderole de grève
    boite('entrepot', (16, 9, 8), (-9, 13, 4), brique)
    boite('porte_entrepot', (4.5, .1, 4.5), (-9, 8.45, 2.25), mat('porte_ent', (.35, .3, .25), 'rusted_shutter' if os.path.exists(os.path.join(TEX, 'rusted_shutter_Diffuse.jpg')) else 'rusty_corrugated_iron', .5))
    boite('banderole', (6.5, .05, 1.1), (-9, 8.38, 5.4), mat('banderole', (.6, .08, .06), rugo=.95))
    for x in (-15, -12.5, -5.5, -3):
        fenetre_lumineuse('fen_ent%d' % x, (x, 8.45, 6.2), (1.2, 1.4), couleur=(.5, .55, .6), force=.6)
    # grue de quai (fond droit, au-delà de la maison)
    jaune = mat('grue', (.55, .35, .12), 'rusty_metal_02', 1.5, metal=.3)
    for dx in (0, 2.4):
        for dy in (0, 2.4):
            boite('pied_grue', (.25, .25, 9), (18 + dx, 14 + dy, 4.5), jaune)
    boite('cabine_grue', (3, 3, 2), (19.2, 15.2, 10), jaune)
    boite('fleche', (14, .4, .5), (13, 15.2, 11.5), jaune, rot=math.radians(-25))
    # lampadaires, caisses, tonneaux, bittes d'amarrage
    lampadaire((3, 4.2))
    lampadaire((-6, -7.4))
    lampadaire((14.5, -7.0), allume=False)
    for p, s, r in (((-2, 6.5, 0), 1.1, .2), ((-0.8, 6.9, 0), .9, -.3), ((-1.6, 6.6, 1.1), .8, .5), ((16, 4.5, 0), 1.0, .1),
                    ((-14, -9, 0), 1.2, .3), ((-12.7, -8.6, 0), .9, 0)):
        caisse(p, s, r)
    for p in ((2.5, 7.6), (3.2, 8.2), (-15.5, 5), (17, 6)):
        tonneau(p, (.15, .25, .3) if p[0] > 0 else (.4, .2, .12))
    for x in (-13, -4, 1, 12):
        bollard((x, 3.4))
    # la bâche sur le corps (forme bosselée) au bord du sas, côté nord, près de la passerelle
    bpy.ops.mesh.primitive_plane_add(size=1, location=(4.6, 3.9, .02))
    o = bpy.context.object
    o.scale = (2.2, 1.1, 1)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.subdivide(number_cuts=24)
    bpy.ops.object.mode_set(mode='OBJECT')
    for v in o.data.vertices:
        x, y = v.co.x - 4.6, v.co.y - 3.9
        h = .32 * math.exp(-((x / .95) ** 2 + (y / .38) ** 2)) + .22 * math.exp(-(((x + .75) / .28) ** 2 + (y / .3) ** 2))
        v.co.z = h + random.uniform(-.015, .015)
    bpy.ops.object.shade_smooth()
    _fin(o, mat('bache', (.32, .4, .22), rugo=.6), 'bache')
    sphere('chaussure', .12, (5.65, 3.75, .08), mat('cuir', (.08, .05, .04), rugo=.4), sx=1.6, sz=.7)
    # flaques (miroirs sombres)
    for (x, y, sx, sy) in ((1.2, 5.4, 1.3, .6), (-3, -8, 1.8, .7), (10, -8.5, 1.1, .5), (-11, 4.6, 1.2, .5)):
        bpy.ops.mesh.primitive_circle_add(vertices=24, radius=1, fill_type='NGON', location=(x, y, .012))
        o = bpy.context.object
        o.scale = (sx, sy, 1)
        _fin(o, mat('flaque', (.04, .05, .06), rugo=.03), 'flaque')
    # figurants : deux grévistes sous la banderole
    figure('docker1', (-3.6, 6.6), rot=math.radians(200))
    figure('docker2', (-5.2, 7.2), rot=math.radians(160))
    figure('habitue', (-4.4, 5.6), rot=math.radians(150), taille=.97)
    cyl('brasero', .3, .7, (-4.3, 6.8, .35), mat('brasero', (.1, .08, .07), 'rusty_metal_02', 2, metal=.5))
    sphere('braises', .25, (-4.3, 6.8, .72), mat('braises', (1, .35, .08), emission=12), sz=.4)
    lampe('feu', (-4.3, 6.8, 1.2), 140, (1, .45, .15), .4)
    # mer et digue au fond (droite)
    plan('mer', (120, 60), (40, -20, -2.0), eau)
    ciel((.16, .2, .28), .4)
    soleil((60, 0, 200), .55, (.6, .7, .95))
    lampe('appoint', (-4, -2, 12), 500, (.5, .6, .85), 6)
    if vue == 'piquet':   # l'entrepôt, le piquet de grève et la péniche
        return camera((-7.2, 4.0, 0), 60, 15, angle_z=38, angle_x=55)
    return camera((10.2, 5.6, 0), 60, 13.5, angle_z=38, angle_x=55)   # l'écluse : passerelle, bâche, cabestan, maison


def piece(largeur, profondeur, hauteur, sol, mur, plinthe=(.12, .09, .07)):
    """Pièce ouverte vers la caméra : sol + deux murs (fond et gauche)."""
    boite('sol', (largeur, profondeur, .2), (0, 0, -.1), sol)
    boite('mur_fond', (largeur, .25, hauteur), (0, profondeur / 2, hauteur / 2), mur)
    boite('mur_gauche', (.25, profondeur, hauteur), (-largeur / 2, 0, hauteur / 2), mur)
    pm = mat('plinthe', plinthe, rugo=.6)
    boite('plinthe_f', (largeur, .3, .15), (0, profondeur / 2 - .05, .075), pm)
    boite('plinthe_g', (.3, profondeur, .15), (-largeur / 2 + .05, 0, .075), pm)


def scene_chambre():
    sol = mat('parquet', (.75, .62, .5), 'old_wood_floor', .55, rugo=.5)
    mur = mat('papier', (.75, .72, .6), 'decrepit_wallpaper', .5)
    piece(7, 6, 3.2, sol, mur)
    bois = mat('meuble', (.55, .38, .26), 'dark_wooden_planks', 1.0, rugo=.5)
    drap = mat('drap', (.75, .72, .65), rugo=.95)
    # lit défait
    boite('lit', (2.0, 3.0, .45), (1.5, 1.2, .25), bois)
    boite('matelas', (1.9, 2.9, .25), (1.5, 1.2, .6), drap)
    boite('tete_lit', (2.1, .12, 1.2), (1.5, 2.75, .6), bois)
    sphere('oreiller', .45, (1.4, 2.25, .8), drap, sx=1.4, sy=.8, sz=.35)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(1.6, .5, .76))
    o = bpy.context.object
    o.scale = (2.3, 2.0, 1)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=20); bpy.ops.object.mode_set(mode='OBJECT')
    for v in o.data.vertices:
        dx, dy = v.co.x - 1.6, v.co.y - .5
        bord = max(0, abs(dx) - .95) * 1.6
        v.co.z = .86 + .05 * math.sin(dx * 5 + dy * 3) + .04 * math.sin(dy * 7) - bord * .9 + random.uniform(-.01, .01)
    bpy.ops.object.shade_smooth()
    _fin(o, mat('couverture', (.42, .16, .13), rugo=.95), 'couverture')
    # table de nuit, bouteilles vides
    boite('table_nuit', (.6, .6, .7), (3.0, 2.3, .35), bois)
    verre = mat('verre', (.15, .3, .15), rugo=.1)
    for i, (x, y) in enumerate(((2.9, 2.2), (3.1, 2.4), (-1.0, -1.2), (-.5, -1.9))):
        if i < 2:
            cyl('bouteille', .05, .32, (x, y, .86), verre)
        else:
            cyl('bouteille_sol', .05, .32, (x, y, .05), verre, rot=(math.radians(90), 0, i))
    # armoire, chaise renversée, cravate, miroir
    boite('armoire', (1.4, .7, 2.4), (-2.3, 2.5, 1.2), bois)
    boite('miroir', (.75, .04, 1.1), (-.6, 2.86, 1.6), mat('miroir', (.75, .8, .85), rugo=.05, metal=1))
    boite('cadre_miroir', (.9, .03, 1.25), (-.6, 2.88, 1.6), mat('cadre', (.4, .3, .1), metal=.5, rugo=.4))
    boite('chaise_assise', (.5, .5, .06), (-1.0, -.3, .25), bois, rot=.6)
    boite('chaise_dos', (.5, .06, .7), (-1.25, -.55, .2), bois, rot=.6)
    boite('cravate', (.1, 1.0, .02), (.4, -.8, .01), mat('cravate', (.32, .1, .28), rugo=.6), rot=.9)
    # fenêtre sur mur gauche avec lumière grise du matin
    boite('fenetre', (.05, 1.4, 1.6), (-3.36, -.6, 1.7), mat('jour', (.75, .82, .9), emission=4))
    lampe('jour_entrant', (-2.6, -.6, 1.8), 220, (.7, .8, 1.0), 1.0)
    boite('porte', (.06, 1.0, 2.1), (-3.38, 1.75, 1.05), mat('porte_ch', (.4, .28, .2), 'dark_wooden_planks', 1.0))
    sphere('poignee', .04, (-3.32, 2.1, 1.0), mat('laiton', (.7, .5, .2), metal=1, rugo=.3))
    lampe('ampoule', (.5, .5, 2.9), 90, (1, .75, .5), .1)
    cyl('fil', .01, .3, (.5, .5, 3.05), mat('fonte', (.05, .05, .055)))
    sphere('ampoule_v', .07, (.5, .5, 2.85), mat('ampoule', (1, .85, .6), emission=12))
    ciel((.3, .32, .36), .3, (.02, .018, .016))
    return camera((.2, .4, .9), 30, 8.2, angle_z=35, angle_x=58)


def scene_bar():
    sol = mat('carrelage', (.65, .6, .55), 'dirty_tiles' if os.path.exists(os.path.join(TEX, 'dirty_tiles_Diffuse.jpg')) else 'old_wood_floor', .6, rugo=.4)
    mur = mat('mur_bar', (.55, .6, .5), 'peeling_painted_wall', .45)
    piece(12, 9, 3.6, sol, mur)
    bois = mat('comptoir', (.45, .28, .18), 'dark_wooden_planks', 1.0, rugo=.35)
    # comptoir en L contre le fond
    boite('comptoir', (6, 1.0, 1.1), (1.5, 2.8, .55), bois)
    boite('dessus', (6.2, 1.2, .08), (1.5, 2.8, 1.12), mat('zinc', (.6, .6, .62), metal=.8, rugo=.3))
    boite('etagere', (6, .35, .06), (1.5, 4.25, 1.9), bois)
    boite('etagere2', (6, .35, .06), (1.5, 4.25, 2.5), bois)
    for i in range(22):
        c = random.choice([(.2, .35, .15), (.45, .25, .08), (.6, .55, .35), (.15, .15, .3)])
        cyl('bout', .06, random.uniform(.28, .4), (-1.3 + i * .27, 4.25, 2.1 if i % 2 else 2.7), mat('b%d' % (i % 4), c, rugo=.1))
    # tables rondes et chaises
    for (x, y) in ((-3.5, -1.5), (-.5, -2.5), (3, -1), (-3.8, 1.8)):
        cyl('pied', .06, .75, (x, y, .375), mat('fonte', (.05, .05, .055)))
        cyl('table', .6, .05, (x, y, .77), mat('marbre', (.52, .5, .46), rugo=.35))
        for a in (0, 2.2, 4.2):
            boite('tabouret', (.38, .38, .06), (x + math.cos(a) * .9, y + math.sin(a) * .9, .45), bois)
            cyl('pied_t', .03, .45, (x + math.cos(a) * .9, y + math.sin(a) * .9, .22), bois)
    # verres sur une table
    for (x, y) in ((3.1, -.9), (2.8, -1.2)):
        cyl('verre', .05, .14, (x, y, .87), mat('verre_b', (.6, .5, .2), rugo=.05))
    # suspension de lampes
    for x in (-2.5, 1.5, 4.5):
        sphere('abat', .25, (x, 0, 3.0), mat('abat', (.6, .38, .18), emission=.7), sz=.6)
        lampe('l', (x, 0, 2.8), 120, (1, .7, .4), .3)
    # grande vitrine sur le mur gauche (soir bleu)
    boite('vitrine', (.05, 4, 2), (-5.86, -1, 1.6), mat('soir', (.25, .35, .55), emission=2.2))
    lampe('soir_l', (-5, -1, 2), 200, (.45, .55, .9), 1.5)
    boite('porte_rue', (.06, 1.2, 2.3), (-5.86, 2.0, 1.15), mat('porte_bar', (.25, .3, .28), 'peeling_painted_wall', 1.0))
    for k in range(6):
        boite('escalier', (1.1, .4, .22 * (k + 1)), (5.3, 3.9 - k * .4, .11 * (k + 1)), bois)
    # juke-box, horloge, affiche
    boite('jukebox', (.9, .6, 1.5), (-4.6, 3.9, .75), mat('juke', (.5, .15, .1), rugo=.3))
    sphere('juke_lum', .35, (-4.6, 3.6, 1.35), mat('juke_l', (1, .5, .2), emission=4), sy=.3)
    cyl('horloge', .35, .05, (-1.5, 4.36, 2.9), mat('cadran', (.85, .8, .7)), rot=(math.radians(90), 0, 0))
    boite('affiche', (1.2, .03, 1.6), (5.2, 4.36, 2.2), mat('affiche', (.75, .55, .3), 'decrepit_wallpaper', 2))
    # Odile derrière le comptoir, deux habitués, un portemanteau, des affiches
    figure('odile', (1.6, 3.6), rot=math.radians(190), taille=.95)
    figure('habitue', (-3.0, -2.5), rot=math.radians(120))
    figure('docker2', (3.8, -1.7), rot=math.radians(230))
    cyl('portemanteau', .03, 1.8, (5.4, 2.0, .9), bois)
    sphere('manteau_pm', .25, (5.4, 2.0, 1.5), mat('manteau_pm', (.3, .25, .2), rugo=.9), sx=.8, sz=1.8)
    boite('affiche2', (.03, 1.0, 1.3), (-5.86, -3.4, 2.0), mat('affiche2', (.6, .3, .2), 'decrepit_wallpaper', 2))
    boite('tapis', (3, 2, .01), (-1.5, -1.8, .005), mat('tapis', (.35, .12, .1), 'fabric_pattern_05' if os.path.exists(os.path.join(TEX, 'fabric_pattern_05_Diffuse.jpg')) else None, 1, rugo=.95))
    lampe('comptoir_l', (1.5, 2.2, 2.4), 160, (1, .72, .42), .4)
    ciel((.25, .28, .35), .25, (.02, .018, .016))
    return camera((.3, .9, 1), 36, 12.2, angle_z=33, angle_x=56)


def scene_syndicat():
    sol = mat('plancher', (.6, .5, .4), 'brown_planks_05', .5)
    mur = mat('chaux', (.75, .73, .66), 'peeling_painted_wall', .4)
    piece(13, 10, 4, sol, mur)
    bois = mat('bois_t', (.5, .35, .25), 'dark_wooden_planks', 1.0)
    # grande table de réunion + chaises
    boite('table', (5, 1.8, .08), (0, .5, .8), bois)
    for x in (-2.2, 2.2):
        for y in (-.2, 1.2):
            boite('pied', (.1, .1, .8), (x, y, .4), bois)
    for i in range(6):
        x = -2 + i * .8
        for y in (-.6, 1.6):
            boite('chaise', (.45, .45, .06), (x, y, .45), bois)
            boite('dossier', (.45, .06, .55), (x, y + (.22 if y > 1 else -.22), .75), bois)
    # papiers, tasses, cendrier, lampe de bureau
    for i in range(9):
        boite('papier', (.3, .42, .005), (random.uniform(-2, 2), random.uniform(0, 1), .845), mat('papier', (.9, .88, .8)), rot=random.uniform(0, 3))
    cyl('cendrier', .12, .04, (.6, .4, .86), mat('verre_c', (.3, .35, .3), rugo=.1))
    lampe('lampe_bureau', (-1.5, .5, 1.6), 110, (1, .78, .5), .2)
    sphere('lampe_b', .18, (-1.5, .5, 1.25), mat('vert_l', (.15, .4, .2), emission=1), sz=.6)
    # banderoles et drapeaux rouges, tableau noir, poêle
    boite('banderole', (6, .04, 1.0), (0, 4.86, 2.9), mat('rouge', (.62, .07, .06), rugo=.95))
    boite('tableau', (3, .05, 1.7), (-6.36, 0, 1.9), mat('ardoise', (.08, .1, .09), rugo=.7), rot=math.radians(90))
    cyl('poele', .45, 1.0, (4.8, 3.5, .5), mat('fonte_p', (.08, .07, .07), metal=.5))
    cyl('tuyau', .1, 3, (4.8, 3.5, 2.5), mat('fonte_p', (.08, .07, .07), metal=.5))
    lampe('braise', (4.8, 3.0, .5), 60, (1, .4, .15), .3)
    for i in range(5):
        caisse((-5 + i * .2, 3.8 - (i % 2) * .9, (i // 2) * .7), .7, i * .3)
    # fenêtre haute (lumière froide de fin d'après-midi)
    boite('fenetre', (2.4, .05, 1.4), (3, 4.86, 2.6), mat('jour_s', (.7, .78, .9), emission=3.5))
    lampe('jour', (3, 4, 2.6), 300, (.65, .75, 1), 1.2)
    lampe('plafonnier', (0, .5, 3.6), 220, (1, .8, .55), .5)
    figure('morel', (0, 2.05), rot=math.radians(180), taille=1.08)
    figure('docker1', (3.5, -2.6), rot=math.radians(40))
    figure('docker2', (5.0, -1.5), rot=math.radians(250))
    boite('table_cartes', (1.0, 1.0, .06), (4.2, -2.0, .75), bois)
    boite('carte_port', (.04, 2.6, 1.6), (-6.36, 3.0, 2.2), mat('carte_port', (.75, .68, .5), 'decrepit_wallpaper', 1.5))
    boite('panneau', (2.2, .04, 1.4), (-3.2, 4.86, 2.0), mat('liege', (.55, .4, .25), rugo=.9))
    for k in range(7):
        boite('tract', (.3, .02, .4), (-4 + k * .3, 4.83, 2.0 + (k % 2) * .3), mat('tract', (.9, .88, .8)), rot=0)
    for k in range(4):
        boite('chaise_pile', (.45, .45, .06), (-5.2, -3.6, .45 + k * .12), bois)
    ciel((.3, .32, .36), .3, (.02, .018, .016))
    return camera((0, .6, 1), 40, 12.5, angle_z=40, angle_x=56)


def scene_maison():
    """Chez Marthe : une pièce unique, lit, table, poêle, la photo de Loïc, les gants qui sèchent, la fenêtre sur le cabestan."""
    sol = mat('tomettes', (.55, .32, .24), 'old_wood_floor', .6, rugo=.6)
    mur = mat('chaux_m', (.78, .74, .64), 'peeling_painted_wall', .45)
    piece(7, 6, 3.0, sol, mur)
    bois = mat('meuble_m', (.5, .36, .25), 'dark_wooden_planks', 1.0, rugo=.5)
    # lit étroit, couverture bleue, crucifix
    boite('lit_m', (1.2, 2.2, .45), (-2.6, 1.6, .25), bois)
    boite('matelas_m', (1.1, 2.1, .2), (-2.6, 1.6, .55), mat('drap_m', (.8, .78, .7), rugo=.95))
    boite('couverture_m', (1.15, 1.4, .06), (-2.6, 1.1, .68), mat('laine_bleue', (.16, .22, .38), rugo=.95))
    # table, deux chaises, toile cirée, soupière, assiette
    boite('table_m', (1.4, .9, .06), (.2, .9, .78), mat('toile_ciree', (.55, .2, .16), rugo=.35))
    for x, y in ((-.4, .55), (.8, .55), (-.4, 1.25), (.8, 1.25)):
        boite('pied_m', (.06, .06, .76), (x, y, .38), bois)
    for x, y, r in ((-.75, .4, .3), (.95, .05, -.4)):
        boite('chaise_m', (.45, .45, .05), (x, y, .45), bois, rot=r)
        for dx, dy in ((-.18, -.18), (.18, -.18), (-.18, .18), (.18, .18)):
            c, s_ = math.cos(r), math.sin(r)
            boite('chaise_pied', (.04, .04, .45), (x + dx * c - dy * s_, y + dx * s_ + dy * c, .22), bois)
        boite('chaise_dos_m', (.45, .04, .5), (x + .2 * s_, y - .2 * c, .72), bois, rot=r)
    cyl('soupiere', .2, .2, (.1, 1.0, .91), mat('faience', (.85, .85, .8), rugo=.25))
    cyl('assiette', .14, .02, (.55, .7, .82), mat('faience', (.85, .85, .8), rugo=.25))
    # poêle en fonte, tuyau, braises, gants qui sèchent, seau de charbon
    cyl('poele_m', .38, .8, (2.4, 2.3, .4), mat('fonte_m', (.07, .065, .06), metal=.5, rugo=.5))
    cyl('tuyau_m', .08, 2.2, (2.4, 2.3, 1.9), mat('fonte_m', (.07, .065, .06), metal=.5, rugo=.5))
    lampe('braises_m', (2.4, 1.85, .45), 70, (1, .42, .15), .25)
    boite('porte_poele', (.3, .03, .22), (2.4, 1.92, .45), mat('braise_v', (1, .35, .08), emission=6))
    boite('gants_1', (.18, .26, .04), (1.75, 2.5, .62), mat('gants_noirs', (.04, .035, .03), rugo=.9), rot=.4)
    boite('gants_2', (.18, .26, .04), (1.6, 2.35, .62), mat('gants_noirs', (.04, .035, .03), rugo=.9), rot=-.3)
    boite('tabouret_g', (.45, .45, .58), (1.68, 2.42, .29), bois)
    cyl('seau', .2, .35, (3.0, 1.6, .18), mat('zinc', (.35, .36, .36), metal=.8, rugo=.4))
    # photo de Loïc au mur du fond, encadrée, bougie dessous
    boite('cadre_photo', (.55, .03, .7), (.2, 2.86, 1.75), mat('cadre_n', (.12, .08, .05), rugo=.4))
    boite('photo', (.42, .02, .56), (.2, 2.84, 1.75), mat('photo_s', (.28, .22, .16), 'decrepit_wallpaper', 2.0, rugo=.6))
    boite('etagere', (1.0, .25, .04), (.2, 2.8, 1.25), bois)
    cyl('bougie', .03, .14, (.2, 2.78, 1.34), mat('cire', (.9, .86, .75), rugo=.5))
    lampe('flamme', (.2, 2.6, 1.45), 4, (1, .7, .35), .03)
    # fenêtre sur le mur gauche (le cabestan dehors), rideau
    boite('fenetre_m', (.05, 1.1, 1.1), (-3.36, -1.0, 1.6), mat('nuit_m', (.45, .55, .7), emission=1.6))
    boite('rideau', (.04, .5, 1.4), (-3.3, -.35, 1.55), mat('rideau_m', (.55, .5, .35), rugo=.95))
    for z in (1.6,):
        boite('croisillon', (.07, 1.1, .05), (-3.33, -1.0, z), bois)
    boite('croisillon_v', (.07, .05, 1.1), (-3.33, -1.0, 1.6), bois)
    lampe('lune_m', (-2.8, -1.0, 1.6), 60, (.55, .65, 1.0), .8)
    # lampe à pétrole sur la table, châle sur le dossier, ciré au portemanteau
    cyl('lampe_petrole', .06, .3, (-.2, 1.2, .96), mat('verre_l', (1, .8, .5), emission=3))
    lampe('lampe_m', (-.2, 1.2, 1.3), 120, (1, .72, .42), .1)
    boite('chale', (.5, .07, .4), (-.69, .21, .78), mat('laine_chale', (.35, .3, .22), rugo=.95), rot=.3)
    boite('cire_porte', (.4, .12, 1.0), (-3.25, 1.9, 1.4), mat('cire_j', (.75, .6, .15), rugo=.4))
    ciel((.25, .28, .34), .25, (.015, .014, .013))
    return camera((0, .6, .9), 30, 8.0, angle_z=35, angle_x=58)


def scene_gazette():
    """La Gazette du Port : salle de rédaction et rotative au fond, papier partout, lampes vertes."""
    sol = mat('beton_g', (.5, .48, .45), 'concrete_block_wall', .35, rugo=.7)
    mur = mat('brique_g', (.6, .42, .34), 'painted_worn_brick', .5)
    piece(11, 8, 3.6, sol, mur)
    bois = mat('bureau_g', (.45, .32, .22), 'dark_wooden_planks', 1.0, rugo=.5)
    fonte = mat('fonte_g', (.08, .08, .085), metal=.7, rugo=.45)
    # rotative : bâti, rouleaux, bobine de papier
    for x in (-3.8, -1.2):
        boite('rotative_bati', (.25, 2.2, 1.9), (x, 2.4, .95), fonte)
    for k, (z, y) in enumerate(((.7, 2.4), (1.25, 2.0), (1.25, 2.8), (1.75, 2.4))):
        cyl('rotative_rouleau', .22, 2.6, (-2.5, y, z), mat('acier_g', (.45, .45, .47), metal=.9, rugo=.25), rot=(0, math.radians(90), 0))
    cyl('rotative_bobine', .55, 1.8, (-2.5, 3.5, .6), mat('papier_bobine', (.9, .88, .82), rugo=.8), rot=(0, math.radians(90), 0))
    boite('rotative_feuille', (1.6, .9, .01), (-2.5, 1.0, .82), mat('papier_g', (.92, .9, .84)), rot=0)
    boite('rotative_table', (1.9, 1.1, .8), (-2.5, 1.0, .4), fonte)
    for x in (-3.98, -1.02):
        cyl('rotative_roue', .75, .08, (x, 2.4, 1.3), mat('fonte_r', (.18, .05, .04), metal=.6, rugo=.4), rot=(0, math.radians(90), 0))
    # bureaux, machines à écrire, lampes vertes, chaise
    for (x, y) in ((1.6, .3), (3.8, 1.6)):
        boite('bureau', (1.5, .8, .06), (x, y, .76), bois)
        for dx in (-.65, .65):
            for dy in (-.32, .32):
                boite('pied_g', (.05, .05, .74), (x + dx, y + dy, .37), bois)
        boite('machine', (.42, .32, .14), (x - .2, y - .05, .86), mat('machine_n', (.06, .06, .07), metal=.4, rugo=.4))
        boite('machine_feuille', (.3, .02, .25), (x - .2, y + .1, 1.02), mat('papier_g', (.92, .9, .84)))
        cyl('lampe_verte', .14, .1, (x + .45, y + .15, 1.18), mat('verre_vert', (.1, .45, .25), emission=1.5))
        cyl('lampe_pied', .02, .35, (x + .45, y + .15, .97), fonte)
        lampe('lampe_g', (x + .45, y + .1, 1.05), 45, (1, .82, .55), .08)
        for k in range(5):
            boite('papier_b', (.22, .3, .004), (x + random.uniform(-.6, .5), y + random.uniform(-.3, .3), .8 + k * .003), mat('papier_g', (.92, .9, .84)), rot=random.uniform(-.5, .5))
    boite('chaise_g', (.45, .45, .05), (1.5, -.35, .46), bois)
    boite('chaise_g_dos', (.45, .04, .5), (1.5, -.56, .72), bois)
    # paquets de journaux ficelés, épreuves suspendues à un fil, tableau des tirages
    for i in range(7):
        boite('paquet', (.6, .42, .28), (4.3 + (i % 2) * .65, 3.4 - (i // 2) * .5 + random.uniform(-.05, .05), .14 + (i % 3 == 0) * .28), mat('papier_paq', (.82, .78, .68), rugo=.9), rot=random.uniform(-.2, .2))
    for k in range(6):
        boite('epreuve', (.36, .01, .5), (.4 + k * .55, 3.85, 2.45), mat('epreuve_p', (.9, .88, .8), 'decrepit_wallpaper', 3.0), rot=random.uniform(-.06, .06))
    cyl('fil_epreuve', .005, 3.6, (2.0, 3.86, 2.72), fonte, rot=(0, math.radians(90), 0))
    boite('archives', (.5, 2.6, 2.4), (-5.2, -1.2, 1.2), bois)
    for k in range(5):
        for j in range(4):
            boite('archives_boite', (.42, .5, .35), (-5.05, -2.2 + k * .5, .3 + j * .55), mat('carton_a', (.55, .45, .3), rugo=.9))
    # fenêtre haute sur le port, enseigne peinte
    boite('fenetre_g', (2.2, .05, 1.2), (2.8, 3.97, 2.6), mat('nuit_g', (.35, .45, .6), emission=1.2))
    lampe('jour_g', (2.8, 3.4, 2.6), 120, (.6, .7, 1), 1.0)
    boite('enseigne', (3.0, .04, .5), (-2.5, 3.97, 3.15), mat('enseigne_g', (.55, .1, .08), rugo=.6))
    lampe('plafond_g', (-1.0, 1.0, 3.4), 260, (1, .78, .5), .3)
    lampe('plafond_g2', (2.5, -1.5, 3.4), 140, (1, .8, .55), .3)
    # comptoir d'accueil, sonnette, porte-manteau, papiers au sol
    boite('comptoir', (2.6, .6, 1.05), (-2.4, -2.4, .52), bois)
    boite('comptoir_dessus', (2.8, .75, .06), (-2.4, -2.4, 1.08), mat('zinc_g', (.5, .5, .5), metal=.8, rugo=.35))
    cyl('sonnette', .07, .06, (-1.6, -2.4, 1.14), mat('laiton_g', (.75, .55, .2), metal=1, rugo=.3))
    cyl('portemanteau', .03, 1.8, (-4.9, 2.6, .9), fonte)
    boite('manteau_p', (.4, .2, .9), (-4.9, 2.6, 1.3), mat('manteau_pm', (.25, .22, .2), rugo=.95))
    for k in range(9):
        boite('papier_sol', (.25, .35, .004), (random.uniform(-4, 4), random.uniform(-3, 1.5), .005), mat('papier_g', (.92, .9, .84)), rot=random.uniform(0, 3))
    cyl('poele_g', .3, .75, (4.6, -1.6, .38), mat('fonte_m', (.07, .065, .06), metal=.5, rugo=.5))
    lampe('braise_g', (4.4, -1.8, .4), 40, (1, .42, .15), .2)
    lampe('rotative_l', (-2.5, .2, 2.2), 70, (1, .75, .45), .2)
    ciel((.25, .27, .32), .25, (.015, .014, .013))
    return camera((.3, .4, 1.0), 40, 10.2, angle_z=38, angle_x=56)


# Personnages rendus seuls (décor en holdout), affichés selon l'heure : (qui, position, rotation en degrés)
CALQUES = {
    'chambre': [('heros', (-.6, -.9), 20)],
    'bar': [('castagne', (3.3, -.4), 200), ('heros', (-3.4, .3), 30), ('iris', (-2.6, 1.0), 40)],
    'quai': [('heros', (7.6, 5.4), 25), ('iris', (8.6, 6.0), 45)],
    'piquet': [('lulu', (-2.9, 4.9), 200), ('heros', (-8.3, 4.6), 20), ('iris', (-7.4, 4.0), 40), ('vigiles', (-10.4, 7.5), 15)],
    'syndicat': [('heros', (-1.6, -2.4), 30), ('iris', (-.7, -2.8), 40)],
    'gazette': [('simone', (1.55, -.35), 190), ('heros', (-.6, -1.6), 30), ('iris', (.4, -2.2), 40)],
    'maison': [('marthe', (1.6, 1.5), 225), ('heros', (-1.4, -1.2), 30), ('iris', (-.4, -1.9), 40)],
}

# zones cliquables : objets (préfixe du nom) dont on projette la boîte englobante dans l'image
ZONES = {
    'chambre': {'miroir': ['cadre_miroir', 'miroir'], 'bouteilles': ['table_nuit', 'bouteille'], 'cravate': ['cravate'], 'armoire': ['armoire'],
                'fenetre': ['fenetre'], 'lit': ['matelas', 'tete_lit', 'oreiller'], 'porte': ['porte']},
    'bar': {'odile': ['perso_odile'], 'castagne': ['perso_castagne'], 'jukebox': ['jukebox'], 'escalier': ['escalier'], 'sortie_quai': ['porte_rue'],
            'iris_bar': ['porte_rue']},
    'quai': {'corps': ['bache', 'chaussure'], 'passerelle': ['passerelle'], 'cabestan': ['cabestan_aval'], 'cabane': ['maison', 'toit', 'porte_maison']},
    'piquet': {'lulu': ['perso_lulu'], 'grevistes': ['perso_docker1', 'perso_docker2', 'perso_habitue', 'banderole', 'brasero'], 'peniche': ['coque', 'rouf', 'cale'],
               'entrepot': ['porte_entrepot']},
    'gazette': {'rotative': ['rotative'], 'archives': ['archives'], 'epreuves': ['epreuve'], 'paquets': ['paquet'], 'bureau2': ['bureau', 'machine']},
    'maison': {'photo': ['cadre_photo', 'photo', 'bougie'], 'gants': ['gants', 'tabouret_g'], 'poele': ['poele_m', 'porte_poele'], 'fenetre': ['fenetre_m', 'rideau'],
               'table': ['table_m', 'soupiere'], 'lit': ['lit_m', 'matelas_m', 'couverture_m']},
    'syndicat': {'morel': ['perso_morel'], 'registre': ['papier'], 'tableau': ['tableau'], 'dockers': ['perso_docker1', 'perso_docker2', 'table_cartes'], 'poele': ['poele', 'tuyau']},
}

SCENES = {'quai': scene_quai, 'piquet': lambda: scene_quai('piquet'), 'chambre': scene_chambre, 'bar': scene_bar, 'syndicat': scene_syndicat, 'maison': scene_maison, 'gazette': scene_gazette}


def rendre(nom, dossier, largeur=1600, echantillons=48):
    sc = vider()
    SCENES[nom]()
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = echantillons
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.resolution_x = largeur
    sc.render.resolution_y = int(largeur * .625)
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_layers[0].use_pass_z = True
    # compositeur : sortie couleur + profondeur normalisée
    sc.use_nodes = True
    os.makedirs(dossier, exist_ok=True)
    sc.render.filepath = os.path.join(dossier, nom + '.png')
    seul = os.environ.get('SEUL')   # SEUL=vigiles : ne rendre que ce calque (le décor est déjà fait)
    if not seul:
        bpy.ops.render.render(write_still=True)
    for qui, pos, rot in CALQUES.get(nom, []):
        if (seul and qui != seul) or os.environ.get('DECOR_SEUL'):   # DECOR_SEUL=1 : le fond seulement
            continue
        for o in list(bpy.data.objects):
            if o.type == 'MESH':
                o.is_holdout = True
        avant = set(bpy.data.objects)
        if qui == 'vigiles':   # groupe : deux vigiles en ciré noir devant l'entrepôt
            figure('vigile', pos, math.radians(rot), 1.04)
            figure('vigile', (pos[0] + 2.0, pos[1] - .3), math.radians(rot + 15), 1.0)
        else:
            figure(qui, pos, math.radians(rot), .95 if qui == 'lulu' else 1.0)
        sc.render.film_transparent = True
        sc.render.filepath = os.path.join(dossier, nom + '_' + qui + '.png')
        bpy.ops.render.render(write_still=True)
        for o in set(bpy.data.objects) - avant:   # un calque par personnage
            bpy.data.objects.remove(o, do_unlink=True)


def zones(nom):
    """Boîtes des zones en % de l'image (projection de la caméra), calques compris."""
    import json
    from bpy_extras.object_utils import world_to_camera_view
    sc = vider()
    cam = SCENES[nom]()
    for qui, pos, rot in CALQUES.get(nom, []):
        if qui not in ('heros', 'iris', 'vigiles'):
            figure(qui, pos, math.radians(rot), .95 if qui == 'lulu' else 1.0)
    bpy.context.view_layer.update()
    sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
    out = {}
    for z, prefixes in ZONES[nom].items():
        xs, ys = [], []
        for o in bpy.data.objects:
            if o.type != 'MESH':
                continue
            racine = o.parent.name if o.parent else o.name
            if not any(racine == p or racine.startswith(p + '.') or (o.name == p or o.name.startswith(p + '.')) for p in prefixes):
                continue
            for c in o.bound_box:
                v = world_to_camera_view(sc, cam, o.matrix_world @ V(c))
                xs.append(v.x); ys.append(1 - v.y)
        if xs:
            x0, x1 = max(0, min(xs)), min(1, max(xs)); y0, y1 = max(0, min(ys)), min(1, max(ys))
            out[z] = [round(x0 * 100, 1), round(y0 * 100, 1), round((x1 - x0) * 100, 1), round((y1 - y0) * 100, 1)]
    lueurs = []
    for o in bpy.data.objects:
        if o.type == 'MESH' and any(o.name.startswith(p) for p in ('globe', 'abat', 'ampoule_v', 'braises', 'juke_lum', 'lampe_b', 'fen_maison', 'hublot', 'fenetre', 'vitrine')):
            cen = sum((o.matrix_world @ V(c) for c in o.bound_box), V((0, 0, 0))) / 8
            v = world_to_camera_view(sc, cam, cen)
            if 0 <= v.x <= 1 and 0 <= v.y <= 1:
                lueurs.append([round(v.x * 100, 1), round((1 - v.y) * 100, 1)])
    print('ZONES', nom, json.dumps(out))
    print('LUEURS', nom, json.dumps(lueurs))


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    if a[0] == 'zones':
        for n in a[1:]:
            zones(n)
    else:
        rendre(a[0], a[1], int(a[2]) if len(a) > 2 else 1600, int(a[3]) if len(a) > 3 else 48)
