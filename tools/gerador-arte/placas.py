import os, sys, random, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from relic import *; from mats import *
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','arte')
def dim(r,f):
    out=[]
    for c in r: out.append('#'+''.join(f'{int(int(c[1+2*k:3+2*k],16)*f):02x}' for k in range(3)))
    return out
def save(name,svg): open(f'{OUT}/{name}.svg','w').write(svg)
STEEL=['#16181b','#272a2e','#41454b','#6a7077','#9aa0a6']
BRASS=dim(['#241706','#43300f','#6e5219','#a37e2c','#d3ab4f'],.82)
GUN=['#0d0e11','#191b20','#2a2d35','#42464f','#6b707b']
LEATHER_BR=dim(['#150906','#2a130c','#46261a','#684230','#8a5e46'],.8)
LEATHER_RED=dim(['#17060a','#2e0d12','#4d1a1f','#6e2a2c','#8f4540'],.72)
LEATHER_VI=dim(['#100a12','#221528','#382444','#503a60','#6d5580'],.72)
PAINT_OLIVE=dim(['#16190f','#262b19','#3a4125','#555d38','#757d4f'],.78)
PAINT_GRAY=dim(['#15171a','#25282c','#3a3e44','#555a62','#757b84'],.85)
PAINT_RED=dim(['#1a0708','#331011','#521a1b','#762729','#9a3c3d'],.72)
def scratches(n,w,h,seed,col='#e8e0d0',op=.08):
    R=random.Random(seed); s=''
    for _ in range(n):
        x,y=R.uniform(0,w),R.uniform(0,h); a=R.uniform(-.5,.5)+(0 if R.random()<.6 else 1.2); l=R.uniform(8,48)
        s+=f'M{x:.0f} {y:.0f}l{math.cos(a)*l:.0f} {math.sin(a)*l:.0f}'
    return f'<path d="{s}" stroke="{col}" stroke-width=".5" opacity="{op}" fill="none"/>'
def rivet(x,y,r=5.5):
    return (f'<g><circle cx="{x}" cy="{y+1}" r="{r+1.6}" fill="#000" opacity=".55"/><circle cx="{x}" cy="{y}" r="{r}" fill="url(#rv)"/>'
            f'<circle cx="{x-r*.3}" cy="{y-r*.35}" r="{r*.22}" fill="#fff" opacity=".55"/></g>')
RIVDEF='<radialGradient id="rv" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#b9b3a8"/><stop offset=".45" stop-color="#58524a"/><stop offset="1" stop-color="#14110e"/></radialGradient>'
def frame_lines(w,h,inset,col='#000',op=.5):
    return (f'<rect x="{inset}" y="{inset}" width="{w-2*inset}" height="{h-2*inset}" fill="none" stroke="#000" stroke-opacity="{op}" stroke-width="1.6"/>'
            f'<rect x="{inset+1.6}" y="{inset+1.6}" width="{w-2*inset-3.2}" height="{h-2*inset-3.2}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="1"/>')
def vig(strength=.8):
    return f'<radialGradient id="vg" cx=".5" cy=".5" r=".75"><stop offset=".58" stop-color="#040203" stop-opacity="0"/><stop offset=".9" stop-color="#040203" stop-opacity="{strength*.7}"/><stop offset="1" stop-color="#030203" stop-opacity="{strength}"/></radialGradient>'


def wrap_tag(defs,glyph,over,title,size=(200,200)):
    """crachá: tudo recortado em placa de cantos arredondados com furo; bisel escuro por fora e brilho por dentro"""
    w,h=size
    plate='M24 3H176A21 21 0 0 1 197 24V176A21 21 0 0 1 176 197H24A21 21 0 0 1 3 176V24A21 21 0 0 1 24 3Z'
    hole='M100 8.5a8 8 0 1 0 0.01 0Z'
    clip=f'<clipPath id="tg"><path clip-rule="evenodd" d="{plate}{hole}"/></clipPath>'
    rim=(f'<path d="{plate}" fill="none" stroke="#000" stroke-width="3" opacity=".85"/><path d="{plate}" fill="none" stroke="#fff" stroke-width="1" opacity=".16" transform="translate(.8 .8)"/>'
         f'<circle cx="100" cy="16.5" r="8.4" fill="none" stroke="#000" stroke-width="2.2" opacity=".9"/><path d="M93.5 21.5A8 8 0 0 0 106.5 21.5" stroke="#fff" stroke-opacity=".28" stroke-width="1.2" fill="none"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><title>{title}</title><defs>{defs}{clip}</defs>'
            f'<g clip-path="url(#tg)"><g filter="url(#m)"><rect x="-12" y="-12" width="{w+24}" height="{h+24}" fill="#000"/>{glyph}</g>{over}<rect width="{w}" height="{h}" fill="url(#vg)"/></g>{rim}</svg>')
