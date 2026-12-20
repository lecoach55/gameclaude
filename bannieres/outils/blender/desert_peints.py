"""Végétation du désert « peinte » (palmier, cactus à bras, buisson sec), avec les outils de arbres_peints.py.
Remplace les arbustes photo desert_a/b/c. Usage : [ELEV=8 SUF=b] /home/claude/bpyenv/bin/python desert_peints.py dossier_sortie"""
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arbres_peints.py')).read()
exec(src.split('\nVERT = ')[0])
import bpy, math, random
from mathutils import Vector


def branche(p0, d, L, r, M, prof, g):  # branche récursive tordue
    if prof == 0 or L < .12: return
    p1 = p0 + d * L
    c = (p0 + p1) / 2; bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=r, radius2=r * .65, depth=L, location=c)
    o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.data.materials.append(M); bpy.ops.object.shade_smooth()
    random.seed(g)
    for k in range(2 if prof > 1 else 3):
        nd = (d * .8 + Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(0, .4)))).normalized()
        branche(p1, nd, L * random.uniform(.6, .78), r * .62, M, prof - 1, g * 7 + k + 1)
def arbre_mort(g):
    sc = scene_vide(); random.seed(g)
    M = bpy.data.materials.new('bois_mort'); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.12, .1, .09, 1); b.inputs['Roughness'].default_value = .9
    t = M.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(TX); mx = M.node_tree.nodes.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[2].default_value = (.35, .32, .3, 1)
    M.node_tree.links.new(t.outputs[0], mx.inputs[1]); M.node_tree.links.new(mx.outputs[0], b.inputs['Base Color'])
    branche(Vector((0, 0, 0)), Vector((.08, 0, 1)).normalized(), 1.0, .11, M, 6, g)
    return sc
def acacia(g):
    sc = scene_vide(); random.seed(g); E = mat_ecorce()
    F = mat_feuillage('acacia', (.02, .04, .005, 1), (.12, .2, .03, 1), (.33, .38, .08, 1))
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=.1, radius2=.06, depth=1.7, location=(sx * .25, 0, .8), rotation=(0, sx * .3, 0)); o = bpy.context.object; o.data.materials.append(E); bpy.ops.object.shade_smooth()
    for k, (x, y, r) in enumerate([(0, 0, .7), (-.75, .15, .5), (.75, -.05, .55), (.1, .45, .45), (-.2, -.45, .45)]):
        o = boule((x, y, 1.75), r, F, g + k, rug=.35); o.scale = (1.25, 1.25, .28)
    return sc
