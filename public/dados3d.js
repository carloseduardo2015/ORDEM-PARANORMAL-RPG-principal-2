/* v8.6 · Bloco 4B · Dados 3D realistas.
   Cada rolagem do chat vira uma jogada física sobre a tela: o resultado continua sendo o sorteado pelo servidor (c.n); o dado é
   simulado ANTES (física própria: gravidade, quiques, atrito, paredes, colisão entre dados), a face que ficou para cima recebe o
   número sorteado (as demais seguem a numeração de um dado de verdade, com faces opostas somando o mesmo valor) e a cena é
   reproduzida com sons de impacto. Materiais densos (osso envelhecido, pedra negra, metal pesado) com relevo e rugosidade.
   Crítico (20 natural): luz dourada, faíscas e onda de choque. Desastre (1 natural): luz rubra, tremor e fumaça.
   Se não houver WebGL/internet ou os efeitos estiverem desligados, o app usa a animação 2D de sempre. */
(() => {
  'use strict';
  const LSg = k => { try { return localStorage.getItem(k) } catch (e) { return null } }, LSs = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  const PHI = (1 + Math.sqrt(5)) / 2, FACES = [4, 6, 8, 10, 12, 20, 100];

  // ============================ matemática mínima ============================
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)) };
  const qnorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l] };
  const qaxis = (ax, an) => { const s = Math.sin(an / 2), a = nrm(ax); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(an / 2)] };
  const qrand = () => qnorm([Math.random() - .5, Math.random() - .5, Math.random() - .5, Math.random() - .5]);
  const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  const pn = (u, v, fx, fy) => { const x = u * fx, y = v * fy, ix = Math.floor(x), iy = Math.floor(y), a = x - ix, b = y - iy, s = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (i, j) => hs(((i % fx) + fx) % fx + fx * .37, ((j % fy) + fy) % fy + fy * .61); return h(ix, iy) * (1 - s) * (1 - q) + h(ix + 1, iy) * s * (1 - q) + h(ix, iy + 1) * (1 - s) * q + h(ix + 1, iy + 1) * s * q };

  // ============================ geometria dos poliedros ============================
  function rawVerts(f) {
    if (f == 4) return [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]];
    if (f == 6) { const o = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) o.push([x, y, z]); return o }
    if (f == 8) return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    if (f == 20) { const o = []; for (const a of [-1, 1]) for (const b of [-PHI, PHI]) o.push([0, a, b], [a, b, 0], [b, 0, a]); return o }
    if (f == 12) { const o = [], i = 1 / PHI; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) o.push([x, y, z]); for (const a of [-1, 1]) for (const b of [-1, 1]) o.push([0, a * i, b * PHI], [a * i, b * PHI, 0], [a * PHI, 0, b * i]); return o }
    // d10: trapezoedro pentagonal com faces (pipas) planas: h = H(1-cos36°)/(1+cos36°)
    const H = 1.1, c = Math.cos(Math.PI / 5), h = H * (1 - c) / (1 + c), o = [[0, H, 0], [0, -H, 0]];
    for (let k = 0; k < 5; k++) { const a = k * 2 * Math.PI / 5, b = a + Math.PI / 5; o.push([Math.cos(a), h, Math.sin(a)], [Math.cos(b), -h, Math.sin(b)]) }
    return o;
  }
  // casca convexa por planos: cada plano que deixa todos os vértices de um lado é uma face
  function hull(P) {
    const eps = 1e-4, faces = [], seen = new Set();
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
      let n = cross(sub(P[j], P[i]), sub(P[k], P[i])); if (len(n) < 1e-9) continue; n = nrm(n); let d = dot(n, P[i]); if (d < 0) { n = mul(n, -1); d = -d }
      let ok = true; for (const p of P) if (dot(n, p) - d > eps) { ok = false; break } if (!ok) continue;
      const key = n.map(x => Math.round(x * 1000)).join(',') + ':' + Math.round(d * 1000); if (seen.has(key)) continue; seen.add(key);
      const idx = []; P.forEach((p, m) => { if (Math.abs(dot(n, p) - d) <= eps) idx.push(m) });
      const c = mul(idx.reduce((s, m) => add(s, P[m]), [0, 0, 0]), 1 / idx.length), e1 = nrm(sub(P[idx[0]], c)), e2 = cross(n, e1);
      idx.sort((a, b) => Math.atan2(dot(sub(P[a], c), e2), dot(sub(P[a], c), e1)) - Math.atan2(dot(sub(P[b], c), e2), dot(sub(P[b], c), e1)));
      faces.push({ idx, n, c, d });
    }
    return faces;
  }
  const SIZE = { 4: 1, 6: .78, 8: 1, 10: 1, 12: 1, 20: 1 };
  const specCache = {};
  function spec(f) {
    if (specCache[f]) return specCache[f];
    let P = rawVerts(f); const R = Math.max(...P.map(len)), s = (SIZE[f] || 1) / R; P = P.map(p => mul(p, s));
    const faces = hull(P); faces.forEach(fc => { fc.inr = Math.min(...fc.idx.map((a, i) => { const b = fc.idx[(i + 1) % fc.idx.length], e = nrm(sub(P[b], P[a])); return len(cross(sub(fc.c, P[a]), e)) })) });
    // faces opostas (normais antiparalelas)
    const opp = faces.map((a, i) => { let bi = -1, bd = 9; faces.forEach((b, j) => { if (j != i) { const d = dot(a.n, b.n); if (d < bd) { bd = d; bi = j } } }); return bd < -.98 ? bi : -1 });
    return specCache[f] = { f, P, faces, opp, R: Math.max(...P.map(len)) };
  }
  // valores impressos, em ordem tal que vals[i] + vals[n-1-i] é constante (faces opostas)
  const valsOf = (f, kind) => f == 10 ? (kind == 'u' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : kind == 't' ? [0, 10, 20, 30, 40, 50, 60, 70, 80, 90] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) : Array.from({ length: f }, (_, i) => i + 1);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  // Rótulo de cada face (d4: de cada vértice) de modo que a face de cima mostre `target`
  function labelDie(sp, upIdx, target, kind) {
    const f = sp.f, vals = valsOf(f, kind), N = vals.length;
    if (f == 4) { const L = shuffle([1, 2, 3, 4]), k = L.indexOf(target); [L[upIdx], L[k]] = [L[k], L[upIdx]]; return L }
    const iT = vals.indexOf(target); if (iT < 0) return vals.slice();
    const pairs = []; sp.faces.forEach((_, i) => { if (sp.opp[i] > i) pairs.push([i, sp.opp[i]]) });
    const vp = [...Array(N / 2).keys()].map(i => [vals[i], vals[N - 1 - i]]), want = Math.min(iT, N - 1 - iT), others = shuffle(vp.filter((_, i) => i != want));
    const pu = pairs.findIndex(p => p.includes(upIdx)), lab = Array(N);
    pairs.forEach((p, i) => {
      let a, b;
      if (i == pu) { const oth = vp[want][0] == target ? vp[want][1] : vp[want][0]; if (p[0] == upIdx) { a = target; b = oth } else { a = oth; b = target } }
      else { const v = others.pop(); [a, b] = Math.random() < .5 ? v : [v[1], v[0]] }
      lab[p[0]] = a; lab[p[1]] = b;
    });
    return lab;
  }

  // ============================ física ============================
  const MATP = { osso: { e: .3, mu: .6, damp: 9, ring: 2600 }, pedra: { e: .2, mu: .75, damp: 11, ring: 900 }, metal: { e: .36, mu: .5, damp: 7, ring: 4200 } };
  // Simula todos os dados juntos. B = limites da mesa {x0,x1,z0,z1}. Devolve quadros a 60 Hz, impactos e pose final.
  function simulate(bodies, B, mat) {
    const mp = MATP[mat] || MATP.osso, dt = 1 / 120, G = -42, I = .4, STEPS = 1100, rec = bodies.map(() => []), ev = [], sl = bodies.map(() => 0), kick = bodies.map(() => 0), done = bodies.map(() => -1);
    const snap = b => b.p.concat(b.q), flat = b => { let m = 9; b.sp.faces.forEach(fc => { m = Math.min(m, qrot(b.q, fc.n)[1]) }); return m <= -.985 };
    let last = 0;
    for (let s = 0; s < STEPS; s++) {
      bodies.forEach((b, bi) => {
        if (done[bi] >= 0) return;
        b.v[1] += G * dt; b.p = add(b.p, mul(b.v, dt)); b.q = qnorm(add4(b.q, mul4(qmul([b.w[0], b.w[1], b.w[2], 0], b.q), .5 * dt)));
        b.v = mul(b.v, 1 - .03 * dt); b.w = mul(b.w, 1 - .1 * dt);
      });
      for (let it = 0; it < 4; it++) bodies.forEach((b, bi) => {
        if (done[bi] >= 0) return;
        let touch = false;
        const planes = [[[0, 1, 0], 0, 0], [[1, 0, 0], B.x0, 1], [[-1, 0, 0], -B.x1, 1], [[0, 0, 1], B.z0, 1], [[0, 0, -1], -B.z1, 1]];
        let worst = planes.map(() => 0);
        b.sp.P.forEach(u => {
          const r = qrot(b.q, u), pw = add(b.p, r);
          planes.forEach(([n, off, wall], pi) => {
            const depth = off - dot(n, pw); if (depth <= 0) return; touch = true; worst[pi] = Math.max(worst[pi], depth);
            const vp = add(b.v, cross(b.w, r)), vn = dot(vp, n); if (vn >= 0) return;
            const rn = cross(r, n), den = 1 + dot(rn, rn) / I, e = -vn > 3 ? mp.e : 0, j = -(1 + e) * vn / den;
            b.v = add(b.v, mul(n, j)); b.w = add(b.w, mul(cross(r, mul(n, j)), 1 / I));
            if (it == 0 && -vn > 2.2) ev.push({ s, v: -vn, wall: !!wall, d: bi });
            const vp2 = add(b.v, cross(b.w, r)), vt = sub(vp2, mul(n, dot(vp2, n))), vl = len(vt);
            if (vl > 1e-6) { const t = mul(vt, 1 / vl), rt = cross(r, t), dn = 1 + dot(rt, rt) / I; let jt = -vl / dn; jt = Math.max(jt, -mp.mu * j); b.v = add(b.v, mul(t, jt)); b.w = add(b.w, mul(cross(r, mul(t, jt)), 1 / I)) }
          });
        });
        planes.forEach(([n], pi) => { if (worst[pi] > 0) b.p = add(b.p, mul(n, worst[pi] * .6)) });
        if (touch && it == 3) b.w = mul(b.w, 1 - mp.damp * dt);
      });
      // colisão entre dados (esferas circunscritas, simplificado)
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j], d = sub(b.p, a.p), l = len(d), min = (a.sp.R + b.sp.R) * .82; if (l >= min || l < 1e-6) continue;
        const n = mul(d, 1 / l), push = (min - l) / 2; if (done[i] < 0) a.p = sub(a.p, mul(n, push)); if (done[j] < 0) b.p = add(b.p, mul(n, push));
        const rv = dot(sub(b.v, a.v), n); if (rv < 0) { const im = -rv * .7; if (done[i] < 0) a.v = sub(a.v, mul(n, im)); if (done[j] < 0) b.v = add(b.v, mul(n, im)); if (-rv > 2.5) ev.push({ s, v: -rv, wall: false, d: i }); if (done[i] >= 0) done[i] = -1, sl[i] = 0; if (done[j] >= 0) done[j] = -1, sl[j] = 0 }
      }
      bodies.forEach((b, bi) => {
        if (done[bi] >= 0) return;
        if (len(b.v) < .25 && len(b.w) < .9) sl[bi]++; else sl[bi] = 0;
        if (sl[bi] > 20) {
          if (flat(b)) done[bi] = s;
          else if (++kick[bi] > 8) { // preso em aresta/vértice: alinha a face mais próxima do chão
            let bi2 = 0, bm = 9; b.sp.faces.forEach((fc, i) => { const y = qrot(b.q, fc.n)[1]; if (y < bm) { bm = y; bi2 = i } });
            const nd = qrot(b.q, b.sp.faces[bi2].n), ax = cross(nd, [0, -1, 0]), an = Math.acos(Math.max(-1, Math.min(1, -nd[1]))); if (len(ax) > 1e-6) b.q = qnorm(qmul(qaxis(ax, an), b.q));
            let mn = 9; b.sp.P.forEach(u => { mn = Math.min(mn, add(b.p, qrot(b.q, u))[1]) }); b.p[1] -= mn; b.v = [0, 0, 0]; b.w = [0, 0, 0]; done[bi] = s;
          } else { b.w = add(b.w, [(Math.random() - .5) * 8, (Math.random() - .5) * 8, (Math.random() - .5) * 8]); b.v[1] += 2.2; sl[bi] = 0 }
          if (done[bi] >= 0) { b.v = [0, 0, 0]; b.w = [0, 0, 0] }
        }
      });
      if (s % 2 == 0) bodies.forEach((b, bi) => rec[bi].push(snap(b)));
      last = s; if (done.every(x => x >= 0) && s > Math.max(...done) + 10) break;
    }
    bodies.forEach((b, bi) => { if (done[bi] < 0) done[bi] = last });
    // face de cima (d4: vértice de cima)
    const up = bodies.map(b => { if (b.sp.f == 4) { let k = 0, m = -9; b.sp.P.forEach((u, i) => { const y = qrot(b.q, u)[1]; if (y > m) { m = y; k = i } }); return k } let k = 0, m = -9; b.sp.faces.forEach((fc, i) => { const y = qrot(b.q, fc.n)[1]; if (y > m) { m = y; k = i } }); return k });
    return { rec, ev, up, end: Math.max(...done) / 120 + .1 };
  }
  const add4 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3]], mul4 = (a, k) => [a[0] * k, a[1] * k, a[2] * k, a[3] * k];
  const newBody = (f, p, v, w) => ({ sp: spec(f), p, v, w, q: qrand() });

  // interpreta a mensagem do chat: dados individuais ("[3, 17]") e total
  function parse(c) {
    const f = +c.f || 20; if (!FACES.includes(f)) return null;
    let vals = []; const m = String(c.m || '').match(/\[([\d,\s]+)\]/); if (m) vals = m[1].split(',').map(x => +x.trim()).filter(x => x >= 1 && x <= f);
    if (!vals.length) { if (+c.n >= 1 && +c.n <= f) vals = [+c.n]; else return null }
    const extra = Math.max(0, vals.length - (f == 100 ? 3 : 6)); vals = vals.slice(0, f == 100 ? 3 : 6);
    const dice = []; vals.forEach(v => { if (f == 100) { dice.push({ f: 10, kind: 't', t: v == 100 ? 0 : Math.floor(v / 10) * 10 }, { f: 10, kind: 'u', t: v % 10 }) } else dice.push({ f, kind: f == 10 ? 'n' : '', t: v }) });
    return { dice, extra, vals, f };
  }

  // ============================ visual (Three.js) ============================
  let T = null, R = null, SC = null, CAM = null, canvas = null, env = null, key = null, gold = null, busy = false, ready = false, wglOk = null; const queue = [], TX = {}, NT = {}, ac = { c: null };
  const hl = () => document.documentElement, lite = () => hl().classList.contains('v7-lite') || matchMedia('(pointer:coarse)').matches, calm = () => hl().classList.contains('v7-calm') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mat = () => MATP[LSg('op_dmat')] ? LSg('op_dmat') : 'osso';
  const hasGL = () => { if (wglOk == null) { try { const c = document.createElement('canvas'); wglOk = !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))) } catch (e) { wglOk = false } } return wglOk };
  const SRC = ['/vendor/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
  const ld = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); no() }; document.head.appendChild(s) });
  const load = () => { if (window.THREE) return Promise.resolve(); return window.__threeP = window.__threeP || ld(SRC[0]).catch(() => ld(SRC[1])).catch(e => { window.__threeP = null; throw e }) };

  // texturas de material (cor + relevo + rugosidade), geradas uma vez
  function matTex(m) {
    if (TX[m]) return TX[m];
    const N = lite() ? 128 : 256, cs = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = N; return c }), im = cs.map(c => c.getContext('2d').createImageData(N, N));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4, n = pn(u, v, 5, 5) * .5 + pn(u, v, 14, 14) * .3 + pn(u, v, 40, 40) * .2; let r, g, b, h, ro;
      if (m == 'osso') {
        const vein = Math.abs(pn(u, v, 7, 7) - .5) * 2, ridge = 1 - sm(0, .08, vein), age = pn(u, v, 3, 3), crack = 1 - sm(0, .03, Math.abs(pn(u, v, 11, 13) - .5) * 2), k = .75 + .3 * n;
        r = (.88 * (1 - age * .6) + .62 * age * .6) * k; g = (.82 * (1 - age * .6) + .5 * age * .6) * k; b = (.68 * (1 - age * .6) + .32 * age * .6) * k;
        const dk = 1 - .35 * ridge - .5 * crack; r *= dk; g *= dk; b *= dk; h = .55 + .3 * n - .5 * ridge - .4 * crack; ro = .55 + .35 * n;
      } else if (m == 'pedra') {
        const spk = hs(x, y) > .987 ? .45 : 0, mv = 1 - sm(0, .05, Math.abs(pn(u, v, 6, 6) - .5) * 2), k = .7 + .6 * n;
        r = .12 * k + spk + mv * .12; g = .12 * k + spk + mv * .12; b = .14 * k + spk + mv * .14; h = .3 + n * .7 - mv * .3; ro = .8 + .15 * n;
      } else {
        const s1 = pn(u, v, 2, 200), sc = hs(Math.floor(u * 40), Math.floor(v * 300)) > .985 ? 1 : 0, rust = sm(.6, .9, pn(u, v, 4, 4)), k = .8 + s1 * .3 + sc * .35;
        r = (.32 * (1 - rust) + .5 * rust) * k; g = (.33 * (1 - rust) + .24 * rust) * k; b = (.36 * (1 - rust) + .1 * rust) * k; h = .5 + s1 * .25 + sc * .2 - rust * .3; ro = .35 + .4 * rust + .2 * s1;
      }
      const d0 = im[0].data, d1 = im[1].data, d2 = im[2].data; d0[i] = r * 255; d0[i + 1] = g * 255; d0[i + 2] = b * 255; d0[i + 3] = 255; d1[i] = d1[i + 1] = d1[i + 2] = h * 255; d1[i + 3] = 255; d2[i] = d2[i + 1] = d2[i + 2] = ro * 255; d2[i + 3] = 255;
    }
    cs.forEach((c, j) => c.getContext('2d').putImageData(im[j], 0, 0));
    const t = cs.map((c, j) => { const x = new T.CanvasTexture(c); x.wrapS = x.wrapT = T.RepeatWrapping; x.anisotropy = 4; if (!j) x.encoding = T.sRGBEncoding; return x });
    return TX[m] = { map: t[0], bump: t[1], rough: t[2] };
  }
  const INK = { osso: ['#5a0d12', '#c9a56a'], pedra: ['#e9dfc8', '#000'], metal: ['#f1c24a', '#000'] };
  function numTex(txt, m, glow) {
    const k = m + ':' + txt + (glow ? 'g' : ''); if (NT[k]) return NT[k];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), s = String(txt), big = s.length > 1;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${big ? 66 : 84}px Oswald, Impact, sans-serif`; g.shadowColor = INK[m][1]; g.shadowBlur = 3; g.shadowOffsetY = 1; g.fillStyle = INK[m][0];
    g.fillText(s, 64, 66); if (s == '6' || s == '9') g.fillRect(48, 108, 32, 7);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; t.encoding = T.sRGBEncoding; return NT[k] = t;
  }
  function makeDie(sp, labels, m, kind) {
    const tx = matTex(m), mt = new T.MeshStandardMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: m == 'pedra' ? 3 : 2, roughnessMap: tx.rough, roughness: 1, metalness: m == 'metal' ? .85 : m == 'pedra' ? .12 : .02, flatShading: true, envMap: env, envMapIntensity: m == 'metal' ? 1.4 : .7 });
    const pos = [], uv = [], g = new T.BufferGeometry(); const P = sp.P;
    sp.faces.forEach((fc, fi) => {
      const e1 = nrm(sub(P[fc.idx[0]], fc.c)), e2 = cross(fc.n, e1), o = [hs(fi, 1), hs(fi, 2)];
      for (let i = 1; i < fc.idx.length - 1; i++) [fc.idx[0], fc.idx[i], fc.idx[i + 1]].forEach(vi => { const p = P[vi], d = sub(p, fc.c); pos.push(...p); uv.push(dot(d, e1) * .6 + .5 + o[0], dot(d, e2) * .6 + .5 + o[1]) });
    });
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const grp = new T.Group(), body = new T.Mesh(g, mt); body.castShadow = true; grp.add(body);
    const eg = new T.LineSegments(new T.EdgesGeometry(g, 1), new T.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: .35 })); grp.add(eg);
    const decal = (txt, c, dir, n, size) => {
      const z = n, y = nrm(sub(dir, mul(n, dot(dir, n)))), x = cross(y, z), mm = new T.Matrix4().makeBasis(new T.Vector3(...x), new T.Vector3(...y), new T.Vector3(...z));
      const pl = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshStandardMaterial({ map: numTex(txt, m), transparent: true, roughness: .6, metalness: m == 'metal' ? .5 : 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      pl.quaternion.setFromRotationMatrix(mm); pl.position.set(...add(c, mul(n, .004))); grp.add(pl); return pl;
    };
    sp.faces.forEach((fc, fi) => {
      let far = fc.idx[0], fd = 0; fc.idx.forEach(vi => { const d = len(sub(P[vi], fc.c)); if (d > fd + 1e-6) { fd = d; far = vi } });
      if (sp.f == 4) fc.idx.forEach(vi => { const d = sub(P[vi], fc.c); decal(String(labels[vi]), add(fc.c, mul(d, .55)), d, fc.n, .38) });
      else decal(String(kind == 't' ? String(labels[fi]).padStart(2, '0') : labels[fi]), fc.c, sub(P[far], fc.c), fc.n, Math.min(fc.inr * 1.55, .9));
    });
    grp.userData.mt = mt; return grp;
  }

  // sons (próprio contexto de áudio; respeita o som geral e o volume dos efeitos)
  const vol = () => { try { if (window.SFX && SFX.isOn && !SFX.isOn()) return 0; return (window.SFX && SFX.vol ? SFX.vol() : .6) * (window.V7 && V7.vfx ? V7.vfx() : 1) } catch (e) { return .5 } };
  const AC = () => { if (!ac.c) { try { ac.c = window.OPAC(); const l = ac.c.sampleRate; ac.nb = ac.c.createBuffer(1, l, l); const d = ac.nb.getChannelData(0); for (let i = 0; i < l; i++) d[i] = Math.random() * 2 - 1 } catch (e) { return null } } if (ac.c.state == 'suspended') ac.c.resume().catch(() => {}); return ac.c };
  const nz = (dur, f, q, v, t0, ty) => { const a = AC(), vv = vol(); if (!a || !vv) return; const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + (t0 || 0); s.buffer = ac.nb; s.loop = true; fl.type = ty || 'bandpass'; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(v * vv, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur + .05) };
  const tn = (f, dur, ty, v, t0, f2) => { const a = AC(), vv = vol(); if (!a || !vv) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (t0 || 0); o.type = ty || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * vv, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .05) };
  const clack = (sp, m, wall) => { const p = MATP[m], k = Math.min(1, sp / 16) * (wall ? .6 : 1), j = .85 + Math.random() * .3; nz(.05 + .03 * k, p.ring * j, m == 'metal' ? 9 : 1.6, .5 * k); tn((m == 'pedra' ? 170 : m == 'metal' ? 880 : 520) * j, .06 + .04 * k, m == 'metal' ? 'triangle' : 'sine', .3 * k, 0, (m == 'pedra' ? 90 : 300) * j); if (m == 'metal') nz(.28, p.ring * 1.3, 14, .12 * k) };
  const sCrit = () => { [659, 880, 1175, 1568].forEach((f, i) => tn(f, .7, 'triangle', .16, .05 + i * .07)); tn(55, .9, 'sine', .55, 0, 38); nz(.7, 7000, 3, .08, .1, 'highpass') };
  const sFumble = () => { tn(62, 1.1, 'sawtooth', .22, 0, 34); tn(66, 1.1, 'sawtooth', .18, 0, 36); nz(.5, 3800, .6, .35, .05, 'highpass'); tn(1900, .3, 'square', .08, .02, 140); tn(48, .8, 'sine', .5, .1, 28) };

  function initGL() {
    if (R) return ready;
    try {
      R = new T.WebGLRenderer({ antialias: !lite(), alpha: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio || 1, lite() ? 1.25 : 1.75)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
      R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; canvas = R.domElement; canvas.id = 'd3c'; canvas.setAttribute('aria-hidden', 'true');
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; R = null; try { canvas.remove() } catch (x) {} });
      SC = new T.Scene(); CAM = new T.PerspectiveCamera(38, 1, .1, 120);
      // ambiente para reflexos (gradiente quente + painéis de luz)
      const es = new T.Scene(), sph = new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })), cp = sph.geometry.attributes.position, col = [];
      for (let i = 0; i < cp.count; i++) { const y = (cp.getY(i) / 30 + 1) / 2; col.push(.05 + y * .22, .04 + y * .16, .05 + y * .14) } sph.geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3)); es.add(sph);
      [[-12, 18, 6, 1.6, 7, 3.2], [14, 10, -10, 1, 5, 1.2]].forEach(([x, y, z, c, w, h]) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c, c * .85, c * .6), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); es.add(p) });
      const pm = new T.PMREMGenerator(R); env = pm.fromScene(es, .04).texture; pm.dispose();
      SC.add(new T.HemisphereLight(0x8a7a8a, 0x120c10, .55));
      key = new T.SpotLight(0xfff0d8, 2.2, 60, .7, .6, 1); key.position.set(-5, 17, 5); key.castShadow = true; key.shadow.mapSize.set(lite() ? 512 : 1024, lite() ? 512 : 1024); key.shadow.bias = -.0004; key.shadow.radius = 4; SC.add(key, key.target);
      const rim = new T.PointLight(0xff7a40, 1.4, 30, 1.6); rim.position.set(5, 4, -6); SC.add(rim);
      gold = new T.PointLight(0xffd24a, 0, 22, 1.5); gold.position.set(0, 5, 0); SC.add(gold);
      const fl = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .6 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; SC.add(fl);
      return ready = true;
    } catch (e) { console.warn('Dados 3D indisponíveis', e); R = null; return false }
  }

  // enquadramento: posição da câmera e limites da mesa visíveis na tela
  function frame() {
    const w = innerWidth, h = innerHeight, asp = w / h, k = asp < 1 ? 1 / Math.max(.52, asp) * .92 : 1;
    R.setSize(w, h, false); CAM.aspect = asp; CAM.position.set(0, 15 * k, 8.2 * k); CAM.lookAt(0, 0, .6); CAM.updateProjectionMatrix(); CAM.updateMatrixWorld();
    const hit = (nx, ny) => { const v = new T.Vector3(nx, ny, .5).unproject(CAM), d = v.sub(CAM.position).normalize(), t = -CAM.position.y / d.y; return [CAM.position.x + d.x * t, CAM.position.z + d.z * t] };
    const a = hit(-.78, -.62), b = hit(.78, .5), hx = Math.min(Math.abs(a[0]), Math.abs(b[0]));  return { x0: -hx, x1: hx, z0: b[1], z1: a[1] };
  }

  const FX = [];
  function burst(kind, at) {
    if (calm()) return; const n = kind == 'crit' ? 70 : 40, g = new T.BufferGeometry(), p = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { p.set(at, i * 3); const a = Math.random() * 6.283, s = (kind == 'crit' ? 4 : 1.6) * (.4 + Math.random()); v.push([Math.cos(a) * s, (kind == 'crit' ? 4 : 2.5) * (.5 + Math.random()), Math.sin(a) * s]) }
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    const pt = new T.Points(g, new T.PointsMaterial({ color: kind == 'crit' ? 0xffd24a : 0x7a0c14, size: kind == 'crit' ? .16 : .45, transparent: true, opacity: .95, depthWrite: false, blending: kind == 'crit' ? T.AdditiveBlending : T.NormalBlending })); SC.add(pt);
    const ring = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: kind == 'crit' ? 0xffd24a : 0xaa1020, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(at[0], .03, at[2]); SC.add(ring);
    FX.push({ t: 0, pt, v, ring, kind, g });
  }
  function stepFx(dt) {
    for (let i = FX.length - 1; i >= 0; i--) {
      const f = FX[i]; f.t += dt; const p = f.g.attributes.position; f.v.forEach((v, j) => { v[1] -= (f.kind == 'crit' ? 5 : -1.2) * dt; p.setXYZ(j, p.getX(j) + v[0] * dt, Math.max(.02, p.getY(j) + v[1] * dt), p.getZ(j) + v[2] * dt) }); p.needsUpdate = true;
      f.pt.material.opacity = Math.max(0, .95 - f.t / 1.6); f.ring.scale.setScalar(1 + f.t * 7); f.ring.material.opacity = Math.max(0, .8 - f.t * 1.3);
      if (f.t > 1.7) { SC.remove(f.pt, f.ring); f.g.dispose(); f.pt.material.dispose(); f.ring.geometry.dispose(); f.ring.material.dispose(); FX.splice(i, 1) }
    }
  }

  // ---------- uma rolagem completa ----------
  function play(job) {
    const { c, info, mt } = job, B = frame(), cx = (B.x0 + B.x1) / 2, n = info.dice.length;
    const bodies = info.dice.map((d, i) => { const side = Math.random() < .5 ? -1 : 1, x = B.x0 + (B.x1 - B.x0) * (.15 + .7 * (n == 1 ? .5 : i / (n - 1))), p = [x * .6 + side * 1.2, 5 + Math.random() * 3, B.z1 - .6 - Math.random()], tgt = [cx + (Math.random() - .5) * 3, 0, (B.z0 + B.z1) / 2 + (Math.random() - .5) * 2], v = mul(nrm(sub(tgt, p)), 9 + Math.random() * 5); v[1] = 2 + Math.random() * 3; return newBody(d.f, p, v, [(Math.random() - .5) * 40, (Math.random() - .5) * 40, (Math.random() - .5) * 40]) });
    const res = simulate(bodies, B, mt), frames = Math.min(...res.rec.map(r => r.length)), tEnd = res.end;
    const cr = c.f == 20 && c.k == 20, fb = c.f == 20 && c.k == 1;
    const meshes = bodies.map((b, i) => { const d = info.dice[i], lab = labelDie(b.sp, res.up[i], d.t, d.kind), g = makeDie(b.sp, lab, mt, d.kind); SC.add(g); return g });
    const o = document.createElement('div'); o.id = 'd3o'; o.setAttribute('role', 'status'); o.innerHTML = `<div class=d3bg></div><div class="d3r${cr ? ' crit' : fb ? ' fumble' : ''}"><small></small><b></b><span></span><em></em></div>`;
    const q = s => o.querySelector(s); q('small').textContent = (c.a || '') + (c.l ? ' · ' + c.l : ''); q('b').textContent = c.n; q('span').textContent = info.vals.length > 1 || info.extra ? info.vals.join(' + ') + (info.extra ? ' + …' : '') : ''; q('em').textContent = cr ? 'CRÍTICO!' : fb ? 'DESASTRE!' : '';
    document.body.append(o); canvas.style.display = 'block'; document.body.appendChild(canvas); requestAnimationFrame(() => o.classList.add('on'));
    const evs = res.ev.slice().sort((a, b) => a.s - b.s); let ei = 0, t0 = performance.now(), last = t0, resShown = false, shake = 0, sfx = false;
    const hold = tEnd + (cr || fb ? 2.4 : 1.7);
    const tick = now => {
      if (!ready) { end(); return }
      const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
      const fi = Math.min(frames - 1, t * 60), a = Math.floor(fi), bf = Math.min(frames - 1, a + 1), k = fi - a;
      meshes.forEach((g, i) => { const A = res.rec[i][a], Bq = res.rec[i][bf]; g.position.set(A[0] + (Bq[0] - A[0]) * k, A[1] + (Bq[1] - A[1]) * k, A[2] + (Bq[2] - A[2]) * k); const qa = new T.Quaternion(A[3], A[4], A[5], A[6]), qb = new T.Quaternion(Bq[3], Bq[4], Bq[5], Bq[6]); g.quaternion.copy(qa.slerp(qb, k)) });
      while (ei < evs.length && evs[ei].s / 120 <= t) { const e = evs[ei++]; clack(e.v, mt, e.wall); if (e.v > 7 && !calm()) shake = Math.max(shake, Math.min(.18, e.v / 90)) }
      if (!resShown && t >= tEnd) {
        resShown = true; q('b').classList.add('on'); q('span').classList.add('on'); q('em').classList.add('on');
        if (cr || fb) { const at = meshes[0].position.toArray(); burst(cr ? 'crit' : 'fume', at); (cr ? sCrit : sFumble)(); sfx = true; meshes.forEach(g => { g.userData.mt.emissive = new T.Color(cr ? 0xffb000 : 0x8a0010); g.userData.mt.emissiveIntensity = 0 }); if (!calm()) shake = Math.max(shake, cr ? .1 : .3) }
        else { tn(110, .3, 'sine', .25, 0, 50) }
      }
      if (sfx) { const e = t - tEnd, pu = Math.max(0, 1 - e / 1.8); gold.color.set(cr ? 0xffd24a : 0xff2030); gold.intensity = (cr ? 7 : 5) * pu * (fb ? .6 + .4 * Math.sin(e * 22) : 1); meshes.forEach(g => { g.userData.mt.emissiveIntensity = pu * (cr ? .55 : .5) * (fb ? .6 + .4 * Math.sin(e * 22) : 1) }) }
      shake *= Math.pow(.02, dt); CAM.position.x = (Math.random() - .5) * shake; CAM.position.y = (CAM.position.y * 0 + (CAM.userData.y || CAM.position.y)) + (Math.random() - .5) * shake * .6;
      stepFx(dt); R.render(SC, CAM);
      if (t < hold) job.raf = requestAnimationFrame(tick); else end();
    };
    CAM.userData.y = CAM.position.y;
    const end = () => { o.classList.remove('on'); setTimeout(() => o.remove(), 450); meshes.forEach(g => { SC.remove(g); g.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material && m !== g.children[0]) m.material.dispose() }); g.userData.mt.dispose() }); gold.intensity = 0; FX.splice(0).forEach(f => { SC.remove(f.pt, f.ring) }); busy = false; if (!queue.length) canvas.style.display = 'none'; next() };
    job.raf = requestAnimationFrame(tick); return tEnd;
  }
  function next() { if (busy || !queue.length || !ready) return 0; busy = true; const j = queue.shift(); try { return play(j) } catch (e) { console.warn(e); busy = false; try { canvas.style.display = 'none' } catch (x) {} return 0 } }

  // ---------- API usada pelo app ----------
  const D3 = {
    delay: 950,
    on: () => LSg('op_d3') !== '0' && hasGL(),
    // chamado no início de rollFx(c); true = o dado 3D cuida da animação
    take(c) {
      try {
        D3.delay = 950; if (!D3.on() || document.hidden || (busy && queue.length >= 3)) return false;
        const info = parse(c); if (!info) return false;
        if (!window.THREE) { load().then(() => { T = window.THREE }).catch(() => {}); return false }
        T = window.THREE; if (!initGL()) return false;
        const job = { c, info, mt: mat() }; queue.push(job);
        // estimativa do pouso para sincronizar tremor/flash dos outros módulos (v5.js)
        const d = next(); D3.delay = d ? Math.round(d * 1000) : 2600; return true;
      } catch (e) { console.warn(e); return false }
    },
    demo() { const n = 1 + Math.floor(Math.random() * 20); window.rollFx && rollFx({ a: (window.ME && ME.name) || 'Você', l: 'Teste', f: 20, n, k: n, m: '🎲 Teste: [' + n + '] → ' + n + ' = ' + n }) },
    prewarm() { if (D3.on() && !window.THREE) load().then(() => { T = window.THREE }).catch(() => {}) },
    __t: { hull, spec, labelDie, simulate, newBody, parse, valsOf, MATP }
  };
  window.D3 = D3;
  addEventListener('resize', () => { if (R && busy) frame() });
  setTimeout(() => D3.prewarm(), 6000);

  // ---------- configurações (Preferências) ----------
  try {
    const p0 = window.prefCard;
    if (typeof p0 == 'function') window.prefCard = function () {
      const c = p0.apply(this, arguments), w = document.createElement('div'); w.className = 'v7pf';
      const row = (l, el) => { const r = document.createElement('label'), s = document.createElement('span'); s.textContent = l; r.append(s, el); w.appendChild(r) };
      const m = document.createElement('div'); m.className = 'mu'; m.textContent = 'Dados 3D'; w.appendChild(m);
      const ck = document.createElement('input'); ck.type = 'checkbox'; ck.checked = LSg('op_d3') !== '0'; ck.onchange = () => LSs('op_d3', ck.checked ? '1' : '0'); row('Rolar dados 3D na tela', ck);
      const sl = document.createElement('select'); sl.className = 'in'; [['osso', 'Osso envelhecido'], ['pedra', 'Pedra negra'], ['metal', 'Metal pesado']].forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; sl.appendChild(o) }); sl.value = mat(); sl.onchange = () => LSs('op_dmat', sl.value); row('Material dos dados', sl);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'b'; b.textContent = 'Testar um dado'; b.onclick = () => D3.demo(); w.appendChild(b); c.append(w); return c;
    };
  } catch (e) {}
})();
