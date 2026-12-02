'use strict';
// Bloco 2 (v8.3): sincronização em tempo real e permissões do mapa. Sobe um servidor real numa pasta temporária.
const test = require('node:test'), assert = require('node:assert'), { spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const PORT = 4100 + Math.floor(Math.random() * 90), BASE = 'http://127.0.0.1:' + PORT, DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'op-'));
let srv;
const api = async (p, o = {}, tk) => { const r = await fetch(BASE + p, { ...o, headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: 'Bearer ' + tk } : {}) } }); return { st: r.status, j: await r.json() } };
const login = (name, pass, mode) => api('/api/login', { method: 'POST', body: JSON.stringify({ name, pass, mode }) }).then(r => r.j.token);
const sse = (tk, cid, sink) => new Promise(ok => { const q = http.get(BASE + '/api/events?t=' + tk + '&c=' + cid, r => { r.setEncoding('utf8'); r.on('data', d => String(d).split('\n\n').forEach(b => { if (b.startsWith('data: ')) sink.push(JSON.parse(b.slice(6))) })); ok(q) }) });
const wait = (f, ms = 1500) => new Promise((ok, no) => { const t0 = Date.now(), i = setInterval(() => { const v = f(); if (v) { clearInterval(i); ok(v) } else if (Date.now() - t0 > ms) { clearInterval(i); no(new Error('timeout')) } }, 20) });
const ops = (tk, o, cid) => api('/api/ops', { method: 'POST', body: JSON.stringify({ ops: o, cid }) }, tk);

test('mestre → jogador em tempo real (mv, mapa, objeto, mapa ativo) e permissões', async () => {
  srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, DATA_DIR: DIR, GM_PASSWORD: 'mestre1' }, stdio: 'ignore' });
  await wait(async () => 0, 10).catch(() => {}); await new Promise(r => setTimeout(r, 700));
  const gm = await login('Mestre', 'mestre1', 'mestre'), pl = await login('Agente', 'senha1', 'jogador'), got = [];
  const q = await sse(pl, 'cp', got);
  const map = { id: 'm1', n: 'Porão', tp: 'Mapa tático', gs: 40, tk: [{ id: 't1', n: 'Zed', x: 100, y: 100, c: '#fff', mv: 'Jogadores', v: 'Todos' }, { id: 't2', n: 'Segredo', x: 50, y: 50, c: '#000', mv: 'Mestre', v: 'Mestre' }], fg: [], mk: [], wl: [], ob: [{ id: 'o1', n: 'Porta', x: 200, y: 200, a: 0, mv: 'Jogadores' }, { id: 'o2', n: 'Cofre', x: 300, y: 300, a: 0, mv: 'Mestre' }] };
  const r1 = await ops(gm, [{ k: 'maps', id: 'm1', v: map }, { k: 'T.ses', v: { on: 0, rod: 1, cena: 1, sess: 1, ini: [], turn: 0, am: 'm1' } }], 'cg');
  assert.strictEqual(r1.j.ops.length, 0, 'o eco de maps/T.* não deve voltar ao remetente (sobrescreveria edições locais)');
  const a = await wait(() => got.find(d => d.ops && d.ops.some(o => o.k === 'maps')));
  const pm = a.ops.find(o => o.k === 'maps').v; assert.strictEqual(pm.n, 'Porão'); assert.ok(!pm.tk.some(t => t.id === 't2'), 'token do mestre não vaza ao jogador');
  assert.ok(got.some(d => d.ops && d.ops.some(o => o.k === 'T.ses' && o.v.am === 'm1')), 'mapa ativo chega ao jogador');
  await ops(gm, [{ k: 'mv', m: 'm1', t: 't1', x: 500, y: 400 }], 'cg');
  const b = await wait(() => got.find(d => d.ops && d.ops.some(o => o.k === 'mv' && o.t === 't1'))); assert.strictEqual(b.ops.find(o => o.k === 'mv').x, 500);
  const seg = await ops(gm, [{ k: 'mv', m: 'm1', t: 't2', x: 9, y: 9 }], 'cg'); assert.ok(seg.j.ops.length === 0);
  assert.ok(!got.some(d => d.ops && d.ops.some(o => o.k === 'mv' && o.t === 't2')), 'movimento de token oculto não é enviado ao jogador');
  await ops(pl, [{ k: 'ob', m: 'm1', o: 'o1', a: 1 }], 'cp'); await ops(pl, [{ k: 'ob', m: 'm1', o: 'o2', a: 1 }], 'cp');
  const st = await api('/api/state', {}, gm); const obs = st.j.maps[0].ob; assert.strictEqual(obs.find(o => o.id === 'o1').a, 1); assert.strictEqual(obs.find(o => o.id === 'o2').a, 0, 'jogador não abre objeto do mestre');
  await ops(pl, [{ k: 'maps', id: 'm1', v: { ...map, n: 'HACK' } }, { k: 'T.ses', v: { am: 'x' } }], 'cp');
  const st2 = await api('/api/state', {}, gm); assert.strictEqual(st2.j.maps[0].n, 'Porão', 'jogador não edita o mapa'); assert.strictEqual(st2.j.ses.am, 'm1');
  const mv = await ops(pl, [{ k: 'mv', m: 'm1', t: 't1', x: 99999, y: -5 }], 'cp'); const st3 = await api('/api/state', {}, gm); assert.deepStrictEqual([st3.j.maps[0].tk[0].x, st3.j.maps[0].tk[0].y], [900, 0], 'limites do tabuleiro');
  q.destroy(); srv.kill();
});
test.after(async () => { try { srv.kill() } catch (e) {} await new Promise(r => setTimeout(r, 400)); try { fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 }) } catch (e) {} });
