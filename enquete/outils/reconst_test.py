"""Test du carnet : règle de trois du tableau en liège et reconstitution à trous (réponse fausse puis juste).
Usage : python3 outils/reconst_test.py"""
import asyncio, os, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type=='error' and errs.append(m.text))
        await pg.goto('file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'build', 'ecluse3.html'))); await pg.wait_for_timeout(500)
        await pg.evaluate("""()=>{const J=window.__jeu; J.G=nouvellePartie({esprit:4,ame:3,chair:3,geste:2},'deduction'); const G=J.G; G.pv=5;G.mo=5; G.f.iris=1; G.f.corps_vu=1; G.f.marthe_parle=1; G.f.sait_morel=1;
          ['noyade','montre','chaine','sas_nuit','graisse','lumiere','confession','enveloppe'].forEach((k,i)=>G.ind[k]=i+1); J.lance(true); G.dial=null; majHud();}""")
        await pg.click('text=Carnet'); await pg.wait_for_timeout(300)
        # tableau : 3 justes + 1 faux
        for k,v in [('graisse','marthe'),('lumiere','marthe'),('enveloppe','morel'),('chaine','marthe')]:
            await pg.select_option(f'select[data-tag={k}]', v); await pg.wait_for_timeout(150)
        print('confirmés', await pg.evaluate("Object.keys(window.__jeu.G.tagsOk||{})"))
        # reconstitution : 2 fausses puis juste
        rep = ['1 h 20','la Gazette','tout avouer','Marthe Kerjean','décroché la chaîne','Marthe Kerjean','vide le sas','1 h 47']
        faux = list(rep); faux[6]='remplit le sas'; faux[7]='minuit et demi'
        for n,v in enumerate(faux): await pg.select_option(f'select[data-trou="{n}"]', v)
        await pg.click('#b-verif'); await pg.wait_for_timeout(300)
        print(await pg.inner_text('.reconst .verdict'))
        for n,v in enumerate(rep): await pg.select_option(f'select[data-trou="{n}"]', v)
        await pg.click('#b-verif'); await pg.wait_for_timeout(300)
        ok = await pg.evaluate("window.__jeu.G.f.reconst_ok")
        print('reconstitution', 'OK' if ok and not errs else 'ÉCHEC', errs); await b.close()
        sys.exit(0 if ok and not errs else 1)
asyncio.run(main())
