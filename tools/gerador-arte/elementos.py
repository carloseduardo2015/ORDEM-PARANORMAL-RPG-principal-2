# Relíquias dos elementos · v2 (runas compostas, inspiradas em runas.jpeg: hastes, ramos, losangos, cruzes)
# Cada glifo é uma RUNA COMPOSTA (bindrune) entalhada à mão no material: nada de ícones desenhados.
# Canais de cor do glifo: R = profundidade do entalhe · G = luz que vaza · B = preenchimento (sangue, tinta, vazio)
import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from relic import *; from mats import *
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','arte')
def save(name,svg): open(f'{OUT}/{name}.svg','w').write(svg)
CX,CY=200,112
def G(inner,extra=''): return f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"{extra}>{inner}</g>'
def P(d,col,w,extra=''): return f'<path d="{d}" stroke="{col}" stroke-width="{w}"{extra}/>'
def halo(r=104,col=SH,dash='1.5 7',w=1.8): return f'<circle cx="{CX}" cy="{CY}" r="{r}" stroke="{col}" stroke-width="{w}" stroke-dasharray="{dash}"/>'

# ---------- SANGUE · ferro oxidado enegrecido · sulco cheio de sangue ----------
# runa da vida: haste, losango (coração da runa "Boa saúde"), ramos de seta no alto, X de raiz embaixo, gotas pingando
def sangue():
    stave=P('M200 28V196',CG,6)
    arrow=P('M172 58L200 30L228 58',CG,5.5)
    dia='M200 66L232 104L200 142L168 104Z'
    diamond=f'<path d="{dia}" fill="{CF}" stroke="{CG}" stroke-width="5.5"/>'
    roots=P('M170 164L200 196L230 164',CG,5.5)+P('M178 150L200 172L222 150',SHG,3)
    drips=''.join(f'<path d="M{x} {y}v{l}" stroke="{CF}" stroke-width="5"/><circle cx="{x}" cy="{y+l+4}" r="3.6" fill="{CF}" stroke="{CF}"/>' for x,y,l in((184,120,22),(216,126,14)))
    ring=f'<circle cx="{CX}" cy="{CY}" r="98" stroke="{SHG}" stroke-width="3"/>'+halo(108)+ring_ticks(CX,CY,102,114,28,CARVE,2.6,3)
    gl=G(ring+stave+arrow+diamond+roots+drips)
    defs=pipeline(mat_iron(21),glow=('#e0343d','#b30d1b','#4d030a'),fill=('#2b0307',.97,1.5),seed=5,surf=6.5,spill=.95,wob=5.5)+vignette()
    riv=''
    for x,y in((26,26),(374,26),(26,214),(374,214)):
        riv+=f'<g><circle cx="{x}" cy="{y}" r="9" fill="#050303" opacity=".7"/><circle cx="{x}" cy="{y}" r="7.2" fill="url(#rv)"/><path d="M{x-2} {y+7}q-2 14 1 26" stroke="#7a3412" stroke-width="2" opacity=".35" fill="none" filter="url(#bl)"/></g>'
    over='<defs><radialGradient id="rv" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8a7d72"/><stop offset=".5" stop-color="#3a302b"/><stop offset="1" stop-color="#0c0908"/></radialGradient><filter id="bl"><feGaussianBlur stdDeviation="1"/></filter></defs>'+riv
    return wrap(defs,gl,over,'Sangue')

# ---------- MORTE · osso talhado (escrimshaw) ----------
# runa do fim: haste, grande X (Hagalaz/Gebo), vazio circular no cruzamento, tridente invertido nas raízes
def morte():
    stave=P('M200 28V196',CF,5.5)
    cross=P('M156 62L244 150M244 62L156 150',CF,5.5)
    void=f'<circle cx="{CX}" cy="106" r="15" fill="{CF}" stroke="{CF}" stroke-width="4"/><circle cx="{CX}" cy="106" r="5" fill="{CG}" stroke="{CG}"/>'
    fork=P('M200 150V176M170 178L200 196L230 178',CF,5.5)
    crown=P('M180 46L200 28L220 46',CF,4.6)
    marks=P('M146 112H128M254 112H272M150 164l-10 10M250 164l10 10M150 58l-10-10M250 58l10-10',SH,2.6)
    ring=f'<circle cx="{CX}" cy="{CY}" r="102" stroke="{SH}" stroke-width="2.2" stroke-dasharray="2 8"/><circle cx="{CX}" cy="{CY}" r="92" stroke="{SH}" stroke-width="1.4"/>'+ring_ticks(CX,CY,92,104,18,CF,2.2,0)
    cracks=P('M200 28C196 46 204 58 197 76M138 126c10 2 16 8 20 18M262 126c-10 2-16 8-20 18',SH,1.6)
    gl=G(ring+marks+stave+cross+crown+fork+void+cracks)
    defs=pipeline(mat_bone(11),glow=('#d9e0ff','#8c98d8','#2f3868'),fill=('#1a0f07',.96,.9),seed=8,surf=6,spill=.35,spec=.5,spec_exp=14,dif_k=1.05,wob=5.5)+vignette()
    over=''.join(f'<path d="M{x} {y}l9 3-3 8" stroke="#2a1a0c" stroke-width="1" fill="none" opacity=".5"/>' for x,y in((40,40),(350,190),(62,200),(338,36)))
    return wrap(defs,gl,over,'Morte')

