"""18/12 (revue graphiste : montagnes « argile striée ») : montagnes 3D avec une vraie texture cuite.
Même relief que montagnes3d.py (sommet principal, hauteurs variées, épaulements lissés). Pour chaque forme :
maillage réduit (MAXT triangles) déplié (Smart UV), puis cuisson depuis le maillage détaillé et la roche peinte de montagnes.py
(couleur × occlusion, et carte de relief en espace tangent). Écrit jeu/tex3d/mont_c.jpg et mont_n.jpg (atlas 3×2 de 512 px)
et jeu/mont3d.json (pos, nor, uv par coin de triangle ; garde le champ lo existant pour les ombres).
Usage : /home/claude/bpyenv/bin/python montagnes_uv.py <dossier jeu>"""
import bpy, bmesh, math, sys, json, os, random
from mathutils import noise, Vector
from PIL import Image, ImageEnhance
JEU = sys.argv[-1]; MAXT = int(os.environ.get('MAXT', '1000')); T = int(os.environ.get('TUILE', '512'))
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'montagnes.py')).read()
src = src[:src.index('for k, (seed, pics) in enumerate')]
sys.argv = sys.argv[:1] + ['x', '/tmp']; os.environ['PEINT'] = '1'
g = {'__name__': 'muv'}; exec(src, g)
old = json.load(open(os.path.join(JEU, 'mont3d.json')))
res = {}; tuiles = []
SEULS = os.environ.get('SEULS', 'abcdef'); MAB = os.environ.get('MASSIF_AB') == '1'  # 21/12 : SEULS=ab MASSIF_AB=1 → refait a et b en massifs, garde c-f (maillages et cases de l'atlas)
for k, (seed, pics) in enumerate([(3, 2), (11, 3), (17, 1), (23, 2), (31, 3), (41, 1)]):
    l = 'abcdef'[k]
    if l not in SEULS: res[l] = old[l]; continue
    if MAB and k < 2: seed, pics = (53, 2) if k == 0 else (67, 2)
    bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene
    g['AIGUILLES'] = k < 2 and not MAB; g['MASSIF'] = k >= 2 or MAB
    hi = g['relief_massif'](seed, pics) if (k >= 2 or MAB) else g['relief_aiguilles'](seed, pics)
    me = hi.data
    random.seed(seed * 7 + 5); ax, ay = random.uniform(-1.8, 1.8), random.uniform(-1.2, 1.2); off2 = Vector((seed * 3.3, seed * 5.1, 0))
    for v in me.vertices:
        gg = math.exp(-((v.co.x - ax) ** 2 + ((v.co.y - ay) * 1.2) ** 2) / 9.0)
        f = .5 + .85 * gg + .3 * noise.noise(Vector((v.co.x * .35, v.co.y * .35, 0)) + off2)
        v.co.z *= max(.35, f)
    bpy.context.view_layer.objects.active = hi; hi.select_set(True)
    sm = hi.modifiers.new('sm', 'SMOOTH'); sm.factor = .6; sm.iterations = 4; bpy.ops.object.modifier_apply(modifier='sm')
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < .35], context='VERTS'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    if os.environ.get('TEXHI'):  # roche photographique (Poly Haven, CC0) en projection « boîte » au lieu de la roche peinte (taches « camouflage »)
        mh = bpy.data.materials.new('hi'); mh.use_nodes = True; Nn = mh.node_tree.nodes; Ln = mh.node_tree.links
        tc = Nn.new('ShaderNodeTexCoord'); mp = Nn.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (float(os.environ.get('ECHHI', '.32')),) * 3
        it = Nn.new('ShaderNodeTexImage'); it.image = bpy.data.images.load(os.environ['TEXHI']); it.projection = 'BOX'; it.projection_blend = .35
        Ln.new(tc.outputs['Object'], mp.inputs['Vector']); Ln.new(mp.outputs['Vector'], it.inputs['Vector']); Ln.new(it.outputs['Color'], Nn['Principled BSDF'].inputs['Base Color'])
        hi.data.materials.append(mh)
    else: hi.data.materials.append(g['materiau_peint']())
    # maillage réduit
    lo = hi.copy(); lo.data = hi.data.copy(); sc.collection.objects.link(lo); lo.data.materials.clear()
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = lo; lo.select_set(True)
    md = lo.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, MAXT / (len(lo.data.polygons) * 2)); md.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.03); bpy.ops.object.mode_set(mode='OBJECT')
    for p in lo.data.polygons: p.use_smooth = True
    ims = {n: bpy.data.images.new(n + l, T, T, alpha=False, float_buffer=(n == 'n')) for n in ('c', 'n', 'o')}
    ims['n'].colorspace_settings.name = 'Non-Color'
    ml = bpy.data.materials.new('lo'); ml.use_nodes = True; lo.data.materials.append(ml)
    tn = ml.node_tree.nodes.new('ShaderNodeTexImage'); ml.node_tree.nodes.active = tn
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    w = bpy.data.worlds.new('w'); sc.world = w
    bk = sc.render.bake; bk.margin = 8; bk.cage_extrusion = .35; bk.max_ray_distance = 1.2
    def cuire(nom, typ, sel, **kw):
        tn.image = ims[nom]
        bpy.ops.object.select_all(action='DESELECT'); hi.select_set(sel); lo.select_set(True); bpy.context.view_layer.objects.active = lo
        bk.use_selected_to_active = sel
        bpy.ops.object.bake(type=typ, use_selected_to_active=sel, **kw)
    sc.cycles.samples = 1; cuire('c', 'DIFFUSE', True, pass_filter={'COLOR'})
    sc.cycles.samples = 1; bk.normal_space = 'TANGENT'; cuire('n', 'NORMAL', True)
    sc.cycles.samples = 48; cuire('o', 'AO', False)
    for n, im in ims.items():
        im.filepath_raw = f'/tmp/muv_{n}{l}.png'; im.file_format = 'PNG'; im.save()
    # export par coin de triangle (coutures UV)
    me = lo.data; me.calc_loop_triangles(); uvl = me.uv_layers.active.data
    H = max(v.co.z for v in me.vertices)
    pos, nor, uv = [], [], []
    for t in me.loop_triangles:
        for li in t.loops:
            vi = me.loops[li].vertex_index; v = me.vertices[vi]; n = me.loops[li].normal if hasattr(me.loops[li], 'normal') else v.normal
            pos += [round(v.co.x / H * 1000), round(v.co.z / H * 1000), round(-v.co.y / H * 1000)]
            nor += [round(n.x * 127), round(n.z * 127), round(-n.y * 127)]
            u, vv = uvl[li].uv; uv += [u, vv]
    lof = old[l]['lo'] if l in old and 'lo' in old[l] else None
    if MAB and k < 2:  # ombre : copie à ~300 triangles du nouveau maillage
        sh = lo.copy(); sh.data = lo.data.copy(); sc.collection.objects.link(sh); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = sh; sh.select_set(True)
        md2 = sh.modifiers.new('d2', 'DECIMATE'); md2.ratio = min(1, 300 / max(1, len(sh.data.polygons))); bpy.ops.object.modifier_apply(modifier='d2')
        ms = sh.data; ms.calc_loop_triangles(); Hs = max(v.co.z for v in ms.vertices)
        lof = {'pos': [c for v in ms.vertices for c in (round(v.co.x / Hs * 1000), round(v.co.z / Hs * 1000), round(-v.co.y / Hs * 1000))], 'idx': [i for t in ms.loop_triangles for i in t.vertices], 'haut': round(Hs, 3)}
    res[l] = {'haut': round(H, 3), 'pos': pos, 'nor': nor, 'uv': uv, 'lo': lof}
    print('FINI', l, len(pos) // 9, 'triangles', flush=True)
# atlas 3×2 : couleur (× occlusion), relief
A = Image.new('RGB', (3 * T, 2 * T)); AN = Image.new('RGB', (3 * T, 2 * T), (128, 128, 255))
if SEULS != 'abcdef': A = Image.open(os.path.join(JEU, 'tex3d', 'mont_c.jpg')).convert('RGB'); AN = Image.open(os.path.join(JEU, 'tex3d', 'mont_n.jpg')).convert('RGB')
import numpy as _np
for k, l in enumerate('abcdef'):
    c, r = k % 3, k // 3
    if l not in SEULS: continue
    col = Image.open(f'/tmp/muv_c{l}.png').convert('RGB'); ao = Image.open(f'/tmp/muv_o{l}.png').convert('L')
    col = ImageEnhance.Color(col).enhance(float(os.environ.get('SATUR', '.35')))  # teinte de terrain donnée en jeu (par instance)
    ao = ao.point(lambda x: int(255 * (.5 + .5 * x / 255)))
    col = Image.composite(col, Image.new('RGB', col.size, (0, 0, 0)), Image.new('L', col.size, 255)); col = Image.fromarray(__import__('numpy').uint8(__import__('numpy').asarray(col) * (__import__('numpy').asarray(ao)[..., None] / 255.)))
    if SEULS != 'abcdef':  # couleurs calées par histogramme sur l'ancienne case (retouches ×0,5 / ×0,82 du 18/12)
        ref = _np.asarray(A.crop((c * T, r * T, c * T + T, r * T + T)), _np.float32); src = _np.asarray(col, _np.float32); o = src.copy()
        for ch in range(3):
            q = _np.linspace(0, 100, 101); ms_ = src.mean(-1) > 10; mr_ = ref.mean(-1) > 60  # îlots seulement (le fond ne compte pas)
            o[..., ch] = _np.interp(src[..., ch], _np.percentile(src[..., ch][ms_], q), _np.percentile(ref[..., ch][mr_], q))
        col = Image.fromarray(o.clip(0, 255).astype(_np.uint8))
    A.paste(col, (c * T, r * T)); AN.paste(Image.open(f'/tmp/muv_n{l}.png').convert('RGB'), (c * T, r * T))
    d = res[l]; u = d['uv']
    d['uv'] = [round(((c + u[i]) / 3 if i % 2 == 0 else (1 - (r + 1) / 2) + u[i] / 2) * 65535) for i in range(len(u))]
A.save(os.path.join(JEU, 'tex3d', 'mont_c.jpg'), quality=86); AN.save(os.path.join(JEU, 'tex3d', 'mont_n.jpg'), quality=90)
json.dump(res, open(os.path.join(JEU, 'mont3d.json'), 'w'), separators=(',', ':'))
print('ATLAS', A.size)
