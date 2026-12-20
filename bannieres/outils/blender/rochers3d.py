"""18/12 : vrais rochers 3D pour la carte (même méthode que montagnes3d.py) : blocs de roche cassés, arêtes nettes, occlusion cuite dans les sommets.
Écrit jeu/roc3d.json (même format que mont3d.json : pos ×1000 normalisées à la hauteur, nor ×127, col rgba, idx).
Usage : /home/claude/bpyenv/bin/python rochers3d.py <sortie.json>"""
import bpy, bmesh, math, sys, json, os, random
from mathutils import noise, Vector
OUT = sys.argv[-1]; MAXT = int(os.environ.get('MAXT', '420'))
HI = os.environ.get('HI')  # 21/12 : HI=1 ajoute à chaque rocher une version fine 'hi' (≈700 triangles, sommets partagés, normales lisses) pour les mines et les combats, sans toucher aux rochers du décor
if HI: MAXT = int(os.environ.get('MAXT', '700'))
res = {}
for k, seed in enumerate([5, 13, 29, 47]):
    l = 'abcd'[k]
    bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene
    random.seed(seed); parts = []
    bm = bmesh.new()
    n = 1 + k % 3 + (1 if k == 3 else 0)  # 1 à 3 blocs par rocher
    for j in range(n):
        m = bmesh.new(); bmesh.ops.create_icosphere(m, subdivisions=4, radius=1.0)
        cx, cy = (random.uniform(-.9, .9), random.uniform(-.6, .6)) if j else (0, 0)
        sx, sy, sz = random.uniform(.8, 1.2), random.uniform(.7, 1.0), random.uniform(.55, .9) * (1 if j == 0 else .7)
        off = Vector((seed * 3.1 + j * 7, seed * 1.7, j * 5.3))
        for v in m.verts:
            p = v.co.copy()
            d = noise.noise(p * 1.3 + off) * .25 + noise.noise(p * 3.1 + off) * .08
            cell = noise.voronoi(p * 1.6 + off)[0][0] if hasattr(noise, 'voronoi') else 0  # facettes cassées
            p *= (1 + d - abs(cell) * .18)
            p.z = max(p.z, -.15)
            v.co = Vector((p.x * sx + cx, p.y * sy + cy, (p.z + .15) * sz))
        if j: s = 1 / (1.4 + j * .3)
        else: s = 1
        for v in m.verts: v.co = Vector((v.co.x * (s if j else 1), v.co.y * (s if j else 1), v.co.z * (s if j else 1)))
        me0 = bpy.data.meshes.new('t'); m.to_mesh(me0); m.free(); bm.from_mesh(me0)
    me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('roc', me); sc.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = False
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    ca = me.color_attributes.new('ao', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = ca
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    pl = bpy.data.meshes.new('sol'); bmp = bmesh.new(); bmesh.ops.create_grid(bmp, x_segments=1, y_segments=1, size=8); bmp.to_mesh(pl); bmp.free(); po = bpy.data.objects.new('sol', pl); sc.collection.objects.link(po)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    me.attributes.new('cr', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(ca.data): me.attributes['cr'].data[i].color = (1, 1, 1, c.color[0])
    me.color_attributes.remove(me.color_attributes['ao'])
    nt = len(me.polygons)
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, MAXT / nt); bpy.ops.object.modifier_apply(modifier='d')
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
    me = o.data; me.calc_loop_triangles()
    H = max(v.co.z for v in me.vertices)
    # sommets dupliqués par face (arêtes nettes) : normales de face
    pos, nor, cr, idx = [], [], [], []
    for t in me.loop_triangles:
        for vi in t.vertices:
            v = me.vertices[vi]; c = me.attributes['cr'].data[vi].color
            idx.append(len(pos) // 3)
            pos += [round(v.co.x / H * 1000), round(v.co.z / H * 1000), round(-v.co.y / H * 1000)]
            nn = (t.normal * .6 + v.normal * .4).normalized()
            nor += [round(nn.x * 127), round(nn.z * 127), round(-nn.y * 127)]
            cr += [200, 200, 200, max(0, min(255, round(c[3] * 255)))]
    xs = [v.co.x for v in me.vertices]
    if HI:
        P2, N2, C2, I2 = [], [], [], []
        for v in me.vertices:
            c = me.attributes['cr'].data[v.index].color
            P2 += [round(v.co.x / H * 1000), round(v.co.z / H * 1000), round(-v.co.y / H * 1000)]
            N2 += [round(v.normal.x * 127), round(v.normal.z * 127), round(-v.normal.y * 127)]
            C2 += [200, 200, 200, max(0, min(255, round(c[3] * 255)))]
        for t in me.loop_triangles: I2 += list(t.vertices)
        res[l] = {'pos': P2, 'nor': N2, 'col': C2, 'idx': I2}
        print('FINI hi', l, len(I2) // 3, flush=True); continue
    res[l] = {'haut': round(H, 3), 'larg': round((max(xs) - min(xs)) / H, 3), 'pos': pos, 'nor': nor, 'col': cr, 'idx': idx}
    print('FINI', l, len(idx) // 3, 'triangles', 'larg', res[l]['larg'], flush=True)
if HI:
    old = json.load(open(OUT))
    for l in res: old[l]['hi'] = res[l]
    res = old
json.dump(res, open(OUT, 'w'), separators=(',', ':'))
