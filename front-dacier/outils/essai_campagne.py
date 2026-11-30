"""Campagne → attaque d'une province voisine → bataille commandée → retour à la carte ; puis 3 fins de tour.
   python3 outils/essai_campagne.py [page.html]"""
import asyncio, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'outils-communs'))
import atelier
from playwright.async_api import async_playwright
CIBLE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'build', 'front-dacier.html')
OUT = '/tmp/fda_essai'; os.makedirs(OUT, exist_ok=True)
async def main():
    base = atelier.serveur(os.path.dirname(os.path.abspath(CIBLE)), int(os.environ.get('PORT', 8854)))
    err = []
    async with async_playwright() as p:
        nav = await atelier.navigateur(p)
        pg = await atelier.page(nav, base + '/' + os.path.basename(CIBLE), 1280, 800)
        pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.wait_for_timeout(1500)
        await pg.click('#bNouvelle'); await pg.click('#bLancer'); await pg.wait_for_timeout(4000)
        info = await pg.evaluate("""()=>{const G=FDA_UI.etat().G;const A=G.armees.find(a=>a.fac===G.joueur);let P=G.provinces[A.prov];if(!P.voisins.some(i=>G.provinces[i].prop!==G.joueur)){P=G.provinces.find(q=>q.prop===G.joueur&&q.voisins.some(i=>G.provinces[i].prop!==G.joueur));A.prov=P.id;}
          const v=P.voisins.map(i=>G.provinces[i]).find(q=>q.prop!==G.joueur);FDA_UI.clicArmee(A);FDA_UI.envoyer(A,v);return {cible:v.nom,id:v.id,prop:v.prop}}""")
        print('attaque de', info)
        await pg.wait_for_timeout(6000); print('estimation :', await pg.evaluate("()=>(document.getElementById('estim')||{}).textContent")); await pg.screenshot(path=OUT + '/c1_attaque.jpg', quality=80)
        await pg.click('text=Commander la bataille'); await pg.wait_for_timeout(8000)
        await pg.click('#bGo'); await pg.click('#bV4'); await pg.wait_for_timeout(15000)
        await pg.screenshot(path=OUT + '/c2_bataille.jpg', quality=80)
        await pg.evaluate("()=>{const R=FDA.RB.etat();R.B.duree=R.B.t+1}")
        await pg.wait_for_selector('#modal.on', timeout=60000); await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT + '/c3_resultat.jpg', quality=80)
        await pg.click('#modal button'); await pg.wait_for_timeout(4000)
        st = await pg.evaluate("(id)=>{const u=FDA_UI.etat();return {ecran:u.ecran,prop:u.G.provinces[id].prop,journal:u.G.journal[0].t}}", info['id'])
        print('après la bataille', st)
        for k in range(3):
            await pg.click('#bFinTour')
            for _ in range(60):
                await pg.wait_for_timeout(500)
                if await pg.evaluate("()=>document.querySelector('#modal').classList.contains('on')"):
                    b = await pg.query_selector('text=Résolution automatique'); 
                    if b: await b.click()
                    else: await pg.click('#modal button')
                if await pg.evaluate("()=>!document.querySelector('#bFinTour').disabled && !document.querySelector('#modal').classList.contains('on')"): break
        st = await pg.evaluate("()=>{const u=FDA_UI.etat();return {tour:u.G.tour,budget:u.G.budget[u.G.joueur],prov:u.G.provinces.filter(p=>p.prop===u.G.joueur).length}}")
        print('après 3 tours', st)
        await pg.screenshot(path=OUT + '/c4_tour4.jpg', quality=80)
        print('erreurs', len(err), err[:5])
        await nav.close()
asyncio.run(main())
