import asyncio,sys,os
sys.path.insert(0,'/home/claude/gameclaude/outils-communs')
from atelier import serveur,navigateur,page,attendre,avancer
from playwright.async_api import async_playwright
async def main():
    out,port,fac=sys.argv[1],int(sys.argv[2]),sys.argv[3]
    base=serveur('/home/claude/gameclaude/bannieres/jeu',port)
    async with async_playwright() as p:
        nav=await navigateur(p);pg=await page(nav,base+'index.html?graine=7&taille=54&q3d=2'+os.environ.get('XP',''),1280,800,figer=12345)
        await attendre(pg,"typeof ECRAN!=='undefined'&&ECRAN==='aventure'&&(!V.m3||R3.actif)",delai=240)
        r=await pg.evaluate("(f)=>{const h=herosDe(0)[0];const v=G.objs.find(o=>o.t==='ville');v.fac=f;combatInteractif({heros:h,armee:h.armee,joueur:0},{heros:null,armee:pileMonstre({cre:'squelette',n:20}),joueur:-1},{terrain:'herbe',ville:v});return v.fac}",fac)
        print(r)
        await avancer(pg,60,100)
        await pg.screenshot(path=out,quality=90,type='jpeg')
        await nav.close()
asyncio.run(main())
