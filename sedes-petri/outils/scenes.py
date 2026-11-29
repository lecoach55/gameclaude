# Planche des 30 scènes d'événements (art.js seul, sans partie) : pour juger le dessin d'un coup d'œil.
# usage : PORT=8891 python3 scenes.py sortie.png [graine] [largeur]
#   JEU=autre/dossier/jeu pour photographier une autre version (avant/après).
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../outils-communs'))
from atelier import serveur
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else 'scenes.png'
GR = int(sys.argv[2]) if len(sys.argv) > 2 else 3
LARG = int(sys.argv[3]) if len(sys.argv) > 3 else 660
JEU = os.environ.get('JEU') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../jeu')
CLES = ['church', 'crown', 'swords', 'ship', 'plague', 'fire', 'miracle', 'rome', 'scroll', 'coins', 'tower', 'book', 'people', 'snow', 'cross',
        'keys', 'star', 'mitres', 'horse', 'procession', 'conclave', 'castle', 'monastery', 'harvest', 'bishop', 'wedding', 'forest', 'city', 'ruins', 'tomb']
PAGE = """<!doctype html><meta charset=utf-8><style>body{margin:0;background:#2a1a0c;display:grid;grid-template-columns:repeat(2,%dpx);gap:6px;padding:6px;font:12px sans-serif;color:#f4e6c4}
.c{position:relative;width:%dpx;aspect-ratio:3/1;overflow:hidden}.c svg{position:absolute;inset:0}.c b{position:absolute;left:4px;top:2px;background:#000a;padding:0 4px;z-index:2}</style>
<body><script src="art.js"></script><script src="scenes.js"></script><script>
const K=%s; let t=performance.now();
document.body.innerHTML=K.map((k,i)=>`<div class=c><b>${k}</b>${sceneSVG(k,%d+i*7)}</div>`).join('');
document.title='ok '+(performance.now()-t).toFixed(1);
</script>"""
async def main():
    open(os.path.join(JEU, '_scenes.html'), 'w').write(PAGE % (LARG, LARG, CLES, GR))
    base = serveur(JEU, int(os.environ.get('PORT', '8771')))
    try:
        async with async_playwright() as p:
            nav = await p.chromium.launch(args=['--no-sandbox'])
            pg = await nav.new_page(viewport={'width': LARG * 2 + 18, 'height': 800}); err = []
            pg.on('pageerror', lambda e: err.append(str(e)))
            await pg.goto(base + '_scenes.html'); await pg.wait_for_timeout(800)
            print(await pg.title(), 'ms pour 30 scènes', 'ERREURS' if err else '', err)
            await pg.screenshot(path=OUT, full_page=True); await nav.close()
    finally:
        os.remove(os.path.join(JEU, '_scenes.html'))
    print('planche →', OUT)
asyncio.run(main())
