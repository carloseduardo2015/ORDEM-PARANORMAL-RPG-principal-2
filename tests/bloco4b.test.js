'use strict';
// Bloco 4B (v8.6): dados 3D (geometria, física, numeração) e trilha sonora (escolha de eventos). Tudo roda em Node, sem navegador.
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '..', 'public'), rd = f => fs.readFileSync(path.join(pub, f), 'utf8');
const base = () => { const c = { addEventListener() {}, removeEventListener() {}, setTimeout() { return 0 }, clearTimeout() {}, setInterval() { return 0 }, localStorage: { getItem: () => null, setItem() {} }, matchMedia: () => ({ matches: false }), console, performance: { now: () => 0 } }; c.window = c; return c };
const qrot = (q, v) => { const u = [q[0], q[1], q[2]], c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], t = c(u, v).map(x => x * 2), k = c(u, t); return [0, 1, 2].map(i => v[i] + q[3] * t[i] + k[i]) };
function d3() { const x = base(); x.document = {}; vm.createContext(x); vm.runInContext(rd('dados3d.js'), x); return x.D3.__t }

test('poliedros: número de faces, faces opostas e numeração de dado de verdade', () => {
  const t = d3(), B = { x0: -6, x1: 6, z0: -4, z1: 4 };
  for (const f of [4, 6, 8, 10, 12, 20]) {
    const sp = t.spec(f); assert.strictEqual(sp.faces.length, f, 'd' + f + ' deve ter ' + f + ' faces');
    for (let i = 0; i < 25; i++) {
      const b = t.newBody(f, [Math.random() * 4 - 2, 6, 3], [(Math.random() - .5) * 8, 3, -11], [(Math.random() - .5) * 40, (Math.random() - .5) * 40, (Math.random() - .5) * 40]), r = t.simulate([b], B, 'osso');
      const target = 1 + Math.floor(Math.random() * f), lab = t.labelDie(sp, r.up[0], target, f == 10 ? 'n' : '');
      assert.strictEqual(lab[r.up[0]], target, 'd' + f + ': a face de cima deve mostrar o número sorteado');
      if (f != 4) { assert.deepStrictEqual(Array.from(lab).sort((a, b) => a - b), Array.from(t.valsOf(f, f == 10 ? 'n' : '')).sort((a, b) => a - b), 'sem números repetidos'); const sums = new Set(); sp.faces.forEach((_, j) => { if (sp.opp[j] > j) sums.add(lab[j] + lab[sp.opp[j]]) }); assert.strictEqual(sums.size, 1, 'faces opostas somam o mesmo valor') }
    }
  }
});
test('física: todos os dados assentam planos, dentro da mesa, em tempo razoável (3 dados juntos)', () => {
  const t = d3(), B = { x0: -6, x1: 6, z0: -4, z1: 4 };
  for (const mat of ['osso', 'pedra', 'metal']) for (const f of [6, 20]) {
    const sp = t.spec(f); for (let i = 0; i < 12; i++) {
      const bs = [0, 1, 2].map(() => t.newBody(f, [Math.random() * 6 - 3, 5 + Math.random() * 3, 3], [(Math.random() - .5) * 8, 3, -11], [(Math.random() - .5) * 40, (Math.random() - .5) * 40, (Math.random() - .5) * 40])), r = t.simulate(bs, B, mat);
      assert.ok(r.end < 10, 'tempo de rolagem limitado'); bs.forEach((b, k) => { const L = r.rec[k][r.rec[k].length - 1], q = L.slice(3); assert.ok(Math.min(...sp.faces.map(fc => qrot(q, fc.n)[1])) <= -.985, 'assentou sobre uma face'); assert.ok(Math.abs(L[0]) <= B.x1 + .5 && L[2] >= B.z0 - .5 && L[2] <= B.z1 + .5 && L[1] < 1.5, 'ficou dentro da mesa') });
      assert.ok(r.ev.length > 0, 'houve impactos para tocar o som');
    }
  }
});
test('rolagens do chat: dados individuais, d100 em dois d10, limite de dados e valores inválidos', () => {
  const t = d3(), v = x => JSON.parse(JSON.stringify(x));
  assert.deepStrictEqual(v(t.parse({ f: 20, n: 17, m: '🎲 Perícia: [3, 17] → 17 +0 = 17', k: 17 }).vals), [3, 17]);
  const p = t.parse({ f: 100, n: 42, m: '🎲 1d100 → [42] = 42' }); assert.deepStrictEqual(v(p.dice), [{ f: 10, kind: 't', t: 40 }, { f: 10, kind: 'u', t: 2 }]);
  assert.deepStrictEqual(v(t.parse({ f: 100, n: 100, m: '[100]' }).dice), [{ f: 10, kind: 't', t: 0 }, { f: 10, kind: 'u', t: 0 }]);
  const g = t.parse({ f: 6, n: 30, m: '🎲 8d6 → [1, 2, 3, 4, 5, 6, 1, 2] = 24' }); assert.strictEqual(g.dice.length, 6); assert.strictEqual(g.extra, 2);
  assert.strictEqual(t.parse({ f: 7, n: 3, m: '[3]' }), null, 'dado sem modelo 3D usa a animação 2D'); assert.strictEqual(t.parse({ f: 20, n: 99, m: '' }), null);
});
test('integração: app chama o dado 3D, mantém o 2D como reserva e sincroniza tremor/flash', () => {
  const idx = rd('index.html'), v5 = rd('v5.js'), sw = rd('sw.js');
  assert.ok(idx.includes("if(window.D3&&D3.take(c))return;const o=E('div');o.id='dice'"), 'rollFx precisa tentar o 3D antes da animação 2D');
  assert.ok(idx.indexOf('if(!fxOn()||c.n==null){SFX.land(cr,fb);return}') < idx.indexOf('D3.take(c)'), 'efeitos desligados continuam sem animação');
  assert.ok(v5.includes('D3.delay'), 'v5 usa o tempo real de pouso'); assert.ok(sw.includes('/dados3d.js'));
  assert.ok(/ld\(a\)\.catch/.test(rd('mapa3d.js')) && rd('mapa3d.js').includes('__threeP'), 'Three.js é carregado uma única vez');
});

