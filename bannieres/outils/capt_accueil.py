# Ville 3D de l'accueil (sans titre ni assombrissement) → PNG 1613×1008 : python3 capt_accueil.py sortie.png ; redimensionner en 1440×900 pour jeu/tex3d/accueil.jpg
import asyncio,sys,base64
sys.path.insert(0,'/home/claude/gameclaude/outils-communs')
from atelier import serveur,navigateur,page
from playwright.async_api import async_playwright
async def main():
    base=serveur('/home/claude/gameclaude/bannieres/jeu',8872)
    async with async_playwright() as p:
        nav=await navigateur(p);pg=await page(nav,base+'index.html',1440,900)
        await pg.wait_for_timeout(30000)
        d=await pg.evaluate("()=>V.acc3.c.toDataURL('image/png')")
        open(sys.argv[1] if len(sys.argv)>1 else '/tmp/fond.png','wb').write(base64.b64decode(d.split(',')[1]))
        await nav.close()
asyncio.run(main())
