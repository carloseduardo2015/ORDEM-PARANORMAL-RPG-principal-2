# Gerador de relíquias: material (filtro SVG) + glifo entalhado (canais R/G/B = profundidade / brilho / preenchimento)
import math
W,H=400,240
CARVE='rgb(255,0,0)'; CG='rgb(255,255,0)'; CF='rgb(255,0,255)'; CFG='rgb(255,255,255)'
SH='rgb(105,0,0)'; SHG='rgb(105,105,0)'

def gray(i,o):  # canal R do ruído -> cinza opaco
    return f'<feColorMatrix in="{i}" type="matrix" values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1" result="{o}"/>'
def contrast(i,o,s,b):
    return f'<feComponentTransfer in="{i}" result="{o}"><feFuncR type="linear" slope="{s}" intercept="{b}"/><feFuncG type="linear" slope="{s}" intercept="{b}"/><feFuncB type="linear" slope="{s}" intercept="{b}"/></feComponentTransfer>'
def ramp(i,o,stops):  # mapa de gradiente: cinza -> cor. stops = lista de '#rrggbb'
    def ch(k): return ' '.join(f'{int(s[1+2*k:3+2*k],16)/255:.3f}' for s in stops)
    return f'<feComponentTransfer in="{i}" result="{o}"><feFuncR type="table" tableValues="{ch(0)}"/><feFuncG type="table" tableValues="{ch(1)}"/><feFuncB type="table" tableValues="{ch(2)}"/></feComponentTransfer>'
def turb(o,bf,octv,seed,t='fractalNoise'):
    return f'<feTurbulence type="{t}" baseFrequency="{bf}" numOctaves="{octv}" seed="{seed}" result="{o}"/>'
def mask_from(i,o,s=1,b=0):  # cinza -> alpha (cor zerada)
    return f'<feColorMatrix in="{i}" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 {s} 0 0 0 {b}" result="{o}"/>'
def flood_in(color,mask,o,op=1):
    return f'<feFlood flood-color="{color}" flood-opacity="{op}" result="{o}_f"/><feComposite in="{o}_f" in2="{mask}" operator="in" result="{o}"/>'

