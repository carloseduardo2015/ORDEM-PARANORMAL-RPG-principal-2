/* v5.3 · Susto 2.0: antecipação e silêncio, alvo e atraso, sequências, painel do mestre nas bordas e segurança dos jogadores.
   Depende de v5.js (window.V5). O servidor só repassa os campos extras do efeito (alvo, atraso, intensidade) e o estado "pronto". */
(() => {
  const V = window.V5; if (!V) return;
  const { X, shake, flash, lit, mk, rm, R } = V;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) {} };
  const gm = () => { try { return !!GMR() } catch (e) { return false } };
  const me = () => { try { return ME ? ME.name : '' } catch (e) { return '' } };
  const mode = () => { const m = LS('v5_sc') || 'normal'; return m == 'normal' && R.classList.contains('v7-calm') ? 'suave' : m };
  const kv = () => (window.V7 ? V7.vfx() : 1);
  const P = [0, .45, 1, 1.35];
  let paused = false, RD = {}, rail, cool = 0, seen = 0, gest = 0;

  // ---- jogador: imagem em tela cheia, susto em camadas (antecipação → silêncio → golpe → zumbido e batimentos) ----
  const boo = mk('div', 'v5s'); boo.hidden = true;
  let bt;
  const show = (u, soft) => {
    const im = new Image(); im.alt = '';
    im.onload = () => {
      clearTimeout(bt); boo.innerHTML = ''; boo.appendChild(im); boo.hidden = false; boo.className = ''; void boo.offsetWidth;
      boo.className = 'go' + (soft ? ' soft' : ''); bt = setTimeout(() => { boo.hidden = true; boo.innerHTML = '' }, soft ? 1400 : 1900);
    };
    im.src = u;
  };
  const susto = o => {
    const m = mode(); if (m == 'off') return;
    const soft = m == 'suave', vis = (() => { try { return fxOn() } catch (e) { return true } })();
    const p = P[soft ? 1 : Math.min(3, Math.max(1, o.lv || 2))] * kv();
    const hit = () => {
      R.classList.remove('v5-hush');
      if (vis) { if (o.i) show(o.i, soft); else flash(soft ? '150,0,16' : '255,255,255', soft ? .35 : .6, 450); if (!soft) shake(14, 600) }
      X.boo(p); X.ring(p); [300, 1200, 2100].forEach(ms => setTimeout(() => X.beat(p * .8), ms));
      lit.classList.add('scare'); setTimeout(() => lit.classList.remove('scare'), 4500);
    };
    if (o.an && !rm) { X.rise(1.5, p); setTimeout(() => R.classList.add('v5-hush'), 1450); setTimeout(hit, 2050) } else hit();
  };
  const f0 = window.fxRun;
  window.fxRun = function (o) {
    if (o && o.t != 'nar' && o.t != 'nar0') {
      if (paused) return;                                                      // pausa do jogador vale para qualquer efeito
      if (o.to && o.to.length && !o.to.includes(me())) return;                 // alvo específico
      if (o.t == 'susto' && o.i && !o._w) { try { new Image().src = o.i } catch (e) {} }   // pré-carrega a imagem
      if (o.dl && !o._w) { const q = { ...o, _w: 1 }; setTimeout(() => window.fxRun(q), o.dl); return }   // atraso oculto
      if (o.t == 'susto') return susto(o);
    }
    let s0; if (o && o.t == 'sussurros' && window.V7 && V7.whisper) { try { s0 = SFX.sussurros; SFX.sussurros = () => {}; V7.whisper() } catch (e) {} }   // sussurros estéreo no lugar do original
    try { return f0.apply(this, arguments) } finally { if (s0) SFX.sussurros = s0 }
  };

  // ---- jogador: configuração (normal, suave, desligado), pausa e aviso de "pronto" ao mestre ----
  const rep = () => {
    if (!me() || gm()) return; let s = true; try { s = SFX.isOn() } catch (e) {}
    api('/api/rdy', { method: 'POST', body: JSON.stringify({ a: s && gest ? 1 : 0, v: document.visibilityState == 'visible' ? 1 : 0, p: paused ? 1 : 0, cid: CID }) }).catch(() => {});
  };
  const hold = () => { if (!gest) { gest = 1; rep() } };
  addEventListener('pointerdown', hold, true); addEventListener('keydown', hold, true);
  document.addEventListener('visibilitychange', rep); setInterval(rep, 25000);
  const pz = mk('button', 'v5pz'); pz.type = 'button'; pz.textContent = '⏸'; pz.hidden = true;
  pz.title = 'Pausar sustos (clique de novo para voltar)'; pz.setAttribute('aria-label', 'Pausar sustos'); pz.setAttribute('aria-pressed', 'false');
  pz.onclick = () => { paused = !paused; pz.setAttribute('aria-pressed', String(paused)); pz.classList.toggle('on', paused); toast(paused ? 'Sustos pausados para você.' : 'Sustos reativados.'); rep() };
  try {
    const p0 = window.prefCard;
    if (typeof p0 == 'function') window.prefCard = function () {
      const c = p0.apply(this, arguments), s = document.createElement('select'); s.className = 'in';
      [['normal', 'Normal'], ['suave', 'Suave (sem flash forte nem tremor, volume menor)'], ['off', 'Desligado']].forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; s.appendChild(o) });
      s.value = mode(); s.onchange = () => LS('v5_sc', s.value);
      c.append(E('div', 'mu', 'Sustos do mestre'), s); return c;
    };
    const t0 = window.tocar;
    if (typeof t0 == 'function') window.tocar = function (u, v) {
      if (u && (paused || mode() == 'off')) return;
      return t0.call(this, u, mode() == 'suave' ? (v || .8) * .5 : v);
    };
  } catch (e) {}

  // ---- mestre: painel na borda direita (alvo, atraso, intensidade, sequências, estado dos jogadores) ----
  const FX = [['susto', '💀', 'Susto'], ['apagao', '🌑', 'Apagão'], ['sangue', '🩸', 'Sangue'], ['estatica', '📺', 'Estática'], ['glitch', '⚡', 'Glitch'], ['ritual', '🕯️', 'Ritual'], ['batida', '💓', 'Batimentos'], ['sussurros', '🌫️', 'Sussurros']];
  const SQ = { Corredor: [['apagao', 0], ['sussurros', 1500], ['batida', 3500], ['susto', 5200]], 'Presença': [['estatica', 0], ['batida', 1500], ['sussurros', 3000], ['glitch', 6000]], Emboscada: [['apagao', 0], ['batida', 1200], ['susto', 4200]] };
  const G = { to: '', lv: 2, dl: 0, an: 1, test: 0 };
  const send = steps => {
    if (Date.now() < cool) return; cool = Date.now() + 2500; rail.classList.add('cd'); setTimeout(() => rail.classList.remove('cd'), 2500);   // recarga contra clique duplo
    const img = LS('v5_img') || '';
    const ops = steps.map(([t, at]) => ({ k: 'fx', v: { t, i: t == 'susto' ? img : '', to: G.to ? [G.to] : [], lv: G.lv, an: t == 'susto' ? G.an : 0, dl: G.dl * 1000 + at } }));
    if (G.test) { ops.forEach(o => setTimeout(() => window.fxRun({ ...o.v, to: [], _w: 1 }), o.v.dl)); return }   // ensaio: só no aparelho do mestre
    api('/api/ops', { method: 'POST', body: JSON.stringify({ ops, cid: CID }) }).then(r => window.ap(r.ops)).catch(e => toast(e.message));
  };
  const upd = () => {
    if (!rail) return;
    const sa = rail.querySelector('.sa'), st = rail.querySelector('.st'); let names = [];
    try { names = PL.filter(n => n != me()) } catch (e) {}
    sa.innerHTML = ''; [['', 'Todos']].concat(names.map(n => [n, n])).forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; sa.appendChild(o) });
    if (!names.includes(G.to)) G.to = ''; sa.value = G.to;
    st.innerHTML = ''; if (!names.length) { st.textContent = 'Nenhum jogador online.'; return }
    names.forEach(n => { const r = RD[n], d = document.createElement('div'); d.textContent = !r ? '❔ ' + n : r.p ? '⏸ ' + n + ' · pausado' : !r.v ? '💤 ' + n + ' · aba oculta' : !r.a ? '🔇 ' + n + ' · sem som' : '✅ ' + n + ' · pronto'; st.appendChild(d) });
  };
  const build = () => {
    rail = mk('div', 'v5m');
    rail.innerHTML = '<div class=pn><h4>SUSTOS</h4><div class=fg></div><label>Alvo<select class=sa></select></label><div class=lv></div><label>Atraso<select class=sd><option value=0>Agora<option value=3>3 s<option value=5>5 s<option value=10>10 s<option value=20>20 s</select></label><label class=ck><input type=checkbox class=sn checked>Antecipação e silêncio</label><label class=ck><input type=checkbox class=st2>Só eu (ensaio)</label><div class=sq></div><div class=st></div></div><button class=tab type=button aria-expanded=false title="Painel de sustos">☠</button>';
    const q = s => rail.querySelector(s);
    FX.forEach(([t, ic, l], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fb'; b.innerHTML = ic + ' ' + l + '<kbd>' + (i + 1) + '</kbd>'; b.onclick = () => send([[t, 0]]); q('.fg').appendChild(b) });
    ['Suave', 'Normal', 'Forte'].forEach((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.className = i == 1 ? 'on' : ''; b.onclick = () => { G.lv = i + 1; [...q('.lv').children].forEach((x, j) => x.classList.toggle('on', j == i)) }; q('.lv').appendChild(b) });
    Object.keys(SQ).forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.textContent = '▶ ' + n; b.onclick = () => send(SQ[n]); q('.sq').appendChild(b) });
    q('.sa').onchange = e => { G.to = e.target.value }; q('.sd').onchange = e => { G.dl = +e.target.value };
    q('.sn').onchange = e => { G.an = e.target.checked ? 1 : 0 }; q('.st2').onchange = e => { G.test = e.target.checked ? 1 : 0 };
    q('.tab').onclick = () => { const o = rail.classList.toggle('on'); q('.tab').setAttribute('aria-expanded', String(o)); if (o) { api('/api/rdy').then(r => { RD = r || {}; upd() }).catch(() => {}); upd() } };
    upd();
  };
  addEventListener('keydown', e => {   // teclas 1 a 8 disparam os efeitos com o painel aberto
    if (!rail || rail.hidden || !rail.classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    const n = +e.key; if (n >= 1 && n <= 8) { e.preventDefault(); send([[FX[n - 1][0], 0]]) }
  });
  try {
    const a0 = window.ap;
    if (typeof a0 == 'function') window.ap = function (ops) {
      const rest = []; (ops || []).forEach(o => { if (o && o.k == 'rdy') { RD = o.v || {}; upd() } else rest.push(o) });
      const r = a0.call(this, rest); if (rest.some(o => o.k == 'pres')) upd(); return r;
    };
  } catch (e) {}
  setInterval(() => {
    const g = gm(), pl = !g && !!me();
    if (g && !rail) build(); if (rail) rail.hidden = !g;
    pz.hidden = !pl; if (pl && !seen) { seen = 1; rep() }
  }, 1500);

  // ---- mestre: cartão "Susto com imagem" na Central do mestre (a imagem também serve ao botão 💀 do painel) ----
  const susCard = () => {
    const c = E('div', 'card'), im = E('input', 'in'), r = E('div', 'row');
    im.placeholder = 'Imagem do susto (envie ou cole o endereço)'; im.value = LS('v5_img') || '';
    r.append(B('Testar só eu', () => { if (!im.value) return toast('Escolha uma imagem.'); LS('v5_img', im.value); susto({ i: im.value, lv: G.lv, an: G.an }) }),
      B('Dar susto em todos', () => { if (!im.value) return toast('Escolha uma imagem.'); LS('v5_img', im.value); if (rail) send([['susto', 0]]); else fx({ t: 'susto', i: im.value }) }, 'on'));
    c.append(E('b', 0, 'Susto com imagem (tela cheia)'), E('p', 'mu', 'A imagem ocupa a tela inteira dos jogadores por cerca de 2 segundos, com flash, tremor e som. Alvo, atraso e intensidade ficam no painel ☠ da borda direita. Funciona melhor com imagens escuras e de alto contraste.'), im, imgTools(im), r);
    return c;
  };
  try { if (VIEW.mes) { const m = VIEW.mes; VIEW.mes = () => { const w = m(); try { w.append(susCard()) } catch (e) {} return w } } } catch (e) {}
  window.V5S = { SQ, send };
})();

