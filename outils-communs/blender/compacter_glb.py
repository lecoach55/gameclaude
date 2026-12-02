# Compacte un modèle GLB pour un rendu 3D en temps réel dans un jeu (à exécuter DANS Blender, par exemple via le pont MCP
# execute_blender_code en envoyant ce fichier suivi d'un appel à compacter(...)).
# - fige la pose (modificateurs d'armature appliqués), supprime armatures et animations
# - retire les objets nommés dans `retirer` (sous-chaînes)
# - décime jusqu'à `tris` triangles environ (tris=10**9 : sans décimer — indispensable pour les modèles Tripo, aux UV
#   en mille morceaux que la décimation transforme en bruit), réduit les textures à `tex` px
# - pose les pieds à l'origine (centre XY du modèle), hauteur ramenée à 1 unité, sans rotation
# - exporte un GLB (textures WebP (garde la transparence des capes, plumes…)) et renvoie un résumé
# ATTENTION : vider() efface toute la scène ouverte (objets, maillages, matériaux, images) : à lancer dans un Blender
# sans travail en cours non enregistré.
import bpy, os, math, mathutils

def vider():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.actions, bpy.data.armatures):
        for x in list(coll): coll.remove(x)

def _tris(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)

def compacter(src, dst, tris=14000, tex=1024, retirer=(), redresser_x=0.0, repos=True):
    vider()
    bpy.ops.import_scene.gltf(filepath=src)
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and any(r in o.name for r in retirer):
            bpy.data.objects.remove(o, do_unlink=True)
    for o in list(bpy.data.objects):
        if o.type not in ('MESH', 'ARMATURE', 'EMPTY'):
            bpy.data.objects.remove(o, do_unlink=True)
    # formes d'affichage des os (« Icosphere » créée par l'importeur glTF) et maillages cachés au rendu : écartés
    formes = {pb.custom_shape for o in bpy.data.objects if o.type == 'ARMATURE' for pb in o.pose.bones if pb.custom_shape}
    ms = [o for o in bpy.data.objects if o.type == 'MESH' and o not in formes and not o.hide_render]
    if repos:   # comme planche_sprites.py sans --anim : squelette en position de liaison, aucune action
        for ar in [o for o in bpy.data.objects if o.type == 'ARMATURE']:
            if ar.animation_data:
                ar.animation_data.action = None
                for tr in ar.animation_data.nla_tracks: tr.mute = True
            for pb in ar.pose.bones:
                pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0); pb.rotation_euler = (0, 0, 0); pb.scale = (1, 1, 1)
        bpy.context.scene.frame_set(0)
    dg = bpy.context.evaluated_depsgraph_get()
    # maillages évalués (pose figée, modificateurs appliqués) en coordonnées du monde
    neufs = []
    for o in ms:
        ev = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
        me.transform(o.matrix_world)
        n = bpy.data.objects.new(o.name + '_f', me)
        bpy.context.scene.collection.objects.link(n)
        neufs.append(n)
    for o in list(bpy.data.objects):
        if o not in neufs: bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    if redresser_x:
        R = mathutils.Matrix.Rotation(math.radians(redresser_x), 4, 'X')
        for o in neufs: o.data.transform(R)
    # une seule carte UV : les modèles Tripo exportés par Sketchfab en ont plusieurs (texCoord 1, 2), devenues du bruit
    # après décimation (métal moucheté de noir) ; toutes les textures lisent alors la première
    for o in neufs:
        uv = o.data.uv_layers
        while len(uv) > 1: uv.remove(uv[len(uv) - 1])
    for mt in bpy.data.materials:
        if mt.use_nodes:
            for n in list(mt.node_tree.nodes):
                if n.type == 'UVMAP': n.uv_map = ''
    avant = _tris(neufs)
    # décimation proportionnelle
    if avant > tris:
        r = tris / avant
        for o in neufs:
            m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = max(.02, r); m.use_collapse_triangulate = True
            bpy.context.view_layer.objects.active = o
            with bpy.context.temp_override(object=o, active_object=o):
                bpy.ops.object.modifier_apply(modifier='dec')
    # cadrage : pieds à l'origine, hauteur 1
    lo = mathutils.Vector((1e9,) * 3); hi = mathutils.Vector((-1e9,) * 3)
    for o in neufs:
        for v in o.data.vertices:
            lo = mathutils.Vector(map(min, lo, v.co)); hi = mathutils.Vector(map(max, hi, v.co))
    h = max(1e-6, hi.z - lo.z)
    T = mathutils.Matrix.Scale(1 / h, 4) @ mathutils.Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))
    for o in neufs: o.data.transform(T)
    # textures
    for im in bpy.data.images:
        if im.size[0] > tex or im.size[1] > tex:
            k = tex / max(im.size[0], im.size[1])
            im.scale(max(1, int(im.size[0] * k)), max(1, int(im.size[1] * k)))
    apres = _tris(neufs)
    for o in bpy.data.objects: o.select_set(o in neufs)
    bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', use_selection=True, export_image_format='WEBP',
                              export_image_quality=82, export_animations=False, export_apply=True)
    return {'src': os.path.basename(src), 'tris': [avant, apres], 'h_orig': round(h, 3),
            'larg': [round((hi.x - lo.x) / h, 3), round((hi.y - lo.y) / h, 3)], 'ko': os.path.getsize(dst) // 1024,
            'objets': len(neufs)}
