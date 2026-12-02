/* v8.5 · Bloco 4A · Assistente em abas (wizard), galeria múltipla e elementos personalizados.
   Carrega depois do app e de perfil.js. Substitui Form() (criar/editar qualquer registro) por um dossiê em etapas com pré-visualização,
   acrescenta o campo "gal" (várias imagens; a primeira é a capa e continua gravada em "img", então o resto do app segue funcionando)
   e troca o cartão "Elementos personalizados" por um editor com cor, renomear e remover (só mestre/admin; jogadores só leem). */
(() => {
  'use strict';
  const AXN = 'Anexos (fotos, PDFs, áudio)', MAXG = 12;
  const okUrl = u => /^(https?:\/\/|\/)[^\s"'<>]+$/.test(String(u || ''));
  const nz = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  // ---------- campos novos ----------
  Object.keys(K).forEach(k => { const F = K[k][1], ix = F.findIndex(f => f[0] == 'img'); if (ix >= 0 && !F.some(f => f[0] == 'gal')) F.splice(ix + 1, 0, ['gal', 'Galeria de imagens (a primeira é a capa)', 'g']) });
  if (K.ingr && !K.ingr[1].some(f => f[0] == 'anx')) K.ingr[1].push(['anx', AXN, 'x']);
  const per = K.chars && K.chars[1].find(f => f[0] == 'per'); if (per) per[2] = 'a';

  // ---------- carrossel de imagens ----------
  const Carousel = (urls, cls) => {
    const L = (urls || []).filter(okUrl), w = E('div', 'car' + (cls ? ' ' + cls : '')), im = E('img', 'im'), n = E('span', 'car-n'); let i = 0, x0 = null;
    im.alt = ''; im.loading = 'lazy'; w.append(im);
    const show = j => { i = (j + L.length) % L.length; im.src = L[i]; n.textContent = (i + 1) + '/' + L.length };
    if (L.length > 1) {
      const go = d => e => { e.stopPropagation(); show(i + d) };
      w.append(B('‹', go(-1), 'car-b car-p'), B('›', go(1), 'car-b car-x'), n);
      w.onpointerdown = e => { x0 = e.clientX }; w.onpointerup = e => { if (x0 != null && Math.abs(e.clientX - x0) > 35) show(i + (e.clientX < x0 ? 1 : -1)); x0 = null };
    }
    if (L.length) show(0); return w;
  };
  window.Carousel = Carousel;
  const gal = o => Array.isArray(o.gal) && o.gal.length && o.gal[0] === o.img ? o.gal : (o.img ? [o.img] : []);

  // ---------- cores dos elementos ----------
  const DEF = { sangue: '#c1121f', morte: '#9aa0a6', conhecimento: '#e0b341', energia: '#8a4fff', medo: '#e8e5df' };
  const hexOf = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; const a = .6 * .45, f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (.55 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))) }; return '#' + [f(0), f(8), f(4)].map(x => x.toString(16).padStart(2, '0')).join('') };
  const colorOf = n => (D.elc && D.elc[n]) || DEF[nz(n)] || hexOf(n);
  const elemColor = txt => { for (const t of String(txt || '').split('+')) { const e = (D.elems || []).find(x => nz(x) == nz(t)); if (e) return colorOf(e) } return '' };
  // chamado pela lista de cada módulo: troca a imagem única por carrossel e aplica a cor do elemento
  window.galCard = (c, i) => {
    const g = gal(i), old = c.querySelector('img.im'); if (g.length > 1 && old) old.replaceWith(Carousel(g, 'car-card'));
    const col = elemColor(i.elem); if (col) { c.style.setProperty('--elc', col); c.classList.add('elc') }
  };


  // ---------- anexos: botões separados (Foto, PDF, Áudio), vários arquivos de uma vez ----------
  const MAXA = 20;
  const lstA = v => { try { const a = Array.isArray(v) ? v : JSON.parse(v || '[]'); return Array.isArray(a) ? a.filter(x => x && okUrl(x.u)) : [] } catch (e) { return [] } };
  window.ANX = v => {
    const L = lstA(v), d = E('div', 'anx'), ls = E('div', 'anx-l'), bar = E('div', 'anx-b'), st = E('small', 'mu anx-s');
    const ch = () => d.dispatchEvent(new Event('wzchange', { bubbles: true }));
    const dr = () => { ls.innerHTML = ''; if (!L.length) ls.append(E('p', 'mu', 'Nenhum anexo. Use os botões abaixo.')); L.forEach((a, i) => { const r = E('div', 'row'); r.innerHTML = ANXV([a]); const x = B('✕', () => { L.splice(i, 1); dr(); ch() }, 'd'); x.type = 'button'; x.title = 'Remover anexo'; r.append(x); ls.append(r) }) };
    const btns = [];
    const kind = (ico, nome, accept) => {
      const f = E('input'); f.type = 'file'; f.accept = accept; f.multiple = true; f.hidden = true;
      const b = B(ico + ' ' + nome, () => f.click()); b.type = 'button'; btns.push(b);
      f.onchange = async () => {
        const fs = [...f.files]; f.value = ''; if (!fs.length) return; btns.forEach(x => x.disabled = true); let ok = 0;
        for (let i = 0; i < fs.length; i++) {
          if (L.length >= MAXA) { toast('Máximo de ' + MAXA + ' anexos.'); break }
          st.textContent = `Enviando ${i + 1}/${fs.length}: ${fs[i].name}…`;
          try { L.push({ u: await up(fs[i], fs[i].name), n: fs[i].name }); ok++; dr() } catch (e) { toast(fs[i].name + ': ' + e.message) }
        }
        st.textContent = ok ? `✓ ${ok} arquivo(s) anexado(s). Salve para confirmar.` : ''; btns.forEach(x => x.disabled = false); if (ok) ch();
      };
      bar.append(b, f);
    };
    kind('📷', 'Foto', 'image/*'); kind('📄', 'PDF', 'application/pdf,.pdf'); kind('🔊', 'Áudio', 'audio/*,.mp3,.m4a,.aac,.ogg,.wav,.webm');
    Object.defineProperty(d, 'value', { get: () => JSON.stringify(L) });
    d.append(ls, bar, st, E('small', 'mu', 'PDF e áudio até 30 MB cada. Dá para escolher vários arquivos de uma vez.')); dr(); return d;
  };

  // ---------- galeria múltipla (campo do formulário) ----------
  function GalleryField(init) {
    let L = (Array.isArray(init) ? init : []).filter(okUrl).slice(0, MAXG);
    const d = E('div', 'gal'), grid = E('div', 'gal-g'), bar = E('div', 'row'), f = E('input'), u = E('input', 'in'), msg = E('small', 'mu');
    f.type = 'file'; f.accept = 'image/*'; f.multiple = true; f.hidden = true; u.placeholder = 'ou cole o endereço (URL) de uma imagem';
    const ch = () => d.dispatchEvent(new Event('wzchange', { bubbles: true }));
    const add = x => { if (!okUrl(x)) return toast('Endereço de imagem inválido.'); if (L.includes(x)) return; if (L.length >= MAXG) return toast('Máximo de ' + MAXG + ' imagens.'); L.push(x); dr(); ch() };
    const dr = () => {
      grid.innerHTML = ''; if (!L.length) grid.append(E('p', 'mu', 'Nenhuma imagem ainda. A primeira que você adicionar será a capa.'));
      L.forEach((x, i) => {
        const t = E('div', 'gal-t' + (i ? '' : ' cap'), `<img src="${esc(x)}" alt="">` + (i ? '' : '<span class=gal-c>CAPA</span>')), a = E('div', 'gal-a');
        const bt = (l, tt, fn, c) => { const b = B(l, fn, 'gal-x ' + (c || '')); b.title = tt; b.type = 'button'; a.append(b) };
        if (i) bt('★', 'Tornar capa', () => { L.unshift(L.splice(i, 1)[0]); dr(); ch() });
        if (i > 0) bt('◀', 'Mover para trás', () => { L.splice(i - 1, 0, L.splice(i, 1)[0]); dr(); ch() });
        if (i < L.length - 1) bt('▶', 'Mover para frente', () => { L.splice(i + 1, 0, L.splice(i, 1)[0]); dr(); ch() });
        bt('✕', 'Remover', () => { L.splice(i, 1); dr(); ch() }, 'd'); t.append(a); grid.append(t);
      });
      msg.textContent = L.length + '/' + MAXG + ' imagens';
    };
    const envia = B('📷 Enviar imagens', () => f.click()); envia.type = 'button';
    f.onchange = async () => {
      const fs = [...f.files].slice(0, MAXG - L.length); f.value = '';
      for (let i = 0; i < fs.length; i++) { envia.textContent = `Enviando ${i + 1}/${fs.length}…`; try { add(await up(fs[i], fs[i].name)) } catch (e) { toast(e.message) } }
      envia.textContent = '📷 Enviar imagens';
    };
    const gl = B('Galeria', () => gallery(add)), ua = B('Adicionar URL', () => { if (u.value.trim()) { add(u.value.trim()); u.value = '' } }); gl.type = ua.type = 'button';
    u.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); ua.click() } };
    bar.append(envia, gl, f); d.append(grid, bar, u, ua, msg); dr(); d.get = () => L.slice(); return d;
  }

  // ---------- etapas do assistente ----------
  const PERM = new Set(['v', 'priv', 'st', 'dis']), shortT = f => !f[2] || ['e', 's', 'n', 'b'].includes(f[2]);
  const WZ = { chars: [['Identificação e Galeria', ['nome', 'img', 'gal', 'idade', 'origem']], ['Atributos e Classe', ['classe', 'trilha', 'nex', 'FOR', 'AGI', 'INT', 'PRE', 'VIG', 'pv', 'pe', 'san']], ['Perícias', ['per']], ['História e Permissões', ['hist', 'extra', 'priv', 'mod', 'v', '_dono']]] };
  // F = campos visíveis ao usuário; extra = campos virtuais (ex.: '_dono'). Cada campo cai em exatamente uma etapa.
  function groups(k, F, extra) {
    extra = extra || []; const keys = F.map(f => f[0]);
    if (WZ[k]) { const used = new Set(), g = WZ[k].map(([t, ks]) => [t, ks.filter(x => (keys.includes(x) || extra.includes(x)) && !used.has(x) && used.add(x))]), rest = keys.filter(x => !used.has(x)); if (rest.length) g[g.length - 1][1].push(...rest); return g.filter(x => x[1].length) }
    const first = keys[0], perm = F.filter(f => PERM.has(f[0]) || f[0][0] == '_' || f[3] === V[3]).map(f => f[0]).concat(extra), rest = F.filter(f => !perm.includes(f[0]));
    if (rest.filter(f => ![first, 'img', 'gal'].includes(f[0])).length <= 2) return [['Dossiê', keys.concat(extra)]];
    const sh = rest.filter(f => ![first, 'img', 'gal'].includes(f[0]) && shortT(f)).map(f => f[0]);
    const t1 = [first, ...['img', 'gal'].filter(x => keys.includes(x)), ...sh.slice(0, 3)];
    return [[keys.includes('gal') ? 'Identificação e Galeria' : 'Identificação', t1], ['Dados', sh.slice(3)], ['Descrição', rest.filter(f => f[2] == 'a').map(f => f[0])], ['Mídia e anexos', rest.filter(f => f[2] == 'x').map(f => f[0])], ['Permissões e segredos', perm]].filter(x => x[1].length);
  }

  // ---------- Form(): criar/editar qualquer registro ----------
  window.Form = function (k, i, dr) {
    const [t, F0] = K[k], F1 = F0.some(f => f[0] == 'v') ? F0 : [...F0, V], base = i || { id: uid() }, old0 = base.nex;
    if (dr) { dr = Object.assign({}, dr); if (dr.gal) dr.img = dr.gal[0] || '' }
    const o = dr ? Object.assign({}, base, dr) : base, DK = 'wzd:' + k + ':' + (i ? base.id : 'novo');
    const F = F1.filter(([key, , , op]) => !(P() && (op === V[3] || key == 'st' || key == 'dis' || key[0] == '_')));
    const w = E('div', 'wz'), ins = {}, fl = {}, msg = E('p', 'mu'), dsel = ownSel(k, i), dl = E('datalist'); dl.id = 'el'; dl.innerHTML = (D.elems || []).map(x => `<option>${esc(x)}</option>`).join('');
    const hasGal = F.some(f => f[0] == 'gal'), nk = F[0][0];

    // cabeçalho de dossiê + pré-visualização
    const n0 = col(k).length + (i ? 0 : 1);
    w.append(E('div', 'wz-top', `<div><small>DOSSIÊ Nº ${String(n0).padStart(4, '0')} · ${esc(t.toUpperCase())}</small><h2>${i ? 'Editar registro' : 'Novo registro'}</h2></div><span class="wz-stamp">${i ? 'EM REVISÃO' : 'RASCUNHO'}</span>`), dl);
    // rascunho automático: o que foi digitado fica guardado até salvar (fechar sem querer não perde nada)
    const rdd = () => { try { const d = JSON.parse(localStorage.getItem(DK) || 'null'); return d && d.v && Date.now() - d.t < 7 * 864e5 ? d : null } catch (e) { return null } };
    const d0 = dr ? null : rdd();
    if (d0) { const bn = E('div', 'wz-draft', `<span>📝 Há um rascunho não salvo de ${esc(new Date(d0.t).toLocaleString('pt-BR'))}.</span>`); const r1 = B('Restaurar', () => Form(k, i, d0.v), 'on'), r2 = B('Descartar', () => { try { localStorage.removeItem(DK) } catch (e) {} bn.remove() }); r1.type = r2.type = 'button'; bn.append(r1, r2); w.append(bn) }
    const prev = E('div', 'wz-prev'); w.append(prev);
    const val = key => ins[key] ? (ins[key].get ? ins[key].get() : ins[key].type == 'checkbox' ? ins[key].checked : ins[key].value) : o[key];
    const upd = () => {
      const g = hasGal && ins.gal ? ins.gal.get() : (val('img') ? [val('img')] : []), nm = String(val(nk) || '').trim();
      const sub = ['classe', 'origem', 'papel', 'esp', 'cat', 'tp', 'elem', 'pol', 'est'].map(x => ins[x] && String(val(x) || '')).filter(Boolean).slice(0, 2).join(' · ');
      const chips = k == 'chars' ? [['NEX', 'nex', '%'], ['PV', 'pv'], ['PE', 'pe'], ['SAN', 'san']].map(([l, x, s]) => `<span>${l} ${esc(val(x) ?? 0)}${s || ''}</span>`).join('') : esc(String(val((F.find(f => f[2] == 'a') || [])[0]) || '').slice(0, 110));
      prev.innerHTML = `<div class="wz-pc">${g[0] && okUrl(g[0]) ? `<img src="${esc(g[0])}" alt="">` : '<i>◍</i>'}${g.length > 1 ? `<em>+${g.length - 1}</em>` : ''}</div><div class="wz-pt"><b>${esc(nm || '(sem nome)')}</b><small>${esc(sub || t)}</small><div class="wz-chips">${chips}</div></div>`;
    };

    // campos
    const mk = ([key, l, ty, op]) => {
      if (key == 'img' && hasGal) return null; let e;
      if (ty == 'g') e = GalleryField(gal(o).concat((o.gal || []).filter(x => !gal(o).includes(x))));
      else if (ty == 's') { e = E('select', 'in', op.map(x => `<option>${x}</option>`).join('')); e.value = o[key] || op[0] }
      else if (ty == 'a') { e = E('textarea', 'in'); e.rows = key == 'per' ? 6 : 4; e.value = o[key] || ''; if (key == 'per') e.placeholder = 'Uma perícia por vírgula. Ex.: Luta +5, Pontaria +10, Investigação +5' }
      else if (ty == 'x') e = ANX(o[key]);
      else if (ty == 'b') { e = E('input'); e.type = 'checkbox'; e.checked = !!o[key] }
      else { e = E('input', 'in'); e.type = ty == 'n' ? 'number' : 'text'; e.value = o[key] ?? ''; if (ty == 'e') e.setAttribute('list', 'el') }
      ins[key] = e; const lb = E(ty == 'x' || ty == 'g' ? 'div' : 'label', 'fl'); lb.append(E('span', 0, l.replace(' (URL)', ' · URL ou envio')), e);
      if (key == 'img') lb.append(imgTools(e)); return lb;
    };
    F.forEach(f => { fl[f[0]] = mk(f) }); if (dsel) fl._dono = dsel;
    const nexBtn = k == 'chars' ? [B('Aplicar regras do NEX', () => { try { const v = { nex: +ins.nex.value }; ATT.forEach(a => v[a.toLowerCase()] = +ins[a].value); if (window.OPV) OPV({ classe: ins.classe.value, nex: v.nex }, v); const r = {}; ['pv', 'pe', 'san'].forEach(s => { r[s] = Math.round(ev(D.rules[s], v)); if (!isFinite(r[s])) throw 0 }); ['pv', 'pe', 'san'].forEach(s => ins[s].value = r[s]); msg.textContent = `Calculado pela classe: PV ${r.pv}, PE ${r.pe}, Sanidade ${r.san}. Salve para confirmar.`; upd() } catch (e) { msg.textContent = 'Escolha uma classe cadastrada em Regras e informe o NEX.' } }), msg] : [];
    nexBtn.forEach(b => b.type == 'button' || (b.tagName == 'BUTTON' && (b.type = 'button')));

    // etapas
    const G = groups(k, F, dsel ? ['_dono'] : []), panes = [], steps = E('div', 'wz-steps'), dots = E('div', 'wz-dots'), lab = E('div', 'wz-lab'), track = E('div', 'wz-track'), nav = E('div', 'wz-nav'); let cur = 0, tm = 0;
    G.forEach(([title, keys], n) => {
      const p = E('section', 'wz-pane'); p.setAttribute('aria-label', title); keys.forEach(x => fl[x] && p.append(fl[x]));
      if (k == 'chars' && keys.includes('nex')) p.append(...nexBtn); panes.push(p); track.append(p);
      const b = E('button', 'wz-s', `<i>${n + 1}</i><span>${esc(title)}</span>`); b.type = 'button'; b.onclick = () => go(n); steps.append(b);
      const d = E('button', 'wz-dt'); d.type = 'button'; d.setAttribute('aria-label', `Etapa ${n + 1}: ${title}`); d.onclick = () => go(n); dots.append(d);
    });
    const anterior = B('◀ Anterior', () => go(cur - 1)), proximo = B('Próximo ▶', () => go(cur + 1), 'on'); anterior.type = proximo.type = 'button';
    const mark = n => {
      cur = n; panes.forEach((p, j) => p.setAttribute('aria-hidden', String(j != cur)));
      [...steps.children].forEach((b, j) => { b.classList.toggle('on', j == cur); b.classList.toggle('ok', j < cur); b.setAttribute('aria-current', j == cur ? 'step' : 'false') });
      [...dots.children].forEach((d, j) => d.classList.toggle('on', j == cur)); lab.textContent = `${cur + 1} de ${G.length} · ${G[cur][0]}`;
      anterior.hidden = cur == 0; proximo.hidden = cur == G.length - 1;
    };
    // desliza para o lado (rolagem nativa com encaixe) ou pelos botões; a etapa atual acompanha a rolagem
    const go = n => { n = Math.max(0, Math.min(G.length - 1, n)); mark(n); const x = n * track.clientWidth; if (matchMedia('(prefers-reduced-motion:reduce)').matches) track.scrollLeft = x; else track.scrollTo({ left: x, behavior: 'smooth' }); panes[n].scrollTop = 0 };
    track.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => { const n = Math.round(track.scrollLeft / (track.clientWidth || 1)); if (n !== cur && n >= 0 && n < G.length) mark(n) }, 70) }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(() => { track.scrollLeft = cur * track.clientWidth }).observe(track);
    const salvar = B('Salvar', () => {
      const nome = ins[nk] && ins[nk].type != 'checkbox' ? String(ins[nk].value).trim() : 'ok';
      if (!nome) { toast('Informe o nome antes de salvar.'); go(0); ins[nk].focus(); return }
      const old = old0; if (dsel && dsel.v()) o.o = dsel.v();
      F.forEach(([key, , ty]) => { const e = ins[key]; if (!e) return; if (ty == 'g') { o.gal = e.get(); o.img = o.gal[0] || '' } else o[key] = ty == 'b' ? e.checked : ty == 'n' ? (+e.value || 0) : e.value });
      if (P() && !i) { if (F1.some(f => f[0] == 'st')) o.st = 'Liberada'; if (F1.some(f => f[0] == 'dis')) o.dis = 'Conhecida' }
      clearTimeout(dt); try { localStorage.removeItem(DK) } catch (e) {}
      if (o !== base) Object.assign(base, o); { const L = col(k), ix = L.findIndex(x => x.id == base.id); if (ix < 0) L.push(base); else if (L[ix] !== base) L[ix] = base } // edição segura mesmo se a lista foi recarregada com o formulário aberto
      if (k == 'chars' && i && old != o.nex) (o.evo = o.evo || []).push(now() + ': NEX ' + old + ' → ' + o.nex);
      lg(`${t} ${i ? 'alterado' : 'criado'}: ${o[F1[0][0]] || ''}`, k == 'efe' ? 'efe' : ''); save(); $('#md').hidden = true; R();
    }, 'on'); salvar.type = 'button';
    nav.append(anterior, proximo, salvar);
    if (G.length > 1) w.append(steps, dots, lab, E('div', 'wz-hint', '↔ Deslize para mudar de etapa')); w.append(track, nav);
    let dt = 0; const sv = () => { clearTimeout(dt); dt = setTimeout(() => { try { const v = {}; F.forEach(([key, , ty]) => { const e = ins[key]; if (e) v[key] = ty == 'g' ? e.get() : ty == 'b' ? e.checked : e.value }); if (dsel && dsel.v()) v.o = dsel.v(); localStorage.setItem(DK, JSON.stringify({ t: Date.now(), v })) } catch (e) {} }, 700) };
    ['input', 'change', 'wzchange'].forEach(ev0 => w.addEventListener(ev0, () => { upd(); sv() })); upd(); mark(0);
    Md(w); const m = $('#md .mb'); if (m) m.classList.add('wzw');
  };

  // ---------- Elementos personalizados (Configurações) ----------
  const ELEM_MAX = 40;
  const renomeia = (a, b) => ['cria', 'enti', 'fen', 'comp'].forEach(c => col(c).forEach(it => { if (!it.elem) return; const p = String(it.elem).split('+').map(x => x.trim()), n = p.map(x => nz(x) == nz(a) ? b : x); if (n.some((x, j) => x !== p[j])) it.elem = n.join(' + ') }));
  window.ElemCard = () => {
    const c = E('div', 'card elw'), gm = GMR(); D.elems = D.elems || []; D.elc = D.elc || {};
    c.append(E('b', 0, 'Elementos personalizados'), E('p', 'mu', gm ? 'Crie elementos com cor própria. Use no campo Elemento das fichas, inclusive combinações como Sangue + Morte. Vale para todos na hora.' : 'Elementos criados pelo mestre. Use-os no campo Elemento, inclusive combinações como Sangue + Morte.'));
    const lista = E('div', 'el-l'); c.append(lista);
    D.elems.forEach((x, i) => {
      const r = E('div', 'el-r'), dot = E('i', 'el-d'); dot.style.background = colorOf(x);
      if (!gm) { r.append(dot, E('span', 'el-n', esc(x))); lista.append(r); return }
      const cp = E('input'); cp.type = 'color'; cp.value = colorOf(x); cp.title = 'Cor do elemento'; cp.onchange = () => { D.elc[x] = cp.value; dot.style.background = cp.value; save() };
      const nm = E('input', 'in el-n'); nm.value = x; nm.maxLength = 30; nm.setAttribute('aria-label', 'Nome do elemento');
      nm.onchange = () => {
        const v = nm.value.replace(/[+<>"]/g, '').trim().slice(0, 30);
        if (!v || (nz(v) != nz(x) && D.elems.some(y => nz(y) == nz(v)))) { toast(v ? 'Já existe um elemento com esse nome.' : 'O nome não pode ficar vazio.'); nm.value = x; return }
        if (v === x) return; if (D.elc[x]) { D.elc[v] = D.elc[x]; delete D.elc[x] } D.elems[i] = v; renomeia(x, v); save(); R();
      };
      const del = B('Remover', () => { if (!confirm('Remover o elemento "' + x + '"? Fichas que já o usam mantêm o texto.')) return; D.elems.splice(i, 1); delete D.elc[x]; save(); R() }, 'd');
      r.append(cp, nm, del); lista.append(r);
    });
    if (!D.elems.length) lista.append(E('p', 'mu', 'Nenhum elemento cadastrado.'));
    if (gm) {
      const ie = E('input', 'in'), ic = E('input'), add = () => {
        const v = ie.value.replace(/[+<>"]/g, '').trim().slice(0, 30); if (!v) return toast('Digite o nome do elemento.');
        if (D.elems.some(y => nz(y) == nz(v))) return toast('Já existe um elemento com esse nome.'); if (D.elems.length >= ELEM_MAX) return toast('Limite de ' + ELEM_MAX + ' elementos.');
        D.elems.push(v); D.elc[v] = ic.value; save(); R();
      };
      ic.type = 'color'; ic.value = '#c0392b'; ie.placeholder = 'Novo elemento (ex.: Sombra)'; ie.maxLength = 30; ie.onkeydown = e => { if (e.key == 'Enter') add() };
      const nr = E('div', 'el-r el-add'); nr.append(ic, ie, B('Adicionar', add, 'on')); c.append(nr);
    }
    return c;
  };
  window.WZ = { groups, elemColor, okUrl };
})();
