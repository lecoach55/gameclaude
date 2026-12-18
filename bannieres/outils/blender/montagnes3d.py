"""18/12 (Victor : « plus 3D réel ») : vraies montagnes 3D pour la carte (au lieu des imposteurs plats).
Même relief que montagnes.py (a, b : aiguilles ; c-f : massifs), couleur peinte et occlusion cuites dans les sommets (Cycles),
maillage réduit à ~MAXT triangles. Écrit jeu/mont3d.json : pour chaque forme, positions (×1000, entiers), normales (×127), couleurs (rgb + ao, 0-255), indices.
Usage : /home/claude/bpyenv/bin/python montagnes3d.py <sortie.json>"""
import bpy, bmesh, math, sys, json, os, random
from mathutils import noise, Vector
OUT = sys.argv[-1]; MAXT = int(os.environ.get('MAXT', '1800'))
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'montagnes.py')).read()
src = src[:src.index('for k, (seed, pics) in enumerate')]
sys.argv = sys.argv[:1] + ['x', '/tmp']; os.environ['PEINT'] = '1'
g = {'__name__': 'm3d'}; exec(src, g)
res = {}
for k, (seed, pics) in enumerate([(3, 2), (11, 3), (17, 1), (23, 2), (31, 3), (41, 1)]):
    l = 'abcdef'[k]
    if os.environ.get('SEULS') and l not in os.environ['SEULS']: continue
    bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene
    g['AIGUILLES'] = k < 2; g['MASSIF'] = k >= 2
    o = g['relief_massif'](seed, pics) if k >= 2 else g['relief_aiguilles'](seed, pics)
    me = o.data
    # 18/12 (graphiste : « champ d'aiguilles de même hauteur ») : un sommet principal excentré, hauteurs variées à basse fréquence, épaulements adoucis
    random.seed(seed * 7 + 5); ax, ay = random.uniform(-1.8, 1.8), random.uniform(-1.2, 1.2); off2 = Vector((seed * 3.3, seed * 5.1, 0))
    for v in me.vertices:
        gg = math.exp(-((v.co.x - ax) ** 2 + ((v.co.y - ay) * 1.2) ** 2) / 9.0)
        f = .5 + .85 * gg + .3 * noise.noise(Vector((v.co.x * .35, v.co.y * .35, 0)) + off2)
        v.co.z *= max(.35, f)
    sm = o.modifiers.new('sm', 'SMOOTH'); sm.factor = float(os.environ.get('LISSE', '.6')); sm.iterations = int(os.environ.get('LISSE_N', '4'))
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='sm')
    # coupe le socle plat : le maillage s'arrête au pied (posé un peu enfoncé dans le relief)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < float(os.environ.get('COUPE', '.35'))], context='VERTS'); bm.to_mesh(me); bm.free()
    o.data.materials.append(g['materiau_peint']())
    for p in me.polygons: p.use_smooth = True
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    ca = me.color_attributes.new('col', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = ca
    ld = bpy.data.lights.new('s', 'SUN'); ld.energy = 0
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 8; sc.cycles.bake_type = 'DIFFUSE'
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, target='VERTEX_COLORS')
    col = [tuple(c.color[:3]) for c in ca.data]
    ao = me.color_attributes.new('ao', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = ao
    sc.cycles.samples = 32; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    aov = [c.color[0] for c in ao.data]
    # transfert sur un attribut flottant pour survivre à la réduction
    me.attributes.new('cr', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(col): me.attributes['cr'].data[i].color = (c[0], c[1], c[2], aov[i])
    for n in ('col', 'ao'): me.color_attributes.remove(me.color_attributes[n])
    nt = len(me.polygons) * 2
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, MAXT / nt); m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='d')
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
    me = o.data; me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None
    zs = [v.co.z for v in me.vertices]; H = max(zs)
    pos, nor, cr = [], [], []
    for v in me.vertices:
        pos += [round(v.co.x / H * 1000), round(v.co.z / H * 1000), round(-v.co.y / H * 1000)]  # Blender (x, y, z) → jeu (x, y haut, z vers la caméra)
        nor += [round(v.normal.x * 127), round(v.normal.z * 127), round(-v.normal.y * 127)]
        c = me.attributes['cr'].data[v.index].color
        cr += [max(0, min(255, round(c[0] ** (1 / 2.2) * 255))), max(0, min(255, round(c[1] ** (1 / 2.2) * 255))), max(0, min(255, round(c[2] ** (1 / 2.2) * 255))), max(0, min(255, round(c[3] * 255)))]
    idx = []
    for t in me.loop_triangles: idx += list(t.vertices)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    res[l] = {'haut': round(H, 3), 'larg': round((max(xs) - min(xs)) / H, 3), 'prof': round((max(ys) - min(ys)) / H, 3), 'pos': pos, 'nor': nor, 'col': cr, 'idx': idx}
    print('FINI', l, len(me.vertices), 'sommets', len(idx) // 3, 'triangles', flush=True)
old = json.load(open(OUT)) if os.path.exists(OUT) else {}; old.update(res); json.dump(old, open(OUT, 'w'), separators=(',', ':'))
