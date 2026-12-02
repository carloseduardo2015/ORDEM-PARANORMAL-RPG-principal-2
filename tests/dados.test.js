// v9.2 · Segurança dos dados: banco corrompido, nuvem (Supabase) fora do ar, gravação sob carga, sessões vencidas.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const { spawn } = require('child_process');
const root = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
let nextPort = 4100 + Math.floor(Math.random() * 400); const procs = [], servers = [];
test.after(() => { procs.forEach(p => p.kill()); servers.forEach(s => s.close()) });

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'oprpg-d-'));
const start = async (env = {}) => { const port = nextPort++, dir = env.DATA_DIR || tmp();
  const p = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: port, DATA_DIR: dir, GM_PASSWORD: 'mestre', NODE_ENV: 'test', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); procs.push(p);
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d);
  const base = 'http://localhost:' + port;
  for (let i = 0; i < 100; i++) { try { if ((await fetch(base + '/healthz')).ok) return { base, dir, p, log: () => log } } catch (e) {} await sleep(150) }
  throw new Error('servidor não subiu: ' + log) };
const stop = p => new Promise(r => { p.once('exit', r); p.kill('SIGTERM') });
const api = (b, u, t, o = {}) => fetch(b + u, { method: o.method || (o.json ? 'POST' : 'GET'), headers: { ...(t ? { Authorization: 'Bearer ' + t } : {}), ...(o.json ? { 'Content-Type': 'application/json' } : {}) }, body: o.json ? JSON.stringify(o.json) : undefined });
const login = async (b, name, mode = 'jogador', pass = 'senha123') => (await (await api(b, '/api/login', 0, { json: { name, pass, mode } })).json()).token;
const readDb = dir => JSON.parse(fs.readFileSync(path.join(dir, 'db.json'), 'utf8'));

// Supabase de mentira (tabela kv): guarda os registros e deixa ligar/desligar falhas
const mockSb = async () => { const M = { rows: {}, fail: false, posts: [], port: 0 };
  const srv = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
    if (M.fail) { res.writeHead(500); return res.end('indisponível') }
    const u = new URL(req.url, 'http://x');
    if (req.method === 'GET') { const m = /^eq\.(.*)$/.exec(u.searchParams.get('id') || ''); res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(m && M.rows[m[1]] !== undefined ? [{ v: M.rows[m[1]] }] : [])) }
    if (req.method === 'POST') { const o = JSON.parse(b); M.rows[o.id] = o.v; if (o.id === 'db') M.posts.push({ rev: o.v.rev, users: Object.keys(o.v.users || {}).length }); res.writeHead(201); return res.end() }
    res.writeHead(404); res.end() }) });
  await new Promise(r => srv.listen(0, r)); M.port = srv.address().port; M.url = 'http://localhost:' + M.port; servers.push(srv); return M };

test('banco local corrompido: usa o backup e GUARDA o arquivo ruim (antes recomeçava do zero e apagava tudo)', async () => {
  const a = await start(), t = await login(a.base, 'Agente Um'); assert.ok(t);
  await sleep(700); await stop(a.p);                                   // salvou db.json
  const good = fs.readFileSync(path.join(a.dir, 'db.json'), 'utf8'); fs.writeFileSync(path.join(a.dir, 'db.json.bak'), good);
  fs.writeFileSync(path.join(a.dir, 'db.json'), '{"users":{"x":{"name":"cort');   // simula arquivo cortado
  const b = await start({ DATA_DIR: a.dir });
  assert.ok(await login(b.base, 'Agente Um'), 'a conta foi recuperada do backup (senha igual entra)');
  assert.ok(fs.readdirSync(a.dir).some(f => /^db\.corrupt-\d+\.json$/.test(f)), 'arquivo corrompido preservado para análise');
  assert.match(b.log(), /recuperada de db\.json\.bak/);
});

test('banco corrompido e sem backup: sobe vazio, mas o arquivo ruim é guardado', async () => {
  const dir = tmp(); fs.writeFileSync(path.join(dir, 'db.json'), 'lixo{{{');
  const s = await start({ DATA_DIR: dir });
  assert.equal((await api(s.base, '/healthz')).status, 200);
  assert.ok(fs.readdirSync(dir).some(f => f.startsWith('db.corrupt-')), 'guardado');
});

