"""Essai rapide dans Chromium : écran titre, création, réveil ; captures dans /tmp/essai. Usage : python3 outils/essai.py [page] [largeur hauteur]"""
import sys, os, asyncio
from playwright.async_api import async_playwright
PAGE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'build', 'ecluse3.html'))
W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1280, 800)
async def main():
    os.makedirs('/tmp/essai', exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': W, 'height': H})
        err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and err.append(m.text))
        await pg.goto('file://' + PAGE)
        await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/essai/1_titre.png')
        await pg.click('#t-neuf'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/essai/2_creation.png')
        await pg.click('#c-go'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/essai/3_reveil.png')
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/essai/4_zones.png')
        print('erreurs', err)
        await b.close()
asyncio.run(main())