# ---------- ENERGIA · pedra antiga com musgo, fendas que vazam luz violeta ----------
# runa do raio: Sowilo em zigue-zague sobre haste, setas de poder, hexágono de contenção
def energia():
    hexa='200,30 272,71 272,153 200,194 128,153 128,71'
    frame=f'<polygon points="{hexa}" stroke="{SHG}" stroke-width="3"/>'
    stave=P('M200 24V200',SH,3.4)
    bolt=P('M228 36L170 106L232 106L172 188',CG,7)
    arrows=P('M182 56L200 38L218 56M182 170L200 188L218 170',SHG,3.4)
    spurs=P('M128 112H100l-12-10M272 112h28l12 10M148 128L120 146M252 96L280 78',SHG,2.6)
    ring=f'<circle cx="{CX}" cy="{CY}" r="106" stroke="{SH}" stroke-width="1.6" stroke-dasharray="1.5 7"/>'
    gl=G(ring+frame+stave+spurs+arrows+bolt)
    d1=pipeline(mat_stone(7),glow=('#f4e1ff','#a455ff','#4a1fb0'),seed=3,surf=7,spill=.9,spec=.35,spec_exp=10,dif_k=1.35,wob=5.5)+vignette()
    md,mo=moss_layer(5,(200,112,110,78)); cd,co=crack_glow('#d9b4ff','#7d3df0',seed=9,bf=.022,thr=-14,hole=(200,112,120,80),op=.85)
    return wrap(d1+md+cd,gl,mo+co,'Energia')

# ---------- CONHECIMENTO · madeira queimada, brasas douradas ----------
# runa da sabedoria: losango Odal (moldura), olho amendoado com íris, ramos de Algiz no alto, raízes embaixo
def conhecimento():
    lozenge=P('M200 30L296 112L200 194L104 112Z',CG,4.6)
    inner=P('M200 52L268 112L200 172L132 112Z',SHG,2.4)
    eye=f'<path d="M132 112Q200 58 268 112Q200 166 132 112Z" fill="{CARVE}" stroke="{CG}" stroke-width="5"/>'
    iris=f'<circle cx="{CX}" cy="{CY}" r="24" fill="{CG}" stroke="{CG}" stroke-width="2"/><circle cx="{CX}" cy="{CY}" r="9" fill="{CARVE}" stroke="{CARVE}"/>'
    prongs=P('M200 6V32M178 22L200 40L222 22',CG,4.6)
    roots=P('M200 194V214M180 206L200 196L220 206',CG,4.6)
    ticks=P('M92 112H104M296 112H308',SHG,3)
    ring=f'<circle cx="{CX}" cy="{CY}" r="106" stroke="{SHG}" stroke-width="1.8" stroke-dasharray="1.5 7"/>'
    gl=G(ring+lozenge+inner+ticks+prongs+roots+eye+iris)
    d1=pipeline(mat_wood(31),glow=('#fff0b8','#f0a41c','#7a3a06'),seed=12,surf=5.5,spill=.85,spec=.45,spec_exp=9,dif_k=1.45,wob=6)+vignette()
    cd,co=crack_glow('#ffcb5a','#e0701a',seed=14,bf=.045,thr=-11,base=.98,hole=(200,112,160,100),op=.8)
    return wrap(d1+cd,gl,co,'Conhecimento')