def fit(gl): return f'<g transform="translate(10 18) scale(.9)">{gl}</g>'

# ---------------- AVATARES (200x200) ----------------
S200=(200,200)
def av_agente():
    gl=(f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="100" cy="100" r="86" stroke="{SH}" stroke-width="2.4"/><circle cx="100" cy="100" r="92" stroke="{SH}" stroke-width="1.2" stroke-dasharray="1.5 6"/>'
        f'<circle cx="100" cy="76" r="29" fill="{CF}" stroke="{CG}" stroke-width="3.4"/>'
        f'<path d="M38 176Q38 118 100 118T162 176Z" fill="{CF}" stroke="{CG}" stroke-width="3.4"/>'
        f'<path d="M100 120l-11 22 11 15 11-15z" fill="{CG}" stroke="{CG}" stroke-width="2"/></g>')
    d=pipeline(mat_brushed(BRASS,51),glow=('#ffe6a0','#e0a526','#6b4208'),fill=('#0c0905',.96,.7),seed=4,surf=4.5,spill=.45,spec=1.0,spec_exp=18,dif_k=1.3,size=S200,hbf=.04)+vig(.85)
    over=f'<defs>{RIVDEF}</defs>'+scratches(26,200,200,3)+frame_lines(200,200,7)+''.join(rivet(x,y,4.6) for x,y in((26,30),(174,30),(26,172),(174,172)))
    return wrap_tag(d,fit(gl),over,'Agente',S200)
def av_mestre():
    gl=(f'<g fill="none" stroke-linecap="round" stroke-linejoin="round">'
        f'<path d="M26 100Q100 22 174 100 100 178 26 100Z" fill="{CF}" stroke="{CG}" stroke-width="3.8"/>'
        f'<circle cx="100" cy="100" r="31" fill="{CG}" stroke="{CG}" stroke-width="2.4"/><ellipse cx="100" cy="100" rx="6.5" ry="25" fill="{CARVE}" stroke="{CARVE}"/>'
        f'<path d="M100 14v14M100 172v14M30 40l9 9M170 40l-9 9" stroke="{SHG}" stroke-width="2.6"/></g>')
    d=pipeline(mat_leather(LEATHER_RED,61),glow=('#ff8a86','#c1121f','#4d030a'),fill=('#1c0405',.95,1.0),seed=7,surf=4.2,spill=.6,spec=.45,spec_exp=8,dif_k=1.4,size=S200,hbf=.1,hoct=3)+vig(.85)
    over=(f'<rect x="14" y="30" width="172" height="156" rx="12" fill="none" stroke="#000" stroke-width="3" opacity=".5" transform="translate(0 1.5)"/>'
          f'<rect x="14" y="30" width="172" height="156" rx="12" fill="none" stroke="#d8b98a" stroke-width="1.6" stroke-dasharray="7 5" opacity=".8"/>'+scratches(14,200,200,9,'#d8b98a',.14))
    return wrap_tag(d,fit(gl),over,'Mestre',S200)
def av_admin():
    gl=(f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="100" cy="100" r="88" stroke="{SH}" stroke-width="2.4"/>'
        f'<path d="M100 22l60 22v50q0 46-60 80-60-34-60-80V44z" fill="{CF}" stroke="{CG}" stroke-width="3.6"/>'
        f'<circle cx="100" cy="86" r="17" fill="{CG}" stroke="{CG}" stroke-width="2"/><path d="M100 103v38M100 124h15" stroke="{CG}" stroke-width="5"/></g>')
    d=pipeline(mat_brushed(GUN,81),glow=('#efd2ff','#b45cf0','#4a1a80'),fill=('#07040a',.96,.8),seed=9,surf=4.5,spill=.5,spec=1.1,spec_exp=20,dif_k=1.3,size=S200,hbf=.04)+vig(.85)
    over=f'<defs>{RIVDEF}</defs>'+scratches(30,200,200,5)+frame_lines(200,200,7)+''.join(rivet(x,y,4.6) for x,y in((26,30),(174,30),(26,172),(174,172)))
    return wrap_tag(d,fit(gl),over,'Administrador',S200)

