/* v6.0 · imersão: monitor biométrico do agente ativo na barra superior, interface que degrada conforme a Sanidade cai
   e varredura de "arquivo" ao trocar de módulo. Só lê os dados da ficha; não altera nada do jogo. */
(() => {
  const V = window.V5 || {}, X = V.X, lit = V.lit, R = document.documentElement, rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const KS = [['pv', 'PV'], ['san', 'SAN'], ['pe', 'PE']];

  // ---- monitor: três medidores segmentados + eletrocardiograma cujo ritmo acelera quando a vida cai ----
  const hud = document.createElement('div'); hud.className = 'v6h'; hud.hidden = true; hud.tabIndex = 0; hud.setAttribute('role', 'button');
  hud.title = 'Abrir a ficha do agente ativo'; hud.setAttribute('aria-label', 'Sinais vitais do agente ativo. Abrir ficha');
  const svg = document.createElementNS(NS, 'svg'), pl = document.createElementNS(NS, 'polyline');
  svg.setAttribute('viewBox', '0 0 60 16'); svg.setAttribute('class', 'ecg'); svg.setAttribute('aria-hidden', 'true'); svg.appendChild(pl); hud.appendChild(svg);
  const G = {};
  KS.forEach(([k, l]) => {
    const g = document.createElement('span'); g.className = 'g ' + k;
    g.innerHTML = '<small>' + l + '</small><i><b></b></i><em></em>'; hud.appendChild(g); G[k] = { g, b: g.querySelector('b'), e: g.querySelector('em') };
  });
  const open = () => { try { Ficha(actc()) } catch (e) {} };
  hud.onclick = open; hud.onkeydown = e => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); open() } };

  const read = () => {
    const c = actc(); if (!c) return null; const v = vars(c);
    return { id: c.id, n: c.nome, r: KS.map(([k]) => { const m = +ev(D.rules[k], v) || 0, n = +c[k] || 0; return { k, n, m, p: m ? Math.max(0, Math.min(1, n / m)) : 1 } }) };
  };
  const lvl = p => p <= .3 ? 'crit' : p <= .5 ? 'warn' : 'ok';
  let sig = '', prev = null;
  const tick = () => {
    let s = null; try { s = read() } catch (e) {}
    const top = document.querySelector('.top');
    if (!s || !top) { hud.hidden = true; R.removeAttribute('data-san'); R.removeAttribute('data-pv'); lit && lit.classList.remove('hurt'); return }
    if (hud.parentNode !== top) top.appendChild(hud);   // o app recria a barra a cada renderização
    hud.hidden = false;
    const k = s.id + '|' + s.r.map(x => x.n + '/' + x.m).join(',');
    if (k == sig) return; sig = k;
    s.r.forEach(x => { const o = G[x.k]; o.b.style.setProperty('--p', x.p * 100 + '%'); o.e.textContent = x.m ? x.n + '/' + x.m : x.n; o.g.dataset.l = lvl(x.p) });
    hud.title = s.n + ' · abrir ficha';
    const pv = s.r[0], san = s.r[1], dead = pv.n <= 0;
    hud.style.setProperty('--bpm', Math.round(60 + (1 - pv.p) * 90)); hud.classList.toggle('dead', dead);
    pl.setAttribute('points', dead ? '0,8 60,8' : '0,8 12,8 15,8 18,2 21,14 24,8 34,8 37,5 40,8 60,8');
    const lp = lvl(pv.p), ls = lvl(san.p); R.dataset.pv = lp; R.dataset.san = ls;
    lit && lit.classList.toggle('hurt', lp == 'crit' || ls == 'crit');
    // entrou em estado crítico durante a sessão (e não só ao abrir a página): alerta sonoro e flash
    if (prev && prev.id == s.id && ((lp == 'crit' && prev.lp != 'crit') || (ls == 'crit' && prev.ls != 'crit'))) { try { X && X.warn(); V.flash && V.flash('225,20,40', .4, 900) } catch (e) {} }
    prev = { id: s.id, lp, ls };
  };
  setInterval(tick, 700); setTimeout(tick, 400);

  // ---- varredura: ao trocar de módulo, uma linha vermelha "lê" o arquivo de cima a baixo ----
  if (!rm) {
    const sc = document.createElement('div'); sc.id = 'v6s'; document.body.appendChild(sc);
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('nav .nb'); if (!b) return;
      sc.getAnimations().forEach(a => a.cancel());
      sc.animate([{ transform: 'translateY(-4vh)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translateY(104vh)', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.4,0,.2,1)' });
    }, true);
  }
})();
