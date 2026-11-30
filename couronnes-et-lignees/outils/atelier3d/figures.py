"""Figures Mixamo des scènes d'événements (chaîne de Bannières : bannieres/outils/studio).
python3 figures.py  →  figures.js (SPRCL : planches WebP, point d'appui, pixels par unité), lu par rendre.py.
Ne sert qu'à l'atelier : le jeu ne contient que les scènes déjà rendues (WebP)."""
import asyncio, os, sys, base64, io, json, shutil, subprocess
from PIL import Image, ImageEnhance
def aviver(im):  # les rendus bruts sont ternes : couleurs relevées (Bannières fait ×1,4 + contour ; ici sans contour)
    r, g, b, a = im.split(); rgb = ImageEnhance.Contrast(ImageEnhance.Color(Image.merge('RGB', (r, g, b))).enhance(1.4)).enhance(1.06); return Image.merge('RGBA', (*rgb.split(), a))
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.abspath(os.path.join(ICI, '..', '..', '..'))
sys.path.insert(0, os.path.join(RACINE, 'bannieres', 'outils', 'studio')); _av = sys.argv; sys.argv = ['studio.py', '/tmp']; import studio as _s; sys.argv = _av
from playwright.async_api import async_playwright
T3D = os.environ.get('T3D', '/home/claude/t3d'); PORT = int(os.environ.get('PORT', 8842))  # serveur à soi (le 8765 de srv.sh peut servir un autre dossier)
# id : (cadre l, h, unités du monde sur la hauteur) — monture : cadre du studio ×1,5 ; à pied : 2,35 u comme Bannières
A_PIED = ['croise', 'archer', 'cl_dame', 'cl_dame_b', 'cl_noble', 'cl_noble_r', 'cl_bourgeois', 'cl_bourgeoise', 'cl_pretre']  # écartés : piquier et moine (bâton mal placé), brute (trop orque)
MONTES = ['cavalier', 'h_chevalier', 'h_clerc']
async def main():
    _s.page(); shutil.copy(os.path.join(ICI, 'figures_studio.js'), os.path.join(T3D, 'cl_figures.js'))
    html = open(os.path.join(T3D, 'bs_studio.html')).read().replace('src="bs_studio.js"', 'src="cl_figures.js"')
    html = html.replace('<script type="module" src="cl_figures.js"></script>', '<script type="module">import "./bs_studio.js";import "./cl_figures.js";</script>')
    open(os.path.join(T3D, 'cl_figures.html'), 'w').write(html)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=T3D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); await asyncio.sleep(1)
    ids = sys.argv[1].split(',') if len(sys.argv) > 1 else A_PIED + MONTES
    FJ = os.path.join(ICI, 'figures.js'); res = {}
    if len(sys.argv) > 1 and os.path.exists(FJ): t = open(FJ).read(); res = json.loads(t[t.index('var SPRCL=') + 10:t.rindex(';')])
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 400, 'height': 400}); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.goto(f'http://127.0.0.1:{PORT}/cl_figures.html', timeout=120000)
        info = await pg.evaluate("()=>new Promise(r=>{const f=()=>window.studioPret?window.studioPret.then(r):setTimeout(f,100);f();})")
        for cid in ids:
            if cid in info['q']: fw, fh, u = info['q'][cid]; fw, fh = int(fw * 1.5), int(fh * 1.5)
            else: fw, fh, u = 280, 280, 2.35
            fr = await pg.evaluate("([id,o])=>rendreCreature(id,o)", [cid, {'fw': fw, 'fh': fh, 'u': u, 'anims': [('idle', 'idle', [0, .3, .6])]}])
            ims = [aviver(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA')) for d in fr['idle']]
            bb = None
            for im in ims:
                q = im.getbbox()
                if q: bb = q if bb is None else (min(bb[0], q[0]), min(bb[1], q[1]), max(bb[2], q[2]), max(bb[3], q[3]))
            x0, y0, x1, y1 = bb; x1 += 1; y1 += 1
            a = ims[0].split()[3].load(); yb = max(y for y in range(fh) for x in range(fw) if a[x, y] > 40)
            xs = [x for y in range(max(0, yb - 6), yb + 1) for x in range(fw) if a[x, y] > 40]; ax = (min(xs) + max(xs)) / 2
            w, h = x1 - x0, y1 - y0; sheet = Image.new('RGBA', (w * len(ims), h))
            for k, im in enumerate(ims): sheet.alpha_composite(im.crop((x0, y0, x1, y1)), (k * w, 0))
            buf = io.BytesIO(); sheet.save(buf, 'WEBP', quality=86, method=6)
            res[cid] = {'w': w, 'h': h, 'ax': round(ax - x0, 1), 'ay': yb - y0, 'n': {'idle': len(ims)}, 'pxu': round(fh / u, 1), 'img': 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()}
            print(cid, w, h, len(buf.getvalue()) // 1024, 'Ko', err[-1:] if err else '')
        await b.close()
    srv.terminate()
    open(os.path.join(ICI, 'figures.js'), 'w').write('// Généré par figures.py (personnages Mixamo de Valdragon, studio de Bannières)\nvar SPRCL=' + json.dumps(res, separators=(',', ':')) + ';\n')
    print('figures.js', os.path.getsize(os.path.join(ICI, 'figures.js')) // 1024, 'Ko')
asyncio.run(main())
