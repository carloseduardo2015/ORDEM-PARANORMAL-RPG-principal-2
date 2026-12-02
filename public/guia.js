/* v8.0 · Tour do mestre/administrador + Regras em modo fácil (predefinições, variáveis em um clique e simulador).
   Só acrescenta: usa o motor de regras e a tela Regras que já existem. */
(() => {
  'use strict';
  if (typeof VIEW === 'undefined') return;
  const gm = () => { try { return !!GMR() } catch (e) { return false } };
  const nb = t => [...document.querySelectorAll('nav .nb')].find(b => b.textContent.trim().startsWith(t));

  // ---- tour (reaproveita o visual #v7r / #v7q do tutorial) ----
  const ST = () => [
    { s: () => nb('Mesa'), t: 'Mesa de jogo: mapa tático com tokens, paredes, objetos e névoa. Agora com Vista 3D imersiva (terreno, sombras, céu e neblina) que usa os mesmos dados do 2D.' },
    { m: 'mesa', s: '.m3bar', t: 'Alterne entre Vista 3D e mapa 2D aqui. Para desenhar paredes, névoa e objetos use o 2D; a 3D mostra tudo na hora, para todos.' },
    { m: 'mesa', s: '.m3h', t: 'Câmera: arraste para girar, dois dedos (ou roda) para zoom e mover. ☀ muda a hora (Auto segue o Calendário); ↻ é o modo cinema. Arraste um token para movê-lo; toque num objeto para abrir ou fechar.' },
    { m: 'reg', s: '#gze', t: 'Regras em modo fácil: escolha uma predefinição (Livro de Regras ou Simples) e as fórmulas de PV, PE, Sanidade e Defesa são trocadas de uma vez. A versão anterior fica no histórico.' },
    { m: 'reg', s: '#gzv', t: 'Variáveis: clique para inserir na fórmula que você está editando. nv = nível (NEX÷5); pv0/pvn/kv, pe0/pen/kp e san0/sann vêm da Classe; for, agi, int, pre e vig são os atributos.' },
    { m: 'reg', s: '#gzs', t: 'Simulador: escolha classe, NEX e atributos e veja PV, PE, Sanidade e Defesa com as regras salvas. Teste aqui antes de liberar para os jogadores.' },
    { s: '#lvf', t: 'Livro de regras (📖): todos consultam; o administrador cria, edita e exclui verbetes, importa e exporta JSON.' },
    { s: () => nb('Central'), t: 'Central do mestre: sustos, ambientação, Modo Narrador, cenas salvas e entrega de itens aos jogadores.' },
    ...(D.role == 'admin' ? [{ s: () => nb('Administra'), t: 'Administração: contas e senhas, backup, versões automáticas da campanha e manutenção.' }] : [])
  ];
  let steps = [], ix = 0;
  const done = () => { ['v7r', 'v7q'].forEach(i => { const e = document.getElementById(i); e && e.remove() }) };
  const show = () => {
    if (ix < 0) ix = 0; if (ix >= steps.length) return done();
    const st = steps[ix];
    if (st.m && D.mod != st.m) { D.mod = st.m; save(); R(); return setTimeout(show, 250) }
    const el = typeof st.s == 'function' ? st.s() : document.querySelector(st.s);
    if (!el || !el.offsetWidth) { ix++; return show() }
    el.scrollIntoView({ block: 'center', behavior: 'auto' });
    let r = document.getElementById('v7r'), q = document.getElementById('v7q');
    if (!r) { r = document.createElement('div'); r.id = 'v7r'; q = document.createElement('div'); q.id = 'v7q'; q.setAttribute('role', 'dialog'); document.body.append(r, q) }
    const b = el.getBoundingClientRect();
    Object.assign(r.style, { left: b.left - 6 + 'px', top: b.top - 6 + 'px', width: b.width + 12 + 'px', height: b.height + 12 + 'px' });
    q.textContent = ''; const p = document.createElement('p'); p.textContent = (ix + 1) + '/' + steps.length + ' · ' + st.t;
    const mk = (l, c, f) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'b ' + c; x.textContent = l; x.onclick = f; return x };
    const nx = mk(ix == steps.length - 1 ? 'Concluir' : 'Próximo', 'on', () => { ix++; show() });
    q.append(p, ...(ix ? [mk('Voltar', '', () => { ix--; show() })] : []), nx, mk('Sair', '', done));
    const baixo = b.top < innerHeight / 2; q.style.top = baixo ? b.bottom + 14 + 'px' : 'auto'; q.style.bottom = baixo ? 'auto' : innerHeight - b.top + 14 + 'px';
    q.style.left = Math.max(10, Math.min(innerWidth - 290, b.left + b.width / 2 - 140)) + 'px'; nx.focus();
  };
  window.guiaTour = () => { if (!gm()) return; done(); if (D.pv) { D.pv = 0; save(); R() } steps = ST(); ix = 0; setTimeout(show, 200) };

  // ---- Regras em modo fácil ----
  const PRE = {
    livro: { nome: 'Ordem Paranormal (Livro de Regras)', pv: 'pv0+vig+(nv-1)*(pvn+kv*vig)', pe: 'pe0+pre+(nv-1)*(pen+kp*pre)', san: 'san0+(nv-1)*sann', def: '10+agi' },
    simples: { nome: 'Sistema simples', pv: '12+vig*2+floor(nex/5)*3', pe: '2+pre+floor(nex/5)*2', san: '12+floor(nex/5)*3', def: '10+agi' }
  };
  const VARS = ['nv', 'nex', 'pv0', 'pvn', 'kv', 'pe0', 'pen', 'kp', 'san0', 'sann', 'for', 'agi', 'int', 'pre', 'vig', 'floor()', 'min()', 'max()'];
  const painel = w => {
    const box = E('div', 'card gz'), mkb = (l, f, c) => B(l, f, c);
    box.id = 'gze'; box.append(E('b', 0, 'Modo fácil · estilo Ordem Paranormal'), E('p', 'mu', 'Como funciona: a ficha usa a Classe e o NEX para calcular o nível (nv) e aplica as fórmulas abaixo. Troque tudo com uma predefinição ou edite uma fórmula e clique em “Salvar nova versão”.'));
    const r = E('div', 'row');
    Object.entries(PRE).forEach(([k, p]) => r.append(mkb(p.nome, () => { if (!confirm('Aplicar “' + p.nome + '”? As fórmulas de PV, PE, Sanidade e Defesa serão trocadas (a versão atual fica no histórico).')) return; D.rv.unshift({ t: now(), r: { ...D.rules } }); Object.assign(D.rules, p); lg('Regras: predefinição ' + p.nome); save(); R() }, D.rules.nome == p.nome ? 'on' : '')));
    const vb = E('div', 'row gzv'); vb.id = 'gzv'; let last = null;
    w.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('.card input.in')) last = e.target });
    VARS.forEach(v => { const b = mkb(v, () => { if (!last) return toast('Clique antes no campo da fórmula.'); const s = last.selectionStart ?? last.value.length, f = last.selectionEnd ?? s; last.value = last.value.slice(0, s) + v + last.value.slice(f); last.focus(); const c = s + v.length - (v.endsWith(')') ? 1 : 0); last.setSelectionRange(c, c); last.dispatchEvent(new Event('input')) }, 'gzc'); b.type = 'button'; vb.append(b) });
    const sim = E('div', 'row'), cl = E('select', 'in', ['Combatente', 'Especialista', 'Ocultista', 'Sobrevivente'].map(x => `<option>${x}</option>`).join('')), n = (v, t) => { const i = E('input', 'in'); i.type = 'number'; i.value = v; i.title = t; i.style.width = '64px'; i.placeholder = t; return i }, nx = n(25, 'NEX'), ag = n(2, 'AGI'), vi = n(2, 'VIG'), pr = n(2, 'PRE'), out = E('b', 'gzo'); sim.id = 'gzs';
    const calc = () => { try { const c = { classe: cl.value, nex: +nx.value || 0 }; ATT.forEach(a => { c[a] = /^AGI/i.test(a) ? +ag.value || 0 : /^VIG/i.test(a) ? +vi.value || 0 : /^PRE/i.test(a) ? +pr.value || 0 : 2 }); const V = vars(c); out.textContent = ['pv', 'pe', 'san', 'def'].map(k => k.toUpperCase() + ' ' + Math.floor(ev(D.rules[k], V))).join(' · ') } catch (e) { out.textContent = 'Fórmula salva inválida' } };
    [cl, nx, ag, vi, pr].forEach(i => i.oninput = calc); calc(); sim.append(E('span', 'mu', 'Simulador:'), cl, nx, ag, vi, pr, out, E('small', 'mu', 'Sobrevivente: no NEX digite o estágio (1 a 5). Usa as regras salvas.'));
    box.append(r, E('small', 'mu', 'Variáveis (clique para inserir):'), vb, sim); if (window.guiaTour) box.append(B('? Tour do mestre', () => guiaTour()));
    return box;
  };
  const r0 = VIEW.reg; if (r0) VIEW.reg = function () { const w = r0.apply(this, arguments); try { w.prepend(painel(w)) } catch (e) { console.error(e) } return w };
  ['mes', 'adm'].forEach(k => { const f = VIEW[k]; if (f) VIEW[k] = function () { const w = f.apply(this, arguments); if (gm()) w.prepend(B('? Tour do mestre e administrador', () => guiaTour())); return w } });
})();
