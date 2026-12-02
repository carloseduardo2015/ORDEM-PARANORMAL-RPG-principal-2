'use strict';
// Bloco 3 (v8.4): regras por classe (números simples) — motor de cálculo no cliente e validação/migração no servidor.
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const pub = path.join(__dirname, '..', 'public');

function carregar(file, cls) {
  const el = () => ({ appendChild() {}, setAttribute() {}, innerHTML: '' });
  const ctx = { window: {}, document: { createElement: el, body: { appendChild() {} }, querySelectorAll: () => [] }, MutationObserver: class { observe() {} }, esc: s => s, D: { rules: cls ? { cls } : {} }, VIEW: {} };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(file, 'utf8'), ctx); return ctx;
}
// mesmo interpretador de fórmulas do app (extraído do index.html)
function motor() { const h = fs.readFileSync(path.join(pub, 'index.html'), 'utf8'), a = h.indexOf('function ev(s,v)'), b = h.indexOf('const vars=c=>'); const c = {}; vm.createContext(c); vm.runInContext(h.slice(a, b) + ';this.ev=ev', c); return c.ev }
const FML = { pv: 'pv0+vig+(nv-1)*(pvn+kv*vig)', pe: 'pe0+pre+(nv-1)*(pen+kp*pre)', san: 'san0+(nv-1)*sann' };
const calc = (x, ev, c, v) => { const o = Object.assign({ nex: +c.nex || 0 }, v); x.OPV(c, o); return ['pv', 'pe', 'san'].map(k => ev(FML[k], o)) };

test('as 4 classes do Livro dão os valores oficiais', () => {
  const x = carregar(path.join(pub, 'regras.js')), ev = motor(), at = { for: 2, agi: 2, int: 2, pre: 2, vig: 3 };
  assert.deepStrictEqual(calc(x, ev, { classe: 'Combatente', nex: 50 }, at), [20 + 3 + 9 * (4 + 3), 2 + 2 + 9 * (2 + 2), 12 + 9 * 3]);
  assert.deepStrictEqual(calc(x, ev, { classe: 'ocultista', nex: 5 }, at), [12 + 3, 4 + 2, 20]);
  assert.deepStrictEqual(calc(x, ev, { classe: 'Sobrevivente', nex: 3 }, at), [8 + 3 + 2 * 2, 2 + 2 + 2 * 1, 8 + 2 * 2], 'por estágio, sem somar atributo');
  assert.strictEqual(x.OPLV({ classe: 'Sobrevivente', nex: 4 }), 1); assert.strictEqual(x.OPLV({ classe: 'Combatente', nex: 99 }), 20);
});
test('classe criada pelo mestre (só números) e classe desconhecida', () => {
  const ev = motor(), x = carregar(path.join(pub, 'regras.js'), [{ id: 'c1', n: 'Médium', pv0: 10, pvn: 2, kv: 0, pe0: 5, pen: 3, kp: 1, san0: 15, sann: 4, est: 0 }]), at = { for: 1, agi: 1, int: 1, pre: 4, vig: 2 };
  assert.deepStrictEqual(calc(x, ev, { classe: 'medium', nex: 20 }, at), [10 + 2 + 3 * 2, 5 + 4 + 3 * (3 + 4), 15 + 3 * 4], 'aceita acento/maiúscula; soma Presença marcada');
  assert.ok(calc(x, ev, { classe: 'Combatente', nex: 20 }, at).every(Number.isFinite), 'desconhecida não gera NaN');
});

test('servidor: migra regras antigas, valida classes e bloqueia jogador', async () => {
  const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'op3-')), PORT = 4200 + Math.floor(Math.random() * 90), BASE = 'http://127.0.0.1:' + PORT;
  fs.writeFileSync(path.join(DIR, 'db.json'), JSON.stringify({ rev: 1, users: {}, sess: {}, up: {}, S: { C: {}, ses: {}, cal: {}, rules: { nome: 'Minha casa', ver: '9', pv: '99+vig', pe: '1', san: '2', def: '10+agi' }, rv: [], elems: [], maps: [{ id: 'm1', n: 'M', gs: 40, tk: [], fg: [], mk: [] }], chat: [], log: [] } }));
  const srv = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT, DATA_DIR: DIR, GM_PASSWORD: 'm1' }, stdio: 'ignore' });
  try {
    await new Promise(r => setTimeout(r, 800));
    const api = async (p, o = {}, tk) => { const r = await fetch(BASE + p, { ...o, headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: 'Bearer ' + tk } : {}) } }); return r.json() };
    const lg = (n, p, m) => api('/api/login', { method: 'POST', body: JSON.stringify({ name: n, pass: p, mode: m }) }).then(r => r.token);
    const gm = await lg('Mestre', 'm1', 'mestre'), pl = await lg('Agente', 'senha1', 'jogador');
    let st = await api('/api/state', {}, gm);
    assert.strictEqual(st.rules.cls.length, 4); assert.strictEqual(st.rules.pv, FML.pv); assert.strictEqual(st.rules.nome, 'Minha casa'); assert.strictEqual(st.rv[0].r.pv, '99+vig', 'configuração antiga guardada no histórico');
    const ops = (tk, v) => api('/api/ops', { method: 'POST', body: JSON.stringify({ ops: [{ k: 'T.rules', v }], cid: 'x' }) }, tk);
    await ops(pl, { ...st.rules, nome: 'HACK' }); assert.strictEqual((await api('/api/state', {}, gm)).rules.nome, 'Minha casa', 'jogador não altera regras');
    await ops(gm, { nome: 'Casa', pv: 'evil()', cls: [{ id: 'a b!', n: '  Médium ', pv0: -5, pvn: 'abc', kv: 1, pe0: 99999, pen: 2, kp: 0, san0: 7, sann: 1.6 }, { id: 'a b!', n: 'Duplicada' }, null] });
    st = await api('/api/state', {}, pl); const c = st.rules.cls;
    assert.strictEqual(c.length, 1); assert.deepStrictEqual([c[0].n, c[0].pv0, c[0].pvn, c[0].pe0, c[0].sann, c[0].kv], ['Médium', 0, 0, 9999, 2, 1]);
    assert.strictEqual(st.rules.pv, FML.pv, 'fórmula fixa: entrada do cliente é ignorada'); assert.strictEqual(st.rules.nome, 'Casa', 'jogador recebe as classes do mestre');
  } finally { srv.kill(); await new Promise(r => setTimeout(r, 400)); try { fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 }) } catch (e) {} }
});