def mat_palme():
    m = bpy.data.materials.new('palme2'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; b = N['Principled BSDF']
    no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3; no.inputs['Detail'].default_value = 3
    cr = N.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].color = (.05, .08, .015, 1); e[1].color = (.2, .25, .06, 1); e.new(.5).color = (.12, .17, .035, 1)
    L.new(no.outputs['Fac'], cr.inputs['Fac']); L.new(cr.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .75
    try:
        b.inputs['Subsurface Weight'].default_value = .1; b.inputs['Subsurface Radius'].default_value = (.3, .6, .2)
    except KeyError: pass
    return m
def palme(top, a, L, chute, M, g):
    """Palme pennée : rachis qui retombe + 2 rangées de folioles fines (triangles allongés) — 02/12, remplace les nappes « bulles »."""
    import bmesh
    random.seed(g); bm = bmesh.new(); n = 26
    ca, sa = math.cos(a), math.sin(a)
    def pt(u):  # point du rachis (u de 0 à 1)
        r = u * L; return Vector((ca * r, sa * r, .25 * u - chute * u * u))
    for i in range(2, n):
        u = i / n; p = pt(u); q = pt(min(1, u + .02)); d = (q - p).normalized()
        cote = Vector((-sa, ca, 0))
        lf = .42 * math.sin(math.pi * min(1, u * 1.05)) * (1 - .35 * u) + .05
        for s in (-1, 1):
            tip = p + cote * s * lf + d * lf * .45 + Vector((0, 0, -lf * (.35 + .3 * u + random.uniform(-.1, .1))))
            v0 = bm.verts.new(p - d * .025); v1 = bm.verts.new(p + d * .025); v2 = bm.verts.new(tip)
            bm.faces.new((v0, v1, v2))
    # rachis
    for i in range(n):
        u0, u1 = i / n, (i + 1) / n; p0, p1 = pt(u0), pt(u1); w = .025 * (1 - u0)
        c = Vector((0, 0, w)); vs = [bm.verts.new(p0 - c), bm.verts.new(p1 - c * .8), bm.verts.new(p1 + c * .8), bm.verts.new(p0 + c)]
        bm.faces.new(vs)
    me = bpy.data.meshes.new('palme'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('palme', me); bpy.context.scene.collection.objects.link(o)
    o.location = top; o.data.materials.append(M)
    mod = o.modifiers.new('s', 'SOLIDIFY'); mod.thickness = .008
    return o
def palmier(g):
    sc = scene_vide(); random.seed(g); E = mat_ecorce(); F = mat_palme()
    x = y = 0; z = 0; h = 2.6; n = 14
    for k in range(n):
        t = k / n; r = .13 - .05 * t; x = .35 * t * t; zc = z + h / n / 2
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=r * 1.15, radius2=r * .95, depth=h / n * 1.05, location=(x, 0, zc), rotation=(0, .25 * t, 0)); o = bpy.context.object; o.data.materials.append(E); bpy.ops.object.shade_smooth()
        z += h / n
    top = Vector((x, 0, z))
    for k in range(13):
        a = k / 13 * math.pi * 2 + random.uniform(-.2, .2); L = 1.15 + random.uniform(-.15, .25)
        palme(top, a, L, .9 + random.uniform(-.25, .35), F, g * 31 + k)
    for k in range(4):  # jeunes palmes dressées au centre
        a = random.uniform(0, 6.28); palme(top, a, .7, .1, F, g * 7 + k)
    return sc
def cactus(g):
    """20/12 : saguaro plus vrai — vert olive grisé, crêtes des côtes plus claires (pointiness), aréoles en points clairs
    le long des côtes, pied sec brunâtre, coudes arrondis (avant : vert uniforme « plastique », bras en tube droit)."""
    sc = scene_vide(); random.seed(g)
    C = bpy.data.materials.new('cactus'); C.use_nodes = True; nt = C.node_tree; bC = nt.nodes['Principled BSDF']; bC.inputs['Roughness'].default_value = .78
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .44; cr.color_ramp.elements[0].color = (.055, .075, .04, 1); cr.color_ramp.elements[1].position = .56; cr.color_ramp.elements[1].color = (.15, .175, .095, 1)
    nt.links.new(geo.outputs['Pointiness'], cr.inputs['Fac'])
    # pied sec : mélange vers un brun-ocre sous z ≈ 0,35
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Position'], sep.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .35; mr.inputs['From Max'].default_value = 0.0; nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    mx = nt.nodes.new('ShaderNodeMixRGB'); mx.inputs['Color2'].default_value = (.17, .13, .07, 1); nt.links.new(cr.outputs['Color'], mx.inputs['Color1']); nt.links.new(mr.outputs['Result'], mx.inputs['Fac'])
    # aréoles : petits points clairs (Voronoi fin), surtout sur les crêtes
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 55
    dr = nt.nodes.new('ShaderNodeMapRange'); dr.inputs['From Min'].default_value = .09; dr.inputs['From Max'].default_value = .03; nt.links.new(vo.outputs['Distance'], dr.inputs['Value'])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; nt.links.new(dr.outputs['Result'], mul.inputs[0])
    pr = nt.nodes.new('ShaderNodeMapRange'); pr.inputs['From Min'].default_value = .5; pr.inputs['From Max'].default_value = .56; nt.links.new(geo.outputs['Pointiness'], pr.inputs['Value']); nt.links.new(pr.outputs['Result'], mul.inputs[1])
    mx2 = nt.nodes.new('ShaderNodeMixRGB'); mx2.inputs['Color2'].default_value = (.42, .38, .26, 1); nt.links.new(mx.outputs['Color'], mx2.inputs['Color1']); nt.links.new(mul.outputs['Value'], mx2.inputs['Fac'])
    nt.links.new(mx2.outputs['Color'], bC.inputs['Base Color'])
    nzC = nt.nodes.new('ShaderNodeTexNoise'); nzC.inputs['Scale'].default_value = 40; buC = nt.nodes.new('ShaderNodeBump'); buC.inputs['Strength'].default_value = .25; nt.links.new(nzC.outputs['Fac'], buC.inputs['Height']); nt.links.new(buC.outputs['Normal'], bC.inputs['Normal'])
    def cotes(o, n=10, k=.16):
        for v in o.data.vertices:
            a = math.atan2(v.co.y, v.co.x); f = 1 + k * math.cos(a * n); v.co.x *= f; v.co.y *= f
    def colonne(base, h, r, n=10):
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=h, end_fill_type='NOTHING', location=(base[0], base[1], base[2] + h / 2)); o = bpy.context.object
        for v in o.data.vertices: v.co.x *= 1 - .08 * (v.co.z / h + .5); v.co.y *= 1 - .08 * (v.co.z / h + .5)  # léger fuselage vers le haut
        cotes(o, n); o.data.materials.append(C); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=24, radius=r * .92, location=(base[0], base[1], base[2] + h)); o2 = bpy.context.object; o2.scale.z = .85
        cotes(o2, n, .12); o2.data.materials.append(C); bpy.ops.object.shade_smooth()
    colonne((0, 0, 0), 1.85, .2, 11)
    for sx, z0, h in ((-1, .7, .72), (1, 1.02, .52)):
        # coude : tore partiel (quart) entre le tronc et le bras
        bpy.ops.mesh.primitive_torus_add(major_radius=.21, minor_radius=.12, major_segments=24, minor_segments=24, location=(sx * .21, 0, z0 + .21), rotation=(math.pi / 2, 0, 0)); t = bpy.context.object
        bm_keep = [v for v in t.data.vertices]
        # ne garder que le quart inférieur côté tronc→bras
        import bmesh
        bm = bmesh.new(); bm.from_mesh(t.data)
        cx = 0.0
        dele = [v for v in bm.verts if not (v.co.y < .02 and (v.co.x * -sx) < .02)]
        bmesh.ops.delete(bm, geom=dele, context='VERTS'); bm.to_mesh(t.data); bm.free()
        t.data.materials.append(C); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.125, location=(sx * .05, 0, z0)); s0 = bpy.context.object; s0.data.materials.append(C); bpy.ops.object.shade_smooth()
        colonne((sx * .42, 0, z0 + .2), h, .12, 8)
    return sc


