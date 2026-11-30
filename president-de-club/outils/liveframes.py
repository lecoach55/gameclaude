import asyncio,sys,json
from playwright.async_api import async_playwright
out,HTML=sys.argv[1],sys.argv[2]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        res={}
        for vw,tag in [((1280,900),'d'),((390,844),'m')]:
            pg=await b.new_page(viewport={'width':vw[0],'height':vw[1]},device_scale_factor=2 if tag=='d' else 1);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto('file://'+HTML);await pg.wait_for_timeout(300)
            await pg.evaluate("localStorage.clear();A.create();UI.queue=[];document.getElementById('modal').classList.add('hidden');UI.modalOpen=false;S.autoReport=false;")
            await pg.evaluate("A.play()");await pg.wait_for_timeout(700)
            el=await pg.query_selector('#rsLive');await el.scroll_into_view_if_needed()
            await el.screenshot(path=f'{out}/frame_{tag}.png')
            await pg.evaluate("UI.rep&&UI.rep.live&&liveEnd(UI.rep.live,'2 - 1')");await pg.wait_for_timeout(200)
            await el.screenshot(path=f'{out}/fin_{tag}.png')
            res[tag]=errs
        print(json.dumps(res));await b.close()
asyncio.run(main())