test('gravação contínua: com ações a cada 150 ms o disco é atualizado mesmo SEM pausa (antes só salvava quando parava)', async () => {
  const s = await start(), t = await login(s.base, 'Mestre Carga', 'mestre', 'mestre'); await sleep(900);
  const rev0 = readDb(s.dir).rev, t0 = Date.now(); let sent = 0, seen = rev0;
  while (Date.now() - t0 < 6500) { await api(s.base, '/api/ops', t, { json: { ops: [{ k: 'chat', v: { m: 'msg ' + sent } }], cid: 'x' } }); sent++; await sleep(150);
    if (Date.now() - t0 > 5200) { try { seen = Math.max(seen, readDb(s.dir).rev) } catch (e) {} } }
  assert.ok(sent > 30 && seen > rev0, `rev no disco subiu de ${rev0} para ${seen} ENQUANTO as ações continuavam (${sent} enviadas)`);
});

test('sessões vencidas são removidas e uma sessão em uso renova (expira por inatividade)', async () => {
  const dir = tmp(), a = await start({ DATA_DIR: dir }), t = await login(a.base, 'Agente Sessao'); await sleep(700); await stop(a.p);
  const d = readDb(dir), old = Date.now() - 40 * 864e5; d.sess.velha1 = { u: 'x', t: old }; d.sess.velha2 = { u: 'y', t: old };
  const tk = d.sess[t]; tk.t = Date.now() - 5 * 864e5;                         // sessão de 5 dias, ainda válida
  fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify(d));
  const b = await start({ DATA_DIR: dir }); await sleep(900);
  assert.equal((await api(b.base, '/api/state', t)).status, 200, 'sessão válida continua entrando');
  await sleep(900); const e = readDb(dir);
  assert.ok(!e.sess.velha1 && !e.sess.velha2, 'vencidas removidas do banco');
  assert.ok(Date.now() - e.sess[t].t < 60000, 'sessão usada foi renovada (não expira por data de login)');
});

test('nuvem FORA DO AR no boot: modo seguro, nada é enviado; quando volta, a campanha da nuvem NÃO é apagada', async () => {
  const M = await mockSb(); M.rows.db = { users: { c1: { id: 'c1', name: 'Veterana da Nuvem', role: 'jogador', hash: 'h', salt: 's' } }, S: { C: {}, maps: [], chat: [], log: [] }, sess: {}, up: {}, cfg: { reg: 1 }, rev: 50 };
  M.fail = true;
  const s = await start({ SUPABASE_URL: M.url, SUPABASE_KEY: 'k', SB_RETRY_MS: 250, SB_PUSH_MS: 100 });
  assert.match(s.log(), /MODO SEGURO/);
  const t = await login(s.base, 'Agente Novo'); await sleep(800);
  assert.equal(M.posts.length, 0, 'durante a queda NADA foi enviado à nuvem');
  assert.equal(M.rows.db.rev, 50, 'a campanha da nuvem continua intacta');
  M.fail = false; await sleep(1500);                                            // a nuvem volta; o servidor tenta de novo
  assert.match(s.log(), /dados carregados do banco/);
  assert.ok(M.rows.db.users.c1, 'usuária da nuvem preservada');
  const st = await (await api(s.base, '/api/admin/stats', await login(s.base, 'Admin', 'admin', 'mestre'))).json();
  assert.ok(st.users >= 1 && st.rev >= 50, 'servidor passou a usar a campanha da nuvem');
});

test('nuvem: gravações em fila única e em ordem (a mais nova sempre vence)', async () => {
  const M = await mockSb(), s = await start({ SUPABASE_URL: M.url, SUPABASE_KEY: 'k', SB_PUSH_MS: 150 }); await sleep(500);
  const t = await login(s.base, 'Mestre Fila', 'mestre', 'mestre');
  for (let i = 0; i < 25; i++) { await api(s.base, '/api/ops', t, { json: { ops: [{ k: 'chat', v: { m: 'n' + i } }], cid: 'x' } }); await sleep(40) }
  await sleep(1500);
  const revs = M.posts.map(p => p.rev); assert.ok(revs.length >= 1 && revs.length < 25, 'enviadas ' + revs.length + ' vezes (agrupadas, não 25)');
  assert.deepEqual(revs, [...revs].sort((a, b) => a - b), 'sempre em ordem crescente: nenhuma versão antiga sobrescreve a nova');
  assert.equal(revs[revs.length - 1], readDb(s.dir).rev, 'a última enviada é a mais recente');
});