# ---------------- BANNERS (400x240) ----------------
MI={'camp':'<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/>',
'pers':'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6"/>',
'mesa':'<path d="M4 4l9 9m-3 1l-5 5m-1-3l4 4M20 4l-9 9m3 1l5 5m1-3l-4 4"/>',
'par':'<path d="M12 3a8 8 0 0 0-8 8c0 3 1 4 3 5v4h10v-4c2-1 3-2 3-5a8 8 0 0 0-8-8zM9 12h.01M15 12h.01M10 20v-3M14 20v-3"/>',
'inv':'<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>',
'doc':'<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
'eqp':'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
'cmp':'<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM9 7h6M9 11h6"/>',
'efe':'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
'arq':'<rect x="3" y="4" width="18" height="5"/><path d="M5 9v10h14V9M10 13h4"/>',
'cal':'<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>',
'reg':'<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
'mes':'<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
'adm':'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
'cfg':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'}
# (arquivo, chave do ícone, material, rampa, cor do realce: (brilho núcleo, médio, externo), tinta de entalhe)
BAN=[('b-adm','adm','brushed',GUN,('#efd2ff','#b45cf0','#4a1a80'),'#150a22'),
     ('b-arq','arq','painted',PAINT_GRAY,('#e6e0ff','#9b8cc4','#3a3260'),'#0e0c18'),
     ('b-cal','cal','brushed',STEEL,('#ffffff','#dfe6ee','#4a5560'),'#0c1014'),
     ('b-camp','camp','leather',LEATHER_BR,('#ffe9a8','#e0a526','#6b4208'),'#241805'),
     ('b-cfg','cfg','brushed',STEEL,('#ffffff','#c8d0da','#46505c'),'#0c1014'),
     ('b-cmp','cmp','leather',LEATHER_VI,('#efd2ff','#b45cf0','#4a1a80'),'#150a22'),
     ('b-doc','doc','leather',LEATHER_BR,('#ffe9a8','#e0a526','#6b4208'),'#241805'),
     ('b-efe','efe','painted',PAINT_RED,('#ff9a96','#c1121f','#5a040c'),'#1c0405'),
     ('b-eqp','eqp','painted',PAINT_OLIVE,('#efd2ff','#b45cf0','#4a1a80'),'#150a22'),
     ('b-inv','inv','brushed',GUN,('#ff9a96','#c1121f','#5a040c'),'#1c0405'),
     ('b-mes','mes','leather',LEATHER_RED,('#ff9a96','#c1121f','#5a040c'),'#1c0405'),
     ('b-mesa','mesa','painted',PAINT_RED,('#ff9a96','#c1121f','#5a040c'),'#1c0405'),
     ('b-par','par','brushed',STEEL,('#e6e0ff','#9b8cc4','#3a3260'),'#0e0c18'),
     ('b-pers','pers','painted',PAINT_GRAY,('#ffffff','#dfe6ee','#4a5560'),'#0c1014'),
     ('b-reg','reg','brushed',BRASS,('#ffe9a8','#e0a526','#6b4208'),'#241805')]
def banner(fn,ic,mat,ramp_c,glow,ink,i):
    m={'brushed':mat_brushed,'leather':mat_leather,'painted':mat_painted}[mat](ramp_c,40+i*7)
    hb=.1 if mat=='leather' else (.04 if mat=='brushed' else .05)
    # faixas centrais (trilhos) + ícone estampado à direita, na região que o banner mostra
    rails=''.join(f'<path d="M-10 {y}H410" stroke="{SH}" stroke-width="2.2"/>' for y in (84,156))
    g=(f'<g fill="none" stroke-linecap="round" stroke-linejoin="round">{rails}'
       f'<g transform="translate(270 90) scale(2.5)" stroke="{CFG}" stroke-width="1.9" fill="none">{MI[ic]}</g>'
       f'<circle cx="300" cy="120" r="40" stroke="{SHG}" stroke-width="1.6" stroke-dasharray="1.5 5"/></g>')
    d=pipeline(m,glow=glow,fill=(ink,.94,.9),seed=3+i,surf=4.6 if mat!='leather' else 3.8,spill=.5,spec=.8 if mat=='brushed' else .4,spec_exp=16 if mat=='brushed' else 9,dif_k=1.35,hbf=hb)+vig(.7)
    R=random.Random(i)
    riv=''.join(rivet(x,y,4.2) for x in range(24,400,46) for y in (70,170))
    over=f'<defs>{RIVDEF}</defs>'+scratches(40,400,240,i+2)+riv
    return wrap(d,g,over,fn)
if __name__=='__main__':
    save('av-agente',av_agente()); save('av-mestre',av_mestre()); save('av-admin',av_admin())
    for i,b in enumerate(BAN): save(b[0],banner(*b,i))