def pipeline(mat, glow=None, fill=None, seed=3, surf=6, wob=5, light_az=225, spec=.8, spec_exp=20, dif_k=1.25, cavity=.6, hscale=(.2,.8), spill=1.0, size=(400,240), hbf=.026, hoct=3):
    """mat: primitivas que produzem 'mc' (cor do material, opaca). Retorna <filter>."""
    P=[]
    # 1) glifo com bordas de cinzel (deslocamento por ruído: nada fica geométrico demais)
    P+=[turb('w1',.045,2,seed),f'<feDisplacementMap in="SourceGraphic" in2="w1" scale="{wob}" xChannelSelector="R" yChannelSelector="G" result="g1"/>',
        turb('w2',.4,2,seed+5),'<feDisplacementMap in="g1" in2="w2" scale="2.4" xChannelSelector="G" yChannelSelector="B" result="g"/>']
    # 2) canais
    P+=['<feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0" result="cv"/>',
        '<feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0" result="gl"/>',
        '<feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0" result="fl"/>']
    # 3) mapa de altura: ruído da superfície + sulco
    a,b=hscale
    P+=['<feGaussianBlur in="cv" stdDeviation="1.25" result="cvs"/>',
        '<feComponentTransfer in="cvs" result="cvi"><feFuncA type="linear" slope="-1" intercept="1"/></feComponentTransfer>',
        turb('hn',hbf,hoct,seed+11),mask_from('hn','hna'),
        f'<feComposite in="hna" in2="cvi" operator="arithmetic" k1="0" k2="{a}" k3="{b}" k4="0" result="H"/>']
    # 4) iluminação
    P+=[f'<feDiffuseLighting in="H" surfaceScale="{surf}" diffuseConstant="1.05" lighting-color="#fff" result="dif"><feDistantLight azimuth="{light_az}" elevation="52"/></feDiffuseLighting>',
        f'<feSpecularLighting in="H" surfaceScale="{surf}" specularConstant="{spec}" specularExponent="{spec_exp}" lighting-color="#fff" result="spc"><feDistantLight azimuth="{light_az}" elevation="44"/></feSpecularLighting>']
    P+=[mat]
    P+=[f'<feComposite in="mc" in2="dif" operator="arithmetic" k1="{dif_k}" k2="0" k3="0" k4="0" result="lit"/>',
        '<feComposite in="lit" in2="spc" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0" result="lit2"/>',
        f'<feFlood flood-color="#000" flood-opacity="{cavity}" result="cf"/><feComposite in="cf" in2="cvs" operator="in" result="cav"/>',
        '<feMerge result="base"><feMergeNode in="lit2"/><feMergeNode in="cav"/></feMerge>']
    cur='base'
    # 5) preenchimento do sulco (sangue, tinta de escrimshaw, vazio)
    if fill:
        col,op,wet=fill
        P+=['<feMorphology in="fl" operator="erode" radius=".7" result="fle"/>','<feGaussianBlur in="fle" stdDeviation=".6" result="fls"/>',
            flood_in(col,'fls','fc',op),
            '<feSpecularLighting in="fls" surfaceScale="3" specularConstant="1.1" specularExponent="26" lighting-color="#fff" result="fsp"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting>',
            '<feComposite in="fsp" in2="fls" operator="in" result="fsp2"/>',
            f'<feMerge result="withfill"><feMergeNode in="{cur}"/><feMergeNode in="fc"/></feMerge>',
            f'<feComposite in="withfill" in2="fsp2" operator="arithmetic" k1="0" k2="1" k3="{wet}" k4="0" result="withfill2"/>']
        cur='withfill2'
    # 6) luz que vaza do sulco
    if glow:
        core,mid,outer=glow
        P+=['<feGaussianBlur in="gl" stdDeviation="1.1" result="g0"/>','<feGaussianBlur in="gl" stdDeviation="6" result="g1"/>','<feGaussianBlur in="gl" stdDeviation="20" result="g2"/>',
            flood_in(outer,'g2','gc2',.9),flood_in(mid,'g1','gc1',1),flood_in(core,'g0','gc0',1),
            f'<feComposite in="gc1" in2="dif" operator="arithmetic" k1="{1.5*spill}" k2="0" k3="0" k4="0" result="gc1l"/>',
            f'<feComposite in="gc2" in2="dif" operator="arithmetic" k1="{1.0*spill}" k2="0" k3="0" k4="0" result="gc2l"/>',
            f'<feBlend in="gc2l" in2="{cur}" mode="screen" result="s1"/>','<feBlend in="gc1l" in2="s1" mode="screen" result="s2"/>','<feBlend in="gc0" in2="s2" mode="screen" result="s3"/>']
        cur='s3'
    P+=[f'<feComponentTransfer in="{cur}"><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>']
    return f'<filter id="m" filterUnits="userSpaceOnUse" x="-10" y="-10" width="{size[0]+20}" height="{size[1]+20}" color-interpolation-filters="sRGB">'+''.join(P)+'</filter>'

def vignette(extra=.0):
    return ('<radialGradient id="vg" cx=".5" cy=".46" r=".78"><stop offset=".5" stop-color="#050304" stop-opacity="0"/><stop offset=".86" stop-color="#050304" stop-opacity=".72"/><stop offset="1" stop-color="#030203" stop-opacity=".96"/></radialGradient>')

def wrap(defs, glyph, over='', title='', size=(400,240), under=''):
    w,h=size
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><title>{title}</title><defs>{defs}</defs>'
            f'<g filter="url(#m)"><rect x="-12" y="-12" width="{w+24}" height="{h+24}" fill="#000"/>{glyph}</g>{over}'
            f'<rect width="{w}" height="{h}" fill="url(#vg)"/></svg>')

def ring_ticks(cx,cy,r0,r1,n,col,w,start=0):
    s=''
    for i in range(n):
        a=math.radians(start+i*360/n); c,sn=math.cos(a),math.sin(a)
        s+=f'M{cx+r0*c:.1f} {cy+r0*sn:.1f}L{cx+r1*c:.1f} {cy+r1*sn:.1f}'
    return f'<path d="{s}" stroke="{col}" stroke-width="{w}" fill="none" stroke-linecap="round"/>'
