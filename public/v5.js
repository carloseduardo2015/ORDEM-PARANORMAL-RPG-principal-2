/* v5.0 · acabamento: sons procedurais, tremor de tela, brilho, avisos nas bordas e controles adaptativos.
   Carrega por último; só adiciona efeitos por cima do app, não altera dados nem o servidor. */
(() => {
  const DOC = document, R = DOC.documentElement, BD = DOC.body;
  const rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const nm = () => rm || R.classList.contains('v7-calm');   // movimento reduzido do sistema ou "reduzir efeitos intensos"
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mk = (t, id, c) => { const e = DOC.createElement(t); if (id) e.id = id; if (c) e.className = c; BD.appendChild(e); return e };
  const on = () => { try { return SFX.isOn() } catch (e) { return true } };
  const vol = () => { try { return SFX.vol() } catch (e) { return .6 } };

  // ---- áudio procedural (osciladores + ruído + eco sombrio); respeita o botão Som e o volume do app ----
  let ac, out, wet, nb;
  const A = () => {
    if (!on()) return null;
    try {
      if (!ac) {
        ac = window.OPAC();
        out = ac.createGain(); const cp = ac.createDynamicsCompressor(); cp.threshold.value = -20; cp.knee.value = 6; cp.ratio.value = 12; cp.attack.value = .003; cp.release.value = .2; out.connect(cp); cp.connect(ac.destination);
        const dl = ac.createDelay(), fb = ac.createGain(), lp = ac.createBiquadFilter();
        dl.delayTime.value = .17; fb.gain.value = .38; lp.type = 'lowpass'; lp.frequency.value = 1800;
        wet = ac.createGain(); wet.gain.value = .35;
        wet.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
        nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state == 'suspended') ac.resume();
      out.gain.value = vol() * .8;
      return ac;
    } catch (e) { return null }
  };
  const tone = (f, d = .2, ty = 'sine', v = .2, t0 = 0, f2, sd = 0) => {
    if (!A()) return;
    const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain();
    o.type = ty; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(out);
    if (sd) { const s = ac.createGain(); s.gain.value = sd; g.connect(s); s.connect(wet) }
    o.start(t); o.stop(t + d + .05);
  };
  const noise = (d = .15, fr = 1500, q = 1, v = .2, t0 = 0, ty = 'bandpass', f2) => {
    if (!A()) return;
    const t = ac.currentTime + t0, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nb; s.loop = true; f.type = ty; f.frequency.setValueAtTime(fr, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d); f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + .05);
  };
  const X = {
    hit(p = 1) { tone(120, .28, 'sine', .55 * p, 0, 38); tone(48, .5, 'sine', .3 * p, .02, 30, .3); noise(.1, 700, .8, .35 * p, 0, 'lowpass'); noise(.05, 3200, 1, .18 * p, 0, 'highpass') },
    glow() { [659, 988, 1319, 1760].forEach((x, i) => tone(x, .6, 'triangle', .07, i * .07, 0, .5)); noise(.4, 6000, 3, .04, 0, 'highpass') },
    heal() { tone(392, .5, 'sine', .08, 0, 523, .4); tone(587, .5, 'sine', .06, .1, 784, .5) },
    toast() { tone(660, .45, 'sine', .04, 0, 0, .5); tone(990, .3, 'sine', .02, .02) },
    warn() { tone(58, .9, 'sawtooth', .16, 0, 40, .2); tone(62, .13, 'sine', .6, .25); tone(54, .16, 'sine', .5, .45) },
    open() { tone(300, .12, 'triangle', .05, 0, 520) },
    rise(d = 1.6, p = 1) {   // crescendo de antecipação: ruído e tom subindo até cair no silêncio
      if (!A()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(520, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2 * p, t + d * .95); g.gain.setValueAtTime(.0001, t + d);
      s.buffer = nb; s.loop = true; f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5000, t + d);
      g2.gain.setValueAtTime(.0001, t); g2.gain.exponentialRampToValueAtTime(.2 * p, t + d * .95); g2.gain.setValueAtTime(.0001, t + d);
      o.connect(g); g.connect(out); s.connect(f); f.connect(g2); g2.connect(out); o.start(t); o.stop(t + d + .05); s.start(t); s.stop(t + d + .05);
    },
    boo(p = 1) { X.hit(1.4 * p); noise(.6, 3500, .4, .3 * p, 0, 'highpass'); tone(1900, .35, 'square', .1 * p, 0, 160) },
    ring(p = 1) { tone(6800, 2.8, 'sine', .04 * p); tone(7350, 2.4, 'sine', .02 * p, .05) },
    beat(p = 1) { tone(55, .18, 'sine', .5 * p, 0, 40); tone(50, .2, 'sine', .4 * p, .22, 36) }
  };

  // ---- elementos de cena: luz, flash e área de avisos ----
  const lit = mk('div', 'v5l'), flsh = mk("div", "v5x"), tw = mk('div', 'v5t');
  tw.setAttribute('aria-live', 'polite');

  // ---- microinterações ----
  const shake = (k = 6, d = 320) => {
    if (nm()) return;
    [DOC.querySelector('main'), DOC.querySelector('#md .mb')].forEach(el => {
      if (!el) return;
      const f = [{ translate: '0 0', rotate: '0deg' }];
      for (let i = 0; i < 6; i++) f.push({ translate: `${rnd(-k, k)}px ${rnd(-k, k) * .6}px`, rotate: `${rnd(-k, k) * .04}deg` });
      f.push({ translate: '0 0', rotate: '0deg' });
      el.animate(f, { duration: d, easing: 'ease-out' });
    });
  };
  const flash = (col = '255,20,40', a = .35, d = 420) => {
    if (nm()) return;
    flsh.style.background = `radial-gradient(circle,transparent 35%,rgba(${col},${a}) 100%)`;
    flsh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d, easing: 'ease-out' });
  };
  const glow = (el, col = '255,213,74') => {
    if (nm() || !el) return;
    el.animate([{ boxShadow: `0 0 0 0 rgba(${col},.9)`, filter: 'brightness(1.8)' }, { boxShadow: `0 0 28px 6px rgba(${col},0)`, filter: 'brightness(1)' }], { duration: 700, easing: 'ease-out' });
  };
  const spark = (x, y, col = '255,213,74', n = 14) => {
    if (nm()) return;
    for (let i = 0; i < n; i++) {
      const p = mk('i', '', 'v5p'), a = rnd(0, 6.28), r = rnd(30, 90);
      p.style.cssText = `left:${x}px;top:${y}px;background:rgb(${col});box-shadow:0 0 8px 2px rgba(${col},.8)`;
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px),calc(-50% + ${Math.sin(a) * r}px)) scale(0)`, opacity: 0 }], { duration: rnd(450, 800), easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => p.remove();
    }
  };

  // dados: o impacto acontece quando o dado "pousa" (a animação do app dura ~0,9 s)
  try {
    const f = window.rollFx;
    if (typeof f == 'function') window.rollFx = function (c) {
      const anim = !!(c && c.n != null), r = f.apply(this, arguments);
      try {
        const cr = c && c.f == 20 && c.k == 20, fb = c && c.f == 20 && c.k == 1;
        setTimeout(() => {
          if (cr) { flash('255,213,74', .3, 700); spark(innerWidth / 2, innerHeight / 2, '255,213,74', 26); shake(3, 300); X.glow() }
          else if (fb) { flash('255,20,40', .45, 600); shake(12, 480); X.hit(1.2) }
          else shake(2.5, 220);
        }, anim ? (window.D3 && D3.delay ? D3.delay : 950) : 0);
      } catch (e) {}
      return r;
    };
  } catch (e) {}
  try { const f = window.stampFx; if (typeof f == 'function') window.stampFx = function () { shake(5, 260); return f.apply(this, arguments) } } catch (e) {}

  // avisos: vão para a borda superior direita, entram e saem animados (a saída é em CSS)
  window.toast = function (m) {
    const t = DOC.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m;
    tw.appendChild(t); while (tw.children.length > 4) tw.firstChild.remove();
    setTimeout(() => t.remove(), 4200); X.toast();
  };

  // vitais: reduzir dói (tremor + flash), recuperar brilha
  DOC.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#md .b,.vsi button'); if (!b) return;
    const t = b.textContent.trim(), vs = !!b.closest('.vsi');
    const neg = t == '«' || t == '‹' || (vs && (t == '−' || t == '-')), pos = t == '»' || t == '›' || (vs && t == '+');
    if (neg) { const big = t == '«'; X.hit(big ? 1 : .55); shake(big ? 7 : 3.5, big ? 380 : 240); flash('255,20,40', big ? .3 : .16, 380) }
    else if (pos) { const r = b.getBoundingClientRect(); X.heal(); glow(b); spark(r.left + r.width / 2, r.top + r.height / 2, '255,213,74', 10) }
  }, true);

  // vida/sanidade baixas: a luz pulsa e soa um alerta (só ao entrar nesse estado)
  let low = false, q = 0;
  const chk = () => { q = 0; const l = !!DOC.querySelector('.vsi.lo'); if (l != low) { low = l; lit.classList.toggle('low', l); if (l) { X.warn(); flash('225,20,40', .4, 900) } } };
  new MutationObserver(() => { if (!q) q = setTimeout(chk, 120) }).observe(BD, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });

  // ---- controles adaptativos: toque × teclado (o CSS reposiciona botões e mostra a tecla D no botão de dados) ----
  const mode = m => { R.classList.toggle('v5-touch', m == 't'); R.classList.toggle('v5-kb', m == 'k') };
  mode(matchMedia('(pointer:coarse)').matches ? 't' : 'k');
  addEventListener('pointerdown', e => mode(e.pointerType == 'touch' ? 't' : 'k'), { passive: true, capture: true });
  addEventListener('keydown', () => { if (matchMedia('(pointer:fine)').matches) mode('k') }, true);
  addEventListener('pointerdown', () => A(), { once: true, capture: true });

  // folha de atalhos (? abre, ? ou Esc fecha); não interfere com D, /, Alt+1…9 do app
  const ks = mk('div', 'v5k'); ks.setAttribute('role', 'dialog'); ks.setAttribute('aria-label', 'Atalhos');
  ks.innerHTML = '<h4>ATALHOS</h4><dl><dt>D</dt><dd>Bandeja de dados</dd><dt>/</dt><dd>Chat da mesa</dd><dt>Alt+1…9</dt><dd>Módulos</dd><dt>Esc</dt><dd>Fechar janela</dd><dt>?</dt><dd>Esta folha</dd></dl><p>Pressione ? ou Esc para fechar.</p>';
  const tgl = v => { const o = v ?? !ks.classList.contains('on'); if (o == ks.classList.contains('on')) return; ks.classList.toggle('on', o); if (o) X.open() };
  addEventListener('keydown', e => {
    const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if (e.key == '?') tgl(); else if (e.key == 'Escape') tgl(false);
  }, true);
  if (matchMedia('(pointer:fine)').matches && !localStorage.v5_hint) setTimeout(() => { try { localStorage.v5_hint = 1 } catch (e) {} if (R.classList.contains('v5-kb') && window.ME !== null) window.toast('Pressione ? para ver os atalhos') }, 6000);
  window.V5 = { X, shake, flash, spark, glow, lit, mk, rm, R, A, bus: () => out, nb: () => nb };
})();