function trilha() { const x = base(), el = () => new Proxy(function () {}, { get: (t, k) => k == 'style' ? {} : k == 'classList' ? { toggle() {}, add() {}, remove() {} } : k in t ? t[k] : () => el(), set: () => true, apply: () => el() }); x.document = { createElement: el, addEventListener() {}, querySelector: () => null, hidden: false }; x.tocar = () => {}; vm.createContext(x); vm.runInContext(rd('susto.js'), x); return x.TRILHA }
test('trilha sonora: eventos aleatórios dentro dos limites, sem repetir padrão e com controles', () => {
  const T = trilha(); assert.ok(T && T.on() === true && Math.abs(T.vol() - .3) < 1e-9 && T.mood() === 'suspense', 'liga por padrão, volume baixo');
  assert.deepStrictEqual(Object.keys(T.MOODS), ['suspense', 'porao', 'sussurros']);
  for (const m of Object.keys(T.MOODS)) { const g = T.MOODS[m].gap, seen = new Set(); for (let i = 0; i < 300; i++) { const e = T.__t.pick(m, Math.random); assert.ok(e.espera >= g[0] && e.espera <= g[1] && e.pan >= -.8 && e.pan <= .8 && T.__t.NOTES.includes(e.nota)); seen.add(e.tipo) } assert.ok(seen.size >= 3, m + ' deve variar os eventos') }
  const only = new Set(); for (let i = 0; i < 200; i++) only.add(T.__t.pick('porao', Math.random).tipo); assert.ok(only.has('drip') && only.has('creak'), 'porão tem pingos e rangidos');
});
