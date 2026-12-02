# Selo, círculo ritual, hero e ícones do app · v8.2 (Bloco 1)
# Mesmo motor das relíquias (relic.py/mats.py): material + glifo entalhado + relevo + brilho do sulco.
# Canais do glifo: R = profundidade do entalhe · G = luz que vaza · B = preenchimento (sangue/tinta)
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relic import *
from mats import *

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'arte')
R = random.Random(777)


def save(name, svg):
    open(f'{OUT}/{name}', 'w').write(svg)


def G(inner, extra=''):
    return f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"{extra}>{inner}</g>'


def P(d, col, w, extra=''):
    return f'<path d="{d}" stroke="{col}" stroke-width="{w}"{extra}/>'


def star(cx, cy, r, rot=-90):
    pts = [(cx + r * math.cos(math.radians(rot + 72 * k)), cy + r * math.sin(math.radians(rot + 72 * k))) for k in range(5)]
    order = [0, 2, 4, 1, 3, 0]
    return 'M' + 'L'.join(f'{pts[i][0]:.1f} {pts[i][1]:.1f}' for i in order), pts


def eye_sigil(cx, cy, w, col_lid=CG, col_iris=CF, slit=False):
    """olho entalhado: pálpebra em losango curvo, íris cheia, pupila vazada"""
    h = w * .34
    lid = f'<path d="M{cx-w} {cy}Q{cx} {cy-h*2} {cx+w} {cy}Q{cx} {cy+h*2} {cx-w} {cy}Z" fill="{CARVE}" stroke="{col_lid}" stroke-width="{max(3,w*.07):.1f}"/>'
    iris = f'<circle cx="{cx}" cy="{cy}" r="{w*.36:.1f}" fill="{col_iris}" stroke="{CG}" stroke-width="{max(2,w*.04):.1f}"/>'
    if slit:
        pup = f'<ellipse cx="{cx}" cy="{cy}" rx="{w*.07:.1f}" ry="{w*.3:.1f}" fill="{CARVE}" stroke="{CARVE}"/>'
    else:
        pup = f'<circle cx="{cx}" cy="{cy}" r="{w*.14:.1f}" fill="{CARVE}" stroke="{CARVE}"/>'
    lashes = ''.join(
        f'M{cx+dx*w:.1f} {cy-dy*w:.1f}l{dx*w*.18:.1f} {-dy*w*.34:.1f}' for dx, dy in ((-.6, .42), (-.3, .52), (0, .56), (.3, .52), (.6, .42)))
    return lid + iris + pup + P(lashes, CG, max(2.6, w * .045))


def circ_clip(idn, cx, cy, r):
    return f'<clipPath id="{idn}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>'


