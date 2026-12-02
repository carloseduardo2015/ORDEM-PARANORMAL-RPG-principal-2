/* v8.0 · Mesa 3D imersiva (Three.js r128). Usa os mesmos dados do mapa 2D (m.tk, m.wl, m.ob, m.mk, m.fg, m.bg, m.gs, m.lz):
   terreno com relevo, sombras reais, neblina, céu dinâmico (segue a hora do calendário), texturas com relevo,
   cenário ao redor e câmera com inércia (mouse e toque). Three.js vem de /vendor/ (se existir) ou do jsDelivr. */
(() => {
  'use strict';
  if (typeof VIEW === 'undefined' || !VIEW.mesa) return;
  const LSg = k => { try { return localStorage.getItem(k) } catch (e) { return null } }, LSs = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  document.body.classList.toggle('navoff', LSg('op_navoff') == '1');
  const SRC = [['/vendor/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'], ['/vendor/OrbitControls.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js']];
  const ld = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); no() }; document.head.appendChild(s) });
  const libs = () => libs.p || (libs.p = (async () => { for (const [a, b] of SRC) { if (a.includes('three.min')) { if (!window.THREE) await (window.__threeP = window.__threeP || ld(a).catch(() => ld(b)).catch(e => { window.__threeP = null; throw e })); continue } try { await ld(a) } catch (e) { await ld(b) } } })().catch(e => { libs.p = null; throw e }));

  // ---- ruído e texturas procedurais (colorido + relevo) ----
  const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) };
  const vn = (x, y, p) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (i, j) => hs(((i % p) + p) % p, ((j % p) + p) % p); return h(ix, iy) * (1 - u) * (1 - v) + h(ix + 1, iy) * u * (1 - v) + h(ix, iy + 1) * (1 - u) * v + h(ix + 1, iy + 1) * u * v };
  const nz = (x, y) => vn(x, y, 1e6), fbm = (x, y) => nz(x, y) * .55 + nz(x * 2.1, y * 2.1) * .3 + nz(x * 4.3, y * 4.3) * .15;
  const fb = (u, v) => vn(u * 4, v * 4, 4) * .5 + vn(u * 8, v * 8, 8) * .3 + vn(u * 16, v * 16, 16) * .2 + (hs(u * 977, v * 313) - .5) * .14;
  const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
  const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255], C = h => new THREE.Color(h).convertSRGBToLinear();
  const TX = {};
  function tex(k, c1, c2, brick) {
    if (TX[k]) return TX[k];
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d'), im = g.createImageData(N, N), a = rgb(c1), b = rgb(c2);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const n = Math.max(0, Math.min(1, fb(x / N, y / N))), i = (y * N + x) * 4; for (let c = 0; c < 3; c++) im.data[i + c] = a[c] + (b[c] - a[c]) * n; im.data[i + 3] = 255 }
    g.putImageData(im, 0, 0);
    if (brick) { g.fillStyle = 'rgba(15,10,8,.7)'; for (let r = 0; r < 8; r++) { g.fillRect(0, r * 32, N, 3); for (let x = (r % 2) * 32; x < N; x += 64) g.fillRect(x, r * 32, 3, 32) } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = T.aniso; return TX[k] = t;
  }

  // ---- texturas PBR procedurais: cor + relevo + rugosidade (concreto rachado, metal escovado, madeira envelhecida) ----
  const pn = (u, v, fx, fy) => { const x = u * fx, y = v * fy, ix = Math.floor(x), iy = Math.floor(y), a = x - ix, b = y - iy, s = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (i, j) => hs(((i % fx) + fx) % fx + fx * .37, ((j % fy) + fy) % fy + fy * .61); return h(ix, iy) * (1 - s) * (1 - q) + h(ix + 1, iy) * s * (1 - q) + h(ix, iy + 1) * (1 - s) * q + h(ix + 1, iy + 1) * s * q };
  const PB = {};
  function pbr(k) {
    if (PB[k]) return PB[k];
    const N = T.lite ? 128 : 256, cs = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = N; return c }), ims = cs.map(c => c.getContext('2d').createImageData(N, N)), pts = [];
    for (let i = 0; i < 16; i++) pts.push([hs(i, 7.1), hs(i + 40, 3.3)]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4; let r, g, b, h, ro;
      if (k == 'conc') {
        const n = pn(u, v, 6, 6) * .5 + pn(u, v, 16, 16) * .3 + pn(u, v, 48, 48) * .2; let d1 = 9, d2 = 9;
        for (const p of pts) { let dx = Math.abs(u - p[0]); dx = Math.min(dx, 1 - dx); let dy = Math.abs(v - p[1]); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d } else if (d < d2) d2 = d }
        const cr = 1 - sm(0, .007 + .01 * pn(u, v, 12, 12), d2 - d1), st = sm(.55, .9, pn(u, v, 4, 4)) * .25, l = .34 + n * .3 - cr * .26 - st * .5;
        r = l * 255; g = l * 250; b = l * 240; h = .6 + n * .3 - cr * .6; ro = .86 + n * .1 - cr * .1;
      } else if (k == 'metal') {
        const s1 = pn(u, v, 2, 220), s2 = pn(u, v, 3, 90), sc = hs(Math.floor(u * 40), Math.floor(v * 300)) > .985 ? 1 : 0, pl = Math.abs(((u * 4) % 1) - .5) > .475 || Math.abs(((v * 4) % 1) - .5) > .475 ? 1 : 0, ox = sm(.6, .95, pn(u, v, 5, 5)) * .3, l = .42 + s1 * .22 + s2 * .1 + sc * .25 - pl * .25;
        r = (l + ox * .35) * 220; g = (l + ox * .12) * 222; b = l * 232; h = .5 + s1 * .2 + sc * .2 - pl * .45; ro = .32 + s1 * .25 + ox * .4;
      } else {
        const wr = pn(u, v, 2, 8), gr = Math.sin((u * 9 + wr * 2.4) * 6.2832) * .5 + .5, pl = Math.abs(((u * 3) % 1) - .5) > .487 ? 1 : 0, kn = pn(u, v, 7, 7), age = pn(u, v, 10, 10), cr = pl + (pn(u, v, 3, 90) > .84 ? .6 : 0), l = (.32 + gr * .22 + age * .12) * (1 - cr * .6);
        r = l * 190; g = l * 130; b = l * 80; h = .5 + gr * .3 - cr * .5 + kn * .1; ro = .7 + age * .25;
      }
      const d0 = ims[0].data, d1 = ims[1].data, d2 = ims[2].data; d0[i] = r; d0[i + 1] = g; d0[i + 2] = b; d0[i + 3] = 255;
      d1[i] = d1[i + 1] = d1[i + 2] = h * 255; d1[i + 3] = 255; d2[i] = d2[i + 1] = d2[i + 2] = ro * 255; d2[i + 3] = 255;
    }
    cs.forEach((c, j) => c.getContext('2d').putImageData(ims[j], 0, 0));
    const t = cs.map((c, j) => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = T.aniso; if (!j) x.encoding = THREE.sRGBEncoding; return x });
    return PB[k] = { map: t[0], bump: t[1], rough: t[2] };
  }

  // ---- ambientes (hora do dia) ----
  const PR = [null,
    { n: 'Dia', sc: '#fff0d4', si: 2.6, el: .95, az: 2.2, top: '#3f78c0', hor: '#bcd2e0', fog: '#a9bccb', fd: .0095, hi: .75, hs: '#bcd4ff', hg: '#4a4234', st: 0 },
    { n: 'Entardecer', sc: '#ff8a4a', si: 1.9, el: .16, az: 3.6, top: '#3a3f78', hor: '#e8895a', fog: '#a86a58', fd: .012, hi: .5, hs: '#9a8ad0', hg: '#3a2a26', st: .25 },
    { n: 'Noite', sc: '#8fa8ff', si: .55, el: .7, az: 1.2, top: '#04050e', hor: '#141b36', fog: '#0b0f1f', fd: .017, hi: .35, hs: '#4a5a9a', hg: '#10121a', st: 1 },
    { n: 'Outro Lado', sc: '#ff2a3a', si: 1.1, el: .3, az: 2.6, top: '#1a0306', hor: '#7a1019', fog: '#3a0a10', fd: .026, hi: .45, hs: '#a0303a', hg: '#1a0508', st: .5 }];
  const MN = ['Auto (calendário)', 'Dia', 'Entardecer', 'Noite', 'Outro Lado'];
  const moodIdx = () => { const m = T && T.m; if (m && m.lz && P()) return 3; const k = +LSg('op_mood') || 0; if (k) return k; const c = D.cal, h = c && !c.real ? +c.h || 0 : new Date().getHours(); return h >= 6 && h < 17 ? 1 : (h >= 17 && h < 20) || h == 5 ? 2 : 3 };

  let T = null, OPT = null;   // OPT guarda as opções das ferramentas enquanto o 3D ainda não iniciou (T nulo)
  const hAt = (x, z) => { const d = Math.hypot(Math.max(Math.abs(x) - T.hx, 0), Math.max(Math.abs(z) - T.hz, 0)); return (nz(x * .35, z * .35) - .5) * .14 * (1 - sm(0, 2, d)) + sm(2.5, 30, d) * (fbm(x * .045 + 9, z * .045 + 9) * 22 - 3.5) - .5 * sm(0, 3, d) * (1 - sm(3, 9, d)) };
  const clear = g => { for (let i = g.children.length - 1; i >= 0; i--) { const c = g.children[i]; g.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.userData.own) { if (o.material.map) o.material.map.dispose(); o.material.dispose() } }) } };
  const lab = (t, col, s) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d'); g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(8,6,10,.7)'; g.fillRect(8, 8, 240, 48); g.fillStyle = col; g.fillText(String(t).slice(0, 14), 128, 43); const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, fog: false })); sp.material.userData.own = 1; sp.scale.set(s, s / 4, 1); return sp };

  function init() {
    const lite = matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
    const R = new THREE.WebGLRenderer({ antialias: !lite, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95; R.domElement.className = 'm3c';
    const dom0 = R.domElement, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1.6, .1, 800);
    T = { R, sc, cam, lite, aniso: R.capabilities.getMaxAnisotropy(), hx: 22.5, hz: 14, tk: {}, clock: new THREE.Clock(), sd: new THREE.Vector3(), ray: new THREE.Raycaster(), nd: new THREE.Vector2(), dg: null, tap: null, full: false };
    T.col = { top: C('#3f78c0'), hor: C('#bcd2e0'), fog: C('#a9bccb'), sc: C('#fff0d4'), hs: C('#bcd4ff'), hg: C('#4a4234') }; T.num = { si: 2, hi: .7, fd: .01, st: 0, el: .9, az: 2 }; T.first = 1;
    sc.fog = new THREE.FogExp2(0xaaaaaa, .01);
    T.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, .7); sc.add(T.hemi);
    const sun = T.sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; const S = lite ? 1024 : 1536; sun.shadow.mapSize.set(S, S);
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 10, far: 200 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sc.add(sun, sun.target);
    // céu: gradiente, sol/lua, nuvens e estrelas
    const sky = T.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sd: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: new THREE.Color() }, st: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vP;uniform vec3 top,hor,sd,sc;uniform float st,t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec3 d=normalize(vP);float y=max(d.y,0.);vec3 c=mix(hor,top,pow(y,.5));float q=max(dot(d,sd),0.);c+=sc*(pow(q,700.)*4.+pow(q,6.)*.3);vec2 u=d.xz/(d.y+.3)*2.+t*.012;float cl=smoothstep(.5,.85,n(u*2.)*.6+n(u*5.)*.4)*smoothstep(0.,.2,d.y);c=mix(c,mix(hor,vec3(.8),.4)*(.3+.5*length(sc)),cl*.5);c+=st*step(.9965,h(floor(d.xz/(d.y+.1)*230.)))*smoothstep(.1,.4,d.y);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
    })); sky.frustumCulled = false; sc.add(sky);
    // materiais com relevo
    const gt = tex('g', 0x1c261a, 0x4a4630); gt.repeat.set(70, 70);
    const bt = tex('b', 0x5e4034, 0x946e58, 1), wt = tex('w', 0x4a2e16, 0x93602c), rt = tex('r', 0x3d3d42, 0x7c7a80), kt = tex('k', 0x241a12, 0x54402c);
    const M = T.M = {
      gnd: new THREE.MeshStandardMaterial({ map: gt, bumpMap: gt, bumpScale: 2, roughness: 1, vertexColors: true }),
      wall: new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 3, roughness: .95 }),
      wood: new THREE.MeshStandardMaterial({ map: wt, bumpMap: wt, bumpScale: 2, roughness: .85 }),
      open: new THREE.MeshStandardMaterial({ map: wt, bumpMap: wt, bumpScale: 2, roughness: .8, emissive: 0x5a2a08 }),
      rock: new THREE.MeshStandardMaterial({ map: rt, bumpMap: rt, bumpScale: 3, roughness: .95, flatShading: true }),
      bark: new THREE.MeshStandardMaterial({ map: kt, bumpMap: kt, bumpScale: 2, roughness: 1 }),
      pine: new THREE.MeshStandardMaterial({ color: 0x14231a, roughness: 1, flatShading: true }),
      mnt: new THREE.MeshStandardMaterial({ color: 0x2c333f, roughness: 1, flatShading: true })
    };
    { const cn = pbr('conc'), mt = pbr('metal'), wd = pbr('wood'), pm = (p, bs, o) => new THREE.MeshStandardMaterial(Object.assign({ map: p.map, bumpMap: p.bump, bumpScale: bs, roughnessMap: p.rough, roughness: 1, metalness: 0 }, o));
      Object.assign(M, { wall: pm(cn, 3.5), wood: pm(wd, 2.2), open: pm(wd, 2.2, { emissive: 0x5a2a08 }), metal: pm(mt, 1.2, { metalness: .55, roughness: .9 }), rock: pm(cn, 3, { flatShading: true }) }) }
    dom0.addEventListener('webglcontextlost', e => { e.preventDefault(); T.lost = 1 }); dom0.addEventListener('webglcontextrestored', () => { T.lost = 0; T.mapSig = null; T.mid = null; const m = D.maps[D.mi]; if (m) try { sync(m) } catch (x) {} });
    ['env', 'dyn', 'toks', 'fx'].forEach(k => { T[k] = new THREE.Group(); sc.add(T[k]) });
    T.cell = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: .4, depthWrite: false })); T.cell.visible = false; sc.add(T.cell);
    // eventos (antes do OrbitControls, para poder arrastar tokens sem girar a câmera)
    const dom = R.domElement; dom.addEventListener('pointerdown', down); dom.addEventListener('pointermove', move); dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
    const o = T.ctl = new THREE.OrbitControls(cam, dom);
    Object.assign(o, { enableDamping: true, dampingFactor: .08, rotateSpeed: .65, zoomSpeed: .9, panSpeed: .8, screenSpacePanning: false, maxPolarAngle: 1.42, minPolarAngle: .12, minDistance: 3, maxDistance: 60, autoRotateSpeed: .5 });
    o.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  }

  // ---- terreno, cenário e partículas (dependem só do tamanho da arena) ----
  function envBuild() {
    const { env, fx, M, hx, hz } = T; clear(env); clear(fx); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, dm = new THREE.Object3D();
    const g = new THREE.PlaneGeometry(340, 340, 220, 220).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = hAt(x, z) - .05, n = fbm(x * .06, z * .06); p.setY(i, y); c.setRGB(.2 + n * .25 + sm(6, 16, y) * .25, .26 + n * .2 + sm(6, 16, y) * .2, .17 + n * .12 + sm(6, 16, y) * .28); c.toArray(col, i * 3) }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const gm = new THREE.Mesh(g, M.gnd); gm.receiveShadow = true; env.add(gm);
    const far = (x, z) => Math.hypot(Math.max(Math.abs(x) - hx, 0), Math.max(Math.abs(z) - hz, 0)), spot = (a, b, d0) => { for (let k = 0; k < 40; k++) { const r = a + rnd() * (b - a), t = rnd() * 6.283, x = Math.cos(t) * r, z = Math.sin(t) * r; if (far(x, z) > d0) return [x, z] } return [hx + 20, 0] };
    const inst = (geo, mat, n, f, sh) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { f(i); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix) } m.castShadow = sh; m.receiveShadow = true; m.frustumCulled = false; env.add(m); return m };
    const N = T.lite ? 140 : 260, tp = []; for (let i = 0; i < N; i++) { const [x, z] = spot(16, 120, 3.5), y = hAt(x, z); tp.push([x, y, z, .7 + rnd() * 1.1, rnd() * 6.28]) }
    const pl = (a, yo) => i => { const t = tp[i]; dm.position.set(t[0], t[1] + yo * t[3], t[2]); dm.rotation.set(0, t[4], 0); dm.scale.set(t[3], t[3], t[3]) };
    inst(new THREE.CylinderGeometry(.07, .17, 1.6, 6).translate(0, .8, 0), M.bark, N, pl(0, 0), true);
    inst(new THREE.ConeGeometry(.95, 2.6, 7).translate(0, 2.4, 0), M.pine, N, pl(0, 0), true); inst(new THREE.ConeGeometry(.65, 2.2, 7).translate(0, 3.9, 0), M.pine, N, pl(0, 0), true);
    const rg = new THREE.IcosahedronGeometry(1, 1), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) rp.setXYZ(i, rp.getX(i) * (.8 + hs(i, 1) * .4), rp.getY(i) * (.6 + hs(i, 2) * .5), rp.getZ(i) * (.8 + hs(i, 3) * .4)); rg.computeVertexNormals();
    inst(rg, M.rock, 90, i => { const [x, z] = spot(4, 100, 2.2), k = .4 + rnd() * 1.8; dm.position.set(x, hAt(x, z) + k * .25, z); dm.rotation.set(rnd(), rnd() * 6, rnd()); dm.scale.set(k, k, k) }, true);
    inst(new THREE.BoxGeometry(.55, 1, .14).translate(0, .5, 0), M.rock, 40, i => { const [x, z] = spot(4, 18, 2.5); dm.position.set(x, hAt(x, z) - .1, z); dm.rotation.set((rnd() - .5) * .3, rnd() * 6.28, (rnd() - .5) * .3); dm.scale.set(1, .7 + rnd() * .6, 1) }, true);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + rnd() * .3, r = 150 + rnd() * 18, h = 35 + rnd() * 35, m = new THREE.Mesh(new THREE.ConeGeometry(32 + rnd() * 28, h, 7), M.mnt); m.position.set(Math.cos(a) * r, h / 2 - 8, Math.sin(a) * r); m.rotation.y = rnd() * 6; env.add(m) }
    for (let i = 0; i < 8; i++) { const x = (i % 3 - 1) * (hx + 1.8) || (hx + 1.8), z = (Math.floor(i / 3) - 1) * (hz + 1.8) || (hz + 1.8), h = 3 + rnd() * 2.5, m = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, h, 10), M.rock); m.position.set(i % 2 ? x : -x, hAt(x, z) + h / 2 - .2, i % 3 ? z : -z); m.rotation.z = (rnd() - .5) * .12; m.castShadow = m.receiveShadow = true; env.add(m) }
    const R0 = Math.hypot(hx, hz) + 1.2, ring = T.ring = new THREE.Mesh(new THREE.RingGeometry(R0, R0 + .14, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc1121f, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); ring.position.y = .09; fx.add(ring);
    const EN = T.lite ? 200 : 450, ea = new Float32Array(EN * 3); for (let i = 0; i < EN * 3; i++) ea[i] = i % 3 == 1 ? rnd() * 14 : (rnd() - .5) * 90;
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ea, 3)); T.em = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xff9a4a, size: .13, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })); T.em.frustumCulled = false; fx.add(T.em);
    // neblina volumétrica rasteira (3 camadas de névoa em movimento) e lâmpadas tremeluzentes com sombra
    const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g2 = mc.getContext('2d'), im2 = g2.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const n = pn(x / 256, y / 256, 4, 4) * .55 + pn(x / 256, y / 256, 9, 9) * .3 + pn(x / 256, y / 256, 20, 20) * .15, i = (y * 256 + x) * 4; im2.data[i] = im2.data[i + 1] = im2.data[i + 2] = 255; im2.data[i + 3] = Math.max(0, Math.min(255, (n - .38) * 520)) } g2.putImageData(im2, 0, 0) }
    const mtx = new THREE.CanvasTexture(mc); mtx.wrapS = mtx.wrapT = THREE.RepeatWrapping; T.mist = [];
    (T.lite ? [.6] : [.3, .9]).forEach((yy, j) => { const mp = mtx.clone(); mp.needsUpdate = true; mp.repeat.set(3, 3); const mm = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mp, transparent: true, opacity: .2 - j * .04, depthWrite: false, fog: false, side: THREE.DoubleSide })); mm.position.y = yy; mm.userData.j = j; fx.add(mm); T.mist.push(mm) });
    T.la = []; [[-hx * .5, -hz * .45], [hx * .5, hz * .45]].forEach(([x, z], i) => { const y = 5.2, L = new THREE.PointLight(0xffa860, 2.6, 26, 1.5); L.position.set(x, y, z); L.userData.b = 2.6; const bulb = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })), cord = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 6, 4), M.bark); bulb.position.copy(L.position); cord.position.set(x, y + 3, z); fx.add(L, bulb, cord); T.la.push(L) });
  }

  // ---- mapa: piso (imagem ou pedra), paredes, objetos, marcadores e névoa ----
  function mapBuild(m, LY) {
    const { dyn, M, hx, hz } = T, gs = m.gs || 40, X = v => (v - 450) / gs, Z = v => (v - 280) / gs, W = hx * 2, H = hz * 2; clear(dyn); T.lb = [];
    const cv = document.createElement('canvas'); cv.width = 1800; cv.height = 1120; const g = cv.getContext('2d'), pat = g.createPattern(pbr('conc').map.image, 'repeat'), im = bgi(m);
    g.fillStyle = '#26272c'; g.fillRect(0, 0, 1800, 1120); g.fillStyle = pat; g.fillRect(0, 0, 1800, 1120);
    if (im) { g.drawImage(im, 0, 0, 1800, 1120); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .5; g.fillStyle = pat; g.fillRect(0, 0, 1800, 1120); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
    if (!LY.grade) { g.strokeStyle = 'rgba(255,255,255,.24)'; g.lineWidth = 3; for (let i = 0; i <= 1800; i += gs * 2) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1120); g.stroke() } for (let j = 0; j <= 1120; j += gs * 2) { g.beginPath(); g.moveTo(0, j); g.lineTo(1800, j); g.stroke() } }
    const bt = new THREE.CanvasTexture(cv); bt.encoding = THREE.sRGBEncoding; bt.anisotropy = T.aniso; const bm = new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: .8, roughness: .92 }); bm.userData.own = 1;
    const bg = new THREE.PlaneGeometry(W, H, Math.ceil(W * 3), Math.ceil(H * 3)).rotateX(-Math.PI / 2), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) bp.setY(i, hAt(bp.getX(i), bp.getZ(i)) + .03); bg.computeVertexNormals();
    const b = new THREE.Mesh(bg, bm); b.receiveShadow = true; dyn.add(b);
    [[0, -hz - .2, W + .8, .4], [0, hz + .2, W + .8, .4], [-hx - .2, 0, .4, H], [hx + .2, 0, .4, H]].forEach(([x, z, w, d]) => { const c = new THREE.Mesh(new THREE.BoxGeometry(w, .35, d), M.metal); c.position.set(x, .05, z); c.castShadow = c.receiveShadow = true; dyn.add(c) });
    LY.wl || (m.wl || []).forEach((w, i) => { const x1 = X(w.x1), z1 = Z(w.y1), x2 = X(w.x2), z2 = Z(w.y2), L = Math.hypot(x2 - x1, z2 - z1) + .2, h = 1.7 + hs(i, 3) * .5, bg2 = new THREE.BoxGeometry(L, h + .5, .2), uv = bg2.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, uv.getX(j) * L / 1.5); const k = new THREE.Mesh(bg2, M.wall); k.position.set((x1 + x2) / 2, Math.min(hAt(x1, z1), hAt(x2, z2)) + h / 2 - .25, (z1 + z2) / 2); k.rotation.y = -Math.atan2(z2 - z1, x2 - x1); k.castShadow = k.receiveShadow = true; dyn.add(k) });
    LY.ob || (m.ob || []).forEach(o => { const x = X(o.x), z = Z(o.y), y = hAt(x, z), h = o.a ? .45 : .8, k = new THREE.Mesh(new THREE.BoxGeometry(.8, h, .8), o.a ? M.open : M.wood); k.position.set(x, y + h / 2, z); k.rotation.y = hs(x, z) * 3; k.castShadow = k.receiveShadow = true; k.userData.oid = o.id; dyn.add(k); const l = lab(o.n, o.a ? '#ffb070' : '#fff', 1.6); l.position.set(x, y + 1.3, z); dyn.add(l); if (o.a) { const pl = new THREE.PointLight(0xff9a4a, 1.4, 5, 1.6); pl.position.set(x, y + .8, z); pl.userData.b = 1.4; if (T.lb.length < 4) T.lb.push(pl); dyn.add(pl) } });
    LY.mk || (m.mk || []).forEach(q => { const x = X(q.x), z = Z(q.y), y = hAt(x, z), p = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, 1.6, 6), M.bark), f = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .02), new THREE.MeshBasicMaterial({ color: 0xe2793c })); p.position.set(x, y + .8, z); f.position.set(x + .27, y + 1.4, z); p.castShadow = true; const l = lab('⚑' + q.n, '#e2793c', 1.2); l.position.set(x, y + 1.9, z); dyn.add(p, f, l) });
    LY.fg || (m.fg || []).forEach(f => { const w = f.w / gs, d = f.h / gs, k = new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, d), new THREE.MeshBasicMaterial({ color: 0, transparent: !P(), opacity: P() ? 1 : .5, depthWrite: !!P(), fog: false })); k.material.userData.own = 1; k.position.set(X(f.x) + w / 2, 1.6, Z(f.y) + d / 2); dyn.add(k) });
  }

  // ---- tokens: base com brilho, retrato em pé, nome e luz própria ----
  const hide = t => P() && (t.v == 'Mestre' || /^p:/.test(t.v || '') && t.v != 'p:' + ME.id);
  function mkTok(t) {
    const g = new THREE.Group(), col = new THREE.Color(t.c || '#c0392b'); g.userData.tid = t.id;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.44, .5, .14, 28), new THREE.MeshStandardMaterial({ color: col.clone().convertSRGBToLinear(), roughness: .45, metalness: .35 })); base.material.userData.own = 1; base.position.y = .07; base.castShadow = base.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.RingGeometry(.5, .64, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); ring.material.userData.own = 1; ring.position.y = .16;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 192; const c = cv.getContext('2d'), im = t.img && bgi({ bg: t.img }), cc = t.c || '#c0392b';
    c.fillStyle = cc; c.beginPath(); c.moveTo(56, 150); c.lineTo(72, 150); c.lineTo(64, 192); c.fill();
    c.beginPath(); c.arc(64, 58, 52, 0, 7); c.fillStyle = cc; c.fill();
    if (im) { c.save(); c.clip(); c.drawImage(im, 12, 6, 104, 104); c.restore() } else { c.fillStyle = '#fff'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.fillText(String(t.n || '?').slice(0, 2).toUpperCase(), 64, 74) }
    c.beginPath(); c.arc(64, 58, 52, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke();
    c.fillStyle = 'rgba(8,6,10,.78)'; c.fillRect(4, 116, 120, 28); c.fillStyle = '#fff'; c.font = 'bold 19px sans-serif'; c.textAlign = 'center'; c.fillText(String(t.n || '').slice(0, 11), 64, 137);
    const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, fog: false })); sp.material.userData.own = 1; sp.center.set(.5, 0); sp.scale.set(1.1, 1.65, 1); sp.position.y = .2; sp.userData.sp = 1;
    g.add(base, ring, sp); if (t.luz > 0 && T.nl < 6) { T.nl++; const L = new THREE.PointLight(0xffb15c, 1.6, (+t.luz + 2), 1.6); L.position.y = 1.1; L.userData.fl = 1; g.add(L) } return g;
  }
  function tokSync(m) {
    const gs = m.gs || 40, seen = new Set(); T.nl = 0;
    Object.values(T.tk).forEach(g => g.traverse(o => { if (o.userData.fl) T.nl++ }));
    (m.tk || []).forEach(t => {
      if (hide(t)) return; seen.add(t.id); let g = T.tk[t.id]; const sig = [t.n, t.c, t.img, t.luz, !!(t.img && bgi({ bg: t.img }))].join('|'), x = (t.x - 450) / gs, z = (t.y - 280) / gs;
      if (!g || g.userData.sig !== sig) { const o = g; if (o) { T.toks.remove(o); o.traverse(c => { if (c.userData.fl) T.nl-- }) } g = T.tk[t.id] = mkTok(t); g.userData.sig = sig; if (o) g.position.copy(o.position); else g.position.set(x, hAt(x, z), z); T.toks.add(g) }
      g.userData.tx = x; g.userData.tz = z;
    });
    Object.keys(T.tk).forEach(id => { if (!seen.has(id)) { T.toks.remove(T.tk[id]); delete T.tk[id] } });
  }

  function sync(m) {
    const gs = m.gs || 40, LY = (!P() && D.tab && D.tab.ly) || {};
    if (T.mid !== m.id) { T.mid = m.id; clear(T.toks); T.tk = {}; T.mapSig = null; T.gs = 0 }
    T.m = m;
    if (T.gs !== gs) { T.gs = gs; T.hx = 450 / gs; T.hz = 280 / gs; envBuild(); T.mapSig = null; reset() }
    const sig = JSON.stringify([m.bg, !!bgi(m), m.wl, m.ob, m.mk, m.fg, !!P(), LY, !!m.lz]);
    if (sig !== T.mapSig) { T.mapSig = sig; mapBuild(m, LY) }
    tokSync(m); T.tg = PR[moodIdx()];
  }
  function reset() { const k = Math.max(T.hx, T.hz * 1.6); T.cam.position.set(0, k * .8, T.hz * 1.35 + 4); T.ctl.target.set(0, 0, 0); T.ctl.update() }
  function fit() { if (!T || !T.box) return; const r = T.box.getBoundingClientRect(); if (!r.width) return; const H = r.height < 40 ? Math.round(r.width * .62) : r.height; T.R.setPixelRatio(T.pr || Math.min(devicePixelRatio || 1, T.lite ? 1.25 : 1.6)); T.R.setSize(r.width, H, false); T.cam.aspect = r.width / H; T.cam.updateProjectionMatrix() }

  // ---- interação: arrastar token (mesmas regras do 2D) e tocar em objeto para abrir/fechar ----
  const aim = e => { const r = T.R.domElement.getBoundingClientRect(); T.nd.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)); T.ray.setFromCamera(T.nd, T.cam) };
  const up3 = (o, f) => { while (o && !f(o)) o = o.parent; return o };
  const hit = (a, b, c, d, w) => { const dx = c - a, dy = d - b, sx = w.x2 - w.x1, sy = w.y2 - w.y1, den = dx * sy - dy * sx; if (!den) return false; const t = ((w.x1 - a) * sy - (w.y1 - b) * sx) / den, u = ((w.x1 - a) * dy - (w.y1 - b) * dx) / den; return t > 0 && t <= 1 && u >= 0 && u <= 1 };
  const gp = () => { const p = new THREE.Vector3(); return T.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p) ? p : null }, cellOf = (m, p) => { const g = m.gs || 40; return { g, x: p.x * g + 450, y: p.z * g + 280 } };
  function toolTap(m, e) {
    aim(e); const p = gp(); if (!p) return; const q = cellOf(m, p), g = q.g, sx = (Math.floor(q.x / g) + .5) * g, sy = (Math.floor(q.y / g) + .5) * g, o = T.opt || OPT || {}, k = T.tool; m.ob = m.ob || []; m.mk = m.mk || []; m.fg = m.fg || [];
    if (k == 'tk') m.tk.push({ id: uid(), n: o.n || 'Token', x: sx, y: sy, c: o.c || '#c0392b', img: '', mv: o.mv || 'Mestre', v: o.v || 'Todos', luz: +o.l || 0 });
    else if (k == 'ob') m.ob.push({ id: uid(), n: o.n || 'Objeto', x: sx, y: sy, a: 0, mv: o.mv || 'Mestre' });
    else if (k == 'mk') m.mk.push({ x: q.x, y: q.y, n: m.mk.length + 1 });
    else if (k == 'rv') m.fg = m.fg.filter(f => !(q.x >= f.x && q.x <= f.x + f.w && q.y >= f.y && q.y <= f.y + f.h));
    else if (k == 'rm') { const far = t => Math.hypot(t.x - q.x, t.y - q.y) > g * .5; m.tk = m.tk.filter(far); m.ob = m.ob.filter(far); m.mk = m.mk.filter(far) }
    save(); sync(m);
  }
  function down(e) {
    const m = D.maps[D.mi]; if (e.button > 0 || !m) return; T.m = m; aim(e);
    if (!P() && T.tool) { if (T.tool == 'fg') { const p = gp(); if (!p) return; const q = cellOf(m, p); T.fr = { x0: q.x, y0: q.y, x1: q.x, y1: q.y }; T.ctl.enabled = false; try { T.R.domElement.setPointerCapture(e.pointerId) } catch (x) {} } else T.tap = { x: e.clientX, y: e.clientY, t: Date.now(), tool: 1 }; return }
    const M = !P(), h = T.ray.intersectObjects(T.toks.children, true)[0], g = h && up3(h.object, o => o.userData.tid), t = g && m.tk.find(k => k.id === g.userData.tid);
    if (t && (M || t.mv == 'Jogadores')) { T.dg = { t, g, sx: t.x, sy: t.y, mv: 0 }; T.ctl.enabled = false; try { T.R.domElement.setPointerCapture(e.pointerId) } catch (x) {} } else T.tap = { x: e.clientX, y: e.clientY, t: Date.now() };
  }
  function move(e) {
    if (T.fr) { aim(e); const p = gp(); if (p) { const q = cellOf(T.m, p), f = T.fr, g = q.g; f.x1 = q.x; f.y1 = q.y; const x0 = Math.floor(Math.min(f.x0, f.x1) / g) * g, y0 = Math.floor(Math.min(f.y0, f.y1) / g) * g, x1 = Math.ceil(Math.max(f.x0, f.x1) / g) * g, y1 = Math.ceil(Math.max(f.y0, f.y1) / g) * g; T.cell.visible = true; T.cell.scale.set(Math.max(1, x1 - x0) / g, 1, Math.max(1, y1 - y0) / g); T.cell.position.set(((x0 + x1) / 2 - 450) / g, .12, ((y0 + y1) / 2 - 280) / g) } return }
    const d = T.dg; if (!d) return; aim(e); const y = d.g.position.y, p = new THREE.Vector3(); if (!T.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p)) return;
    const gs = T.m.gs || 40; d.mv = 1; d.t.x = Math.max(0, Math.min(900, p.x * gs + 450)); d.t.y = Math.max(0, Math.min(560, p.z * gs + 280)); d.g.position.x = p.x; d.g.position.z = p.z; d.g.userData.tx = p.x; d.g.userData.tz = p.z;
    T.cell.visible = true; T.cell.position.set((Math.floor(d.t.x / gs) + .5 - 450 / gs) , hAt(p.x, p.z) + .1, (Math.floor(d.t.y / gs) + .5 - 280 / gs));
  }
  function up(e) {
    const m = D.maps[D.mi] || T.m, d = T.dg; T.ctl.enabled = true; T.cell.visible = false; T.cell.scale.set(1, 1, 1);
    if (T.fr) { const f = T.fr, g = m.gs || 40; T.fr = null; const x = Math.floor(Math.min(f.x0, f.x1) / g) * g, y = Math.floor(Math.min(f.y0, f.y1) / g) * g, w2 = Math.ceil(Math.max(f.x0, f.x1) / g) * g - x, h2 = Math.ceil(Math.max(f.y0, f.y1) / g) * g - y; if (w2 > 5 && h2 > 5) { (m.fg = m.fg || []).push({ x, y, w: w2, h: h2 }); save(); sync(m) } return }
    if (d) { const g = m.gs || 40; let x = (Math.floor(d.t.x / g) + .5) * g, y = (Math.floor(d.t.y / g) + .5) * g; if (P() && (m.wl || []).some(w => hit(d.sx, d.sy, x, y, w))) { x = d.sx; y = d.sy } d.t.x = x; d.t.y = y; T.dg = null; if (d.mv) { save(); tokSync(m) } return }
    const a = T.tap; T.tap = null; if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 6 || Date.now() - a.t > 400) return;
    if (a.tool) return toolTap(m, e);
    aim(e); const h = T.ray.intersectObjects(T.dyn.children, true)[0], k = h && up3(h.object, o => o.userData.oid), o = k && (m.ob || []).find(x => x.id === k.userData.oid);
    if (o && (!P() || o.mv == 'Jogadores')) { o.a = !o.a; lg('Objeto: ' + o.n + (o.a ? ' aberto' : ' fechado'), 'cron'); if (P()) api('/api/ops', { method: 'POST', body: JSON.stringify({ ops: [{ k: 'ob', m: m.id, o: o.id, a: o.a ? 1 : 0 }], cid: CID }) }).catch(e => toast(e.message)); save(); sync(m) }
  }

  // ---- laço de animação (para sozinho quando a vista 3D sai da tela) ----
  function loop() {
    { const nw = performance.now(), dm = nw - (T.lf || nw); T.lf = nw; T.ema = (T.ema || 16) * .95 + Math.min(dm, 100) * .05;
      // regulador de qualidade: se a média passar de ~30 ms por quadro, reduz a resolução aos poucos
      if (T.ema > 30 && nw - (T.lq || 0) > 2500 && (T.pr || 1.6) > .6) { T.pr = (T.pr || Math.min(devicePixelRatio || 1, T.lite ? 1.25 : 1.6)) * .8; T.lq = nw; T.ema = 20; try { fit() } catch (e) {} } }
    T.raf = requestAnimationFrame(loop);
    if (T.lost) return;
    if (!T.box || !T.box.isConnected) { cancelAnimationFrame(T.raf); T.raf = 0; return }
    if (document.hidden) return;
    const dt = Math.min(.05, T.clock.getDelta()), t = T.clock.elapsedTime, g = T.tg || PR[1], k = T.first ? 1 : 1 - Math.pow(.04, dt), c = T.col, n = T.num, U = T.sky.material.uniforms; T.first = 0;
    ['top', 'hor', 'fog', 'sc', 'hs', 'hg'].forEach(q => c[q].lerp(C(g[q]), k)); ['si', 'hi', 'fd', 'st', 'el', 'az'].forEach(q => n[q] += (g[q] - n[q]) * k);
    T.sc.fog.color.copy(c.fog); T.sc.fog.density = n.fd * 1.6; U.top.value.copy(c.top); U.hor.value.copy(c.hor); U.sc.value.copy(c.sc); U.st.value = n.st; U.t.value = t;
    T.sd.set(Math.cos(n.az) * Math.cos(n.el), Math.sin(n.el), Math.sin(n.az) * Math.cos(n.el)); U.sd.value.copy(T.sd);
    T.sun.color.copy(c.sc); T.sun.intensity = n.si; T.sun.position.copy(T.sd).multiplyScalar(90); T.hemi.color.copy(c.hs); T.hemi.groundColor.copy(c.hg); T.hemi.intensity = n.hi; T.sky.position.copy(T.cam.position);
    T.ring.material.opacity = (.3 + .25 * Math.sin(t * 1.4)) * (n.st > .4 ? 1.6 : .6);
    const dk = .3 + n.st * 1.1; (T.la || []).concat(T.lb || []).forEach((l, i) => { l.intensity = l.userData.b * dk * (.8 + .12 * Math.sin(t * 11 + i * 2.1) + .08 * Math.sin(t * 27 + i) + (hs(Math.floor(t * 9), i) > .93 ? -.35 : 0)) });
    (T.mist || []).forEach(mm => { mm.material.color.copy(c.fog).multiplyScalar(2.2); mm.position.x = T.ctl.target.x; mm.position.z = T.ctl.target.z; mm.material.map.offset.set(t * .004 * (mm.userData.j + 1), t * .002 * (3 - mm.userData.j)) });
    const ea = T.em.geometry.attributes.position; for (let i = 0; i < ea.count; i++) { let y = ea.getY(i) + dt * (.3 + (i % 5) * .08); if (y > 14) y = 0; ea.setY(i, y); ea.setX(i, ea.getX(i) + Math.sin(t + i) * dt * .15) } ea.needsUpdate = true;
    Object.values(T.tk).forEach((q, i) => { const u = q.userData, f = Math.min(1, dt * 10); q.position.x += (u.tx - q.position.x) * f; q.position.z += (u.tz - q.position.z) * f; q.position.y = hAt(q.position.x, q.position.z) + (T.dg && T.dg.g === q ? .35 : 0); q.children.forEach(o => { if (o.userData.sp) o.position.y = .2 + Math.sin(t * 2 + i) * .03; if (o.userData.fl) o.intensity = 1.5 + Math.sin(t * 9 + i) * .15 + Math.sin(t * 23 + i) * .1 }) });
    const o = T.ctl; o.target.x = Math.max(-T.hx - 6, Math.min(T.hx + 6, o.target.x)); o.target.z = Math.max(-T.hz - 6, Math.min(T.hz + 6, o.target.z)); o.update();
    const gh = hAt(T.cam.position.x, T.cam.position.z) + .9; if (T.cam.position.y < gh) T.cam.position.y = gh;
    T.R.render(T.sc, T.cam);
  }

  // ---- integração com a Mesa ----
  // M3.live(): chamado a cada operação recebida do servidor; atualiza a cena 3D na hora, sem refazer a tela inteira
  window.M3 = { live() { if (!T || !T.box || !T.box.isConnected || D.mod != 'mesa') return; const m = D.maps[D.mi]; if (m) try { sync(m) } catch (e) { console.error(e) } } };
  const nameBar = m => {
    const b = E('div', 'mnome'); b.append(E('span', 'mnl', 'MAPA ATIVO'));
    if (P()) b.append(E('h2', 'mnv', esc(m.n)));
    else { const i = E('input', 'in mni'); i.value = m.n; i.maxLength = 40; i.placeholder = 'Nome do mapa'; i.setAttribute('aria-label', 'Nome do mapa ativo'); i.oninput = () => { m.n = i.value.slice(0, 40) || 'Mapa'; save() }; i.onchange = () => { if (!i.value.trim()) { i.value = m.n = 'Mapa ' + (D.mi + 1); save() } }; b.append(i) }
    return b;
  };
  const prev = VIEW.mesa;
  VIEW.mesa = function () {
    const w = prev.apply(this, arguments), cv = w.querySelector('canvas.cv'), m0 = D.maps[D.mi]; if (m0) w.prepend(nameBar(m0));
    if (!cv) return w;
    const on = LSg('op_3d') !== '0' && !!window.WebGLRenderingContext, bar = E('div', 'm3bar');
    bar.append(B(on ? '▣ Mapa 2D' : '🧊 Vista 3D', () => { LSs('op_3d', on ? '0' : '1'); R() }, on ? '' : 'on'));
    if (!on) { cv.before(bar); return w }
    if (!P()) { const sel = E('select', 'in', D.maps.map((p, i) => `<option value=${i}>${esc(p.n)}</option>`).join('')); sel.value = D.mi; sel.onchange = () => { D.mi = +sel.value; save(); R() }; bar.append(sel) }
    const box = E('div', 'm3d' + (T && T.full ? ' m3f' : '')), btn = (l, f, t) => { const b = B(l, f, 'm3b'); b.title = t; return b };
    // HUD recolhível (canto superior direito): fechado por padrão em telas pequenas, nunca cobre o mapa sozinho
    const hw = E('div', 'm3hw'), hud = E('div', 'm3h'), open = LSg('op_hud') === '1' || (LSg('op_hud') == null && innerWidth > 900);
    const tg = btn(open ? '✕' : '☰', () => { const o = hud.hidden; hud.hidden = !o; tg.textContent = o ? '✕' : '☰'; LSs('op_hud', o ? '1' : '0') }, 'Painel da câmera'); hud.hidden = !open;
    const bm = btn('', () => { LSs('op_mood', ((+LSg('op_mood') || 0) + 1) % 5); lbl(); if (T && T.m) T.tg = PR[moodIdx()] }, 'Hora do dia / ambiente'), lbl = () => { bm.textContent = '☀ ' + MN[+LSg('op_mood') || 0] }; lbl();
    hud.append(bm, btn('⟲ Câmera', () => T && T.ctl && reset(), 'Recentrar a câmera'), btn('↻ Girar', function () { if (T) { T.ctl.autoRotate = !T.ctl.autoRotate; this.classList.toggle('on', T.ctl.autoRotate) } }, 'Giro automático (modo cinema)'),
      btn('⛶ Tela cheia', () => { box.classList.toggle('m3f'); T && (T.full = box.classList.contains('m3f')); document.body.classList.toggle('m3lock', box.classList.contains('m3f')); setTimeout(() => fit(), 60) }, 'Tela cheia'));
    if (!P() && window.guiaTour) hud.append(btn('? Tour', () => guiaTour(), 'Tour do mestre'));
    hw.append(tg, hud); box.append(hw);
    // painel de ferramentas: SOMENTE mestre/admin (jogador e “ver como jogador” nem recebem o elemento)
    if (!P()) {
      const m = D.maps[D.mi], pn2 = E('div', 'm3p'), hd = E('button', 'b m3pt', '🛠 Ferramentas'), body = E('div', 'm3pb'); body.hidden = LSg('op_tools') !== '1';
      hd.onclick = () => { body.hidden = !body.hidden; LSs('op_tools', body.hidden ? '0' : '1') };
      const nm = E('input', 'in'), cl = E('input'), lz = E('input', 'in'), mv = E('select', 'in', '<option>Mestre</option><option>Jogadores</option>'), vs = E('select', 'in', '<option value=Todos>Todos veem</option><option value=Mestre>Só o mestre</option>' + (typeof PLY !== 'undefined' ? PLY : []).map(p => `<option value="p:${p.id}">Só ${esc(p.name)}</option>`).join(''));
      nm.placeholder = 'Nome (token/objeto)'; cl.type = 'color'; cl.value = '#c0392b'; lz.type = 'number'; lz.min = 0; lz.value = 0; lz.title = 'Luz do token (casas)'; mv.title = 'Quem move'; vs.title = 'Quem vê';
      const upd = () => { OPT = { n: nm.value, c: cl.value, l: lz.value, mv: mv.value, v: vs.value }; if (T) T.opt = OPT }; if (T) T.opt = T.opt || {}; [nm, cl, lz, mv, vs].forEach(x => { x.oninput = x.onchange = upd }); upd();
      const tb = {}, TL = [['', '✋ Mover'], ['tk', '+ Token'], ['ob', '+ Objeto'], ['mk', '+ Marcador'], ['fg', '+ Névoa'], ['rv', 'Revelar névoa'], ['rm', 'Remover']], hl = E('p', 'mu m3ph', 'Escolha a ferramenta e toque no chão do mapa.');
      const row = E('div', 'm3tl'); TL.forEach(([k, l]) => { tb[k] = B(l, () => { T && (T.tool = k || null); Object.values(tb).forEach(x => x.classList.remove('on')); tb[k].classList.add('on') }); row.append(tb[k]) }); tb[(T && T.tool) || ''].classList.add('on');
      const lzb = B(m.lz ? 'Iluminação: ligada' : 'Iluminação: desligada', () => { m.lz = !m.lz; save(); R() }, m.lz ? 'on' : '');
      body.append(row, nm, E('div', 'm3f2', ''), cl, lz, mv, vs, hl, lzb); pn2.append(hd, body); box.append(pn2);
    }
    const hint = E('div', 'm3t', P() ? 'Arraste: girar · Dois dedos / roda: zoom · Arraste seu token para movê-lo · Toque num objeto para interagir' : 'Arraste: girar · Dois dedos / roda: zoom · 🛠 Ferramentas: criar e editar o mapa em tempo real');
    box.append(hint); w.classList.add('m3on'); cv.style.display = 'none'; cv.before(bar, box); document.body.classList.toggle('m3lock', !!(T && T.full));
    libs().then(() => {
      if (!T) init(); if (T && OPT) T.opt = OPT; if (!box.isConnected) return;
      box.insertBefore(T.R.domElement, box.firstChild); T.box = box; if (T.ro) T.ro.disconnect(); T.ro = new ResizeObserver(fit); T.ro.observe(box);
      sync(D.maps[D.mi]); fit(); requestAnimationFrame(fit); if (!T.raf) T.raf = requestAnimationFrame(loop);
    }).catch(e => { console.error(e); toast('Vista 3D indisponível (sem internet ou sem WebGL). Voltando ao mapa 2D.'); LSs('op_3d', '0'); R() });
    return w;
  };
})();