/* v8.6 · Bloco 4B · Trilha sonora ambiente de suspense.
   Música gerada em tempo real (sem arquivos): um drone grave com batimento dissonante, sub-grave e eventos aleatórios
   (sinos distantes, ondas de cordas, sussurros, rangidos e pingos) com reverberação longa. Nunca repete e não tem emendas,
   então o loop é contínuo e suave. Cada pessoa controla o seu volume e o mudo (botões na barra superior ou tecla M).
   Preferências em localStorage: op_mus (1/0), op_musv (0 a 1), op_musm (clima). Abaixa sozinha durante os sustos sonoros do mestre. */
(() => {
  'use strict';
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) {} };
  const MOODS = {
    suspense: { n: 'Suspense', lp: 380, root: 1, bell: 5, swell: 3, whisp: 2, creak: 1, drip: 0, gap: [6, 14] },
    porao: { n: 'Porão sombrio', lp: 240, root: .75, bell: 2, swell: 3, whisp: 1, creak: 3, drip: 4, gap: [5, 11] },
    sussurros: { n: 'Sussurros', lp: 520, root: 1.12, bell: 2, swell: 2, whisp: 6, creak: 1, drip: 1, gap: [4, 9] }
  };
  const NOTES = [220, 261.63, 277.18, 329.63, 415.3, 466.16, 311.13]; // escala sombria (inclui segundas menores)
  // escolha pura do próximo evento (testável): { tipo, espera (s), nota, pan }
  const pick = (mood, r) => {
    const m = MOODS[mood] || MOODS.suspense, w = [['bell', m.bell], ['swell', m.swell], ['whisp', m.whisp], ['creak', m.creak], ['drip', m.drip]], tot = w.reduce((s, x) => s + x[1], 0);
    let x = r() * tot, t = 'bell'; for (const [k, v] of w) { if (x < v) { t = k; break } x -= v }
    return { tipo: t, espera: m.gap[0] + r() * (m.gap[1] - m.gap[0]), nota: NOTES[Math.floor(r() * NOTES.length)], pan: (r() * 2 - 1) * .8 };
  };

  let on = LS('op_mus') !== '0', vol = Math.max(0, Math.min(1, LS('op_musv') == null ? .3 : +LS('op_musv'))), mood = MOODS[LS('op_musm')] ? LS('op_musm') : 'suspense';
  let A = null, timer = 0, duckUntil = 0, started = false, ui = () => {};

  const impulse = (c, sec) => { const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6) } return b };
  const build = () => {
    const c = new (window.AudioContext || window.webkitAudioContext)(), master = c.createGain(), comp = c.createDynamicsCompressor(), P = MOODS[mood];
    master.gain.value = 0; master.connect(comp); comp.connect(c.destination);
    const bus = c.createGain(), dry = c.createGain(), wet = c.createGain(), cv = c.createConvolver(); dry.gain.value = .75; wet.gain.value = .6; cv.buffer = impulse(c, 3.8);
    bus.connect(dry); bus.connect(wet); dry.connect(master); wet.connect(cv); cv.connect(master);
    const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // cama contínua: dissonância lenta (nota + segunda menor + quinta) por um passa-baixa que "respira"
    const lp = c.createBiquadFilter(), pg = c.createGain(), oscs = []; lp.type = 'lowpass'; lp.frequency.value = P.lp; lp.Q.value = .8; pg.gain.value = .5; lp.connect(pg); pg.connect(bus);
    [[55, 0], [55, 7], [82.41, -5], [58.27, 3], [110.1, -9]].forEach(([f, d]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f * P.root; o.detune.value = d; g.gain.value = .11; o.connect(g); g.connect(lp); o.start(); oscs.push([o, f]) });
    const sub = c.createOscillator(), sg = c.createGain(); sub.frequency.value = 36.7 * P.root; sg.gain.value = .22; sub.connect(sg); sg.connect(dry); sub.start();
    const lfo = (f, amt, par) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = amt; o.connect(g); g.connect(par); o.start() };
    lfo(.045, 150, lp.frequency); lfo(.031, .18, pg.gain); lfo(.017, 3, sub.frequency);
    return { c, master, bus, lp, oscs, sub, nb };
  };
  const pan = (p, g) => { const c = A.c; if (c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = p; s.connect(g); return s } return g };
  const env = (g, t, a, d, pk) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d) };
  const play = e => {
    const c = A.c, t = c.currentTime + .05;
    if (e.tipo == 'bell') { // sino distante (parciais inarmônicos)
      const out = c.createGain(), p = pan(e.pan, A.bus); out.connect(p); [[1, .2], [2.76, .09], [5.4, .045], [8.9, .02]].forEach(([k, v]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = e.nota * k / 2; env(g, t, .01, 7 / k + 1.5, v); o.connect(g); g.connect(out); o.start(t); o.stop(t + 9) });
    } else if (e.tipo == 'swell') { // onda grave de cordas
      const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = e.nota / 2; o.detune.setValueAtTime(0, t); o.detune.linearRampToValueAtTime(-45, t + 8); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 2.2; env(g, t, 3.6, 4.6, .11);
      o.connect(f); f.connect(g); g.connect(pan(e.pan, A.bus)); o.start(t); o.stop(t + 9);
    } else if (e.tipo == 'whisp' || e.tipo == 'drip') {
      if (e.tipo == 'whisp') { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.nb; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(900 + Math.random() * 1200, t); f.frequency.linearRampToValueAtTime(700 + Math.random() * 1800, t + 5); f.Q.value = 7; env(g, t, 2.4, 3.2, .16); s.connect(f); f.connect(g); g.connect(pan(e.pan, A.bus)); s.start(t); s.stop(t + 6.5) }
      else { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1700 + Math.random() * 600, t); o.frequency.exponentialRampToValueAtTime(900, t + .18); env(g, t, .005, .22, .12); o.connect(g); g.connect(pan(e.pan, A.bus)); o.start(t); o.stop(t + .5) }
    } else { // rangido de madeira
      const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(85, t + 1.8); v.frequency.value = 23; vg.gain.value = 14; v.connect(vg); vg.connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 700; env(g, t, .25, 1.6, .07);
      o.connect(f); f.connect(g); g.connect(pan(e.pan, A.bus)); o.start(t); v.start(t); o.stop(t + 2.2); v.stop(t + 2.2);
    }
  };
  const level = () => on ? Math.pow(vol, 2) * .9 * (performance.now() < duckUntil ? .28 : 1) : 0;
  const apply = () => { if (A) A.master.gain.setTargetAtTime(level(), A.c.currentTime, on ? .7 : .25) };
  const schedule = () => { clearTimeout(timer); if (!on || !A) return; const e = pick(mood, Math.random); timer = setTimeout(() => { if (on && A && !document.hidden) { try { play(e) } catch (x) {} } schedule() }, e.espera * 1000) };
  const start = () => { try { if (!A) A = build(); A.c.resume(); started = true; apply(); schedule(); if (!LS('op_mus_ok')) { LS('op_mus_ok', '1'); try { toast('🎵 Trilha sonora ligada. Volume e mudo no botão ♪ do topo (tecla M).') } catch (e) {} } } catch (e) { console.warn('Trilha sonora indisponível', e) } };
  const setOn = v => { on = v; LS('op_mus', v ? '1' : '0'); if (v) start(); else { apply(); clearTimeout(timer); setTimeout(() => { if (!on && A) A.c.suspend().catch(() => {}) }, 900) } ui() };
  const setVol = v => { vol = Math.max(0, Math.min(1, v)); LS('op_musv', vol); if (on && A) A.c.resume().catch(() => {}); apply(); ui() };
  const setMood = m => { if (!MOODS[m]) return; mood = m; LS('op_musm', m); if (A) { const P = MOODS[m], t = A.c.currentTime; A.lp.frequency.setTargetAtTime(P.lp, t, 2); A.oscs.forEach(([o, f]) => o.frequency.setTargetAtTime(f * P.root, t, 2.5)); A.sub.frequency.setTargetAtTime(36.7 * P.root, t, 2.5); schedule() } ui() };
  const duck = ms => { duckUntil = performance.now() + ms; apply(); setTimeout(apply, ms + 50) };
  document.addEventListener('visibilitychange', () => { if (!A) return; if (document.hidden) A.c.suspend().catch(() => {}); else if (on) { A.c.resume().catch(() => {}); apply() } });
  try { const t0 = window.tocar; if (typeof t0 == 'function') window.tocar = function () { duck(4500); return t0.apply(this, arguments) } } catch (e) {}

  // começa no primeiro toque/tecla depois do login (o navegador só libera áudio após um gesto)
  const arm = () => { if (started || !on) return; let logged = false; try { logged = !!ME } catch (e) {} if (!logged) return; start(); if (started) ['pointerdown', 'keydown'].forEach(ev => removeEventListener(ev, arm, true)) };
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, arm, true));

  // ---- controles na barra superior: ♪ liga/muda, ▾ abre volume e clima ----
  const mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e };
  const box = mk('div', 'mus'), bm = mk('button', 'b mus-b'), bp = mk('button', 'b mus-b mus-c', '▾'), pop = mk('div', 'mus-p'), rg = mk('input'), sel = mk('select', 'in'), lb = mk('label', 'mus-r'), lv = mk('small', 'mu');
  bm.type = bp.type = 'button'; bp.setAttribute('aria-haspopup', 'true'); bp.setAttribute('aria-label', 'Volume e clima da trilha sonora'); bp.title = 'Volume e clima da trilha sonora';
  rg.type = 'range'; rg.min = 0; rg.max = 100; rg.setAttribute('aria-label', 'Volume da trilha sonora'); Object.keys(MOODS).forEach(k => { const o = mk('option', 0, MOODS[k].n); o.value = k; sel.appendChild(o) }); sel.setAttribute('aria-label', 'Clima da trilha sonora');
  lb.append(mk('span', 0, 'Volume'), rg); pop.append(lb, lv, mk('span', 'mu', 'Clima'), sel, mk('small', 'mu', 'Música gerada na hora, só para você. Tecla M liga/muda.')); pop.hidden = true; box.append(bm, bp, pop);
  ui = () => { const a = on && vol > 0; bm.textContent = a ? '♪' : '🔇'; bm.setAttribute('aria-pressed', String(!a)); bm.setAttribute('aria-label', a ? 'Silenciar trilha sonora' : 'Ligar trilha sonora'); bm.title = a ? 'Silenciar trilha sonora (M)' : 'Ligar trilha sonora (M)'; bm.classList.toggle('off', !a); rg.value = Math.round(vol * 100); lv.textContent = on ? 'Tocando · ' + Math.round(vol * 100) + '%' : 'Silenciada'; sel.value = mood };
  bm.onclick = () => { if (!on) { if (vol == 0) setVol(.3); setOn(true) } else if (vol == 0) setVol(.3); else setOn(false) };
  bp.onclick = e => { e.stopPropagation(); pop.hidden = !pop.hidden; bp.setAttribute('aria-expanded', String(!pop.hidden)) };
  rg.oninput = () => { if (!on) setOn(true); setVol(rg.value / 100) }; sel.onchange = () => setMood(sel.value);
  document.addEventListener('click', e => { if (!pop.hidden && !box.contains(e.target)) { pop.hidden = true; bp.setAttribute('aria-expanded', 'false') } });
  addEventListener('keydown', e => { const g = e.target, tg = g && g.tagName; if (e.key == 'Escape' && !pop.hidden) { pop.hidden = true; return } if ((e.key == 'm' || e.key == 'M') && !e.ctrlKey && !e.metaKey && !e.altKey && !(tg == 'INPUT' || tg == 'TEXTAREA' || tg == 'SELECT' || (g && g.isContentEditable))) { let logged = false; try { logged = !!ME } catch (x) {} if (logged) bm.click() } });
  ui();
  const place = () => { const top = document.querySelector('.top'); let logged = false; try { logged = !!ME } catch (e) {} if (!top || !logged) { box.remove(); return } if (box.parentNode !== top) top.appendChild(box) };
  setInterval(place, 700); setTimeout(place, 400);

  // ---- Preferências: o mesmo controle dentro do cartão de configurações ----
  try {
    const p0 = window.prefCard;
    if (typeof p0 == 'function') window.prefCard = function () {
      const c = p0.apply(this, arguments), w = mk('div', 'v7pf'), ck = mk('input'), r2 = mk('input'), s2 = mk('select', 'in');
      ck.type = 'checkbox'; ck.checked = on; ck.onchange = () => setOn(ck.checked); r2.type = 'range'; r2.min = 0; r2.max = 100; r2.value = Math.round(vol * 100); r2.oninput = () => setVol(r2.value / 100);
      Object.keys(MOODS).forEach(k => { const o = mk('option', 0, MOODS[k].n); o.value = k; s2.appendChild(o) }); s2.value = mood; s2.onchange = () => setMood(s2.value);
      const row = (l, el) => { const x = mk('label'); x.append(mk('span', 0, l), el); w.appendChild(x) };
      w.appendChild(mk('div', 'mu', 'Trilha sonora ambiente')); row('Música de suspense de fundo', ck); row('Volume da trilha', r2); row('Clima', s2); c.append(w); return c;
    };
  } catch (e) {}
  window.TRILHA = { on: () => on, vol: () => vol, mood: () => mood, setOn, setVol, setMood, MOODS, __t: { pick, NOTES } };
})();
