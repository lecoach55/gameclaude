"""Mesure une fois pour toutes le facteur de taille (k) de chaque créature 3D en direct (même calcul que caler() dans
entry.js : aire de la silhouette de repos = aire de l'image de repos de la planche) et l'inscrit dans CALES d'entry.js,
pour que l'application n'ait plus à le mesurer (4 rendus + readPixels par modèle) au chargement.
Usage : python3 cales.py   (construit la page de l'application dans /tmp/cales, ≈ 2 à 5 min en rendu logiciel)
À relancer après un changement de modèle (modeles/*.glb), de planche (sprites3d.js) ou de pose de repos."""
import asyncio, json, os, re, subprocess, sys
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, '..', '..', '..', 'outils-communs'))
from atelier import serveur, navigateur, page, attendre  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

def inscrire(cales):
    p = os.path.join(ICI, 'entry.js'); s = open(p, encoding='utf-8').read()
    t = 'const CALES = ' + json.dumps(cales, sort_keys=True).replace('"', '').replace(', ', ', ') + ';'
    s = re.sub(r'const CALES = \{[^}]*\};', t, s, count=1)
    open(p, 'w', encoding='utf-8').write(s)

async def main():
    # page construite SANS calages inscrits (sinon on relirait les anciens)
    p = os.path.join(ICI, 'entry.js'); s = open(p, encoding='utf-8').read()
    vide = re.sub(r'const CALES = \{[^}]*\};', 'const CALES = {};', s, count=1); open(p, 'w', encoding='utf-8').write(vide)
    try:
        subprocess.run(['node', 'build.mjs'], cwd=ICI, check=True)
        os.makedirs('/tmp/cales', exist_ok=True)
        subprocess.run(['python3', 'build.py', '/tmp/cales/index.html'], cwd=os.path.join(ICI, '..', '..', 'jeu'), check=True, env=dict(os.environ, APP='1'))
    finally:
        open(p, 'w', encoding='utf-8').write(s)
    base = serveur('/tmp/cales', 8895)
    async with async_playwright() as pw:
        nav = await navigateur(pw); pg = await page(nav, base + 'index.html?graine=7&taille=54', 1280, 800)
        await attendre(pg, "typeof ECRAN!=='undefined'&&ECRAN==='aventure'", delai=600)
        ids = await pg.evaluate("()=>[...document.querySelectorAll('script[id^=c3r-]')].map(e=>e.id.slice(4))")
        await pg.evaluate("async ids=>{await CRE3D.pret;for(const id of ids)await CRE3D.charge(id);}", ids)
        cales = await pg.evaluate("()=>CRE3D.cales()")
        await nav.close()
    inscrire(cales); print(len(cales), 'calages inscrits dans entry.js'); subprocess.run(['node', 'build.mjs'], cwd=ICI, check=True)

asyncio.run(main())
