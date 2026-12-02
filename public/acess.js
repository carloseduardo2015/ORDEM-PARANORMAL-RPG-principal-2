/* v9.0 · Acessibilidade.
   - Preferências (Configurações > Preferências): texto maior, alto contraste, reduzir animações e efeitos, ler o chat em voz alta (leitor de tela).
   - Janelas: papel de diálogo, foco vai para dentro, Tab/Shift+Tab ficam presos na janela, foco volta ao botão de origem ao fechar.
   - Leitor de tela: região "ao vivo" para avisos (toasts) e mensagens do chat; nomes para botões só com ícone, campos sem rótulo,
     imagens e elementos clicáveis que não eram botões (ganham papel de botão e acionam com Enter/Espaço); título da página por tela.
   - Pular para o conteúdo; foco vai para o conteúdo ao trocar de tela.
   - Mapa sem mouse: painel "Mover tokens pelo teclado" com lista do que há no mapa (coluna/linha), setas e passo em casas.
   Carrega por último; não altera dados nem regras do jogo. */
(() => {
  'use strict';
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) {} };
  const H = document.documentElement;
  const getP = () => { try { return JSON.parse(LS('op_a11y') || '{}') || {} } catch (e) { return {} } };
  const setP = p => { LS('op_a11y', JSON.stringify(p)); apply() };

  // ============ preferências ============
  function apply() {
    const p = getP(), hcAuto = p.hc == null && matchMedia('(prefers-contrast: more)').matches;
    H.classList.toggle('a11y-big', p.big == 1); H.classList.toggle('a11y-xl', p.big == 2); H.classList.toggle('a11y-hc', !!p.hc || hcAuto); H.classList.toggle('a11y-calm', !!p.calm);
  }
  // "Reduzir animações" também desliga os efeitos de tela/dados do app (cls_fx = 0) e devolve ao normal ao desmarcar
  const setCalm = on => { const p = getP(); p.calm = on ? 1 : 0; if (on) { if (LS('cls_fx') !== '0') p.fxPrev = LS('cls_fx') || ''; LS('cls_fx', '0') } else { try { if (p.fxPrev) LS('cls_fx', p.fxPrev); else localStorage.removeItem('cls_fx') } catch (e) {} delete p.fxPrev } setP(p) };

  // ============ nomes acessíveis (funções puras, testáveis) ============
  const SYM = { '✕': 'Remover', '×': 'Fechar', '✖': 'Fechar', '☰': 'Menu', '▾': 'Mais opções', '▴': 'Menos opções', '◀': 'Anterior', '▶': 'Próximo', '‹': 'Imagem anterior', '›': 'Próxima imagem', '★': 'Definir como capa', '♪': 'Trilha sonora', '🔇': 'Trilha sonora silenciada', '👁': 'Mostrar senha', '🙈': 'Ocultar senha', '⟲': 'Girar', '↻': 'Girar', '⛶': 'Tela cheia', '+': 'Adicionar', '−': 'Remover', '?': 'Ajuda', '🎲': 'Dados', '📎': 'Anexar arquivo', '📷': 'Foto', '📄': 'PDF', '🔊': 'Áudio', '🛠': 'Ferramentas' };
  const hasWord = s => /[A-Za-zÀ-ÖØ-öø-ÿ0-9]/.test(s);
  // nome para um botão sem texto legível (ícone/símbolo): title, depois mapa de símbolos
  const btnName = (text, title) => { const t = String(text || '').trim(); if (hasWord(t)) return ''; if (title) return title; if (SYM[t]) return SYM[t]; const first = [...t][0]; return SYM[first] || '' };
  const fieldName = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('placeholder') || '').trim();

  // ============ região ao vivo ============
  const live = document.createElement('div'); live.id = 'live'; live.className = 'sr'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); live.setAttribute('aria-atomic', 'true');
  let lt = 0; const say = m => { m = String(m || '').replace(/\s+/g, ' ').trim().slice(0, 240); if (!m) return; live.textContent = ''; clearTimeout(lt); lt = setTimeout(() => { live.textContent = m }, 40) };

  // ============ pular para o conteúdo ============
  const skip = document.createElement('a'); skip.className = 'skip'; skip.href = '#conteudo'; skip.textContent = 'Pular para o conteúdo';
  skip.addEventListener('click', e => { e.preventDefault(); const m = document.querySelector('main'); if (m) m.focus() });

  // ============ janelas (diálogos) ============
  const FOC = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
  const vis = el => !!(el.offsetWidth || el.offsetHeight || (el.getClientRects && el.getClientRects().length));
  const focusables = host => [...host.querySelectorAll(FOC)].filter(vis);
  let origin = null;
  const dlgOpen = (host, label) => {
    if (!origin || !origin.isConnected) origin = document.activeElement;
    host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true');
    const h = host.querySelector('h1,h2,h3,.wz-top h2,b'); host.setAttribute('aria-label', label || (h && h.textContent.trim()) || 'Janela');
    const app = document.getElementById('app'); if (app && host.id == 'md' && 'inert' in app) app.inert = true;
    setTimeout(() => { const f = focusables(host).find(x => /^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName)) || focusables(host)[0]; if (f) f.focus(); else { host.tabIndex = -1; host.focus() } }, 30);
  };
  const dlgClose = host => {
    const app = document.getElementById('app'); if (app && host.id == 'md' && 'inert' in app) app.inert = false;
    const o = origin; origin = null;
    setTimeout(() => { const t = o && o.isConnected ? o : document.querySelector('main'); if (t && t.focus && !document.querySelector('#md:not([hidden]),#gal')) t.focus() }, 30);
  };
  const activeDlg = () => document.getElementById('zoomv') || document.getElementById('gal') || (() => { const m = document.getElementById('md'); return m && !m.hidden ? m : null })();
  addEventListener('keydown', e => {
    if (e.key != 'Tab') return; const d = activeDlg(); if (!d) return; const f = focusables(d); if (!f.length) { e.preventDefault(); return }
    const i = f.indexOf(document.activeElement), first = f[0], last = f[f.length - 1];
    if (!d.contains(document.activeElement)) { e.preventDefault(); first.focus() }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }, true);

  // Esc fecha a janela aberta (o app não tratava Esc): botão "Fechar" da janela, ou o fundo da galeria
  addEventListener('keydown', e => {
    if (e.key != 'Escape' || e.defaultPrevented) return; const d = activeDlg(); if (!d) return;
    e.preventDefault();
    if (d.id == 'gal') d.click();
    else { const b = [...d.querySelectorAll('button')].reverse().find(x => /^fechar$/i.test(x.textContent.trim()) || /^fechar$/i.test(x.getAttribute('aria-label') || '')); if (b) b.click(); else { d.hidden = true; try { R() } catch (er) {} } }
  });

  // ============ passada de rótulos (somente nos nós novos) ============
  const SKIP_ID = new Set(['md', 'gal', 'gate', 'nar', 'app', 'chat', 'live']);
  const label = root => {
    if (!root || root.nodeType != 1) return;
    const all = [root, ...root.querySelectorAll('button,input,select,textarea,canvas,img,div,span,li,p,h2,h3,section,article,td')];
    for (const el of all) {
      const tg = el.tagName;
      if (el.classList && el.classList.contains('er') && !el.getAttribute('role')) el.setAttribute('role', 'alert');
      if (tg == 'BUTTON') { if (!el.getAttribute('aria-label')) { const n = btnName(el.textContent, el.getAttribute('title')); if (n) el.setAttribute('aria-label', n) } }
      else if (tg == 'INPUT' || tg == 'SELECT' || tg == 'TEXTAREA') {
        if (el.type == 'hidden' || el.hidden) continue; if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) continue;
        const lb = el.closest('label'); if (lb && lb.textContent.replace(el.value || '', '').trim()) continue; if (el.id && document.querySelector(`label[for="${el.id}"]`)) continue;
        let n = fieldName(el); if (!n) { const fl = el.closest('.fl'), sp = fl && fl.querySelector('span[id]'); if (sp) { el.setAttribute('aria-labelledby', sp.id); continue } } if (!n && tg == 'SELECT' && el.closest('.top')) n = 'Alternar visão (mestre ou jogador)'; if (!n && el.type == 'file') n = 'Escolher arquivo'; if (!n && el.type == 'range') n = 'Controle deslizante'; if (!n && el.type == 'color') n = 'Escolher cor'; if (!n) { const p = el.previousElementSibling; n = p && /^(SPAN|SMALL|B|LABEL|DIV)$/.test(p.tagName) ? p.textContent.trim().slice(0, 60) : '' } if (n) el.setAttribute('aria-label', n);
      } else if (tg == 'CANVAS') { if (el.id == 'd3c' || el.id == 'fx' || !el.getAttribute('role')) { if (el.classList.contains('cv') || el.classList.contains('m3c')) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Mapa tático. Para jogar sem mouse, use o painel "Mover tokens pelo teclado" abaixo do mapa.') } else el.setAttribute('aria-hidden', 'true') } }
      else if (tg == 'IMG') { if (!el.hasAttribute('alt')) el.setAttribute('alt', '') }
      else if (typeof el.onclick == 'function' && !el.dataset.a11y && !SKIP_ID.has(el.id) && !el.getAttribute('role') && !el.closest('button,a,summary,select,label')) {
        const txt = (el.textContent || '').trim() || el.getAttribute('aria-label') || el.getAttribute('title'); if (!txt) continue;
        el.dataset.a11y = '1'; el.setAttribute('role', 'button'); if (el.tabIndex < 0) el.tabIndex = 0; if (!el.getAttribute('aria-label') && !(el.textContent || '').trim()) el.setAttribute('aria-label', txt);
        el.addEventListener('keydown', ev => { if ((ev.key == 'Enter' || ev.key == ' ') && ev.target === el) { ev.preventDefault(); el.click() } });
      }
    }
  };

  // ============ título da página, item atual e foco ao trocar de tela ============
  let navClick = 0, lastMain = null, lastTitle = '';
  const navPass = () => {
    try { document.documentElement.classList.toggle('mesa-limpa', typeof D != 'undefined' && !!D && D.mod == 'mesa') } catch (e) {}
    const nb = document.querySelector('nav .nb.on'), main = document.querySelector('main');
    document.querySelectorAll('nav .nb').forEach(b => { if (b.classList.contains('on')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current') });
    const nv = document.querySelector('nav'); if (nv && !nv.getAttribute('aria-label')) nv.setAttribute('aria-label', 'Menu principal');
    document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', String(b.classList.contains('on'))));
    if (main) { main.id = 'conteudo'; if (main.tabIndex < 0) main.tabIndex = -1; main.setAttribute('role', 'main') }
    if (nb) { const sp = nb.querySelector('span'), name = ((sp && sp.firstChild && sp.firstChild.textContent) || nb.textContent || '').trim(); if (name && name != lastTitle) { lastTitle = name; document.title = name + ' · Ordem Paranormal RPG'; if (navClick) say('Tela ' + name) } if (main) main.setAttribute('aria-label', name) }
    if (navClick && main && main !== lastMain) { navClick = 0; try { main.focus({ preventScroll: true }) } catch (e) { main.focus() } }
    lastMain = main;
  };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('nav .nb')) navClick = 1; if (e.target.closest && e.target.closest('.seg')) setTimeout(navPass, 0) }, true);

  // ============ observador único (barato: só nós adicionados, uma vez por quadro) ============
  const q = new Set(); let raf = 0;
  const run = () => { raf = 0; const roots = [...q]; q.clear(); if (roots.length > 200) label(document.getElementById('app')); else roots.forEach(r => { if (r.isConnected) label(r) }); navPass() };
  const sched = n => { q.add(n); if (!raf) raf = requestAnimationFrame(run) };
  new MutationObserver(ms => {
    for (const m of ms) {
      m.addedNodes.forEach(n => {
        if (n.nodeType != 1) return;
        if (n.classList && n.classList.contains('toast')) { n.removeAttribute('role'); say(n.textContent) }
        if (n.id == 'gal') dlgOpen(n, 'Galeria de imagens'); sched(n);
      });
      m.removedNodes.forEach(n => { if (n.nodeType == 1 && n.id == 'gal') dlgClose(n) });
    }
  }).observe(document.body, { childList: true, subtree: true });
  const md = document.getElementById('md');
  if (md) new MutationObserver(() => { if (!md.hidden) dlgOpen(md); else dlgClose(md) }).observe(md, { attributes: true, attributeFilter: ['hidden'] });
  // Md() troca o conteúdo sem esconder a janela: leva o foco para dentro de novo
  if (md) new MutationObserver(() => { if (!md.hidden && !md.contains(document.activeElement)) { const f = focusables(md)[0]; if (f) f.focus() } }).observe(md, { childList: true });
  const gate = document.getElementById('gate');
  if (gate) new MutationObserver(() => { if (!gate.hidden) setTimeout(() => { const f = gate.querySelector('input'); if (f) f.focus() }, 50) }).observe(gate, { attributes: true, attributeFilter: ['hidden'] });

  // ============ chat lido em voz alta ============
  const wrapChat = () => { const c0 = window.chatNew; if (typeof c0 != 'function' || c0.__a) return; const f = function (c) { try { if (getP().chat !== 0) say((c.a ? c.a + ': ' : '') + (c.m || '')); if (c && c.d && LS('cls_fx') === '0' && typeof window.toast == 'function') window.toast((c.a ? c.a + ' · ' : '') + (c.m || '')) } catch (e) {} return c0.apply(this, arguments) }; f.__a = 1; window.chatNew = f };

  // ============ mapa sem mouse ============
  const BW = 900, BH = 560, DIRS = { up: [0, -1, 'norte'], down: [0, 1, 'sul'], left: [-1, 0, 'oeste'], right: [1, 0, 'leste'] };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const kbMove = (t, dir, step, gs) => { const g = gs || 40, d = DIRS[dir]; if (!d) return { x: t.x, y: t.y }; return { x: cl(t.x + d[0] * (step || 1) * g, g / 2, BW - g / 2), y: cl(t.y + d[1] * (step || 1) * g, g / 2, BH - g / 2) } };
  const cell = (m, t) => { const g = m.gs || 40; return { c: Math.floor(t.x / g) + 1, l: Math.floor(t.y / g) + 1 } };
  const rel = (m, a, b) => { const g = m.gs || 40, dx = Math.round((b.x - a.x) / g), dy = Math.round((b.y - a.y) / g); if (!dx && !dy) return 'na mesma casa'; const p = []; if (dy) p.push(Math.abs(dy) + (Math.abs(dy) == 1 ? ' casa ao ' : ' casas ao ') + (dy < 0 ? 'norte' : 'sul')); if (dx) p.push(Math.abs(dx) + (Math.abs(dx) == 1 ? ' casa a ' : ' casas a ') + (dx < 0 ? 'oeste' : 'leste')); return p.join(' e ') };
  const describe = (m, sel) => { const g = m.gs || 40, o = []; o.push(`${m.n || 'Mapa'}: ${Math.floor(BW / g)} colunas por ${Math.floor(BH / g)} linhas.`);
    (m.tk || []).forEach(t => { const c = cell(m, t); o.push(`Token ${t.n || 'sem nome'}: coluna ${c.c}, linha ${c.l}${sel && sel.id != t.id ? ', ' + rel(m, sel, t) + ' de ' + (sel.n || 'seu token') : ''}.`) });
    (m.ob || []).forEach(t => { const c = cell(m, t); o.push(`Objeto ${t.n || 'sem nome'} (${t.a ? 'aberto' : 'fechado'}): coluna ${c.c}, linha ${c.l}${sel ? ', ' + rel(m, sel, t) + ' de ' + (sel.n || 'seu token') : ''}.`) });
    (m.fg || []).length && o.push(`${m.fg.length} área(s) de névoa cobrem partes do mapa.`); return o };
  const KB = { open: 0, tok: null, step: 1, focus: null };
  const mine = m => (m.tk || []).filter(t => (window.GMR && GMR() && !(window.P && P())) || t.mv == 'Jogadores');
  function kbPanel(m) {
    const d = E('details', 'kb'), sm = E('summary', 0, '♿ Mover tokens pelo teclado e descrever o mapa'); d.open = !!KB.open; d.addEventListener('toggle', () => { KB.open = d.open ? 1 : 0 }); d.append(sm);
    const L = mine(m), body = E('div', 'kb-b'); d.append(body);
    if (!L.length) body.append(E('p', 'mu', 'Você não tem tokens para mover neste mapa.'));
    else {
      if (!L.some(t => t.id == KB.tok)) KB.tok = L[0].id;
      const sel = E('select', 'in', L.map(t => `<option value="${esc(t.id)}">${esc(t.n || 'Token')}</option>`).join('')); sel.value = KB.tok; sel.setAttribute('aria-label', 'Token a mover'); sel.onchange = () => { KB.tok = sel.value; R() };
      const st = E('select', 'in', [1, 2, 3, 5].map(n => `<option value="${n}">${n} ${n == 1 ? 'casa' : 'casas'} por vez</option>`).join('')); st.value = KB.step; st.setAttribute('aria-label', 'Distância por movimento'); st.onchange = () => { KB.step = +st.value };
      const pad = E('div', 'kb-pad', ''); pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', 'Direções');
      const go = dir => { const t = L.find(x => x.id == KB.tok); if (!t) return; const p = kbMove(t, dir, KB.step, m.gs); if (p.x == t.x && p.y == t.y) { say('Limite do mapa.'); return } t.x = p.x; t.y = p.y; const c = cell(m, t); say(`${t.n || 'Token'} movido para a coluna ${c.c}, linha ${c.l}.`); save(); KB.focus = dir; if (document.querySelector('.m3on')) { try { M3live() } catch (e) {} info.textContent = `${t.n || 'Token'}: coluna ${c.c}, linha ${c.l}`; const f = pad.querySelector(`[data-kb="${dir}"]`); if (f) f.focus() } else R() };
      [['up', '↑', 'Mover para o norte (cima)', 'kb-u'], ['left', '←', 'Mover para o oeste (esquerda)', 'kb-l'], ['down', '↓', 'Mover para o sul (baixo)', 'kb-d'], ['right', '→', 'Mover para o leste (direita)', 'kb-r']].forEach(([k, s, n, c]) => { const b = B(s, () => go(k), 'kb-btn ' + c); b.type = 'button'; b.setAttribute('aria-label', n); b.dataset.kb = k; pad.append(b) });
      const info = E('p', 'mu', ''), t0 = L.find(x => x.id == KB.tok); if (t0) { const c = cell(m, t0); info.textContent = `${t0.n || 'Token'}: coluna ${c.c}, linha ${c.l}` } info.setAttribute('aria-live', 'off');
      d.addEventListener('keydown', e => { const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (k && !/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); go(k) } });
      const r1 = E('div', 'row'); r1.append(sel, st); body.append(r1, pad, info, E('small', 'mu', 'Com o foco nos botões, as setas do teclado também movem o token. Cada movimento é anunciado.'));
      if (KB.focus) { const f = pad.querySelector(`[data-kb="${KB.focus}"]`); KB.focus = null; setTimeout(() => f && f.focus(), 0) }
    }
    const ds = E('button', 'b', 'Descrever o mapa'); ds.type = 'button'; const out = E('ul', 'kb-o'); out.setAttribute('aria-live', 'polite');
    ds.onclick = () => { out.innerHTML = ''; const t = L.find(x => x.id == KB.tok); describe(m, t).forEach(s => out.append(E('li', 0, esc(s)))); say('Descrição do mapa atualizada. ' + out.children.length + ' itens.') };
    body.append(ds, out); return d;
  }
  const wrapMesa = () => { if (typeof VIEW == 'undefined' || !VIEW) return; const p0 = VIEW.mesa; if (!p0 || p0.__a) return; const f = function () { const w = p0.apply(this, arguments); try { const m = D.maps[D.mi]; if (m) w.append(kbPanel(m)) } catch (e) { console.warn(e) } return w }; f.__a = 1; VIEW.mesa = f };

  // ============ cartão de preferências ============
  const wrapPref = () => { const p0 = window.prefCard; if (typeof p0 != 'function' || p0.__a) return; const f = function () {
    const c = p0.apply(this, arguments), w = E('div', 'v7pf'), p = getP();
    const row = (l, el) => { const r = E('label'); r.append(E('span', 0, l), el); w.append(r) };
    w.append(E('div', 'mu', 'Acessibilidade'));
    const sz = E('select', 'in', '<option value="0">Normal</option><option value="1">Grande (115%)</option><option value="2">Muito grande (130%)</option>'); sz.value = p.big || 0; sz.onchange = () => { const q = getP(); q.big = +sz.value; setP(q) }; row('Tamanho do texto e da interface', sz);
    const hc = E('input'); hc.type = 'checkbox'; hc.checked = H.classList.contains('a11y-hc'); hc.onchange = () => { const q = getP(); q.hc = hc.checked ? 1 : 0; setP(q) }; row('Alto contraste', hc);
    const cm = E('input'); cm.type = 'checkbox'; cm.checked = !!p.calm; cm.onchange = () => setCalm(cm.checked); row('Reduzir animações e efeitos (sustos, flashes, partículas)', cm);
    const ch = E('input'); ch.type = 'checkbox'; ch.checked = p.chat !== 0; ch.onchange = () => { const q = getP(); q.chat = ch.checked ? 1 : 0; setP(q) }; row('Ler mensagens do chat em voz alta (leitor de tela)', ch);
    w.append(E('small', 'mu', 'Dica: Tab/Shift+Tab navegam, Esc fecha janelas, M liga/silencia a trilha sonora. O botão "Pular para o conteúdo" aparece ao apertar Tab no início da página.')); c.append(w); return c }; f.__a = 1; window.prefCard = f };

  // ============ início ============
  document.body.prepend(skip); document.body.append(live); apply();
  addEventListener('load', () => { wrapChat(); wrapMesa(); wrapPref() }); wrapChat(); wrapMesa(); wrapPref();
  sched(document.body); setInterval(() => { wrapChat() }, 3000);
  // aviso de compatibilidade: navegador bloqueando o armazenamento (o app funciona, mas não lembra ajustes nem o login ao fechar)
  if (window.__memStorage) { let av = 0; const t = setInterval(() => { if (typeof ME != 'undefined' && ME && typeof window.toast == 'function') { clearInterval(t); if (!av++) window.toast('Seu navegador está bloqueando o armazenamento do site: o app funciona, mas não lembrará o login nem os ajustes depois de fechar. Libere os dados do site nas configurações do navegador.') } }, 1500) }
  window.A11Y = { say, getP, setP, setCalm, __t: { btnName, kbMove, describe, cell, rel, SYM, DIRS } };
})();
