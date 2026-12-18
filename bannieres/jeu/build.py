#!/usr/bin/env python3
"""Assemble le jeu en UNE page autonome (hors ligne) : python3 build.py [sortie.html]"""
import re,sys,os,json
d=os.path.dirname(os.path.abspath(__file__))
html=open(os.path.join(d,'index.html'),encoding='utf-8').read()
import base64 as _b
css=open(os.path.join(d,'style.css'),encoding='utf-8').read()
for _n in ('bois','fond_cre'):css=css.replace('url(tex/'+_n+'.jpg)','url(data:image/jpeg;base64,'+_b.b64encode(open(os.path.join(d,'tex',_n+'.jpg'),'rb').read()).decode()+')')
import subprocess as _sp
# polices du studio intégrées (Cinzel, Alegreya : SIL OFL) — page hors ligne
try:_pol=_sp.run([sys.executable,os.path.join(d,'..','..','studio','ressources','polices','polices.py'),'cinzel,alegreya'],capture_output=True,text=True,check=True).stdout
except Exception as _e:print('polices du studio introuvables (hors du dépôt ?) : page construite sans elles',_e);_pol=''
html=html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+_pol+css+'\n</style>')
def inl(m):
    typ,src=m.group(1) or "",m.group(2)
    code=open(os.path.join(d,src),encoding='utf-8').read().replace('</script','<\\/script')
    return f'<script{typ}>\n/* {src} */\n{code}\n</script>'
html=re.sub(r'<script( type="module")? src="([^"]+)"></script>',inl,html)
import glob,base64
blobs=''.join(f'<script type="text/plain" id="snd-{os.path.basename(f)[:-4]}">'+base64.b64encode(open(f,'rb').read()).decode()+'</script>\n' for f in sorted(glob.glob(os.path.join(d,'snd','*.mp3'))))
blobs+=''.join(f'<script type="text/plain" id="t3-{os.path.basename(f)[:-4]}">'+base64.b64encode(open(f,'rb').read()).decode()+'</script>\n' for f in sorted(glob.glob(os.path.join(d,'tex3d','*.jpg'))))
blobs+=''.join(f'<script type="text/plain" id="i3-{os.path.basename(f)[:-5]}">'+base64.b64encode(open(f,'rb').read()).decode()+'</script>\n' for f in sorted(glob.glob(os.path.join(d,'imp','*.webp'))))
blobs+='<script type="application/json" id="imp-json">'+open(os.path.join(d,'imp','imp.json')).read()+'</script>\n'
if os.path.exists(os.path.join(d,'roc3d.json')):blobs+='<script type="application/json" id="r3d-json">'+open(os.path.join(d,'roc3d.json')).read()+'</script>\n'# 18/12 : vrais rochers 3D (outils/blender/rochers3d.py)
if os.path.exists(os.path.join(d,'mont3d.json')):blobs+='<script type="application/json" id="m3d-json">'+open(os.path.join(d,'mont3d.json')).read()+'</script>\n'# 18/12 : vraies montagnes 3D (outils/blender/montagnes3d.py)
if os.environ.get('APP')=='1':# 02/12 : page de l'APPLICATION Mac (pas de limite de 16 Mio) : créatures 3D en direct (cre3d.js + modèles Sketchfab allégés dans Blender : outils/cre3d/modeles)
    _mods=sorted(glob.glob(os.path.join(d,'..','outils','cre3d','modeles','*.glb')))
    if os.environ.get('APP_SEPARE')=='1':# modèles dans modeles.js à côté de la page (mise à jour de l'application sans les renvoyer)
        _o=sys.argv[1] if len(sys.argv)>1 else os.path.join(d,'..','build','bannieres.html')
        with open(os.path.join(os.path.dirname(os.path.abspath(_o)),'modeles.js'),'w') as _f:
            _f.write('window.C3R={'+','.join(json.dumps(os.path.basename(f)[:-4])+':'+json.dumps(base64.b64encode(open(f,'rb').read()).decode()) for f in _mods)+'};\n')
        blobs+='<script src="modeles.js"></script>\n'
    else:
        blobs+=''.join(f'<script type="text/plain" id="c3r-{os.path.basename(f)[:-4]}">'+base64.b64encode(open(f,'rb').read()).decode()+'</script>\n' for f in _mods)
    blobs+='<script>\n/* cre3d.js */\n'+open(os.path.join(d,'cre3d.js'),encoding='utf-8').read().replace('</script','<\\/script')+'\n</script>\n'
html=html.replace('</body>',blobs+'</body>')
out=sys.argv[1] if len(sys.argv)>1 else os.path.join(d,'..','build','bannieres.html')
os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True)
open(out,'w',encoding='utf-8').write(html)
print(out,len(html.encode())//1024,'Kio')
