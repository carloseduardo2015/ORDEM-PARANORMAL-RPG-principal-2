import os, sys, math, random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','arte')
R=random.Random(1913)
def bez(p0,p1,p2,p3,t):
    u=1-t
    x=u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0]
    y=u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]
    dx=3*u*u*(p1[0]-p0[0])+6*u*t*(p2[0]-p1[0])+3*t*t*(p3[0]-p2[0])
    dy=3*u*u*(p1[1]-p0[1])+6*u*t*(p2[1]-p1[1])+3*t*t*(p3[1]-p2[1])
    l=math.hypot(dx,dy) or 1
    return (x,y),(dx/l,dy/l)
IN=(-152,10); OUTC=(156,-14)
UP=(IN,(-112,-150),(70,-162),OUTC)
LO=(IN,(-100,112),(80,126),OUTC)
def f(v): return f'{v:.1f}'

def thorn(base,direction,length,w0,curve):
    """espinho cônico curvo: devolve path fechado"""
    bx,by=base; dx,dy=direction; nx,ny=-dy,dx
    pts_l=[];pts_r=[]
    N=6
    for i in range(N+1):
        u=i/N
        # eixo curvado
        off=curve*length*u*u
        cx=bx+dx*length*u+nx*off; cy=by+dy*length*u+ny*off
        w=w0*(1-u)**1.25
        pts_l.append((cx+nx*w,cy+ny*w)); pts_r.append((cx-nx*w,cy-ny*w))
    pts=pts_l+pts_r[::-1][1:]
    return 'M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in pts)+'Z'

def lashes(curve,n,sign,minL,maxL,sweep,sec=True):
    """sign=-1 pálpebra superior (para cima); +1 inferior"""
    long=[];short=[];dark=[]
    for i in range(n):
        t=0.03+0.95*(i+R.uniform(-.3,.3))/(n-1); t=min(.985,max(.02,t))
        (x,y),(tx,ty)=bez(*curve,t)
        nx,ny=(ty,-tx) if sign<0 else (-ty,tx)   # normal para fora
        # varre em direção ao canto externo
        a=math.radians(sweep*(0.55+0.9*t)+R.uniform(-9,9))
        dx=nx*math.cos(a)+tx*math.sin(a); dy=ny*math.cos(a)+ty*math.sin(a)
        env=math.sin(math.pi*min(1,t*0.92+0.08))**1.1
        L=minL+(maxL-minL)*env*R.uniform(.72,1.12)
        w0=R.uniform(4.4,7.4)*(0.7+0.5*env)
        cv=R.uniform(-.18,.22)*(1 if sign<0 else -1)
        long.append(thorn((x,y),(dx,dy),L,w0,cv))
        dark.append(thorn((x,y),(dx,dy),L*.36,w0*1.1,cv))
        if sec and R.random()<.8:
            t2=t+R.uniform(.012,.03); (x2,y2),(tx2,ty2)=bez(*curve,min(.99,t2))
            n2x,n2y=(ty2,-tx2) if sign<0 else (-ty2,tx2)
            a2=a+math.radians(R.uniform(-25,25))
            d2x=n2x*math.cos(a2)+tx2*math.sin(a2); d2y=n2y*math.cos(a2)+ty2*math.sin(a2)
            short.append(thorn((x2,y2),(d2x,d2y),L*R.uniform(.28,.5),w0*.55,cv))
    return long,short,dark

def spiral(turns,r0,r1,phase=0,step=.12):
    pts=[];th=0;tot=turns*2*math.pi
    while th<=tot:
        r=r0+(r1-r0)*th/tot; a=th+phase
        pts.append((r*math.cos(a),r*math.sin(a))); th+=step
    return 'M'+'L'.join(f'{f(x)} {f(y)}' for x,y in pts)

def vein(start,target,w,depth=0):
    """veia: caminha até o alvo com desvios; devolve lista de (path,width)"""
    out=[];x,y=start;pts=[(x,y)]
    steps=14
    tx,ty=target
    for i in range(steps):
        dx,dy=tx-x,ty-y; d=math.hypot(dx,dy)
        if d<4: break
        sp=d/(steps-i)
        ang=math.atan2(dy,dx)+R.uniform(-.55,.55)
        x+=math.cos(ang)*sp; y+=math.sin(ang)*sp; pts.append((x,y))
        if depth<2 and i in(4,8) and R.random()<.7:
            # galho
            bt=(tx+R.uniform(-30,30),ty+R.uniform(-30,30))
            out+=vein((x,y),bt,w*.55,depth+1)
    path='M'+'L'.join(f'{f(a)} {f(b)}' for a,b in pts)
    out.append((path,w))
    return out

