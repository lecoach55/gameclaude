#!/usr/bin/env python3
"""Assemble Front d'Acier en UNE page autonome (hors ligne) : python3 build.py [sortie.html]
Scripts, styles, polices (Barlow, SIL OFL), textures, modèles Blender et imposteurs intégrés en base64."""
import base64, glob, os, re, subprocess, sys
d = os.path.dirname(os.path.abspath(__file__))
html = open(os.path.join(d, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(d, 'style.css'), encoding='utf-8').read()
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')
def inl(m):
    code = open(os.path.join(d, m.group(1)), encoding='utf-8').read().replace('</script', '<\\/script')
    return '<script>\n/* ' + m.group(1) + ' */\n' + code + '\n</script>'
html = re.sub(r'<script src="([^"]+)"></script>', inl, html)
blocs = []
for motif in ('img/*.jpg', 'img/*.webp', 'tex/*.jpg', 'mod/*.json', 'mod/*.webp', 'imp/*.webp', 'imp/*.json'):
    for f in sorted(glob.glob(os.path.join(d, motif))):
        rel = os.path.relpath(f, d).replace(os.sep, '/')
        ident = 'r-' + re.sub(r'[/.]', '_', rel)
        data = open(f, 'rb').read()
        contenu = data.decode('utf-8') if f.endswith('.json') else base64.b64encode(data).decode()
        blocs.append(f'<script type="text/plain" id="{ident}">{contenu}</script>')
html = re.sub(r'<body>', lambda m: '<body>\n' + '\n'.join(blocs), html, count=1)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(d, '..', 'build', 'front-dacier.html')
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
open(out, 'w', encoding='utf-8').write(html)
r = subprocess.run([sys.executable, os.path.join(d, '..', '..', 'outils-communs', 'polices.py'), out], capture_output=True, text=True)
print('polices :', (r.stdout or r.stderr).strip().splitlines()[-1:] )
html = open(out, encoding='utf-8').read()
print(out, len(html.encode()) // 1024, 'Kio')