# ---------- MEDO · basalto frio, linhas de giz branco ----------
# runa do pavor: Dagaz (ampulheta) rasgada, olho de pupila vertical, hastes de Isa, pequenos olhos entalhados nas sombras
def slit(x,y,s=1,rot=0):
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><path d="M-9 0Q0-5 9 0Q0 5-9 0Z" fill="{SHG}" stroke="{SHG}" stroke-width="1"/></g>'
def medo():
    bow=f'<path d="M152 52L248 172M248 52L152 172" stroke="{CARVE}" stroke-width="5.6"/><path d="M152 52V172M248 52V172" stroke="{CARVE}" stroke-width="5.6"/>'
    stave=P('M200 24V70M200 154V200',CARVE,5.6)
    eye=f'<path d="M168 112Q200 88 232 112Q200 136 168 112Z" fill="{CF}" stroke="{CG}" stroke-width="4.6"/><ellipse cx="{CX}" cy="{CY}" rx="4.4" ry="15" fill="{CG}" stroke="{CG}" stroke-width="1.6"/>'
    claws=P('M128 40L142 60M126 56l12 8M272 40L258 60M274 56l-12 8M128 184L142 164M272 184L258 164',SH,2.4)
    eyes=slit(82,62,1,-10)+slit(318,150,1,8)+slit(66,170,.8,6)+slit(336,50,.8,-6)+slit(104,120,.65,-4)+slit(300,88,.65,4)
    ring=f'<circle cx="{CX}" cy="{CY}" r="102" stroke="{SH}" stroke-width="1.8" stroke-dasharray="1.5 7"/>'
    gl=G(ring+claws+bow+stave+eye+eyes)
    d1=pipeline(mat_stone(17,cool=True),glow=('#ffffff','#b6c0d8','#2c3650'),fill=('#020203',.97,.6),seed=6,surf=6.5,spill=.7,spec=.3,spec_exp=12,dif_k=1.3,wob=5.5)+vignette()
    cd,co=crack_glow('#dfe6f5','#7e8aa8',seed=22,bf=.02,thr=-15,hole=(200,112,95,70),op=.45,idn='ck')
    return wrap(d1+cd,gl,co,'Medo')

# ---------- SOMBRA · madeira calcinada, brasas violeta e fendas rubras ----------
# runa do eclipse: disco talhado com crescente de vazio, olho rubro escondido na treva, chifres em gancho e hastes de Isa que pingam
def sombra():
    disc=f'<circle cx="{CX}" cy="104" r="58" stroke="{CARVE}" stroke-width="5.6"/>'
    cres=f'<path fill-rule="evenodd" d="M142 104a58 58 0 1 0 116 0a58 58 0 1 0-116 0ZM168 96a46 46 0 1 0 92 0a46 46 0 1 0-92 0Z" fill="{CF}" stroke="{CARVE}" stroke-width="3"/>'
    eye=f'<path d="M180 104Q214 82 248 104Q214 126 180 104Z" fill="{CF}" stroke="{CG}" stroke-width="4"/><ellipse cx="214" cy="104" rx="3.6" ry="12" fill="{CG}" stroke="{CG}" stroke-width="1.4"/>'
    horns=P('M160 62C138 50 136 32 148 20M240 62C262 50 264 32 252 20',CARVE,5.4)
    drips=P('M168 168V196M200 166V206M232 168V192',CARVE,5.6)+f'<circle cx="200" cy="208" r="0" />'
    arcs=P('M70 150A84 84 0 0 1 82 66M330 150A84 84 0 0 0 318 66M120 198A94 94 0 0 0 280 198',SH,2.6)
    shards=P('M100 40l12 14M300 40l-12 14M92 186l14-10M308 186l-14-10',SHG,2.2)
    ring=f'<circle cx="{CX}" cy="{CY}" r="106" stroke="{SH}" stroke-width="1.8" stroke-dasharray="1.5 7"/>'
    gl=G(ring+arcs+shards+horns+drips+disc+cres+eye)
    d1=pipeline(mat_wood(41,warm=False),glow=('#ff9a9a','#e0121f','#5c030c'),fill=('#010101',.97,.5),seed=15,surf=5.5,spill=.75,spec=.4,spec_exp=9,dif_k=1.5,wob=6)+vignette()
    cd,co=crack_glow('#b58cff','#6a2fe0',seed=33,bf=.045,thr=-11,base=.98,hole=(200,112,170,105),op=.75)
    return wrap(d1+cd,gl,co,'Sombra')

if __name__=='__main__':
    for n,f in (('sangue',sangue),('morte',morte),('energia',energia),('conhecimento',conhecimento),('medo',medo),('sombra',sombra)): save(n,f())