def build():
    uL,uS,uD=lashes(UP,36,-1,34,120,34)
    lL,lS,lD=lashes(LO,13,+1,12,34,-30)
    # pálpebras (corpo)
    def curve_path(c,rev=False):
        pts=[bez(*c,t/60)[0] for t in range(61)]
        if rev: pts=pts[::-1]
        return 'L'.join(f'{f(x)} {f(y)}' for x,y in pts)
    sclera='M'+curve_path(UP)+'L'+curve_path(LO,True)+'Z'
    upper_line='M'+curve_path(UP); lower_line='M'+curve_path(LO)
    # veias saltadas
    veins=[]
    for st in [(-146,10),(-130,-20),(-120,-34),(-100,-48),(-82,-58),(-56,-70),(-30,-78),(10,-82),(40,-84),(70,-76),(96,-64),(120,-48),(140,-30),(-118,34),(-90,44),(-62,52),(-20,60),(10,64),(44,62),(78,54),(110,38),(132,12)]:
        ang=math.atan2(-st[1],-st[0])
        tgt=(R.uniform(-8,8)+ -math.cos(ang)*-66*0, 0)
        # alvo: borda do anel escuro da íris
        a=math.atan2(st[1],st[0]); rr=98
        tgt=(rr*math.cos(a)+R.uniform(-6,6),rr*math.sin(a)*0.95+R.uniform(-6,6))
        veins+=vein(st,tgt,R.uniform(4.4,6.4))
    vsvg=''.join(f'<path d="{p}" stroke-width="{w:.1f}"/>' for p,w in veins)
    # anéis elípticos externos (arcos quebrados, esboçados)
    rings=''
    for k,(rx,ry,dash,sw,op) in enumerate([(176,112,'120 40 60 18 200 50',1.5,.85),(192,126,'90 26 150 30 70 60',1.2,.6),(208,140,'60 40 120 70 40 110',1.0,.45),(224,154,'30 90 80 120',.8,.3)]):
        rings+=f'<ellipse cx="6" cy="2" rx="{rx}" ry="{ry}" stroke-width="{sw}" stroke-dasharray="{dash}" opacity="{op}" transform="rotate({k*7-6} 6 2)"/>'
    # arcos concêntricos riscados dentro da órbita (como na referência)
    arcs=''
    for rr in range(112,236,9):
        da=f'{R.randint(20,120)} {R.randint(8,60)} {R.randint(10,70)} {R.randint(10,80)}'
        arcs+=f'<circle r="{rr}" stroke="#e8e0cf" stroke-width="{R.uniform(.6,1.5):.1f}" stroke-dasharray="{da}" opacity="{R.uniform(.25,.7):.2f}" transform="rotate({R.randint(0,359)})"/>'
    # grampos de metal (costura)
    staples=''
    for t in [0.10,0.20,0.31,0.43,0.55,0.67,0.79,0.90]:
        (x,y),(tx,ty)=bez(*LO,t); a=math.degrees(math.atan2(ty,tx))
        staples+=f'<g transform="translate({f(x)} {f(y+2)}) rotate({f(a)})"><rect x="-1.2" y="-6.5" width="2.4" height="13" rx="1" fill="url(#stl)"/><circle cx="0" cy="-6.5" r="2" fill="url(#stl)"/><circle cx="0" cy="6.5" r="2" fill="url(#stl)"/></g>'
    for t in [0.18,0.36,0.58,0.80]:
        (x,y),(tx,ty)=bez(*UP,t); a=math.degrees(math.atan2(ty,tx))
        staples+=f'<g transform="translate({f(x)} {f(y)}) rotate({f(a)})"><rect x="-1.2" y="-5" width="2.4" height="10" rx="1" fill="url(#stl)"/><circle cx="0" cy="-5" r="1.8" fill="url(#stl)"/><circle cx="0" cy="5" r="1.8" fill="url(#stl)"/></g>'
    thread=''
    pts=[]
    for i in range(0,41):
        (x,y),(tx,ty)=bez(*LO,0.08+0.84*i/40); nx,ny=-ty,tx
        s=1 if i%2==0 else -1
        pts.append((x+nx*4.2*s,y+ny*4.2*s+2))
    thread='M'+'L'.join(f'{f(a)} {f(b)}' for a,b in pts)
    fibers=''
    for k in range(7):
        off=R.uniform(-3.6,3.6); dash=f'{R.randint(14,60)} {R.randint(4,22)} {R.randint(6,34)} {R.randint(3,16)}'
        col=R.choice(['#d8cfbd','#8a8071','#c9b99a','#4a3c32','#e8dfcf'])
        fibers+=f'<path d="{upper_line}" transform="translate(0 {off:.1f})" stroke="{col}" stroke-width="{R.uniform(.7,1.6):.1f}" stroke-dasharray="{dash}" fill="none" opacity=".9"/>'
    sp1=spiral(5.5,4,57,0,.1); sp2=spiral(5.5,4,57,math.pi,.1)
    irings=''
    for rr in (9,17,25,33,41,49,56):
        da=f'{R.randint(18,70)} {R.randint(4,16)} {R.randint(10,48)} {R.randint(3,12)}'
        irings+=f'<circle r="{rr}" stroke-width="{R.uniform(.7,1.5):.1f}" stroke-dasharray="{da}" opacity="{R.uniform(.5,.85):.2f}" transform="rotate({R.randint(0,359)})"/>'
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240"><title>Olho</title><defs>
<radialGradient id="bk" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#030203" stop-opacity=".98"/><stop offset=".7" stop-color="#030203" stop-opacity=".9"/><stop offset="1" stop-color="#030203" stop-opacity="0"/></radialGradient>
<radialGradient id="sc" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#16080a"/><stop offset=".7" stop-color="#0b0507"/><stop offset="1" stop-color="#030203"/></radialGradient>
<linearGradient id="stl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6dade"/><stop offset=".45" stop-color="#7d838a"/><stop offset="1" stop-color="#2a2d31"/></linearGradient>
<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#0a0608"/><stop offset=".6" stop-color="#0d0a0c" stop-opacity=".25"/><stop offset=".9" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></radialGradient>
<filter id="fray" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="char" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".5 .9" numOctaves="3" seed="12" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency=".14" numOctaves="3" seed="5" result="m"/><feColorMatrix in="m" type="matrix" values="0 0 0 0 .05 0 0 0 0 .03 0 0 0 0 .02 0 0 0 1.9 -.55" result="soot"/><feComposite in="soot" in2="d" operator="in" result="s2"/>
<feMerge><feMergeNode in="d"/><feMergeNode in="s2"/></feMerge></filter>
<filter id="vein" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="b"/>
<feDiffuseLighting in="b" surfaceScale="4.5" diffuseConstant="1.05" lighting-color="#fff" result="df"><feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting>
<feComposite in="SourceGraphic" in2="df" operator="arithmetic" k1="1.45" k2="0" k3="0" k4="0" result="lit"/><feComposite in="lit" in2="SourceAlpha" operator="in" result="lit2"/>
<feSpecularLighting in="b" surfaceScale="4.5" specularConstant="1.1" specularExponent="20" lighting-color="#ffc4c4" result="sp"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="sb"/><feOffset in="sb" dx="1.2" dy="2" result="so"/><feFlood flood-color="#000" flood-opacity=".7"/><feComposite in2="so" operator="in" result="sh"/>
<feMerge><feMergeNode in="sh"/><feMergeNode in="lit2"/><feMergeNode in="sp2"/></feMerge></filter>
<filter id="glass" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/>
<feSpecularLighting in="b" surfaceScale="5" specularConstant="1.2" specularExponent="16" lighting-color="#fff" result="sp"><feDistantLight azimuth="225" elevation="46"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/>
<feDiffuseLighting in="b" surfaceScale="5" diffuseConstant="1" lighting-color="#fff" result="df"><feDistantLight azimuth="225" elevation="50"/></feDiffuseLighting>
<feComposite in="SourceGraphic" in2="df" operator="arithmetic" k1="1.25" k2="0" k3="0" k4="0" result="lit"/><feComposite in="lit" in2="SourceAlpha" operator="in" result="lit2"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="sb"/><feOffset in="sb" dx="1" dy="1.6" result="so"/><feFlood flood-color="#000" flood-opacity=".8"/><feComposite in2="so" operator="in" result="sh"/>
<feMerge><feMergeNode in="sh"/><feMergeNode in="lit2"/><feMergeNode in="sp2"/></feMerge></filter>
<filter id="blur2"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="blur6"><feGaussianBlur stdDeviation="6"/></filter>
<clipPath id="scl"><path d="{sclera}"/></clipPath>
<linearGradient id="lash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf6ea"/><stop offset="1" stop-color="#d8cdb4"/></linearGradient>
</defs>
<ellipse cx="200" cy="120" rx="198" ry="120" fill="url(#bk)"/>
<g transform="translate(198 130) rotate(-22) scale(.78)">
<g fill="none" stroke="#e4dccb" stroke-linecap="round" filter="url(#fray)">{rings}</g>
<path d="{sclera}" fill="url(#sc)"/>
<g clip-path="url(#scl)">
 <g fill="none" stroke="#a3121f" stroke-linecap="round" stroke-linejoin="round" filter="url(#vein)">{vsvg}</g>
 <g fill="none" stroke-linecap="round" filter="url(#fray)">{arcs}</g>
 <circle r="100" fill="#000" opacity=".5" filter="url(#blur6)"/>
 <path d="{upper_line}" fill="none" stroke="#000" stroke-width="22" opacity=".8" filter="url(#blur6)"/><path d="{lower_line}" fill="none" stroke="#000" stroke-width="14" opacity=".7" filter="url(#blur6)"/>
