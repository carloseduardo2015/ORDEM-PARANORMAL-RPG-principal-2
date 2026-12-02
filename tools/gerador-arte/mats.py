from relic import *

def mat_iron(seed=21, rust=True):
    """ferro oxidado enegrecido: metal quase preto, grão fino, manchas de ferrugem e escamas"""
    s=[turb('ia',.006,3,seed),gray('ia','iag'),contrast('iag','iac',2.2,-.55),
       turb('ib',.85,2,seed+3),gray('ib','ibg'),contrast('ibg','ibc',1.6,-.3),
       ramp('iac','ibase',['#070505','#0f0b0a','#1b1411','#2a1f19']),
       f'<feComposite in="ibase" in2="ibc" operator="arithmetic" k1="0.9" k2="0.35" k3="0" k4="0" result="metal"/>']
    if rust:
        s+=[turb('ic',.03,4,seed+7),gray('ic','icg'),contrast('icg','icm',9,-4.9),mask_from('icm','icma'),
            turb('id',.18,3,seed+9),gray('id','idg'),contrast('idg','idc',2.4,-.7),
            ramp('idc','rcol',['#0f0503','#220c06','#3b180b','#52210e','#6c2f13']),
            '<feComposite in="rcol" in2="icma" operator="in" result="rustm"/>',
            '<feMerge result="mc"><feMergeNode in="metal"/><feMergeNode in="rustm"/></feMerge>']
    else:
        s+=['<feOffset in="metal" result="mc"/>']
    return ''.join(s)

def mat_stone(seed=7, cool=False, cracks=True):
    """pedra antiga: manchas grandes, grão, rachaduras escuras"""
    ramp_c=['#07080b','#101217','#1b1e25','#2c3038','#444a55'] if cool else ['#0d0b09','#1b1814','#2e2a24','#4a4439','#6a6354']
    s=[turb('sa',.011,3,seed),gray('sa','sag'),contrast('sag','sac',2.4,-.7),ramp('sac','sbase',ramp_c),
       turb('sb',.38,2,seed+2),gray('sb','sbg'),contrast('sbg','sbc',1.7,-.35),
       '<feComposite in="sbase" in2="sbc" operator="arithmetic" k1="1.0" k2="0.12" k3="0" k4="0" result="stone"/>']
    if cracks:
        s+=[turb('sk',.017,2,seed+4,'turbulence'),gray('sk','skg'),contrast('skg','skl',-13,1.02),mask_from('skl','skm'),
            flood_in('#050505','skm','skf',.85),'<feMerge result="mc"><feMergeNode in="stone"/><feMergeNode in="skf"/></feMerge>']
    else:
        s+=['<feOffset in="stone" result="mc"/>']
    return ''.join(s)

def mat_bone(seed=11):
    s=[turb('ba',.009 ,3,seed),gray('ba','bag'),contrast('bag','bac',2.3,-.62),
       ramp('bac','bbase',['#3f3424','#6a5a3e','#93825c','#b5a47c','#cdbf9b']),
       turb('bb',"0.022 .2",3,seed+3),gray('bb','bbg'),contrast('bbg','bbc',1.25,-.12),
       '<feComposite in="bbase" in2="bbc" operator="arithmetic" k1="1.0" k2="0.1" k3="0" k4="0" result="b1"/>',
       turb('bc',.011,3,seed+8),gray('bc','bcg'),contrast('bcg','bcm',4,-1.7),mask_from('bcm','bcma'),
       flood_in('#5a3a14','bcma','stain',.5),
       turb('bp',.75,1,seed+12),gray('bp','bpg'),contrast('bpg','bpm',11,-7.2),mask_from('bpm','bpma'),flood_in('#2c1d0d','bpma','pores',.7),
       turb('bk',.02,2,seed+4,'turbulence'),gray('bk','bkg'),contrast('bkg','bkl',-14,1.03),mask_from('bkl','bklm'),flood_in('#3b2a14','bklm','crk',.8),
       '<feMerge result="mc"><feMergeNode in="b1"/><feMergeNode in="stain"/><feMergeNode in="pores"/><feMergeNode in="crk"/></feMerge>']
    return ''.join(s)

