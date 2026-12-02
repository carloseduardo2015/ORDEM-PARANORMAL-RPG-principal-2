/* v4.2 · Livro de regras: todos consultam; só o administrador edita, importa, exporta e restaura o padrão. */
(() => {
  const mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e };
  const adm = () => typeof ME != 'undefined' && ME && ME.role == 'admin';
  const note = m => typeof toast == 'function' && toast(m);
  const nz = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ORD = ['Regras gerais', 'Combate', 'Classes', 'Progressão', 'Trilhas', 'Poderes de Combatente', 'Poderes de Especialista', 'Poderes de Ocultista', 'Origens', 'Patentes', 'Condições', 'Armas', 'Munição', 'Proteções', 'Equipamento geral'];
  let E = [], custom = false, cat = '', q = '', ed = '', box = null, ls = null;
  const css = mk('style');
  css.textContent = `#lvf{position:fixed;right:160px;bottom:14px;z-index:31;width:46px;height:46px;display:grid;place-items:center;border-radius:50%;border:1px solid #5a1118;background:linear-gradient(145deg,#2a0b10,#0c090e);color:#ff4655;cursor:pointer;font-size:20px;box-shadow:0 0 16px -3px rgba(193,18,31,.8),0 6px 16px rgba(0,0,0,.6)}
#lvf:hover{color:#fff}@media(max-width:760px){#lvf{bottom:calc(var(--dock,66px) + 12px + env(safe-area-inset-bottom))}}
#lv{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;background:rgba(6,4,8,.97);color:#e7e5e0;font:14px/1.5 'IBM Plex Sans',system-ui,sans-serif}
#lv[hidden]{display:none}#lv header,#lv .cs{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:10px 14px}#lv header{border-bottom:1px solid #3a0d12}
#lv h3{margin:0;flex:1 0 auto;font:700 18px Oswald,sans-serif;letter-spacing:.14em;text-transform:uppercase}
#lv .ls{flex:1;overflow:auto;padding:4px 14px calc(18px + env(safe-area-inset-bottom));width:100%;max-width:900px;margin:0 auto;box-sizing:border-box}
#lv details{margin:6px 0;border:1px solid #2a1218;border-left:3px solid #c1121f;background:#100c12}
#lv summary{cursor:pointer;padding:8px 10px;font:600 14px Oswald,sans-serif;letter-spacing:.07em;text-transform:uppercase}
#lv summary small{float:right;font:11px 'IBM Plex Sans',sans-serif;letter-spacing:0;text-transform:none;color:#948c80}
#lv .tx{padding:2px 12px 10px;white-space:pre-wrap}#lv .ac{display:flex;gap:6px;padding:0 12px 10px}
#lv input,#lv textarea{width:100%;box-sizing:border-box;margin:3px 0;padding:6px 8px;color:inherit;background:#0b090c;border:1px solid #3a0d12}#lv textarea{min-height:120px}`;
  document.head.append(css);

  const api2 = (p, o) => api(p, o);
  const persist = () => api2('/api/admin/rb', { method: 'POST', body: JSON.stringify({ e: E }) }).then(() => { custom = true; note('Livro de regras salvo') }).catch(e => note(e.message));
  const load = () => api2('/api/rb').then(r => { E = r.e || []; custom = !!r.custom; draw() }).catch(e => note(e.message));
  const btn = (t, f, on) => { const b = mk('button', 'b' + (on ? ' on' : ''), t); b.onclick = f; return b };

  function draw() {
    if (!box) return;
    box.replaceChildren();
    const h = mk('header'), s = mk('input'), cats = [...new Set(E.map(x => x.c))].sort((a, b) => (ORD.indexOf(a) + 99) % 99 - (ORD.indexOf(b) + 99) % 99 || a.localeCompare(b));
    s.placeholder = 'Buscar no livro (ex.: pistola, abalado)'; s.value = q; s.style.cssText = 'flex:1 1 220px;width:auto';
    s.oninput = () => { q = s.value; list() };
    h.append(mk('h3', '', 'Livro de regras'), s, btn('Fechar', () => { box.hidden = true }));
    box.append(h);
    if (adm()) {
      const t = mk('div', 'cs'), fi = mk('input');
      fi.type = 'file'; fi.accept = '.json'; fi.hidden = true;
      fi.onchange = async () => { try { const j = JSON.parse(await fi.files[0].text()), a = Array.isArray(j) ? j : j.e; if (!Array.isArray(a) || !confirm('Substituir o livro inteiro por ' + a.length + ' verbetes?')) return; E = a; await persist(); draw() } catch (e) { note('Arquivo inválido') } fi.value = '' };
      t.append(
        btn('Novo verbete', () => { const x = { id: 'n' + Date.now().toString(36), c: cat || 'Regras da casa', n: 'Novo verbete', t: '', g: 'Mesa' }; E.unshift(x); ed = x.id; draw() }),
        btn('Exportar', () => { const a = mk('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ e: E }, null, 1)], { type: 'application/json' })); a.download = 'livro-de-regras.json'; a.click() }),
        btn('Importar', () => fi.click()), fi,
        btn('Restaurar padrão', async () => { if (!confirm('Descartar todas as edições e voltar ao livro padrão?')) return; try { await api2('/api/admin/rb-reset', { method: 'POST' }); await load() } catch (e) { note(e.message) } }));
      t.append(mk('span', 'mu', custom ? 'Livro editado pelo administrador.' : 'Livro padrão (nada editado ainda).'));
      box.append(t);
    }
    const c = mk('div', 'cs');
    [''].concat(cats).forEach(k => c.append(btn(k || 'Todas', () => { cat = k; draw() }, cat == k)));
    box.append(c);
    ls = mk('div', 'ls'); box.append(ls); list();
  }

  function list() {
    ls.replaceChildren();
    const f = nz(q), xs = E.filter(x => (!cat || x.c == cat) && (!f || nz(x.n + ' ' + x.t + ' ' + x.c).includes(f)));
    xs.slice(0, 300).forEach(x => {
      const d = mk('details'), s = mk('summary', '', x.n);
      d.open = ed == x.id; s.append(mk('small', '', x.c + (x.g ? ' · ' + x.g : '')));
      d.append(s);
      if (ed == x.id) {
        const c = mk('input'), n = mk('input'), t = mk('textarea'), g = mk('input'), a = mk('div', 'ac');
        c.value = x.c; n.value = x.n; t.value = x.t; g.value = x.g || '';
        c.placeholder = 'Categoria'; n.placeholder = 'Nome'; t.placeholder = 'Texto'; g.placeholder = 'Fonte';
        a.append(btn('Salvar', async () => { Object.assign(x, { c: c.value.trim() || 'Outros', n: n.value.trim() || 'Sem nome', t: t.value, g: g.value.trim() }); ed = ''; await persist(); draw() }), btn('Cancelar', () => { ed = ''; draw() }));
        const w = mk('div', 'tx'); w.append(c, n, t, g); d.append(w, a);
      } else {
        d.append(mk('div', 'tx', x.t));
        if (adm()) { const a = mk('div', 'ac'); a.append(btn('Editar', () => { ed = x.id; draw() }), btn('Excluir', async () => { if (!confirm('Excluir "' + x.n + '"?')) return; E = E.filter(y => y !== x); await persist(); draw() })); d.append(a) }
      }
      ls.append(d);
    });
    if (!xs.length) ls.append(mk('p', 'mu', 'Nenhum verbete encontrado.'));
    else if (xs.length > 300) ls.append(mk('p', 'mu', 'Mostrando 300 de ' + xs.length + '. Refine a busca.'));
  }

  const fab = mk('button', '', '📖');
  fab.id = 'lvf'; fab.title = 'Livro de regras'; fab.hidden = true;
  fab.onclick = () => { if (!box) { box = mk('div'); box.id = 'lv'; document.body.append(box) } box.hidden = false; load() };
  document.body.append(fab);
  addEventListener('keydown', e => { if (e.key == 'Escape' && box && !box.hidden) box.hidden = true });
  setInterval(() => { fab.hidden = !(typeof ME != 'undefined' && ME) }, 1500);
})();
