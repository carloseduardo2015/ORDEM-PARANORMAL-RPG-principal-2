/* v8.4 · Bloco 3 · Regras por classe.
   Sem fórmulas para o mestre: cada classe é um cartão com números simples (valor inicial, ganho por nível e caixas "soma Vigor/Presença").
   As classes ficam em D.rules.cls (sincronizadas com o servidor e com todos os jogadores). As fórmulas internas são fixas:
     PV  = pv0 + VIG + (nv-1) × (pvn + kv × VIG)      PE = pe0 + PRE + (nv-1) × (pen + kp × PRE)      SAN = san0 + (nv-1) × sann
   Fornece as variáveis nv, pv0, pvn, kv, pe0, pen, kp, san0, sann ao motor de fórmulas do app (OPV) e o limite de PE por turno (OPLV). */
(() => {
  'use strict';
  const BASE = [
    { id: 'comb', n: 'Combatente', pv0: 20, pvn: 4, kv: 1, pe0: 2, pen: 2, kp: 1, san0: 12, sann: 3, est: 0 },
    { id: 'esp', n: 'Especialista', pv0: 16, pvn: 3, kv: 1, pe0: 3, pen: 3, kp: 1, san0: 16, sann: 4, est: 0 },
    { id: 'ocu', n: 'Ocultista', pv0: 12, pvn: 2, kv: 1, pe0: 4, pen: 4, kp: 1, san0: 20, sann: 5, est: 0 },
    { id: 'sob', n: 'Sobrevivente', pv0: 8, pvn: 2, kv: 0, pe0: 2, pen: 1, kp: 0, san0: 8, sann: 2, est: 1 }
  ];
  const FML = { pv: 'pv0+vig+(nv-1)*(pvn+kv*vig)', pe: 'pe0+pre+(nv-1)*(pen+kp*pre)', san: 'san0+(nv-1)*sann' };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const list = () => (typeof D !== 'undefined' && D.rules && Array.isArray(D.rules.cls)) ? D.rules.cls : BASE;
  // Acha a classe pelo nome digitado na ficha (sem acento/maiúscula; aceita início do nome, ex.: "combat")
  const find = c => {
    const s = norm(c.classe || c.cls); if (!s) return null; const L = list();
    return L.find(x => norm(x.n) == s) || L.find(x => s.length >= 3 && (norm(x.n).startsWith(s) || s.startsWith(norm(x.n)))) || null;
  };
  // Nível = NEX ÷ 5 (NEX 99% = nível 20). Classe "por estágio": o campo NEX guarda o estágio (1 a 5).
  const lv = (c, t) => { const n = +c.nex || 0; return t && t.est ? Math.min(5, Math.max(1, n || 1)) : Math.max(1, n >= 99 ? 20 : Math.floor(n / 5)) };
  const vals = (t, nv) => ({ nv, pv0: t ? +t.pv0 || 0 : 0, pvn: t ? +t.pvn || 0 : 0, kv: t && t.kv ? 1 : 0, pe0: t ? +t.pe0 || 0 : 0, pen: t ? +t.pen || 0 : 0, kp: t && t.kp ? 1 : 0, san0: t ? +t.san0 || 0 : 0, sann: t ? +t.sann || 0 : 0 });
  window.OPLV = c => { const t = find(c); return t && t.est ? 1 : lv(c, t) }; // limite de PE por turno (por estágio: sempre 1)
  window.OPV = (c, v) => { const t = find(c); return Object.assign(v, vals(t, lv(c, t))) };

  // Sugestões de classe no campo da ficha (acompanha as classes criadas pelo mestre)
  const dl = document.createElement('datalist'); dl.id = 'opcl'; document.body.appendChild(dl);
  let dsig = '';
  const fillDl = () => { const L = list(), sg = L.map(t => t.n).join('|'); if (sg !== dsig) { dsig = sg; dl.innerHTML = L.map(t => `<option value="${esc(t.n)}">`).join('') } };
  let ob = 0;
  new MutationObserver(() => { if (ob) return; ob = requestAnimationFrame(() => { ob = 0; fillDl(); document.querySelectorAll('input[placeholder="Classe"]:not([list])').forEach(i => i.setAttribute('list', 'opcl')) }) })
    .observe(document.body, { childList: true, subtree: true });
  fillDl();

  // ---------- tela de Regras (mestre/admin) ----------
  const clone = o => JSON.parse(JSON.stringify(o));
  const ensure = () => { const r = D.rules = D.rules || {}; if (!Array.isArray(r.cls)) r.cls = clone(BASE); Object.assign(r, FML); return r.cls };
  const version = () => { D.rv = D.rv || []; D.rv.unshift({ t: now(), r: clone(D.rules) }); D.rv = D.rv.slice(0, 30) };
  const sim = (t, nex) => { const a = 2, v = Object.assign({ nex, for: a, agi: a, int: a, pre: a, vig: a }, vals(t, lv({ nex }, t))); return ['pv', 'pe', 'san'].map(k => Math.round(ev(FML[k], v))) };
  let focusId = null;

  function Reg3() {
    const w = E('div'), L = ensure(), ok = E('span', 'cl-ok', '✓ Salvo para todos');
    let tm;
    const commit = () => { Object.assign(D.rules, FML); save(); ok.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => ok.classList.remove('on'), 1600) };

    const top = E('div', 'cl-top');
    top.append(E('p', 'mu', 'Cada classe define quanto PV, PE e Sanidade o personagem tem. Preencha só os números: o app faz as contas. As mudanças valem na hora para todos.'), ok);
    w.append(top);

    // nome e versão do sistema (texto simples)
    const sys = E('div', 'cl-sys');
    [['nome', 'Nome do sistema'], ['ver', 'Versão / origem']].forEach(([k, l]) => {
      const i = E('input', 'in'), f = E('label', 'cl-f'); i.value = D.rules[k] || ''; i.maxLength = 80; i.onchange = () => { D.rules[k] = i.value; commit() }; f.append(E('span', 0, l), i); sys.append(f);
    });
    w.append(sys);

    const grid = E('div', 'cl-grid');
    L.forEach(t => {
      const k = E('div', 'cl-card'), h = E('div', 'cl-h'), pv = E('div', 'cl-pv');
      const prev = () => { pv.innerHTML = '<span class=mu>Exemplo (atributos 2):</span>' + [5, 50, 99].map(n => { const [a, b, c] = sim(t, n); return `<span>NEX ${n}%: PV ${a} · PE ${b} · SAN ${c}</span>` }).join('') };
      const nm = E('input', 'cl-n'); nm.value = t.n; nm.maxLength = 40; nm.setAttribute('aria-label', 'Nome da classe');
      nm.onchange = () => { t.n = nm.value.trim() || 'Classe'; nm.value = t.n; commit(); fillDl() };
      const del = B('Excluir', () => { if (confirm('Excluir a classe "' + t.n + '"? Fichas com esse nome ficarão sem cálculo até você recriar a classe.')) { version(); D.rules.cls = D.rules.cls.filter(x => x.id != t.id); commit(); R() } }, 'd');
      h.append(nm, del);
      const num = (key, label, max) => { const i = E('input', 'in'), f = E('label', 'cl-f'); i.type = 'number'; i.inputMode = 'numeric'; i.min = 0; i.max = max; i.step = 1; i.value = t[key]; i.onchange = () => { t[key] = Math.max(0, Math.min(max, Math.round(+i.value) || 0)); i.value = t[key]; commit(); prev() }; f.append(E('span', 0, label), i); return f };
      const chk = (key, label) => { const i = E('input'), f = E('label', 'cl-ck'); i.type = 'checkbox'; i.checked = !!t[key]; i.onchange = () => { t[key] = i.checked ? 1 : 0; commit(); prev() }; f.append(i, E('span', 0, label)); return f };
      const sec = (title, color, nums, box) => { const s = E('div', 'cl-s'), r = E('div', 'cl-r'); s.style.setProperty('--c', color); r.append(...nums); s.append(E('b', 0, title), r); if (box) s.append(box); return s };
      k.append(h,
        sec('VIDA (PV)', '#c1121f', [num('pv0', 'Valor inicial', 9999), num('pvn', 'Ganho por nível', 999)], chk('kv', 'Soma Vigor')),
        sec('ESFORÇO (PE)', '#d6a23a', [num('pe0', 'Valor inicial', 9999), num('pen', 'Ganho por nível', 999)], chk('kp', 'Soma Presença')),
        sec('SANIDADE (SAN)', '#4a8bd6', [num('san0', 'Valor inicial', 9999), num('sann', 'Ganho por nível', 999)]),
        chk('est', 'Evolui por estágio (1 a 5), sem NEX'), pv);
      prev(); grid.append(k);
      if (focusId == t.id) { focusId = null; setTimeout(() => { k.scrollIntoView({ block: 'center', behavior: 'smooth' }); nm.focus(); nm.select() }, 50) }
    });

    const nova = E('button', 'cl-new', '+ Nova Classe');
    nova.onclick = () => { const id = 'c' + Math.random().toString(36).slice(2, 7); D.rules.cls.push({ id, n: 'Nova classe', pv0: 10, pvn: 2, kv: 0, pe0: 2, pen: 1, kp: 0, san0: 10, sann: 2, est: 0 }); focusId = id; commit(); R() };
    grid.append(nova); w.append(grid);

    const bt = E('div', 'cl-bt');
    bt.append(B('Restaurar as 4 classes do Livro', () => {
      if (!confirm('Restaurar Combatente, Especialista, Ocultista e Sobrevivente aos valores do Livro? Suas classes personalizadas continuam.')) return;
      version(); const keep = D.rules.cls.filter(c => !BASE.some(b => norm(b.n) == norm(c.n))); D.rules.cls = clone(BASE).concat(keep); commit(); R();
    }));
    w.append(bt);

    const hist = E('details', 'card'); hist.append(E('summary', 0, 'Histórico de versões (' + (D.rv || []).length + ')'));
    if (!(D.rv || []).length) hist.append(E('p', 'mu', 'Nenhuma versão anterior. Uma cópia é guardada antes de excluir ou restaurar classes.'));
    (D.rv || []).slice(0, 10).forEach(v => { const r = E('div', 'row'); r.append(E('span', 0, `${esc(v.t)} · ${(v.r.cls || []).length || 'sem'} classe(s)`), B('Restaurar', () => { if (!confirm('Voltar para esta versão das regras?')) return; version(); D.rules = clone(v.r); if (!Array.isArray(D.rules.cls)) D.rules.cls = clone(BASE); commit(); R() })); hist.append(r) });
    w.append(hist);
    return w;
  }
  VIEW.reg = Reg3;
})();
