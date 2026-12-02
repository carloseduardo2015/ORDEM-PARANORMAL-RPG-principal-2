# Gera texturas raster SEM emenda (tileable) por filtragem espectral: papel envelhecido, couro escuro e grão de filme.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(1913)
def fbm(n,beta,seed,hp=0.0):
    r=np.random.default_rng(seed); w=r.standard_normal((n,n))
    F=np.fft.fft2(w); fx=np.fft.fftfreq(n)[:,None]; fy=np.fft.fftfreq(n)[None,:]
    k=np.sqrt(fx**2+fy**2); k[0,0]=1
    F=F/(k**(beta/2)); F[0,0]=0
    if hp: F=F*(1-np.exp(-(k/hp)**2))
    a=np.real(np.fft.ifft2(F)); a=(a-a.mean())/a.std(); return a
def norm01(a,lo=-2.5,hi=2.5): return np.clip((a-lo)/(hi-lo),0,1)

def papel(n=512,seed=7):
    """pergaminho escuro manchado: fibras, manchas de chá/umidade com borda escura, pintinhas (foxing)"""
    base=fbm(n,2.4,seed)*.55+fbm(n,1.2,seed+1)*.25+fbm(n,3.2,seed+2)*.35
    L=0.30+0.075*base
    # manchas de umidade: contorno escuro em volta de áreas mais claras
    st=fbm(n,3.4,seed+3)
    ring=np.exp(-((st-.9)/.16)**2)*.9+np.exp(-((st+1.1)/.22)**2)*.5
    inner=(st>.9)*0.025
    L=L-ring*0.10+inner*1.4
    # fibras (linhas finas curtas, com 'wrap' para não deixar emenda)
    img=Image.new('L',(n,n),0); d=ImageDraw.Draw(img)
    for _ in range(900):
        x,y=rng.uniform(0,n),rng.uniform(0,n); a=rng.uniform(0,np.pi); l=rng.uniform(6,34)
        c=int(rng.uniform(25,90))
        for ox in (-n,0,n):
            for oy in (-n,0,n):
                pts=[(x+ox,y+oy)]
                for s in range(1,6):
                    a+=rng.normal(0,.35); pts.append((pts[-1][0]+np.cos(a)*l/5,pts[-1][1]+np.sin(a)*l/5))
                d.line(pts,fill=c,width=1)
    fib=np.asarray(img.filter(ImageFilter.GaussianBlur(.5)),dtype=float)/255
    L=L+fib*0.15*(rng.random((n,n))>.0)
    # pintinhas
    sp=fbm(n,0.2,seed+5); spots=np.clip((sp-2.9)*1.4,0,1); spots=np.asarray(Image.fromarray((spots*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)),dtype=float)/255
    L=L-spots*0.11
    yy=np.arange(n)[:,None]; xx=np.arange(n)[None,:]
    fold=np.exp(-((yy-n*.5)/1.4)**2)*.05+np.exp(-((xx-n*.5)/1.4)**2)*.04
    L=L-fold
    L=np.clip(L,0,1)
    # tingimento quente (marrom queimado)
    R=np.clip(L*1.18+0.012,0,1); G=np.clip(L*0.98,0,1); B=np.clip(L*0.72-0.004,0,1)
    return Image.fromarray((np.dstack([R,G,B])*255).astype('uint8'))

def couro(n=512,seed=11):
    """couro escuro: grão celular (Voronoi toroidal) em relevo, vincos e áreas gastas"""
    cell=14; g=n//cell; r=np.random.default_rng(seed)
    pts=(np.stack(np.meshgrid(np.arange(g),np.arange(g),indexing='ij'),-1)+r.uniform(.15,.85,(g,g,2)))*cell
    ys,xs=np.mgrid[0:n,0:n].astype(float)
    ci=(ys//cell).astype(int); cj=(xs//cell).astype(int)
    F1=np.full((n,n),1e9); F2=np.full((n,n),1e9)
    for di in (-1,0,1):
        for dj in (-1,0,1):
            ii=(ci+di)%g; jj=(cj+dj)%g
            py=pts[ii,jj,0]+(ci+di-ii)*cell; px=pts[ii,jj,1]+(cj+dj-jj)*cell
            d=np.hypot(ys-py,xs-px)
            nf2=np.minimum(F2,np.maximum(F1,d)); F1=np.minimum(F1,d); F2=nf2
    h=np.clip((F2-F1)/(cell*.55),0,1)            # 0 nos vincos, 1 no topo do grão
    h=h**.6+fbm(n,.4,seed+1)*.03
    gy,gx=np.gradient(h); shade=0.5+(-gx-gy)*3.2     # luz no canto superior esquerdo
    L=0.12+0.13*np.clip(shade,0,1)+0.05*h
    wear=np.clip(fbm(n,3.0,seed+2)*.5-.35,0,1); L=L+wear*0.10
    dirt=fbm(n,2.0,seed+3)*.02; L=np.clip(L+dirt,0,1)
    R=np.clip(L*1.16,0,1); G=np.clip(L*.86,0,1); B=np.clip(L*.66,0,1)
    return Image.fromarray((np.dstack([R,G,B])*255).astype('uint8'))

def grao(n=180,seed=3):
    """grão de filme em RGBA: pontos claros e escuros com transparência (blend normal, sem mix-blend-mode = barato na GPU)"""
    r=np.random.default_rng(seed); a=r.standard_normal((n,n)); a=a*0.55+np.roll(a,1,0)*.22+np.roll(a,1,1)*.23
    a=(a-a.mean())/a.std()
    v=np.where(a>0,255,0).astype('uint8'); al=(np.clip(np.abs(a)-.35,0,2.2)/2.2*150).astype('uint8')
    return Image.fromarray(np.dstack([v,v,v,al]),'RGBA')

if __name__=='__main__':
    import sys; out=sys.argv[1]
    papel().save(f'{out}/papel.jpg',quality=80,optimize=True,progressive=True)
    couro().save(f'{out}/couro.jpg',quality=80,optimize=True,progressive=True)
    grao().save(f'{out}/grao.png',optimize=True)
