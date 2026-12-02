# Retouches du 02/12 (reproductibles) : python3 retouches_0212.py neige|sable|puits|rochers|pieds|touffes|piles|tourmage|roclave|eaux|dilater (essayé le 02/12 : gain invisible, +1 Mio de page — non appliqué)
#  neige   : sol de neige ambientCG Snow014 (CC0) — télécharger d'abord :
#            curl -sL -A valdragon-asset-tool/1.0 "https://ambientcg.com/get?file=Snow014_1K-JPG.zip" -o /tmp/s.zip && unzip -o /tmp/s.zip -d /tmp/Snow014
#            couleur × occlusion (ombres bleutées), moyenne ramenée à 214 puis ×(.91,.92,.95) ; relief = NormalGL 256 px
#  sable   : vaguelettes adoucies à 60 % autour d'un flou de 10 px (couleur et relief) — à appliquer UNE fois après tex3d.py
#  puits   : eau du puits rendue très sombre, tuiles moins orange (jeu/imp/lv_puits.webp, après lieux_peints2.py)
#  rochers : ombres relevées (plus de trous noirs) et bleutées sur roc_* sauf lave (après rochers_peints.py ROC2=1)
import sys,os,glob,numpy as np
from PIL import Image,ImageFilter
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../jeu')
def neige(src='/tmp/Snow014'):
    c=np.asarray(Image.open(f'{src}/Snow014_1K-JPG_Color.jpg').convert('RGB').resize((512,512),Image.LANCZOS),dtype=np.float32)/255
    a=np.asarray(Image.open(f'{src}/Snow014_1K-JPG_AmbientOcclusion.jpg').convert('L').resize((512,512),Image.LANCZOS),dtype=np.float32)[...,None]/255
    r=c*(a+(1-a)*np.array([.62,.7,.86]))*.93*255;r=r*(214/r.mean());r[...,2]*=1.03;r*=np.array([.91,.92,.95])
    Image.fromarray(np.clip(r,0,255).astype(np.uint8)).save(f'{J}/tex3d/sol_neige.jpg',quality=82,optimize=True)
    Image.open(f'{src}/Snow014_1K-JPG_NormalGL.jpg').convert('RGB').resize((256,256),Image.LANCZOS).save(f'{J}/tex3d/sol_neige_n.jpg',quality=80,optimize=True)
def sable():
    p=f'{J}/tex3d/sol_sable.jpg';im=Image.open(p).convert('RGB');W=im.width;t=Image.new('RGB',(W*3,W*3))
    for i in range(3):
        for k in range(3):t.paste(im,(k*W,i*W))
    b=np.asarray(t.filter(ImageFilter.GaussianBlur(10)),dtype=np.float32)[W:2*W,W:2*W];a=np.asarray(im,dtype=np.float32)
    Image.fromarray(np.clip(b+(a-b)*.6,0,255).astype(np.uint8)).save(p,quality=82,optimize=True)
    n=f'{J}/tex3d/sol_sable_n.jpg';a=np.asarray(Image.open(n).convert('RGB'),dtype=np.float32);a[...,:2]=128+(a[...,:2]-128)*.6
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(n,quality=80,optimize=True)
def puits():
    p=f'{J}/imp/lv_puits.webp';a=np.asarray(Image.open(p).convert('RGBA'),dtype=np.float32);r,g,b=a[...,0].copy(),a[...,1].copy(),a[...,2].copy()
    eau=(b>r*1.35)&(g>r*1.2)&(a[...,3]>10);k=np.clip((r+g+b)/765,0,1)
    a[...,0]=np.where(eau,10+k*30,r);a[...,1]=np.where(eau,16+k*38,g);a[...,2]=np.where(eau,20+k*42,b)
    toit=(r>g*1.25)&(r>b*1.5)&~eau;gr=(r+g+b)/3
    for c in range(3):a[...,c]=np.where(toit,a[...,c]*.75+gr*.25,a[...,c])
    a[...,0]=np.where(toit,a[...,0]*.88,a[...,0]);Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(p,'WEBP',quality=88)
def rochers():
    for f in sorted(glob.glob(f'{J}/imp/roc_*.webp')):
        if os.path.basename(f)[5]=='l':continue
        a=np.asarray(Image.open(f).convert('RGBA'),dtype=np.float32);l=a[...,:3].mean(2,keepdims=True)
        l2=np.where(l<80,l+34*(1-l/80),l);a[...,:3]*=l2/np.maximum(l,1);k=np.clip((80-l)/80,0,1)[...,0];a[...,2]+=6*k;a[...,0]-=2*k
        Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f,'WEBP',quality=86,method=6)
def pieds():
    """buissons et arbustes de la carte : bas fondu et irrégulier (plus de bord coupé à plat), pied assombri (graphiste 02/12)"""
    rng=np.random.default_rng(5)
    for f in sorted(glob.glob(f'{J}/imp/buisson_*_h.webp')+glob.glob(f'{J}/imp/arbuste_*_h.webp')):
        a=np.asarray(Image.open(f).convert('RGBA'),dtype=np.float32);H,W=a.shape[:2];ymax=np.where(a[...,3].max(1)>20)[0].max();band=H*.13
        n=np.interp(np.arange(W),np.linspace(0,W,9),rng.random(9));n2=np.interp(np.arange(W),np.linspace(0,W,25),rng.random(25))
        cut=ymax-band*(.25+.55*n+.2*n2);y=np.arange(H)[:,None];k=np.clip((cut[None,:]-y)/(H*.05),0,1);a[...,3]*=k
        d=np.clip(1-(cut[None,:]-y)/(H*.12),0,1)*k;a[...,:3]*=(1-.35*d)[...,None]
        Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f,'WEBP',quality=86,method=6)
