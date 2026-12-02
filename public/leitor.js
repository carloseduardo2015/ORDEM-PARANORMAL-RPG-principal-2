/* v9.1 · Leitor de PDFs para ler no meio da partida.
   - Vários PDFs abertos em abas (até 8); cada aba lembra a página e o zoom, também depois de recarregar.
   - Painel lateral (computador) ou gaveta (celular) que NÃO cobre a mesa; minimiza sem perder nada.
   - pdf.js embutido em /vendor/pdfjs (funciona offline e em celular, que não mostra PDF embutido).
   - Só as páginas visíveis são desenhadas (as distantes são liberadas): leve mesmo com PDFs grandes.
   - Busca sem diferenciar acentos, texto selecionável/copiável, biblioteca de PDFs da campanha e envio de PDF.
   Carrega antes do acess.js (que é sempre o último). */
(() => {
  'use strict';
  const H = document.documentElement, PDFJS = '/vendor/pdfjs/', MAXT = 8;
  const LSg = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const LSs = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
  const btn = (txt, fn, label, cls) => { const b = el('button', 'lpb ' + (cls || ''), txt); b.type = 'button'; if (label) { b.setAttribute('aria-label', label); b.title = label } b.addEventListener('click', fn); return b };
  const say = m => { try { window.A11Y && A11Y.say(m) } catch (e) {} };
  const toastm = m => { try { window.toast ? toast(m) : say(m) } catch (e) {} };
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lite = () => H.classList.contains('v7-lite') || H.classList.contains('a11y-calm');
  const meName = () => { try { return ME ? ME.name : '' } catch (e) { return '' } };
  const skey = () => 'op_lp_' + meName();
  const fmtSize = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : n > 1e3 ? Math.round(n / 1e3) + ' KB' : n ? n + ' B' : '';

  // UM worker só para todas as abas: criar um por PDF custava ~2 s (baixar e interpretar 1,3 MB) a cada abertura
  let lib = null, W = null;
  const loadLib = () => lib || (lib = import(PDFJS + 'pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs'; try { W = new m.PDFWorker({ name: 'op-leitor' }) } catch (e) { W = null } return m }).catch(e => { lib = null; throw e }));

  // libera o PDF (memória e conexões): em pdf.js recente quem tem destroy() é a tarefa de carregamento, não o documento
  const killDoc = t => { try { const lt = (t.doc && t.doc.loadingTask) || t.task; lt && lt.destroy() } catch (e) {} t.doc = null };

  // ---------------- estado ----------------
  const S = { tabs: [], act: -1, open: false, w: 0, full: false, lib: false };
  let dock, tabsBar, tool, body, libView, fab, pgIn, pgOf, zLbl, qIn, qCnt, resize;
  const live = () => S.tabs[S.act];

  const save = (() => { let t = 0; return () => { clearTimeout(t); t = setTimeout(() => {
    if (!meName()) return;
    LSs(skey(), JSON.stringify({ o: S.open ? 1 : 0, a: S.act, w: S.w, f: S.full ? 1 : 0, t: S.tabs.map(x => ({ u: x.url, n: x.nm, p: x.page, f: +(x.frac || 0).toFixed(3), z: x.z })) }))
  }, 500) } })();

  // ---------------- layout do painel ----------------
  const wide = () => innerWidth >= 900;
  const width = () => clamp(S.w || Math.round(innerWidth * .42), 320, Math.round(innerWidth * .8));
  const applyLayout = () => {
    const vis = S.open;
    dock.hidden = !vis; fab.setAttribute('aria-expanded', String(vis));
    H.classList.toggle('lp-open', vis); H.classList.toggle('lp-side', vis && wide() && !S.full); H.classList.toggle('lp-full', vis && S.full);
    H.style.setProperty('--lpw', width() + 'px');
    const n = S.tabs.length; fab.dataset.n = n ? String(n) : ''; fab.title = 'Leitor de PDFs' + (n ? ' (' + n + ' aberto' + (n > 1 ? 's' : '') + ')' : '') + ' · Alt+P';
    fab.setAttribute('aria-label', fab.title);
    if (vis) setTimeout(() => { const t = live(); if (t && t.pane && !t.pane.hidden) { relayout(t, true) } }, 30);
  };
  const setOpen = (o, focus) => { S.open = o; applyLayout(); save(); if (o) { const t = live(); if (!t) showLib(true); else wake(t); if (focus) { const t2 = live(); setTimeout(() => (S.lib || !t2 ? qLib : t2.pane).focus(), 30) } } else { const t = live(); if (t) sleep(t); if (focus) fab.focus() } };

  // ---------------- abas ----------------
  const newTab = (url, nm, o = {}) => {
    const t = { id: 't' + Math.random().toString(36).slice(2, 8), url, nm: nm || 'PDF', doc: null, np: 0, page: o.p || 1, frac: o.f || 0, z: o.z || 'fit', pane: null, pages: [], sz: [], q: '', hits: [], hi: -1, text: null, gen: 0, busy: false, want: [0, 0], queue: new Set(), loaded: false, scale: 1, st: null };
    S.tabs.push(t); return t;
  };
  const drawTabs = () => {
    tabsBar.textContent = '';
    S.tabs.forEach((t, i) => {
      const w = el('div', 'lptw' + (i == S.act && !S.lib ? ' on' : '')), b = el('button', 'lptab'); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'lpt-' + t.id; b.setAttribute('aria-selected', String(i == S.act && !S.lib)); b.tabIndex = i == S.act && !S.lib ? 0 : -1;
      b.append(el('span', 'lpn', t.nm), el('small', 'lpp', t.np ? 'p. ' + t.page + '/' + t.np : '…')); b.title = t.nm;
      b.addEventListener('click', () => activate(i));
      b.addEventListener('keydown', e => { if (e.key == 'ArrowRight' || e.key == 'ArrowLeft') { e.preventDefault(); const n = (i + (e.key == 'ArrowRight' ? 1 : -1) + S.tabs.length) % S.tabs.length; activate(n); const nb = tabsBar.querySelectorAll('.lptab')[n]; nb && nb.focus() } });
      const x = btn('×', () => closeTab(i), 'Fechar ' + t.nm, 'lpx'); w.append(b, x); tabsBar.append(w);
    });
    const add = btn('+', () => showLib(true), 'Abrir outro PDF (biblioteca)', 'lpadd'); tabsBar.append(add);
    tabsBar.setAttribute('role', 'tablist'); tabsBar.setAttribute('aria-label', 'PDFs abertos');
  };
  const activate = i => {
    const old = live(); if (old && i != S.act) sleep(old);
    S.act = i; S.lib = false; libView.hidden = true; const t = live(); drawTabs(); syncTool();
    S.tabs.forEach(x => { if (x.pane) x.pane.hidden = x !== t });
    if (t) { if (!t.pane) buildPane(t); t.pane.hidden = false; wake(t) }
    save();
  };
  const closeTab = i => {
    const t = S.tabs[i]; if (!t) return; sleep(t); killDoc(t); t.pane && t.pane.remove();
    S.tabs.splice(i, 1); if (S.act >= S.tabs.length) S.act = S.tabs.length - 1; else if (S.act > i) S.act--;
    if (!S.tabs.length) { S.act = -1; showLib(true) } else activate(clamp(S.act, 0, S.tabs.length - 1)); drawTabs(); applyLayout(); save();
  };

  const open = (url, nm, page) => {
    if (!/^\/uploads\/[\w.-]+\.pdf$/i.test(url || '') && !/^\/[\w\/.-]+\.pdf$/i.test(url || '')) { window.open(url, '_blank', 'noopener'); return }
    let i = S.tabs.findIndex(t => t.url == url);
    if (i < 0) {
      if (S.tabs.length >= MAXT) { const k = S.tabs.findIndex((t, j) => j != S.act); closeTab(k < 0 ? 0 : k); i = S.tabs.findIndex(t => t.url == url) }
      const t = newTab(url, nm, { p: page || 1 }); i = S.tabs.indexOf(t);
    } else if (page) { S.tabs[i].page = page; S.tabs[i].frac = 0 }
    S.open = true; applyLayout(); activate(i); drawTabs(); say('PDF aberto: ' + (nm || S.tabs[i].nm)); save();
    return S.tabs[i];
  };

  // ---------------- painel de leitura ----------------
  const buildPane = t => {
    const p = el('div', 'lps'); p.id = 'lps-' + t.id; p.tabIndex = 0; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'lpt-' + t.id); p.setAttribute('aria-label', 'PDF ' + t.nm);
    p.addEventListener('scroll', () => { if (t.raf) return; t.raf = requestAnimationFrame(() => { t.raf = 0; update(t) }) }, { passive: true });
    p.addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key == '+' || e.key == '=') { e.preventDefault(); zoomBy(1.2) } else if (e.key == '-') { e.preventDefault(); zoomBy(1 / 1.2) } else if (e.key == '0') { e.preventDefault(); setZoom('fit') }
      else if (e.key == 'ArrowRight' && t.z == 'fit') { e.preventDefault(); goTo(t, t.page + 1, 0) } else if (e.key == 'ArrowLeft' && t.z == 'fit') { e.preventDefault(); goTo(t, t.page - 1, 0) }
    });
    t.pane = p; body.append(p); status(t, 'Carregando…');
    loadDoc(t);
  };
  const status = (t, msg, extra) => {
    if (!t.pane) return; let s = t.pane.querySelector('.lpst'); if (!msg) { s && s.remove(); return }
    if (!s) { s = el('div', 'lpst'); s.setAttribute('role', 'status'); t.pane.prepend(s) } s.textContent = msg; if (extra) s.append(extra);
  };
  const fallback = (t, err) => {
    if (!t.pane) return; t.pane.textContent = ''; const box = el('div', 'lpst lper');
    box.append(el('p', 0, 'Não foi possível abrir este PDF dentro do leitor' + (err && err.message ? ' (' + err.message + ')' : '') + '.'));
    const row = el('div', 'lprow'), a = el('a', 'lpb', 'Abrir em outra aba'), d = el('a', 'lpb', 'Baixar'); a.href = d.href = t.url; a.target = '_blank'; a.rel = 'noopener'; d.setAttribute('download', t.nm.replace(/[^\w.-]+/g, '_') + (/\.pdf$/i.test(t.nm) ? '' : '.pdf')); row.append(a, d, btn('Tentar de novo', () => { t.pane.textContent = ''; t.loaded = false; loadDoc(t) }, null, ''));
    box.append(row); t.pane.append(box);
    if (navigator.pdfViewerEnabled !== false) { const f = el('iframe', 'lpif'); f.title = t.nm; f.src = t.url; t.pane.append(f) }
  };
  const loadDoc = async t => {
    if (t.loaded) return; t.loaded = true;
    try {
      const L = await loadLib();
      const task = L.getDocument({ url: t.url, ...(W ? { worker: W } : {}), rangeChunkSize: 262144, standardFontDataUrl: PDFJS + 'standard_fonts/', wasmUrl: PDFJS + 'wasm/', isEvalSupported: false, enableXfa: false });
      t.task = task; task.onProgress = p => { if (p.total && !t.np) status(t, 'Carregando… ' + Math.round(p.loaded / p.total * 100) + '%') };
      task.onPassword = (cb, reason) => { const pw = window.prompt(reason == 2 ? 'Senha incorreta. Senha do PDF:' : 'Este PDF tem senha. Digite:'); if (pw == null) { fallback(t, new Error('PDF protegido por senha')); return } cb(pw) };
      t.doc = await task.promise; t.np = t.doc.numPages;
      if (!S.tabs.includes(t)) { killDoc(t); return }
      const p1 = await t.doc.getPage(1), v = p1.getViewport({ scale: 1 }); t.sz = Array.from({ length: t.np }, () => [v.width, v.height]);
      t.pane.textContent = ''; t.pages = [];
      for (let i = 0; i < t.np; i++) { const d = el('div', 'lppg'); d.dataset.i = i; d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'Página ' + (i + 1) + ' de ' + t.np); t.pane.append(d); t.pages.push(d) }
      t.page = clamp(t.page || 1, 1, t.np); relayout(t, true); drawTabs(); syncTool(); setTimeout(() => scanSizes(t), 2500);
    } catch (e) { console.warn('Leitor de PDF:', e); t.loaded = false; fallback(t, e) }
  };
  // tamanhos reais de cada página (PDFs com páginas de tamanhos diferentes), em segundo plano
  const scanSizes = async t => {
    if (t.np > 250) return;
    for (let i = 1; i < t.np && S.tabs.includes(t); i++) {
      // trabalho de fundo: só roda com a aba ativa, o painel aberto e nada para desenhar (o worker é compartilhado)
      if (t !== live() || S.lib || !S.open || t.busy || t.queue.size) { await new Promise(r => setTimeout(r, 500)); i--; continue }
      try { const p = await t.doc.getPage(i + 1), v = p.getViewport({ scale: 1 }); const o = t.sz[i]; if (Math.abs(o[0] - v.width) > .5 || Math.abs(o[1] - v.height) > .5) { t.sz[i] = [v.width, v.height]; sizePage(t, i) } } catch (e) { return }
      if (i % 12 == 0) await new Promise(r => setTimeout(r, 0));
    }
  };
  const scaleOf = t => t.z == 'fit' ? clamp((t.pane.clientWidth - 24) / (t.sz[0] ? t.sz[0][0] : 600), .3, 4) : t.z;
  const sizePage = (t, i) => { const d = t.pages[i], s = t.scale; d.style.width = Math.floor(t.sz[i][0] * s) + 'px'; d.style.height = Math.floor(t.sz[i][1] * s) + 'px'; d.style.setProperty('--total-scale-factor', s); d.style.setProperty('--scale-round-x', '1px'); d.style.setProperty('--scale-round-y', '1px') };
  // recalcula escala e tamanhos; mantém a página/posição de leitura
  const relayout = (t, restore) => {
    if (!t.doc || !t.pane || t.pane.hidden || !t.pane.clientWidth) return;
    const keepP = t.page, keepF = t.frac || 0, ns = scaleOf(t);
    if (!restore && Math.abs(ns - t.scale) < .001 && t.rendered) { update(t); return }
    t.gen++; t.scale = ns; t.rendered = true; t.queue.clear();
    t.pages.forEach((d, i) => { release(t, i); sizePage(t, i) });
    goTo(t, keepP, keepF, true); update(t);
  };
  const release = (t, i) => { const d = t.pages[i]; if (!d || !d.firstChild) return; if (d.__task) { try { d.__task.cancel() } catch (e) {} d.__task = null } const c = d.querySelector('canvas'); if (c) { c.width = c.height = 0 } d.textContent = ''; d.__done = 0 };
  const sleep = t => { if (!t || !t.pages) return; t.gen++; t.queue.clear(); t.pages.forEach((d, i) => release(t, i)); t.rendered = false };
  const wake = t => { if (!t.pane) { buildPane(t); return } t.pane.hidden = false; t.loaded && t.doc && requestAnimationFrame(() => relayout(t, true)) };

  const findPage = (t, y) => { let lo = 0, hi = t.pages.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (t.pages[m].offsetTop <= y) lo = m; else hi = m - 1 } return lo };
  const goTo = (t, n, frac, instant) => { if (!t || !t.pages.length) return; n = clamp(Math.round(n) || 1, 1, t.np); const d = t.pages[n - 1]; t.pane.scrollTop = d.offsetTop - 8 + Math.round((frac || 0) * d.offsetHeight); t.page = n; t.frac = frac || 0; if (!instant) update(t) };

  const update = t => {
    if (!t.doc || !t.pages.length || t.pane.hidden) return;
    const p = t.pane, y = p.scrollTop, h = p.clientHeight, cur = findPage(t, y + h * .3), d = t.pages[cur];
    t.page = cur + 1; t.frac = clamp((y - d.offsetTop) / Math.max(1, d.offsetHeight), 0, 1);
    const a = findPage(t, Math.max(0, y - h * .6)), b = findPage(t, y + h * 1.6); t.want = [a, b];
    for (let i = a; i <= b; i++) if (!t.pages[i].__done && !t.pages[i].__busy) t.queue.add(i);
    // libera as páginas distantes: a cada 300 ms durante a rolagem (limita a memória) e uma vez ao parar
    const trim = () => { for (let i = 0; i < t.pages.length; i++) if ((i < t.want[0] - 3 || i > t.want[1] + 3) && t.pages[i].firstChild) release(t, i) };
    const now = performance.now(); if (!t.trimAt || now - t.trimAt > 300) { t.trimAt = now; trim() } clearTimeout(t.trim); t.trim = setTimeout(trim, 400);
    pump(t); if (t === live()) { syncTool(); drawTabsPage(t) } save();
  };
  const drawTabsPage = t => { const i = S.tabs.indexOf(t), b = tabsBar.querySelectorAll('.lptab .lpp')[i]; if (b) b.textContent = 'p. ' + t.page + '/' + t.np };

  const pump = async t => {
    if (t.busy) return; t.busy = true;
    try {
      while (t.queue.size) {
        const mid = t.page - 1; let best = -1, bd = 1e9; t.queue.forEach(i => { const dd = Math.abs(i - mid); if (dd < bd) { bd = dd; best = i } }); t.queue.delete(best);
        if (best < t.want[0] || best > t.want[1] || t.pages[best].__done) continue;
        await renderPage(t, best);
      }
    } finally { t.busy = false }
  };
  const renderPage = async (t, i) => {
    const d = t.pages[i], g = t.gen; d.__busy = 1;
    try {
      const pg = await t.doc.getPage(i + 1), sc = t.scale, vp = pg.getViewport({ scale: sc });
      if (g !== t.gen) return;
      if (Math.abs(t.sz[i][0] - vp.width / sc) > .5 || Math.abs(t.sz[i][1] - vp.height / sc) > .5) { t.sz[i] = [vp.width / sc, vp.height / sc]; sizePage(t, i) }
      let r = Math.min(devicePixelRatio || 1, lite() ? 1 : 2); while (vp.width * vp.height * r * r > 16e6 && r > .5) r -= .25;
      const c = el('canvas', 'lpcv'); c.width = Math.max(1, Math.floor(vp.width * r)); c.height = Math.max(1, Math.floor(vp.height * r)); c.style.width = '100%'; c.style.height = '100%';
      const task = pg.render({ canvas: c, canvasContext: c.getContext('2d', { alpha: false }), viewport: pg.getViewport({ scale: sc * r }) }); d.__task = task;
      await task.promise; d.__task = null;
      if (g !== t.gen) { c.width = c.height = 0; return }
      const tl = el('div', 'textLayer'); d.textContent = ''; d.append(c, tl); d.__done = 1;
      try { const L = await loadLib(); if (g !== t.gen) return; const layer = new L.TextLayer({ textContentSource: pg.streamTextContent(), container: tl, viewport: vp }); await layer.render(); hilite(t, d) } catch (e) {}
    } catch (e) { if (!(e && e.name == 'RenderingCancelledException')) console.warn('página', i + 1, e) }
    finally { d.__busy = 0 }
  };

  // ---------------- busca ----------------
  const indexText = async t => {
    if (t.text) return; t.text = new Array(t.np).fill(null);
    for (let i = 0; i < t.np && S.tabs.includes(t); i++) {
      try { const p = await t.doc.getPage(i + 1), c = await p.getTextContent(); t.text[i] = norm(c.items.map(x => x.str).join(' ')); const q = norm(t.q).trim(); if (q.length > 1 && (i % 25 == 0 || t.text[i].includes(q))) runSearch(t, true) } catch (e) { t.text[i] = '' }
      if (i % 6 == 5) await new Promise(r => setTimeout(r, 0));
    }
    t.indexed = true; if (t.q) runSearch(t, true);
  };
  const hilite = (t, d) => {
    const tl = d.querySelector('.textLayer'); if (!tl) return; const q = norm(t.q);
    tl.querySelectorAll('span').forEach(s => { s.classList.toggle('lp-hit', !!q && q.length > 1 && norm(s.textContent).includes(q)) });
  };
  const runSearch = (t, keep) => {
    const q = norm(t.q).trim(); t.hits = [];
    if (q.length > 1 && t.text) t.text.forEach((s, i) => { if (s && s.includes(q)) t.hits.push(i) });
    if (!keep || t.hi >= t.hits.length || t.hi < 0) t.hi = t.hits.length ? 0 : -1;
    if (t.hits.length && !t.jumped) { t.jumped = true; goTo(t, t.hits[t.hi] + 1, 0) }   // pula para o 1º resultado assim que aparecer
    t.pages.forEach(d => d.firstChild && hilite(t, d)); syncTool();
  };
  const nextHit = dir => {
    const t = live(); if (!t || !t.hits.length) return;
    t.hi = (t.hi + dir + t.hits.length) % t.hits.length; goTo(t, t.hits[t.hi] + 1, 0); syncTool(); say('Resultado ' + (t.hi + 1) + ' de ' + t.hits.length + ', página ' + (t.hits[t.hi] + 1));
  };

  // ---------------- zoom ----------------
  const setZoom = z => { const t = live(); if (!t) return; t.z = z; relayout(t); syncTool(); save() };
  const zoomBy = f => { const t = live(); if (!t) return; setZoom(clamp(+(t.scale * f).toFixed(2), .4, 4)) };

  // ---------------- barra de ferramentas ----------------
  const syncTool = () => {
    const t = live(), on = !!t && !S.lib; tool.hidden = !on; if (!on) return;
    if (document.activeElement !== pgIn) pgIn.value = t.page; pgOf.textContent = '/ ' + (t.np || '…'); zLbl.textContent = t.z == 'fit' ? 'Largura' : Math.round(t.scale * 100) + '%';
    if (document.activeElement !== qIn) qIn.value = t.q || '';
    qCnt.textContent = !t.q || norm(t.q).trim().length < 2 ? '' : t.hits.length ? (t.hi + 1) + '/' + t.hits.length + ' págs.' + (t.indexed ? '' : '…') : (t.indexed ? 'Nada encontrado' : 'Buscando…');
  };

  // ---------------- biblioteca ----------------
  let qLib, listBox;
  const showLib = focus => {
    S.lib = true; libView.hidden = false; S.tabs.forEach(x => { if (x.pane) x.pane.hidden = true }); const t = live(); if (t) sleep(t); drawTabs(); syncTool(); loadLibList(); if (focus) setTimeout(() => qLib && qLib.focus(), 30);
  };
  const loadLibList = async () => {
    listBox.textContent = ''; listBox.append(el('p', 'mu', 'Carregando…'));
    let L = []; try { L = await api('/api/pdfs') } catch (e) { listBox.textContent = ''; listBox.append(el('p', 'er', 'Não foi possível carregar a lista: ' + (e.message || e))); return }
    libView.__L = L; drawLib();
  };
  const drawLib = () => {
    const L = libView.__L || [], f = norm(qLib.value).trim(); listBox.textContent = '';
    const R = L.filter(x => !f || norm(x.nm).includes(f) || norm(x.by).includes(f));
    if (!R.length) { listBox.append(el('p', 'mu', L.length ? 'Nenhum PDF com esse nome.' : 'Nenhum PDF enviado ainda. Use “Enviar PDF” abaixo ou anexe um PDF a uma ficha/arquivo.')); return }
    R.forEach(x => {
      const r = el('div', 'lplr'), info = el('div', 'lpli'), op = S.tabs.some(t => t.url == x.url);
      info.append(el('b', 0, x.nm), el('small', 'mu', [x.by, fmtSize(x.n), x.t ? new Date(x.t).toLocaleDateString('pt-BR') : ''].filter(Boolean).join(' · ')));
      const b = btn(op ? 'Ir para a aba' : 'Abrir', () => open(x.url, x.nm), (op ? 'Ir para a aba de ' : 'Abrir ') + x.nm, 'on'); r.append(info, b); listBox.append(r);
    });
  };
  const upload = async f => {
    if (!f) return; if (!/\.pdf$/i.test(f.name) && f.type != 'application/pdf') { toastm('Escolha um arquivo PDF.'); return }
    upBtn.disabled = true; upBtn.textContent = 'Enviando…';
    try { const u = typeof up == 'function' ? await up(f, f.name) : (await (await fetch('/api/upload?nm=' + encodeURIComponent(f.name), { method: 'POST', body: f, headers: { Authorization: 'Bearer ' + TK } })).json()).url; open(u, f.name) } catch (e) { toastm(e.message || 'Falha ao enviar o PDF.') }
    upBtn.disabled = false; upBtn.textContent = '＋ Enviar PDF'; fileIn.value = '';
  };
  let upBtn, fileIn;

  // ---------------- montagem ----------------
  const build = () => {
    fab = el('button', 'lpfab'); fab.id = 'lpf'; fab.type = 'button'; fab.hidden = true; fab.textContent = '📄'; fab.setAttribute('aria-controls', 'lpd'); fab.setAttribute('aria-expanded', 'false');
    fab.addEventListener('click', () => setOpen(!S.open, true));
    dock = el('section', 'lpdock'); dock.id = 'lpd'; dock.hidden = true; dock.setAttribute('role', 'region'); dock.setAttribute('aria-label', 'Leitor de PDFs');
    const head = el('div', 'lphead'); head.append(el('b', 'lptitle', '📄 Leitor de PDFs'));
    const hb = el('div', 'lphb');
    hb.append(btn('☰', () => { S.lib ? (live() && activate(S.act)) : showLib(true) }, 'Biblioteca de PDFs', ''),
      btn('⇔', () => { const ws = [.32, .42, .55, .7].map(r => Math.round(innerWidth * r)), cur = width(), n = ws.find(w => w > cur + 8) || ws[0]; S.w = n; S.full = false; applyLayout(); save(); const t = live(); t && relayout(t) }, 'Alterar largura do painel', 'lpw'),
      btn('⛶', () => { S.full = !S.full; applyLayout(); save(); const t = live(); t && setTimeout(() => relayout(t), 50) }, 'Tela cheia / painel', 'lpfs'),
      btn('–', () => setOpen(false, true), 'Minimizar o leitor (Esc)', 'lpmin'));
    head.append(hb);
    tabsBar = el('div', 'lptabs');
    tool = el('div', 'lptool'); tool.hidden = true;
    pgIn = el('input', 'lpin'); pgIn.type = 'number'; pgIn.min = 1; pgIn.setAttribute('aria-label', 'Ir para a página'); pgIn.addEventListener('change', () => { const t = live(); t && goTo(t, +pgIn.value || 1, 0) }); pgIn.addEventListener('keydown', e => { if (e.key == 'Enter') { pgIn.blur(); const t = live(); t && t.pane.focus() } });
    pgOf = el('span', 'lpof', '/ …'); zLbl = el('span', 'lpz', 'Largura'); qIn = el('input', 'lpq'); qIn.type = 'search'; qIn.placeholder = 'Buscar no PDF…'; qIn.setAttribute('aria-label', 'Buscar no PDF'); qCnt = el('span', 'lpcnt'); qCnt.setAttribute('aria-live', 'polite');
    qIn.addEventListener('focus', () => { const t = live(); t && t.doc && indexText(t) });
    qIn.addEventListener('input', () => { const t = live(); if (!t) return; t.q = qIn.value; t.jumped = false; if (t.doc) indexText(t); runSearch(t) });
    qIn.addEventListener('keydown', e => { if (e.key == 'Enter') { e.preventDefault(); nextHit(e.shiftKey ? -1 : 1) } });
    const gN = el('div', 'lpg'), gS = el('div', 'lpg lpgs'); gN.setAttribute('role', 'group'); gN.setAttribute('aria-label', 'Navegação e zoom'); gS.setAttribute('role', 'group'); gS.setAttribute('aria-label', 'Busca');
    gN.append(btn('‹', () => { const t = live(); t && goTo(t, t.page - 1, 0) }, 'Página anterior', ''), pgIn, pgOf, btn('›', () => { const t = live(); t && goTo(t, t.page + 1, 0) }, 'Próxima página', ''),
      btn('−', () => zoomBy(1 / 1.2), 'Diminuir zoom', ''), zLbl, btn('+', () => zoomBy(1.2), 'Aumentar zoom', ''), btn('↔', () => setZoom('fit'), 'Ajustar à largura', ''));
    gS.append(qIn, btn('▲', () => nextHit(-1), 'Resultado anterior', ''), btn('▼', () => nextHit(1), 'Próximo resultado', ''), qCnt);
    tool.append(gN, gS);
    body = el('div', 'lpbody');
    libView = el('div', 'lplib'); libView.hidden = true; libView.tabIndex = -1;
    qLib = el('input', 'lpq lpqlib'); qLib.type = 'search'; qLib.placeholder = 'Filtrar PDFs pelo nome…'; qLib.setAttribute('aria-label', 'Filtrar PDFs'); qLib.addEventListener('input', drawLib);
    listBox = el('div', 'lplist'); upBtn = btn('＋ Enviar PDF', () => fileIn.click(), null, 'on'); fileIn = el('input'); fileIn.type = 'file'; fileIn.accept = 'application/pdf,.pdf'; fileIn.hidden = true; fileIn.addEventListener('change', () => upload(fileIn.files[0]));
    const lh = el('div', 'lplh'); lh.append(el('h3', 0, 'Biblioteca de PDFs'), el('p', 'mu', 'Abra até ' + MAXT + ' PDFs ao mesmo tempo e troque entre eles nas abas. O leitor lembra a página de cada um.'));
    libView.append(lh, qLib, listBox, upBtn, fileIn); body.append(libView);
    resize = el('div', 'lprs'); resize.setAttribute('role', 'separator'); resize.setAttribute('aria-orientation', 'vertical'); resize.setAttribute('aria-label', 'Arraste para mudar a largura do painel'); resize.tabIndex = 0;
    const rs = x => { S.w = clamp(innerWidth - x, 320, Math.round(innerWidth * .8)); S.full = false; H.style.setProperty('--lpw', S.w + 'px') };
    resize.addEventListener('pointerdown', e => { e.preventDefault(); resize.setPointerCapture(e.pointerId); const mv = ev => rs(ev.clientX), up2 = () => { resize.removeEventListener('pointermove', mv); resize.removeEventListener('pointerup', up2); applyLayout(); save(); const t = live(); t && relayout(t) }; resize.addEventListener('pointermove', mv); resize.addEventListener('pointerup', up2) });
    resize.addEventListener('keydown', e => { if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') { e.preventDefault(); S.w = clamp(width() + (e.key == 'ArrowLeft' ? 40 : -40), 320, Math.round(innerWidth * .8)); applyLayout(); save() } });
    dock.append(resize, head, tabsBar, tool, body);
    dock.addEventListener('keydown', e => { if (e.key == 'Escape' && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); setOpen(false, true) } else if ((e.ctrlKey || e.metaKey) && (e.key == 'f' || e.key == 'F') && live() && !S.lib) { e.preventDefault(); qIn.focus(); qIn.select() } });
    document.body.append(dock, fab);
    addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && (e.key == 'p' || e.key == 'P' || e.code == 'KeyP')) { if (fab.hidden) return; e.preventDefault(); setOpen(!S.open, true) } });
    let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { applyLayout(); const t = live(); t && t.pane && !t.pane.hidden && relayout(t) }, 200) });
    drawTabs();
  };

  // restaura abas da sessão anterior (só carrega o PDF da aba ativa)
  let restored = false;
  const restore = () => {
    if (restored || !meName()) return; restored = true;
    let o = null; try { o = JSON.parse(LSg(skey()) || 'null') } catch (e) {} if (!o) return;
    S.w = o.w || 0; S.full = !!o.f;
    (o.t || []).slice(0, MAXT).forEach(x => { if (x && /\.pdf$/i.test(x.u || '')) newTab(x.u, x.n, { p: x.p, f: x.f, z: x.z }) });
    S.act = S.tabs.length ? clamp(o.a, 0, S.tabs.length - 1) : -1; drawTabs();
    if (o.o && S.tabs.length) { S.open = true; applyLayout(); activate(S.act) } else applyLayout();
  };

  build();
  setInterval(() => { const ok = typeof ME != 'undefined' && !!ME; fab.hidden = !ok; if (ok) restore(); else if (restored) { restored = false; S.tabs.slice().forEach(t => { sleep(t); killDoc(t); t.pane && t.pane.remove() }); S.tabs = []; S.act = -1; S.open = false; applyLayout(); drawTabs() } }, 1200);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save() });
  addEventListener('pagehide', () => { clearTimeout(0); if (meName()) LSs(skey(), JSON.stringify({ o: S.open ? 1 : 0, a: S.act, w: S.w, f: S.full ? 1 : 0, t: S.tabs.map(x => ({ u: x.url, n: x.nm, p: x.page, f: +(x.frac || 0).toFixed(3), z: x.z })) })) });

  window.Leitor = { open, toggle: () => setOpen(!S.open, true), isOpen: () => S.open, _S: S, _t: { norm, fmtSize, clamp } };
})();
