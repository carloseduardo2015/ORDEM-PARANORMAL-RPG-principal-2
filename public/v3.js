/* v3.0 · melhorias de jogabilidade e celular. Carrega por último e usa say, toast e rollFx do app. */
(() => {
  const $ = s => document.querySelector(s);
  const mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e };
  const load = () => { try { return JSON.parse(localStorage.getItem('op3') || '{}') } catch (e) { return {} } };
  const save = () => { try { localStorage.setItem('op3', JSON.stringify(st)) } catch (e) {} };
  const o = load(), st = { a: o.a ?? 3, b: o.b ?? 0, q: o.q ?? 1, wl: o.wl ?? 0 };
  const lim = { a: [0, 9], b: [-20, 60], q: [1, 10] };
  const fmt = b => b ? (b > 0 ? '+' : '') + b : '';
  const small = () => matchMedia('(max-width:760px)').matches;
  const note = m => typeof toast == 'function' && toast(m);

  // Envia a mensagem de dados pelo chat do app; o servidor sorteia o resultado.
  const go = m => { try { navigator.vibrate && navigator.vibrate(15) } catch (e) {} if (typeof say == 'function') say(m); if (small()) $('#dt').hidden = true };

  // Tela acesa durante a sessão (opcional).
  let wl = null;
  const lock = async () => {
    try {
      if (st.wl && document.visibilityState == 'visible' && navigator.wakeLock) wl = await navigator.wakeLock.request('screen');
      else if (!st.wl && wl) { await wl.release(); wl = null }
    } catch (e) {}
  };
  document.addEventListener('visibilitychange', lock);

  function paint() { ['a', 'b', 'q'].forEach(k => { const e = $('#o' + k); if (e) e.textContent = k == 'b' ? (st.b > 0 ? '+' : '') + st.b : st[k] }) }

  function build() {
    if ($('#dtf')) { $('#dtf').hidden = false; return }
    const f = mk('button', '', '<svg viewBox="0 0 100 100" width="26" height="26" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"><polygon points="50,6 92,28 92,72 50,94 8,72 8,28"/><polygon points="50,6 92,72 8,72" opacity=".5"/></svg>');
    f.id = 'dtf'; f.title = 'Bandeja de dados (D)'; f.setAttribute('aria-label', 'Abrir bandeja de dados');
    const t = mk('div', '', `<div class=dth><h4>Bandeja de dados</h4><button id=dtx aria-label=Fechar>×</button></div>
      <div class=dts><span>Atributo<small>0 = 2d20 e fica o pior</small></span><div><button data-k=a data-d=-1>−</button><output id=oa></output><button data-k=a data-d=1>+</button></div></div>
      <div class=dts><span>Bônus<small>soma ao resultado</small></span><div><button data-k=b data-d=-5>−5</button><button data-k=b data-d=-1>−</button><output id=ob></output><button data-k=b data-d=1>+</button><button data-k=b data-d=5>+5</button></div></div>
      <input class=in id=dl maxlength=30 placeholder="Perícia (ex.: Furtividade)">
      <button class="b on" id=dtr>Rolar teste d20</button>
      <div class=dts><span>Dados comuns<small>quantidade</small></span><div><button data-k=q data-d=-1>−</button><output id=oq></output><button data-k=q data-d=1>+</button></div></div>
      <div class=dtg></div><div id=dh></div>
      <label class=dtw><input type=checkbox id=dw> Manter a tela acesa durante a sessão</label>`);
    t.id = 'dt'; t.hidden = true;
    document.body.append(f, t);
    t.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k, [lo, hi] = lim[k];
      st[k] = Math.max(lo, Math.min(hi, st[k] + +b.dataset.d)); paint(); save();
    });
    [4, 6, 8, 10, 12, 20, 100].forEach(n => { const b = mk('button', 'b', 'd' + n); b.onclick = () => go('/r ' + st.q + 'd' + n + fmt(st.b)); t.querySelector('.dtg').append(b) });
    $('#dtr').onclick = () => go('/p ' + st.a + fmt(st.b) + ' ' + $('#dl').value.replace(/[^\p{L}\p{N} .,'-]/gu, '').trim());
    $('#dl').onkeydown = e => { if (e.key == 'Enter') $('#dtr').click() };
    $('#dw').checked = !!st.wl; $('#dw').onchange = e => { st.wl = e.target.checked ? 1 : 0; save(); lock() };
    $('#dtx').onclick = () => t.hidden = true;
    f.onclick = toggle; paint(); lock();
  }

  function toggle() {
    const t = $('#dt'); if (!t) return;
    t.hidden = !t.hidden;
    if (!t.hidden) { const p = $('#cp'); if (p) p.hidden = true; hist() }
  }

  // Aparece o botão de dados quando o chat existe (depois do login).
  const watch = () => { if ($('#chat')) build() };
  new MutationObserver(watch).observe(document.body, { childList: true }); watch();
  document.addEventListener('click', e => { if (e.target.closest('#cb') && $('#dt')) $('#dt').hidden = true });

  // Mantém o módulo ativo visível na barra de navegação (a barra é refeita a cada tela).
  const app = $('#app');
  if (app) new MutationObserver(() => { const n = $('nav .nb.on'); if (n) n.scrollIntoView({ inline: 'center', block: 'nearest' }); inst() }).observe(app, { childList: true });

  // Vibração nos resultados: curta nos dados, em sequência no crítico, longa na falha crítica.
  if (typeof rollFx == 'function') {
    const orig = rollFx;
    window.rollFx = function (c) {
      try { navigator.vibrate && navigator.vibrate(c.f == 20 && c.k == 20 ? [40, 50, 40, 50, 160] : c.f == 20 && c.k == 1 ? [260] : 25) } catch (e) {}
      setTimeout(hist, 500); return orig.apply(this, arguments);
    };
  }

  // Atalhos no computador: D = dados · / = chat · Alt+1..9 = módulos · Esc = fecha a bandeja.
  addEventListener('keydown', e => {
    const g = e.target;
    if (/INPUT|TEXTAREA|SELECT/.test(g.tagName) || g.isContentEditable || e.ctrlKey || e.metaKey) return;
    if (e.altKey && /^Digit[1-9]$/.test(e.code)) { const n = document.querySelectorAll('nav .nb')[+e.code.slice(5) - 1]; if (n) { e.preventDefault(); n.click() } return }
    if (e.key == 'd' || e.key == 'D') toggle();
    else if (e.key == '/' && $('#cp')) { e.preventDefault(); if ($('#cp').hidden) $('#cb').click(); $('#cx').focus() }
    else if (e.key == 'Escape' && $('#dt') && !$('#dt').hidden) $('#dt').hidden = true;
  });

  // Aviso de conexão (o app depende do servidor).
  addEventListener('offline', () => note('Sem internet. A mesa volta a sincronizar quando a conexão voltar.'));
  addEventListener('online', () => note('Conexão restabelecida.'));

  // Últimas rolagens dentro da bandeja (sem abrir o chat).
  const hist = () => {
    const h = $('#dh'); if (!h || typeof D == 'undefined') return;
    h.textContent = '';
    (D.chat || []).filter(c => c.d).slice(-4).reverse().forEach(c => { const r = mk('div'), b = mk('b'); b.textContent = c.a + ' '; r.append(b, document.createTextNode(c.m)); h.append(r) });
  };

  // Faixa fixa de PV, Sanidade e Esforço na ficha visual (celular): fica visível em todas as abas.
  const vitais = () => {
    const fc = document.querySelector('#md .mb.fcw .fc');
    if (!fc) { document.querySelectorAll('.vs').forEach(e => e.remove()); return }
    const L = [['pv', 'PV'], ['san', 'SAN'], ['pe', 'PE']].map(([k, l]) => [k, l, fc.querySelector('.v-' + k)]).filter(x => x[2]);
    if (!L.length) return;
    const par = fc.parentNode; let s = par.querySelector(':scope>.vs'); if (!s) { s = mk('div', 'vs'); par.insertBefore(s, fc) }
    s.textContent = '';
    L.forEach(([k, l, r]) => {
      const v = +r.querySelector('.vm input').value || 0, m = +r.querySelector('.vm span').textContent.replace(/\D/g, '') || 0, bt = r.querySelectorAll('.vb button');
      const d = mk('div', 'vsi v-' + k), mn = mk('button', '', '−'), pl = mk('button', '', '+'), o = mk('output', '', v + '<i>/' + m + '</i>');
      d.style.setProperty('--p', (m ? Math.max(0, Math.min(100, v / m * 100)) : 0) + '%'); d.classList.toggle('lo', m > 0 && v / m <= .3);
      mn.setAttribute('aria-label', 'Diminuir ' + l); pl.setAttribute('aria-label', 'Aumentar ' + l);
      mn.onclick = () => { try { navigator.vibrate && navigator.vibrate(10) } catch (e) {} bt[1] && bt[1].click() }; pl.onclick = () => bt[2] && bt[2].click();
      d.append(mk('small', '', l), mn, o, pl); s.append(d);
    });
  };
  const md = $('#md'), cfg = { childList: true, subtree: true }; let raf = 0;
  const obs = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { obs.disconnect(); try { vitais() } finally { obs.observe(md, cfg) } }) });
  if (md) obs.observe(md, cfg);

  // Botão "Instalar app" (Android e computador) quando o navegador permite.
  let ip = null;
  const inst = () => {
    const t = $('.top'); if (!ip || !t || $('#ins')) return;
    const b = mk('button', 'b', 'Instalar app'); b.id = 'ins';
    b.onclick = async () => { ip.prompt(); try { await ip.userChoice } catch (e) {} ip = null; b.remove() };
    t.append(b);
  };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ip = e; inst() });
  addEventListener('appinstalled', () => { ip = null; document.querySelectorAll('#ins').forEach(e => e.remove()) });
})();