def touffes():
    """touffes d'herbe de la carte : vert pomme → olive (comme le sol), fleurs moins vives (graphiste 02/12)"""
    for f in sorted(glob.glob(f'{J}/imp/touffe_*_h.webp')):
        a=np.asarray(Image.open(f).convert('RGBA'),dtype=np.float32);c=a[...,:3];l=c.mean(2,keepdims=True)
        c=l+(c-l)*.7;c*=np.array([.86,.82,.66]);a[...,:3]=c
        Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f,'WEBP',quality=88,method=6)
def piles():
    """tas de gemmes, soufre et cristal : couleurs « bonbon » → pierres précieuses plus profondes (saturation ×0,72, valeur ×0,86 sur les pixels saturés)"""
    for n,ks,kv in (('gemmes',.72,.84),('soufre',.68,.9),('cristal',.8,.88)):
        f=f'{J}/imp/lv_pile_{n}.webp';im=Image.open(f).convert('RGBA');a=np.asarray(im,dtype=np.float32)
        h,sat,v=[np.asarray(x,dtype=np.float32) for x in im.convert('RGB').convert('HSV').split()]
        m=np.clip((sat/255-.35)/.2,0,1);sat2=sat*(1-m*(1-ks));v2=v*(1-m*(1-kv))
        rgb=np.asarray(Image.merge('HSV',[Image.fromarray(x.astype(np.uint8)) for x in (h,np.clip(sat2,0,255),np.clip(v2,0,255))]).convert('RGB'),dtype=np.float32)
        a[...,:3]=rgb;Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f,'WEBP',quality=88,method=6)
def tourmage():
    """tour de mage du Bastion : toit violet vif → ardoise violacée (saturation ×0,5 sur le toit)"""
    f=f'{J}/imp/mv_v_tourmage.webp';im=Image.open(f).convert('RGBA');a=np.asarray(im,dtype=np.float32)
    h,sat,v=[np.asarray(x,dtype=np.float32) for x in im.convert('RGB').convert('HSV').split()]
    m=((h>175)&(h<235)&(sat>30)).astype(np.float32)
    sat2=sat*(1-.55*m);v2=v*(1-.15*m)
    rgb=np.asarray(Image.merge('HSV',[Image.fromarray(x.astype(np.uint8)) for x in (h,np.clip(sat2,0,255),np.clip(v2,0,255))]).convert('RGB'),dtype=np.float32)
    a[...,:3]=rgb;Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f,'WEBP',quality=88,method=6)
def roclave():
    """rochers de lave : filets orange moins vifs (« cookies au néon », graphiste 02/12) — luminance des veines ×0,62"""
    for f in sorted(glob.glob(f'{J}/imp/roc_?l_h.webp')):
        a=np.asarray(Image.open(f).convert('RGBA'),dtype=np.float32);r,g,b=a[...,0],a[...,1],a[...,2]
        m=np.clip(((r-b)-60)/60,0,1)*np.clip((r-g-20)/40,0,1)
        for c in range(3):a[...,c]=a[...,c]*(1-.38*m)
        Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f,'WEBP',quality=86,method=6)
def eaux():
    """fontaine et flacon de mercure : turquoise « piscine » → eau plus profonde et moins saturée"""
    for n,ks,kv in (('fontaine',.55,.72),('pile_mercure',.6,.82)):
        f=f'{J}/imp/lv_{n}.webp';im=Image.open(f).convert('RGBA');a=np.asarray(im,dtype=np.float32)
        h,sat,v=[np.asarray(x,dtype=np.float32) for x in im.convert('RGB').convert('HSV').split()]
        m=((h>100)&(h<160)&(sat>70)).astype(np.float32)
        rgb=np.asarray(Image.merge('HSV',[Image.fromarray(x.astype(np.uint8)) for x in (h,np.clip(sat*(1-m*(1-ks)),0,255),np.clip(v*(1-m*(1-kv)),0,255))]).convert('RGB'),dtype=np.float32)
        a[...,:3]=rgb;Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f,'WEBP',quality=88,method=6)
def dilater(motif='*'):
    """couleur étendue sous les zones transparentes des imposteurs (8 px) : plus de liseré sombre aux bords découpés ni de halo noir dans les mipmaps"""
    from PIL import ImageFilter
    for f in sorted(glob.glob(f'{J}/imp/{motif}.webp')):
        im=Image.open(f).convert('RGBA');a=np.asarray(im,dtype=np.float32);al=a[...,3:]/255
        if (al<.99).mean()<.01:continue
        rgb=a[...,:3]*(al>.5);w=(al[...,0]>.5).astype(np.float32)
        acc=rgb.copy();wa=w.copy()
        for k in range(4):
            r=2**k
            # diffusion simple : moyenne des voisins pondérée par le poids
            for dy,dx in ((r,0),(-r,0),(0,r),(0,-r)):
                sh=np.roll(np.roll(acc,dy,0),dx,1);sw=np.roll(np.roll(wa,dy,0),dx,1)
                m=(wa==0)&(sw>0);acc[m]=sh[m];wa[m]=1
        out=a.copy();keep=al[...,0]>.5;out[...,:3]=np.where(keep[...,None],a[...,:3],acc)
        Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(f,'WEBP',quality=88,method=6,exact=True)
if __name__=='__main__':
    for q in sys.argv[1:]:
        n,_,arg=q.partition(':');globals()[n](*([arg] if arg else []));print('fait',q)