</g>
<g clip-path="url(#scl)"><g transform="scale(1.52)">
<circle r="70" fill="#050203" stroke="#d9d0bd" stroke-width="1.1" stroke-dasharray="180 22 90 14" opacity=".95"/>
<circle r="66" fill="none" stroke="#6b6254" stroke-width=".7" opacity=".8"/>
<g filter="url(#glass)"><circle r="61" fill="#0b0809" stroke="#f3ecdc" stroke-width="3.2"/>
 <path d="{sp1}" fill="none" stroke="#f3ecdc" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="{sp2}" fill="none" stroke="#cfc4ad" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>
 <g fill="none" stroke="#efe7d6" stroke-linecap="round">{irings}</g></g>
<circle r="61" fill="url(#gl)" opacity=".5"/>
<ellipse cx="-22" cy="-30" rx="20" ry="9" fill="#fff" opacity=".14" transform="rotate(-30 -22 -30)" filter="url(#blur2)"/>
<ellipse cx="-27" cy="-34" rx="6" ry="2.6" fill="#fff" opacity=".5" transform="rotate(-32 -27 -34)"/>
<path d="M-48 28A60 60 0 0 0 30 52" stroke="#ff4a58" stroke-width="1.4" fill="none" opacity=".4" filter="url(#blur2)"/>
<circle r="3.8" fill="#050203" stroke="#e9e0cd" stroke-width=".8"/>
</g></g>
<g filter="url(#char)"><path d="{upper_line}" fill="none" stroke="#0a0605" stroke-width="10" stroke-linecap="round"/><path d="{lower_line}" fill="none" stroke="#0a0605" stroke-width="6.5" stroke-linecap="round"/></g>
<g filter="url(#fray)">{fibers}<path d="{lower_line}" fill="none" stroke="#cfc4ae" stroke-width="1.1" opacity=".8" stroke-dasharray="46 8 22 6"/></g>
<g filter="url(#fray)" fill="url(#lash)"><path d="{''.join(uL)}"/><path d="{''.join(lL)}" opacity=".95"/></g>
<g filter="url(#fray)" fill="#eee6d3" opacity=".92"><path d="{''.join(uS)}"/><path d="{''.join(lS)}"/></g>
<g filter="url(#char)" fill="#0b0707" opacity=".92"><path d="{''.join(uD)}"/><path d="{''.join(lD)}"/></g>
<g fill="#ff7a2a" opacity=".9" filter="url(#blur2)"><circle cx="-60" cy="-142" r="2"/><circle cx="14" cy="-166" r="2.4"/><circle cx="120" cy="-118" r="2"/><circle cx="-138" cy="-66" r="1.8"/></g>
<g>{staples}</g>
<path d="{thread}" fill="none" stroke="#5c0c14" stroke-width="1.5" stroke-linejoin="round" opacity=".95"/><path d="{thread}" fill="none" stroke="#c8434e" stroke-width=".5" stroke-linejoin="round" opacity=".6" transform="translate(-.4 -.5)"/>
<path d="M-150 8L-186 20L-160 36Z" fill="#0c0506" stroke="#8a8071" stroke-width="1.4" stroke-linejoin="round" filter="url(#fray)"/><path d="M-152 14l-22 6M-152 20l-18 8M-152 26l-12 6" stroke="#c8434e" stroke-width=".9" opacity=".8" fill="none"/>
</g></svg>'''
    return svg
if __name__=='__main__':
    open(f'{OUT}/olho.svg','w').write(build())