def wrap_round(defs, glyph, over, title, size, r, edge='#050304'):
    """igual a wrap(), mas recorta em disco (selo e círculo não podem ter fundo quadrado)"""
    w, h = size
    cx, cy = w / 2, h / 2
    rim = (f'<radialGradient id="rimg" cx=".5" cy=".5" r=".5"><stop offset=".8" stop-color="{edge}" stop-opacity="0"/>'
           f'<stop offset=".95" stop-color="{edge}" stop-opacity=".8"/><stop offset="1" stop-color="{edge}" stop-opacity="1"/></radialGradient>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><title>{title}</title>'
            f'<defs>{defs}{rim}{circ_clip("cc", cx, cy, r)}</defs>'
            f'<g clip-path="url(#cc)"><g filter="url(#m)"><rect x="-12" y="-12" width="{w+24}" height="{h+24}" fill="#000"/>{glyph}</g>{over}'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#rimg)"/></g></svg>')


# ---------- SELO · ferro enegrecido, tinta de sangue seca, rebites ----------
def selo():
    S = (400, 400)
    cx = cy = 200
    ring = (f'<circle cx="{cx}" cy="{cy}" r="184" stroke="{CARVE}" stroke-width="7"/>'
            f'<circle cx="{cx}" cy="{cy}" r="172" stroke="{SHG}" stroke-width="2.4"/>'
            f'<circle cx="{cx}" cy="{cy}" r="116" stroke="{CARVE}" stroke-width="4.5"/>'
            f'<circle cx="{cx}" cy="{cy}" r="106" stroke="{SHG}" stroke-width="2" stroke-dasharray="2 7"/>')
    txt = (f'<defs><path id="tp" d="M200 200m-143 0a143 143 0 1 1 286 0a143 143 0 1 1-286 0"/></defs>'
           f'<text font-family="Courier New,Courier,monospace" font-size="25" font-weight="700" fill="{CF}" stroke="{CG}" stroke-width="1.2">'
           f'<textPath href="#tp" textLength="884" lengthAdjust="spacing">CONFIDENCIAL · ORDEM PARANORMAL · CONFIDENCIAL ·</textPath></text>')
    sig = eye_sigil(cx, cy, 78, slit=True)
    st, _ = star(cx, cy, 100)
    pent = P(st, SHG, 2.6)
    ticks = ring_ticks(cx, cy, 120, 130, 36, CARVE, 3, 0)
    gl = G(ring + txt + pent + ticks + sig)
    defs = pipeline(mat_iron(33), glow=('#e0343d', '#a50f1c', '#3a0408'), fill=('#2b0307', .96, 1.4),
                    seed=19, surf=6.5, spill=.45, wob=5, size=S) + vignette()
    rivets = ''
    for k in range(8):
        a = math.radians(22.5 + 45 * k)
        x, y = cx + 196 * math.cos(a), cy + 196 * math.sin(a)
        rivets += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#050303" opacity=".7"/><circle cx="{x:.1f}" cy="{y:.1f}" r="3.8" fill="url(#rv)"/>'
    over = ('<defs><radialGradient id="rv" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8a7d72"/><stop offset=".5" stop-color="#3a302b"/>'
            '<stop offset="1" stop-color="#0c0908"/></radialGradient></defs>') + rivets
    return wrap_round(defs, gl, over, 'Selo', S, 199)


# ---------- CÍRCULO · pedra fria, círculo ritual com os cinco elementos ----------
def circulo():
    S = (600, 600)
    cx = cy = 300
    rings = (f'<circle cx="{cx}" cy="{cy}" r="288" stroke="{CARVE}" stroke-width="5"/>'
             f'<circle cx="{cx}" cy="{cy}" r="270" stroke="{SHG}" stroke-width="2.2" stroke-dasharray="3 9"/>'
             f'<circle cx="{cx}" cy="{cy}" r="212" stroke="{CARVE}" stroke-width="3.6"/>'
             f'<circle cx="{cx}" cy="{cy}" r="150" stroke="{SHG}" stroke-width="3"/>')
    ticks = ring_ticks(cx, cy, 272, 286, 72, CARVE, 2.2, 0) + ring_ticks(cx, cy, 214, 228, 36, SHG, 2.4, 5)
    st, pts = star(cx, cy, 212)
    pent = P(st, CARVE, 4.6) + P(star(cx, cy, 150, 90)[0], SHG, 2.4)
    nodes = ''
    glow_cols = ['#d4182a', '#cfd6ff', '#b784ff', '#ffc24a', '#e8e0cf']
    for i, (x, y) in enumerate(pts):
        nodes += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="15" fill="{CF}" stroke="{CG}" stroke-width="4"/><circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="{CARVE}" stroke="{CARVE}"/>'
        # pequena runa (haste + ramos) ao lado de cada ponta
        ax, ay = x + 36 * math.cos(math.radians(-90 + 72 * i)), y + 36 * math.sin(math.radians(-90 + 72 * i))
        nodes += P(f'M{ax:.1f} {ay-12:.1f}V{ay+12:.1f}M{ax-7:.1f} {ay-5:.1f}L{ax:.1f} {ay-12:.1f}L{ax+7:.1f} {ay-5:.1f}', SHG, 3)
    inner = eye_sigil(cx, cy, 66, slit=True)
    gl = G(rings + ticks + pent + nodes + inner)
    defs = pipeline(mat_stone(13, cool=True), glow=('#e7d9ff', '#8a52ee', '#2a1470'), seed=14, surf=7, spill=.6,
                    spec=.35, spec_exp=10, dif_k=1.3, wob=6, size=S) + vignette()
    return wrap_round(defs, gl, '', 'Círculo ritual', S, 298, '#040306')


# ---------- HERO · madeira queimada, olho entalhado, brasa e silhueta da cidade ----------
def hero():
    S = (1200, 400)
    cx, cy = 960, 168
    rings = (f'<circle cx="{cx}" cy="{cy}" r="150" stroke="{CARVE}" stroke-width="5"/>'
             f'<circle cx="{cx}" cy="{cy}" r="134" stroke="{SHG}" stroke-width="2.4" stroke-dasharray="2 8"/>'
             f'<circle cx="{cx}" cy="{cy}" r="92" stroke="{CARVE}" stroke-width="3.4"/>')
    ticks = ring_ticks(cx, cy, 152, 168, 48, SHG, 2.6, 2)
    st, _ = star(cx, cy, 134)
    lines = P(st, SHG, 2.4)
    rays = P(f'M{cx} {cy-210}V{cy-170}M{cx-140} {cy-120}l22 22M{cx+140} {cy-120}l-22 22', SHG, 2.6)
    sig = eye_sigil(cx, cy, 82, slit=True)
    # linhas finas da parede (sulcos de rachadura riscados à mão)
    wall = ''.join(P(f'M{R.randint(0,1100)} {R.randint(20,260)}l{R.randint(40,160)} {R.randint(-30,30)}', SHG, 1.2) for _ in range(14))
    gl = G(wall + rays + rings + ticks + lines + sig)
    defs = pipeline(mat_wood(41), glow=('#ff5a3a', '#a30f1e', '#350509'), fill=('#2a0408', .94, 1.2), seed=23, surf=6,
                    spill=.8, spec=.4, spec_exp=9, dif_k=1.5, wob=6, size=S, hbf=.012) + vignette()
    # silhueta da cidade: relevo escuro por cima (não entra no filtro do material)
    sky = 'M0 400V300h40v-36h26v36h24v-70h32v70h36v-28h46v28h28v-96h38v96h52v-48h32v48h44v-30h26v30h30v-120h12v-34h14v34h12v120h38v-52h34v52h30v-76h36v76h40v-40h48v40h30v-60h28v60h46v-90h34v90h56v-46h38v46h34v-72h30v72h40v-34h50v34h24v-58h26v58h34V400Z'
    over = (f'<defs><linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#09080b" stop-opacity="0"/><stop offset="1" stop-color="#09080b" stop-opacity=".95"/></linearGradient>'
            f'<filter id="sk" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/>'
            f'<feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>'
            f'<radialGradient id="ember" cx=".8" cy=".42" r=".5"><stop offset="0" stop-color="#d4182a" stop-opacity=".42"/><stop offset="1" stop-color="#d4182a" stop-opacity="0"/></radialGradient></defs>'
            f'<rect width="1200" height="400" fill="url(#ember)" style="mix-blend-mode:screen"/>'
            f'<path d="{sky}" fill="#060509" stroke="#3a1219" stroke-width="1.4" stroke-opacity=".7" filter="url(#sk)"/>'
            f'<rect y="250" width="1200" height="150" fill="url(#fog)"/>')
    emb = ''.join(f'<circle cx="{R.randint(520,1180)}" cy="{R.randint(40,300)}" r="{R.uniform(.8,2.2):.1f}" fill="#ff7a2a" opacity="{R.uniform(.4,.9):.2f}"/>' for _ in range(26))
    wins = ''.join(f'<rect x="{x}" y="{y}" width="4" height="6" fill="{R.choice(["#c9822c","#a3192a","#e0a43a"])}" opacity="{R.uniform(.25,.75):.2f}"/>' for x, y in ((R.randint(10,1180)//6*6, R.randint(240,380)//8*8) for _ in range(58)))
    over += f'<g filter="url(#sk)">{emb}</g><g>{wins}</g>'
    svg = wrap(defs, gl, over, 'Hero', S)
    return svg.replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMaxYMid slice"', 1)


# ---------- ÍCONE DO APP · chapa de ferro enegrecido com selo de sangue ----------
def icone():
    S = (400, 400)
    cx = cy = 200
    ring = f'<circle cx="{cx}" cy="{cy}" r="150" stroke="{CARVE}" stroke-width="12"/><circle cx="{cx}" cy="{cy}" r="132" stroke="{SHG}" stroke-width="3.5" stroke-dasharray="2 8"/>'
    st, _ = star(cx, cy, 128)
    pent = P(st, CG, 7) + P(st, CARVE, 5)
    sig = eye_sigil(cx, cy, 58, slit=True)
    gl = G(ring + pent + sig)
    defs = pipeline(mat_iron(47, rust=False), glow=('#ff5a64', '#d01526', '#5a040c'), fill=('#3a0409', .98, 1.6), seed=27, surf=7,
                    spill=1.25, wob=6, size=S) + vignette()
    riv = ''.join(f'<circle cx="{x}" cy="{y}" r="9" fill="#050303" opacity=".7"/><circle cx="{x}" cy="{y}" r="7" fill="url(#rv)"/>' for x, y in ((24, 24), (376, 24), (24, 376), (376, 376)))
    over = ('<defs><radialGradient id="rv" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8a7d72"/><stop offset=".5" stop-color="#3a302b"/>'
            '<stop offset="1" stop-color="#0c0908"/></radialGradient></defs>') + riv
    return wrap(defs, gl, over, 'Ordem Paranormal', S)


def render_png(svg_path, out_path, px):
    from playwright.sync_api import sync_playwright
    html = f'<body style="margin:0;background:#0b090c"><img src="file://{svg_path}" style="width:{px}px;height:{px}px;display:block"></body>'
    tmp = '/tmp/_icone.html'
    open(tmp, 'w').write(html)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': px, 'height': px})
        pg.goto('file://' + tmp)
        pg.wait_for_timeout(900)
        pg.screenshot(path=out_path)
        b.close()


if __name__ == '__main__':
    save('selo.svg', selo())
    save('circulo.svg', circulo())
    save('hero.svg', hero())
    ic = icone()
    tmp_svg = '/tmp/_icone.svg'
    open(tmp_svg, 'w').write(ic)
    for px in (192, 512):
        render_png(tmp_svg, f'{OUT}/icon-{px}.png', px)
    print('ok')
