# Regroupe jeu/tex3d/*.jpg|*.webp dans jeu/tex3d.js (TEX3D[nom] = adresse data:) et jeu/tex3d/*.json dans TEX3D_META.
import os, json, base64
J = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../jeu')); D = os.path.join(J, 'tex3d')
tex, meta = {}, {}
for f in sorted(os.listdir(D)):
    n, e = os.path.splitext(f)
    if e in ('.jpg', '.webp'): tex[n] = 'data:image/%s;base64,' % ('jpeg' if e == '.jpg' else 'webp') + base64.b64encode(open(os.path.join(D, f), 'rb').read()).decode()
    elif e == '.json': meta[n] = json.load(open(os.path.join(D, f)))
s = 'const TEX3D = ' + json.dumps(tex) + ';'
if meta: s += '\nconst TEX3D_META = ' + json.dumps(meta, separators=(',', ':')) + ';'
open(os.path.join(J, 'tex3d.js'), 'w').write(s)
print(len(tex), 'textures,', len(meta), 'méta,', os.path.getsize(os.path.join(J, 'tex3d.js')), 'octets')
