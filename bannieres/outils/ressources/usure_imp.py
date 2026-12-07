"""07/12 : « usure » des bâtiments pré-rendus (Blender) pour qu'ils fassent moins carton-pâte :
taches de salissure à plusieurs échelles, désaturation légère, occlusion de contact près des bords, pied assombri ;
scierie : ruisseau recoloré à la teinte de l'eau du jeu et bouts effilochés.
mv_* : maisons des villes (colombages, greniers, marchés, tours de mage, huttes, cabanes).
Part toujours des images propres rangées dans outils/ressources/lv_propres (relancer ne cumule pas).
Usage : python3 usure_imp.py   (écrit jeu/imp/lv_*.webp)"""
import os,numpy as np
from PIL import Image,ImageFilter
ICI=os.path.dirname(os.path.abspath(__file__));SRC=os.path.join(ICI,'lv_propres');DST=os.path.join(ICI,'../../jeu/imp')
def bruit(rng,h,w,s):
    n=rng.random((h//s+3,w//s+3)).astype(np.float32)
    im=Image.fromarray((n*255).astype(np.uint8)).resize(((w//s+3)*s,(h//s+3)*s),Image.BICUBIC)
    return np.asarray(im).astype(np.float32)[:h,:w]/255
def user(nom,force=1.):
    im=Image.open(os.path.join(SRC,nom+'.webp')).convert('RGBA');a=np.asarray(im).astype(np.float32)/255;h,w=a.shape[:2]
    rng=np.random.default_rng(sum(map(ord,nom)))
    rgb=a[...,:3].copy();al=a[...,3].copy()
    n=bruit(rng,h,w,18)*.55+bruit(rng,h,w,6)*.3+bruit(rng,h,w,2)*.15
    lum=rgb.mean(2,keepdims=True);k=(n-.5)[...,None]
    rgb=rgb*(1+k*.42*force)
    sale=np.clip((.55-n)*2.2,0,1)[...,None]*(1-lum)*.55*force
    rgb=rgb*(1-sale)+np.array([.18,.14,.1])*sale
    g=rgb.mean(2,keepdims=True);rgb=g+(rgb-g)*(1-.2*force)
    ae=np.asarray(Image.fromarray((al*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255
    rgb*=(1-.28*force+.28*force*np.clip((ae-.35)/.5,0,1))[...,None]
    yy=np.linspace(0,1,h)[:,None,None];rgb*=1-.18*force*np.clip((yy-.7)/.3,0,1)
    if nom=='lv_scierie':  # ruisseau : bleu vif → eau sombre du jeu, bouts effilochés
        b=a[...,:3];m=np.clip((b[...,2]-b[...,0]-.2)*5,0,1)*np.clip((b[...,1]-b[...,0]-.1)*6,0,1)
        eau=np.array([.13,.24,.27])*(.8+.4*n[...,None])
        rgb=rgb*(1-m[...,None])+eau*m[...,None]
        ys,xs=np.nonzero(m>.5)
        if len(xs):
            # distance le long du ruisseau (direction principale) : on efface les deux bouts avec un bord bruité
            P=np.stack([xs,ys],1).astype(np.float32);c=P.mean(0);u,s,vt=np.linalg.svd(P-c,full_matrices=False);d=vt[0]
            X,Y=np.meshgrid(np.arange(w),np.arange(h));t=(X-c[0])*d[0]+(Y-c[1])*d[1];tt=(P-c)@d;t0,t1=tt.min(),tt.max()
            bord=np.minimum(t-t0,t1-t)/max(1.,(t1-t0))+ (n-.5)*.18
            al=np.where(m>.05,al*np.clip(bord*5.5,0,1),al)
    if nom.startswith('mv_v_tourmage'):  # fenêtres blanches (trous « carton ») → vitre chaude sombre, l’orbe du sommet gardé
        b0=a[...,:3];lum0=b0.mean(2);sat=b0.max(2)-b0.min(2);yy2=np.linspace(0,1,h)[:,None]
        m=((lum0>.8)&(sat<.12)&(yy2>.16)&(al>.5)).astype(np.float32)
        m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)/255
        rgb=rgb*(1-m[...,None])+np.array([.62,.42,.2])*m[...,None]
    out=np.concatenate([np.clip(rgb,0,1),al[...,None]],2)
    Image.fromarray((out*255).astype(np.uint8),'RGBA').save(os.path.join(DST,nom+'.webp'),quality=88,method=6)
if __name__=='__main__':
    for f in sorted(os.listdir(SRC)):
        if f.endswith('.webp'):user(f[:-5],.75 if f in('lv_artefact.webp','lv_obelisque.webp') else .85 if f.startswith('mv_') else 1.);print('usé',f)
