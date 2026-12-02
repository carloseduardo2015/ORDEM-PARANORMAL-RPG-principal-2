/* v4.0 · camada SURREAL. Carrega por último; só adiciona efeitos por cima do app, não altera dados. */
(() => {
  const rm = matchMedia('(prefers-reduced-motion:reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches;
  const R = document.documentElement, B = document.body;
  const mk = (t, c, id) => { const e = document.createElement(t); if (c) e.className = c; if (id) e.id = id; B.appendChild(e); return e };
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const vw = () => innerWidth, vh = () => innerHeight;
  let mx = vw() / 2, my = vh() / 2, raf = 0, last = null, tm = 0;

  // ---- reveal de navegação: materializa os cartões e rasga a tela ----
  const index = () => {
    document.querySelectorAll('h2:not([data-t])').forEach(h => h.dataset.t = h.textContent);
    document.querySelectorAll('.grid>*:not([data-i])').forEach(e => { e.dataset.i = 1; e.style.setProperty('--i', Math.min(14, [...e.parentNode.children].indexOf(e))) });
  };
  let ix = 0;
  new MutationObserver(() => { if (!ix) ix = requestAnimationFrame(() => { ix = 0; index() }) }).observe(B, { childList: true, subtree: true });
  index();
  const tear = () => { if (rm) return; const t = mk('div', '', 'tear'); t.animate([{ top: 0, opacity: 1 }, { top: '100%', opacity: 0 }], { duration: 560, easing: 'ease-in' }).onfinish = () => t.remove() };
  const mat = () => { if (rm) return; R.classList.add('mat'); clearTimeout(tm); tm = setTimeout(() => R.classList.remove('mat'), 1400) };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.nb')) { mat(); tear() } }, true);
  mat();
  if (rm) return;

  // ---- esporos do Outro Lado (canvas): fogem do cursor, explodem nas rolagens ----
  mk('div', '', 'cir');
  const cv = mk('canvas', '', 'fx'), g = cv.getContext('2d');
  let D = 1;
  // resolução reduzida (esporos são brilhos suaves): 4× menos pixels para pintar a cada quadro; o CSS estica o canvas
  const fit = () => { D = coarse ? .5 : .65; cv.width = Math.ceil(vw() * D); cv.height = Math.ceil(vh() * D) };
  addEventListener('resize', fit); fit();
  const cols = ['255,70,85', '155,140,196', '77,225,255', '224,165,38'], P = [];
  const mkp = (x, y, s) => ({ x, y, b: !!s, vx: s ? rnd(-s, s) : rnd(-.15, .15), vy: s ? rnd(-s, s) : rnd(-.5, -.1), r: rnd(.8, s ? 2.6 : 2.1), a: s ? 1 : rnd(.15, .55), c: pick(cols) });
  for (let i = 0; i < (coarse ? 16 : 36); i++) P.push(mkp(rnd(0, vw()), rnd(0, vh())));
  const ring = (x, y) => { const r = mk('div', 'sx-ring'); r.style.left = x + 'px'; r.style.top = y + 'px'; r.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(48)', opacity: 0, borderWidth: '1px' }], { duration: 950, easing: 'cubic-bezier(.1,.7,.2,1)' }).onfinish = () => r.remove() };
  const burst = (x = vw() / 2, y = vh() / 2) => { for (let i = 0; i < 24; i++) P.push(mkp(x, y, 5.5)); ring(x, y) };
  let lt = 0, cl = 0;
  const tick = ts => {
    if (!document.hidden && ts - lt >= 40) {
      lt = ts;
      if (document.querySelector('.m3on') || document.documentElement.classList.contains('v7-lite') || document.documentElement.classList.contains('mesa-limpa') || document.documentElement.classList.contains('lp-open')) { if (!cl) { g.clearRect(0, 0, cv.width, cv.height); cl = 1 } }
      else {
      cl = 0; g.clearRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'lighter';
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i], dx = p.x - mx, dy = p.y - my, d = dx * dx + dy * dy;
        if (d < 22500 && d > 1) { const f = .09 / Math.sqrt(d); p.vx += dx * f; p.vy += dy * f }
        p.x += p.vx; p.y += p.vy;
        if (p.b) { p.vx *= .95; p.vy *= .95; p.a -= .018; if (p.a <= 0) { P.splice(i, 1); continue } }
        else { p.vx *= .995; p.vy = p.vy * .998 - .001; if (p.y < -10) { p.y = vh() + 10; p.x = rnd(0, vw()) } if (p.x < -10) p.x = vw() + 10; if (p.x > vw() + 10) p.x = -10 }
        g.fillStyle = `rgba(${p.c},${p.a * .16})`; g.beginPath(); g.arc(p.x * D, p.y * D, p.r * D * 4, 0, 6.3); g.fill();
        g.fillStyle = `rgba(${p.c},${p.a})`; g.beginPath(); g.arc(p.x * D, p.y * D, p.r * D, 0, 6.3); g.fill();
      }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  try { const f = window.rollFx; if (typeof f == 'function') window.rollFx = function () { burst(); return f.apply(this, arguments) } } catch (e) {}
  addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#dtr,#dt .dtg .b')) burst(e.clientX, e.clientY) }, true);

  // ---- ponteiro: lanterna, luz nos botões, inclinação 3D e olhos que seguem ----
  const eyes = new Set();
  const lit = e => {
    const t = e.target.closest && e.target.closest('.card,.b,.nb,.hc,.chip'); if (!t) return;
    const r = t.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    t.style.setProperty('--px', x + 'px'); t.style.setProperty('--py', y + 'px');
    if (!coarse && t.matches('main .card')) { t.style.setProperty('--ry', ((x / r.width - .5) * 9).toFixed(2) + 'deg'); t.style.setProperty('--rx', ((.5 - y / r.height) * 7).toFixed(2) + 'deg') }
  };
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY; last = e;
    if (e.pointerType == 'mouse' && Math.random() < .3) P.push(mkp(mx, my, .8));
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0; R.style.setProperty('--mx', mx + 'px'); R.style.setProperty('--my', my + 'px'); lit(last);
      eyes.forEach(el => { el.style.translate = Math.max(-12, Math.min(12, (mx - el._x) / 40)) + 'px ' + Math.max(-8, Math.min(8, (my - el._y) / 40)) + 'px' });
    });
  }, { passive: true });
  addEventListener('pointerout', e => { const t = e.target.closest && e.target.closest('.card'); if (t && !t.contains(e.relatedTarget)) { t.style.removeProperty('--rx'); t.style.removeProperty('--ry') } }, true);

  // ---- olhos que abrem no escuro e sussurros que aparecem nas bordas ----
  const eye = () => {
    const e = mk('div', 'sx-eye'), left = Math.random() < .5;
    e._x = vw() * (left ? rnd(.03, .13) : rnd(.87, .97)); e._y = vh() * rnd(.15, .8);
    e.style.left = e._x + 'px'; e.style.top = e._y + 'px'; eyes.add(e);
    e.animate([{ opacity: 0, scale: '.6' }, { opacity: .8, scale: '1', offset: .15 }, { scale: '1 1', offset: .45 }, { scale: '1 .05', offset: .5 }, { scale: '1 1', offset: .56 }, { opacity: .8, offset: .8 }, { opacity: 0, scale: '1.2' }], { duration: 6500, easing: 'ease-in-out' })
      .onfinish = () => { eyes.delete(e); e.remove() };
  };
  const frases = ['ele sabe o seu nome', 'não olhe para trás', 'o Outro Lado está ouvindo', 'você não é o primeiro', 'ele já está aqui', 'ainda dá tempo de sair'];
  const whisper = () => {
    const w = mk('div', 'sx-w', ''); w.textContent = pick(frases); w.style.left = rnd(4, 60) + '%'; w.style.top = rnd(10, 88) + '%'; w.style.rotate = rnd(-4, 4) + 'deg';
    w.animate([{ opacity: 0, translate: '-6px 0' }, { opacity: .5, translate: '5px 0', offset: .08 }, { opacity: .12, translate: '-3px 0', offset: .12 }, { opacity: .4, translate: '0 0', offset: .2 }, { opacity: .4, offset: .78 }, { opacity: 0, translate: '0 -10px', filter: 'blur(6px)' }], { duration: 4500 })
      .onfinish = () => w.remove();
  };
  const loop = (fn, a, b) => setTimeout(() => { if (!document.hidden) fn(); loop(fn, a, b) }, rnd(a, b));
  loop(eye, 12000, 28000); loop(whisper, 25000, 55000);
  setTimeout(eye, 5000);
})();
