#!/usr/bin/env python3
"""Construit Écluse n°3 en une seule page hors ligne : build/ecluse3.html (scripts et images intégrés, polices intégrées).
Usage : python3 enquete/jeu/build.py [sortie.html]
Images attendues dans enquete/jeu/img/ : <lieu>.jpg (décors repeints) et p_<perso>.webp (portraits) — voir outils/README.
"""
import base64, os, re, subprocess, sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
SORTIE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ICI, '..', 'build', 'ecluse3.html')

html = open(os.path.join(ICI, 'index.html'), encoding='utf-8').read()
imgs = {}
dimg = os.path.join(ICI, 'img')
for f in sorted(os.listdir(dimg)):
    nom, ext = os.path.splitext(f)
    if ext not in ('.jpg', '.webp', '.png'):
        continue
    mime = {'.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png'}[ext]
    imgs[nom] = 'data:%s;base64,%s' % (mime, base64.b64encode(open(os.path.join(dimg, f), 'rb').read()).decode())
images_js = 'const IMAGES=' + '{' + ','.join('%r:%r' % (k, v) for k, v in imgs.items()) + '};'
tk = open(os.path.join(RACINE, 'outils-communs', 'testkit.js'), encoding='utf-8').read()
tk = re.sub(r'^export ', '', tk, flags=re.M)
morceaux = [images_js, tk] + [open(os.path.join(ICI, f), encoding='utf-8').read() for f in ('regles.js', 'contenu.js', 'jeu.js')]
scripts = ''.join('<script>\n%s\n</script>\n' % m.replace('</script', '<\\/script') for m in morceaux)
html = html.replace('<!--SCRIPTS-->', scripts)
os.makedirs(os.path.dirname(os.path.abspath(SORTIE)), exist_ok=True)
open(SORTIE, 'w', encoding='utf-8').write(html)
r = subprocess.run([sys.executable, os.path.join(RACINE, 'outils-communs', 'polices.py'), SORTIE], capture_output=True, text=True)
print(r.stdout.strip()[-300:], r.stderr.strip()[-300:])
print('construit', SORTIE, '%.2f Mo' % (os.path.getsize(SORTIE) / 1e6), len(imgs), 'images')