def mat_wood(seed=31, warm=True):
    """madeira queimada: grão longitudinal, carvão, rachaduras de escamas"""
    ramp_c=['#020101','#070403','#0e0907','#1b120d','#2f1e14'] if warm else ['#020103','#060509','#0d0a12','#17121e','#271f33']
    s=[turb('wa',"0.007 .07",4,seed),gray('wa','wag'),contrast('wag','wac',2.0,-.45),ramp('wac','wbase',ramp_c),
       turb('wb',.5,2,seed+2),gray('wb','wbg'),contrast('wbg','wbc',1.5,-.3),
       '<feComposite in="wbase" in2="wbc" operator="arithmetic" k1="1.0" k2="0.1" k3="0" k4="0" result="wood"/>',
       turb('wk',.045,2,seed+4,'turbulence'),gray('wk','wkg'),contrast('wkg','wkl',-11,.98),mask_from('wkl','wkm'),flood_in('#000','wkm','wkf',.9),
       '<feMerge result="mc"><feMergeNode in="wood"/><feMergeNode in="wkf"/></feMerge>']
    return ''.join(s)

def moss_layer(seed=5, hole=(200,112,95,60)):
    """camada de musgo (fora do filtro principal), com máscara que poupa o glifo central"""
    cx,cy,rx,ry=hole
    f=(f'<filter id="ms" filterUnits="userSpaceOnUse" x="-10" y="-10" width="420" height="260" color-interpolation-filters="sRGB">'
       +turb('mA',.032,4,seed)+gray('mA','mAg')+contrast('mAg','mAc',6.5,-3.1)+mask_from('mAc','mAm')
       +turb('mB',.45,3,seed+3)+f'<feDisplacementMap in="mAm" in2="mB" scale="9" xChannelSelector="R" yChannelSelector="G" result="mm"/>'
       +turb('mC',.07,3,seed+6)+gray('mC','mCg')+contrast('mCg','mCc',2.2,-.55)
       +ramp('mCc','mcol',['#0a1407','#18280f','#2c4519','#4a6b26','#7f9a3e'])
       +'<feComposite in="mcol" in2="mm" operator="in" result="mfill"/>'
       +'<feGaussianBlur in="mm" stdDeviation="1.4" result="mh"/>'
       +'<feDiffuseLighting in="mh" surfaceScale="5" diffuseConstant="1.1" lighting-color="#fff" result="mdif"><feDistantLight azimuth="225" elevation="55"/></feDiffuseLighting>'
       +'<feComposite in="mfill" in2="mdif" operator="arithmetic" k1="1.3" k2="0" k3="0" k4="0" result="ml"/>'
       +'<feComposite in="ml" in2="mm" operator="in" result="mlit"/>'
       +'<feGaussianBlur in="mm" stdDeviation="2.2" result="msh"/><feOffset in="msh" dx="1" dy="2" result="mso"/>'
       +'<feFlood flood-color="#000" flood-opacity=".55"/><feComposite in2="mso" operator="in" result="mshadow"/>'
       +'<feMerge><feMergeNode in="mshadow"/><feMergeNode in="mlit"/></feMerge></filter>')
    mk=(f'<radialGradient id="mkg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000"/><stop offset=".62" stop-color="#000"/><stop offset=".92" stop-color="#fff"/></radialGradient>'
        f'<mask id="mk" maskUnits="userSpaceOnUse" x="-10" y="-10" width="420" height="260"><rect x="-10" y="-10" width="420" height="260" fill="#000"/>'
        f'<ellipse cx="200" cy="112" rx="290" ry="190" fill="url(#mkg)"/><ellipse cx="40" cy="250" rx="150" ry="70" fill="#fff"/><ellipse cx="370" cy="256" rx="130" ry="60" fill="#fff"/>'
        f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#000" filter="url(#mkb)"/></mask><filter id="mkb"><feGaussianBlur stdDeviation="14"/></filter>')
    return f+mk, '<rect x="-10" y="-10" width="420" height="260" filter="url(#ms)" mask="url(#mk)"/>'

def crack_glow(color, halo, seed=4, bf=.02, thr=-13, base=1.0, hole=(200,112,150,90), op=.9, idn='ck'):
    """rachaduras que emitem luz (brasas / energia), mais fortes perto do glifo"""
    cx,cy,rx,ry=hole
    f=(f'<filter id="{idn}" filterUnits="userSpaceOnUse" x="-10" y="-10" width="420" height="260" color-interpolation-filters="sRGB">'
       +turb('kt',bf,2,seed,'turbulence')+gray('kt','ktg')+contrast('ktg','ktl',thr,base)+mask_from('ktl','ktm')
       +'<feGaussianBlur in="ktm" stdDeviation=".55" result="kc"/><feGaussianBlur in="ktm" stdDeviation="3.2" result="kh"/>'
       +flood_in(color,'kc','kcc',1)+flood_in(halo,'kh','khc',.8)+'<feMerge><feMergeNode in="khc"/><feMergeNode in="kcc"/></feMerge></filter>')
    m=(f'<radialGradient id="{idn}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#000"/></radialGradient>'
       f'<mask id="{idn}m" maskUnits="userSpaceOnUse" x="-10" y="-10" width="420" height="260"><rect x="-10" y="-10" width="420" height="260" fill="#000"/><ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#{idn}g)"/></mask>')
    return f+m, f'<rect x="-10" y="-10" width="420" height="260" filter="url(#{idn})" mask="url(#{idn}m)" opacity="{op}"/>'

def mat_brushed(ramp_c, seed=51):
    """metal escovado: estrias horizontais finas, riscos e manchas de pátina"""
    s=[turb('ra','0.004 .5',2,seed),gray('ra','rag'),contrast('rag','rac',1.3,-.16),ramp('rac','rbase',ramp_c),
       turb('rb','0.012 .9',2,seed+3),gray('rb','rbg'),contrast('rbg','rbc',1.3,-.3),
       '<feComposite in="rbase" in2="rbc" operator="arithmetic" k1=".9" k2=".1" k3="0" k4="0" result="r1"/>',
       turb('rp',.013,3,seed+7),gray('rp','rpg'),contrast('rpg','rpm',4,-1.8),mask_from('rpm','rpma'),flood_in('#1d160e','rpma','patina',.5),
       '<feMerge result="mc"><feMergeNode in="r1"/><feMergeNode in="patina"/></feMerge>']
    return ''.join(s)

def mat_leather(ramp_c, seed=61):
    """couro envelhecido: granulado, rugas e desgaste nas dobras"""
    s=[turb('la',.09,2,seed),gray('la','lag'),contrast('lag','lac',1.7,-.38),ramp('lac','lbase',ramp_c),
       turb('lb',"0.01 .016",3,seed+3),gray('lb','lbg'),contrast('lbg','lbc',1.2,-.12),
       '<feComposite in="lbase" in2="lbc" operator="arithmetic" k1="1.0" k2=".05" k3="0" k4="0" result="l1"/>',
       turb('lw',.02,3,seed+9),gray('lw','lwg'),contrast('lwg','lwm',6,-3.6),mask_from('lwm','lwma'),flood_in('#c9a878','lwma','wear',.12),
       turb('lk',.03,2,seed+4,'turbulence'),gray('lk','lkg'),contrast('lkg','lkl',-14,1.03),mask_from('lkl','lklm'),flood_in('#0d0705','lklm','fold',.6),
       '<feMerge result="mc"><feMergeNode in="l1"/><feMergeNode in="wear"/><feMergeNode in="fold"/></feMerge>']
    return ''.join(s)

def mat_painted(ramp_c, seed=71):
    """chapa militar pintada e descascada: tinta fosca, lascas mostrando aço e ferrugem"""
    s=[turb('pa',.02,3,seed),gray('pa','pag'),contrast('pag','pac',2.2,-.6),ramp('pac','pbase',ramp_c),
       turb('pb',.45,2,seed+2),gray('pb','pbg'),contrast('pbg','pbc',1.2,-.2),
       '<feComposite in="pbase" in2="pbc" operator="arithmetic" k1="1" k2=".07" k3="0" k4="0" result="p1"/>',
       turb('pc',.05,3,seed+6),gray('pc','pcg'),contrast('pcg','pcm',14,-9.8),mask_from('pcm','pcma'),
       turb('pd',.35,3,seed+8),gray('pd','pdg'),contrast('pdg','pdc',2.0,-.55),ramp('pdc','steel',['#0c0a09','#17130f','#241f1b','#3a332d']),
       '<feComposite in="steel" in2="pcma" operator="in" result="chips"/>',
       turb('pe',.09,2,seed+12),gray('pe','peg'),contrast('peg','pem',10,-6.9),mask_from('pem','pema'),flood_in('#4a2410','pema','pr',.7),
       '<feMerge result="mc"><feMergeNode in="p1"/><feMergeNode in="chips"/><feMergeNode in="pr"/></feMerge>']
    return ''.join(s)