def broussaille(g):
    sc = scene_vide(); random.seed(g); E = mat_ecorce()
    F = mat_feuillage('sec', (.03, .03, .01, 1), (.17, .17, .05, 1), (.4, .34, .12, 1))
    for k in range(7):
        a = random.random() * 6.28; d = random.random() * .3
        boule((math.cos(a) * d, math.sin(a) * d, .2 + random.random() * .12), .13 + random.random() * .06, F, g + k, rug=.5)
    for k in range(6):
        a = k / 6 * 6.28; bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=.012, depth=.42, location=(math.cos(a) * .18, math.sin(a) * .18, .3), rotation=(math.sin(a) * .7, -math.cos(a) * .7, 0)); bpy.context.object.data.materials.append(E)
    return sc
QUOI = os.environ.get('QUOI', 'desert')
# 03/12 : QUOI=morts → deux autres arbres morts (graines 17, 23) pour varier la lisière des combats volcaniques et la neige
for nom, f, g in ([('arbre_mort2', arbre_mort, 17), ('arbre_mort3', arbre_mort, 23)] if QUOI == 'morts' else [('desert_b', cactus, 5)] if QUOI == 'cactus' else [('arbre_mort', arbre_mort, 9), ('acacia', acacia, 11)] if QUOI == 'autres' else [('desert_a', palmier, 3), ('desert_b', cactus, 5), ('desert_c', broussaille, 7)]):
    rendre(f(g), nom)
