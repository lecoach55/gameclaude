import asyncio,sys,base64
sys.path.insert(0,'/home/claude/gameclaude/outils-communs')
from atelier import serveur,navigateur,page
from playwright.async_api import async_playwright
async def main():
    base=serveur('/home/claude/gameclaude/bannieres/jeu',8872)
    async with async_playwright() as p:
        nav=await navigateur(p);pg=await page(nav,base+'index.html',1440,900)
        await pg.wait_for_timeout(1500)
        d=await pg.evaluate("()=>document.getElementById('fondAccueil').toDataURL('image/png')")
        open('/tmp/s20/fond.png','wb').write(base64.b64decode(d.split(',')[1]))
        await nav.close()
asyncio.run(main())
