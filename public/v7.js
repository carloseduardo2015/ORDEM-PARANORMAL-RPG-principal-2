/* v7.0 · acabamento final: desempenho (modo leve), conforto (efeitos calmos), som (drone de sanidade, sussurros estéreo, volumes),
   entrada na sessão, tutorial, Central do mestre em abas com Cenas salvas, faixa de iniciativa e imagens mais leves.
   Só acrescenta: não altera dados do jogo. Atenção: aqui `H` é o <html>; `D`, `R()`, `B()`, `E()` são os do app. */
(() => {
  const V = window.V5 || {}, X = V.X, H = document.documentElement;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) {} };
  const SS = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v) } catch (e) {} };
  const num = (k, d) => { const v = parseFloat(LS(k)); return isNaN(v) ? d : v };
  const gm = () => { try { return !!GMR() } catch (e) { return false } };
  const me = () => { try { return ME ? ME.name : '' } catch (e) { return '' } };
  const mkEl = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
  const api2 = ops => api('/api/ops', { method: 'POST', body: JSON.stringify({ ops, cid: CID }) }).then(r => window.ap(r.ops)).catch(e => toast(e.message));

  // ---- luz: a lanterna começa no centro (antes ficava presa no canto até o mouse se mexer) ----
  H.style.setProperty('--mx', innerWidth / 2 + 'px'); H.style.setProperty('--my', innerHeight * .4 + 'px');

  // ---- desempenho: modo leve automático (mede os quadros por segundo) ou manual; efeitos calmos ----
  let weak = false;
  const applyLite = () => { const m = LS('v7_lite') || 'auto'; H.classList.toggle('v7-lite', m == 'on' || (m == 'auto' && weak)) };
  const applyCalm = () => H.classList.toggle('v7-calm', LS('v7_calm') == '1');
  applyCalm(); applyLite();
  // v9.1 · medidor contínuo: amostra os quadros por segundo a cada 25 s (aba visível); 2 amostras lentas seguidas ligam o modo leve
  if ((LS('v7_lite') || 'auto') == 'auto') {
    let ruim = 0, avisou = false;
    const amostra = () => {
      if (weak || (LS('v7_lite') || 'auto') != 'auto') return;
      if (document.hidden) { setTimeout(amostra, 25000); return }
      let n = 0, t0 = 0; const f = t => { if (!t0) t0 = t; n++; if (t - t0 < 1500) requestAnimationFrame(f); else {
        const fps = n * 1000 / (t - t0), fraco = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.connection && navigator.connection.saveData);
        ruim = (fps < 40 || (!!fraco && fps < 52)) ? ruim + 1 : 0;
        if (ruim >= 2) { weak = true; applyLite(); if (!avisou) { avisou = true; try { toast('Modo leve ativado automaticamente para o app não travar (Configurações → Desempenho).') } catch (e) {} } }
        else setTimeout(amostra, ruim ? 4000 : 25000) } };
      requestAnimationFrame(f);
    };
    setTimeout(amostra, 3500);
  }
  try { const fo = window.fxOn; if (typeof fo == 'function') window.fxOn = function () { return H.classList.contains('v7-calm') ? false : fo.apply(this, arguments) } } catch (e) {}

  // ---- som: sussurros estéreo e drone dissonante que cresce quando a Sanidade cai ----
  const whisper = () => {
    const ac = V.A && V.A(); if (!ac) return; const kv = num('v7_vfx', 1); let t = ac.currentTime + .1;
    for (let i = 0; i < 10; i++) {
      t += .3 + Math.random() * .6;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), pn = ac.createStereoPanner();
      s.buffer = V.nb(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 2500; f.Q.value = 5 + Math.random() * 6; pn.pan.value = Math.random() * 2 - 1;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09 * kv, t + .12); g.gain.exponentialRampToValueAtTime(.0001, t + .5);
      s.connect(f); f.connect(g); g.connect(pn); pn.connect(V.bus()); s.start(t); s.stop(t + .6);
    }
  };
  let dr;
  const drone = () => {
    const alvo = (H.dataset.san == 'crit' ? .11 : H.dataset.san == 'warn' ? .045 : 0) * num('v7_amb', 1);
    if (!dr && !alvo) return;
    const ac = V.A && V.A();
    if (!ac) { if (dr) dr.g.gain.setTargetAtTime(0, dr.ac.currentTime, .3); return }
    if (!dr) {
      const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; g.gain.value = 0; lp.connect(g); g.connect(V.bus());
      [[55, 'sawtooth'], [58.3, 'sawtooth'], [77.8, 'sine']].forEach(([fr, ty]) => { const o = ac.createOscillator(); o.type = ty; o.frequency.value = fr; o.connect(lp); o.start() });
      dr = { g, ac };
    }
    dr.g.gain.setTargetAtTime(alvo, ac.currentTime, 1.2);
  };
  setInterval(drone, 1000);
  window.V7 = { vfx: () => num('v7_vfx', 1), whisper };

  // ---- configurações: modo leve, efeitos calmos, volumes e tutorial ----
  try {
    const p0 = window.prefCard;
    if (typeof p0 == 'function') window.prefCard = function () {
      const c = p0.apply(this, arguments), w = mkEl('div', 'v7pf');
      const row = (l, el) => { const r = mkEl('label'); r.append(mkEl('span', 0, l), el); w.appendChild(r) };
      const sel = (opts, cur, fn) => { const s = mkEl('select', 'in'); opts.forEach(([v, l]) => { const o = mkEl('option', 0, l); o.value = v; s.appendChild(o) }); s.value = cur; s.onchange = () => fn(s.value); return s };
      const rng = (k, d) => { const i = mkEl('input'); i.type = 'range'; i.min = 0; i.max = 100; i.value = Math.round(num(k, d) * 100); i.oninput = () => LS(k, i.value / 100); return i };
      w.appendChild(mkEl('div', 'mu', 'Conforto, desempenho e som'));
      row('Modo leve (menos luz e partículas)', sel([['auto', 'Automático'], ['on', 'Ligado'], ['off', 'Desligado']], LS('v7_lite') || 'auto', v => { LS('v7_lite', v); applyLite() }));
      const ck = mkEl('input'); ck.type = 'checkbox'; ck.checked = LS('v7_calm') == '1'; ck.onchange = () => { LS('v7_calm', ck.checked ? '1' : '0'); applyCalm() };
      row('Reduzir efeitos intensos (sem flashes, tremor e luz tremulante)', ck);
      row('Volume dos efeitos de cena', rng('v7_vfx', 1)); row('Volume do ambiente de sanidade', rng('v7_amb', 1));
      const t = mkEl('button', 'b', 'Rever tutorial'); t.type = 'button'; t.onclick = () => tour(true); w.appendChild(t);
      c.append(w); return c;
    };
  } catch (e) {}

  // ---- entrada na sessão: libera o áudio, avisa do tema e deixa cada um escolher a intensidade ----
  const entry = () => {
    if (SS('v7_in') || !me() || document.getElementById('v7e')) return;
    const e = mkEl('div'); e.id = 'v7e'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Entrar na sessão');
    const bx = mkEl('div', 'bx'), s = mkEl('select', 'in'), go = mkEl('button', 'b on', 'Entrar'), ts = mkEl('button', 'b', 'Testar som');
    [['normal', 'Normal'], ['suave', 'Suave (sem flash forte nem tremor, volume menor)'], ['off', 'Desligado']].forEach(([v, l]) => { const o = mkEl('option', 0, l); o.value = v; s.appendChild(o) });
    s.value = LS('v5_sc') || 'normal'; go.type = ts.type = 'button';
    const p = mkEl('p'); p.innerHTML = 'Esta mesa usa <b>sons graves, luzes piscando e sustos</b>. Fones de ouvido deixam tudo melhor. Você pode suavizar ou pausar a qualquer momento.';
    const lb = mkEl('label'); lb.append(mkEl('span', 0, 'Intensidade dos sustos'), s);
    const rw = mkEl('div', 'rw'); rw.append(ts, go); bx.append(mkEl('h3', 0, 'ENTRAR NA SESSÃO'), p, lb, rw); e.appendChild(bx); document.body.appendChild(e);
    ts.onclick = () => { try { X.toast(); setTimeout(() => X.beat(.6), 350) } catch (er) {} };
    go.onclick = () => {
      LS('v5_sc', s.value); SS('v7_in', '1'); try { SFX.unlock && SFX.unlock() } catch (er) {} try { X.open() } catch (er) {}
      e.classList.add('out'); setTimeout(() => { e.remove(); setTimeout(() => tour(false), 500) }, 350);
    };
    go.focus();
  };

  // ---- tutorial curto (uma vez; pode ser revisto em Configurações) ----
  let ti = 0, ts2 = [];
  const stepTour = () => {
    let r = document.getElementById('v7r'), q = document.getElementById('v7q');
    if (!r) { r = mkEl('div'); r.id = 'v7r'; q = mkEl('div'); q.id = 'v7q'; q.setAttribute('role', 'dialog'); document.body.append(r, q) }
    if (ti >= ts2.length) { r.remove(); q.remove(); LS('v7_tour', '1'); return }
    const [sl, tx] = ts2[ti], el = document.querySelector(sl); if (!el) { ti++; return stepTour() }
    const b = el.getBoundingClientRect();
    Object.assign(r.style, { left: b.left - 6 + 'px', top: b.top - 6 + 'px', width: b.width + 12 + 'px', height: b.height + 12 + 'px' });
    q.textContent = ''; const nx = mkEl('button', 'b on', ti == ts2.length - 1 ? 'Fechar' : 'Próximo'), sk = mkEl('button', 'b', 'Pular'); nx.type = sk.type = 'button';
    nx.onclick = () => { ti++; stepTour() }; sk.onclick = () => { ti = 99; stepTour() }; q.append(mkEl('p', 0, tx), nx, sk);
    const baixo = b.top < innerHeight / 2; q.style.top = baixo ? b.bottom + 14 + 'px' : 'auto'; q.style.bottom = baixo ? 'auto' : innerHeight - b.top + 14 + 'px';
    q.style.left = Math.max(10, Math.min(innerWidth - 290, b.left + b.width / 2 - 140)) + 'px'; nx.focus();
  };
  const tour = force => {
    if (!force && LS('v7_tour')) return;
    ts2 = [['.v6h', 'Sinais vitais do agente ativo: PV, Sanidade e Esforço. Clique para abrir a ficha.'], ['#dtf', 'Bandeja de dados. Atalho: tecla D.'], ['#chat', 'Canal da mesa. Atalho: tecla /.'], ['#sb', 'Liga e desliga o som da mesa.'],
      gm() ? ['#v5m .tab', 'Painel de sustos: alvo, atraso, sequências e estado dos jogadores. Teclas 1 a 8 com o painel aberto.'] : ['#v5pz', 'Botão de pausa: interrompe todos os sustos para você.']]
      .filter(([s]) => { const el = document.querySelector(s); return el && el.offsetWidth });
    if (ts2.length) { ti = 0; stepTour() }
  };

  // ---- Central do mestre: abas (Mesa, Conteúdo, Atmosfera) e Cenas salvas ----
  const fadeBg = u => { H.style.setProperty('--v7o', 0); setTimeout(() => { H.style.setProperty('--bgi', 'url("' + u + '")'); H.style.setProperty('--v7o', 1) }, 380) };
  const f0 = window.fxRun;
  window.fxRun = function (o) { if (o && o.t == 'bg') { if (/^\/(fundo|arte|uploads)\//.test(o.i || '')) fadeBg(o.i); return } return f0.apply(this, arguments) };
  const SC = () => { try { return JSON.parse(LS('v7_scenes') || '[]') } catch (e) { return [] } };
  const play = s => {
    try { if (s.amb) { D.ses.amb = s.amb; save(); ambSync(); R() } } catch (e) {}
    const ops = []; if (s.bg) ops.push({ k: 'fx', v: { t: 'bg', i: s.bg, to: [], dl: 0 } });
    ((window.V5S && V5S.SQ[s.fx]) || []).forEach(([t, at]) => ops.push({ k: 'fx', v: { t, i: '', to: [], lv: 2, an: t == 'susto' ? 1 : 0, dl: 600 + at } }));
    if (ops.length) api2(ops);
  };
  const scenes = () => {
    const c = E('div', 'card'), nm = E('input', 'in'), fs = mkEl('select', 'in'), lst = E('div');
    nm.placeholder = 'Nome da cena (ex.: Porão)'; ['Nenhum'].concat(Object.keys((window.V5S && V5S.SQ) || {})).forEach(k => { const o = mkEl('option', 0, k); o.value = k; fs.appendChild(o) });
    const draw = () => { lst.textContent = ''; SC().forEach((s, i) => { const r = E('div', 'row'); r.append(B('▶ ' + esc(s.n), () => play(s), 'on'), B('×', () => { const a = SC(); a.splice(i, 1); LS('v7_scenes', JSON.stringify(a)); draw() })); lst.appendChild(r) }) };
    const sv = B('Salvar cena atual', () => {
      if (!nm.value.trim()) return toast('Dê um nome à cena.');
      const m = (getComputedStyle(H).getPropertyValue('--bgi') || '').match(/url\(["']?([^"')]+)/), a = SC();
      a.push({ n: nm.value.trim().slice(0, 30), bg: m ? m[1] : '', amb: (D.ses && D.ses.amb) || 'silencio', fx: fs.value }); LS('v7_scenes', JSON.stringify(a)); nm.value = ''; draw(); toast('Cena salva.');
    });
    c.append(E('b', 0, 'Cenas salvas'), E('p', 'mu', 'Guarda o fundo atual, a ambientação e um efeito de entrada. Um clique troca tudo para todos os jogadores. Ficam salvas neste aparelho.'), nm, fs, sv, lst); draw(); return c;
  };
  const mesTabs = w => {
    const G = { 'Mesa': [], 'Conteúdo': [], 'Atmosfera': [] };
    [...w.children].filter(c => c.classList && c.classList.contains('card')).forEach(c => { const t = (c.firstElementChild ? c.firstElementChild.textContent : c.textContent) || ''; G[/áudio|narrador|efeito|susto|cenas/i.test(t) ? 'Atmosfera' : /pistas|documentos/i.test(t) ? 'Conteúdo' : 'Mesa'].push(c) });
    if (!G['Mesa'].length) return;
    const bar = mkEl('div', 'v7tb'); let cur = LS('v7_mt') || 'Mesa'; if (!G[cur]) cur = 'Mesa';
    const show = k => { LS('v7_mt', k); Object.entries(G).forEach(([n, a]) => a.forEach(c => { c.hidden = n != k })); [...bar.children].forEach(b => b.classList.toggle('on', b.textContent == k)) };
    Object.keys(G).forEach(k => { const b = mkEl('button', 'b', k); b.type = 'button'; b.onclick = () => show(k); bar.appendChild(b) });
    w.insertBefore(bar, w.firstChild); show(cur);
  };
  try { if (VIEW.mes) { const m = VIEW.mes; VIEW.mes = () => { const w = m(); try { w.append(scenes()); mesTabs(w) } catch (e) {} return w } } } catch (e) {}

  // ---- faixa de iniciativa nas bordas (desktop e tablet): turno atual sempre visível ----
  const ini = mkEl('div'); ini.id = 'v7i'; ini.hidden = true; document.body.appendChild(ini);
  let ik = '';
  const drawIni = () => {
    let s; try { s = D.ses } catch (e) {}
    if (!s || !s.ini || !s.ini.length) { ini.hidden = true; ik = ''; return }
    const k = JSON.stringify([s.ini, s.turn, s.rod]); if (k == ik) return; ik = k; ini.textContent = '';
    ini.appendChild(mkEl('small', 0, 'RODADA ' + (s.rod || 1)));
    s.ini.slice(0, 8).forEach((x, i) => ini.appendChild(mkEl('span', i == s.turn ? 'c cur' : 'c', x.n + ' · ' + x.v))); ini.hidden = false;
  };
  setInterval(() => { drawIni(); if (me()) entry() }, 900);

  // ---- imagens: reduz e converte para WebP antes de enviar; carregamento sob demanda ----
  try {
    const u0 = window.up;
    if (typeof u0 == 'function') window.up = async function (f, nm) {
      try {
        if (f && /^image\/(jpeg|png|webp)$/.test(f.type) && f.size > 350e3) {
          const bm = await createImageBitmap(f), k = Math.min(1, 1920 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
          c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
          const bl = await new Promise(r => c.toBlob(r, 'image/webp', .82));
          if (bl && bl.type == 'image/webp' && bl.size < f.size) { nm = ((nm || f.name || 'imagem') + '').replace(/\.\w+$/, '') + '.webp'; f = new File([bl], nm, { type: 'image/webp' }) }
        }
      } catch (e) {}
      return u0.call(this, f, nm);
    };
  } catch (e) {}
  const lz = n => { if (n.tagName == 'IMG') { if (!n.loading) n.loading = 'lazy'; n.decoding = 'async'; if (!n.hasAttribute('alt')) n.alt = '' } else if (n.querySelectorAll) n.querySelectorAll('img').forEach(lz) };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(lz))).observe(document.body, { childList: true, subtree: true });
  try { const sb = window.setBg; if (typeof sb == 'function') window.setBg = function () { const a = arguments, t = this; if (!H.style.getPropertyValue('--bgi') && !getComputedStyle(H).getPropertyValue('--bgi').trim()) return sb.apply(t, a); H.style.setProperty('--v7o', 0); setTimeout(() => { sb.apply(t, a); H.style.setProperty('--v7o', 1) }, 380) } } catch (e) {}
})();
