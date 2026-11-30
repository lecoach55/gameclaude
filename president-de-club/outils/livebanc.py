import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for H in sys.argv[1:]:
            pg=await b.new_page(viewport={'width':1280,'height':900},device_scale_factor=2)
            await pg.goto('file://'+H);await pg.wait_for_timeout(300)
            await pg.evaluate("localStorage.clear();A.create();UI.queue=[];document.getElementById('modal').classList.add('hidden');UI.modalOpen=false;S.autoReport=false;A.play()");await pg.wait_for_timeout(800)
            r=await pg.evaluate("(()=>{const M=UI.rep.live;const t=[];for(let i=0;i<5;i++){const t0=performance.now();liveBg(M);t.push(performance.now()-t0);}t.sort((a,b)=>a-b);const t1=performance.now();for(let i=0;i<300;i++){liveStep(M,1/60);liveDraw(M);}return [t[2],(performance.now()-t1)/300];})()")
            print(H.split('/')[-1],'fond ms %.1f  image ms %.2f'%tuple(r))
        await b.close()
asyncio.run(main())
