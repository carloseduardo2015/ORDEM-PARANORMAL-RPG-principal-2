// Testes de fumaça: sobem o servidor com dados temporários e conferem o que mais quebra ao mexer no projeto.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawn } = require('child_process');
const root = path.join(__dirname, '..'), pub = path.join(root, 'public'), port = 3200 + Math.floor(Math.random() * 500);
const base = 'http://localhost:' + port; let srv;
const post = (u, b, t) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: JSON.stringify(b) });

test.before(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oprpg-'));
  srv = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: port, DATA_DIR: dir, GM_PASSWORD: 'mestre', NODE_ENV: 'test' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base + '/')).ok) return } catch (e) {} await new Promise(r => setTimeout(r, 200)) }
  throw new Error('servidor não subiu');
});
test.after(() => srv && srv.kill());

test('todo JavaScript do cliente tem sintaxe válida', () => {
  for (const f of fs.readdirSync(pub).filter(f => f.endsWith('.js'))) assert.doesNotThrow(() => new vm.Script(fs.readFileSync(path.join(pub, f), 'utf8'), { filename: f }), f);
});
test('CSS com chaves balanceadas', () => {
  for (const f of fs.readdirSync(pub).filter(f => f.endsWith('.css'))) { const s = fs.readFileSync(path.join(pub, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); assert.equal((s.match(/{/g) || []).length, (s.match(/}/g) || []).length, f) }
});
test('index.html carrega todas as camadas e todas existem no servidor', async () => {
  const html = await (await fetch(base + '/')).text(), refs = [...html.matchAll(/(?:href|src)=["']?(\/[\w./-]+\.(?:css|js))(?=["'\s>])/g)].map(m => m[1]);
  for (const need of ['/v5.css', '/v6.css', '/v7.css', '/v5.js', '/susto.js', '/v6.js', '/v7.js', '/v8.css', '/mapa3d.js', '/guia.js', '/wizard.js', '/dados3d.js']) assert.ok(refs.includes(need), 'falta ' + need);
  for (const r of refs) assert.equal((await fetch(base + r)).status, 200, r);
});
test('os 9 fundos existem como .jpg e são imagens', async () => {
  for (let k = 1; k <= 9; k++) { const r = await fetch(`${base}/fundo/f${k}.jpg`); assert.equal(r.status, 200, 'f' + k); assert.match(r.headers.get('content-type') || '', /image\/jpeg/, 'f' + k) }
});
test('service worker lista os arquivos novos', () => {
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8'); for (const f of ['/v5.js', '/susto.js', '/v6.js', '/v7.js', '/v7.css', '/v8.css', '/mapa3d.js', '/guia.js']) assert.ok(sw.includes(f), f);
});
test('login, efeito com alvo/atraso e estado "pronto" só para o mestre', async () => {
  const gm = (await (await post('/api/login', { name: 'Mestre', pass: 'mestre', mode: 'mestre' })).json()).token;
  const pl = (await (await post('/api/login', { name: 'Agente Teste', pass: 'senha1', mode: 'jogador' })).json()).token;
  assert.ok(gm && pl);
  const r = await (await post('/api/ops', { ops: [{ k: 'fx', v: { t: 'susto', to: ['Agente Teste'], dl: 99999, lv: 9, an: 1 } }], cid: 'x' }, gm)).json();
  const v = r.ops[0].v; assert.deepEqual(v.to, ['Agente Teste']); assert.equal(v.dl, 60000); assert.equal(v.lv, 3); assert.equal(v.an, 1);
  assert.equal((await post('/api/ops', { ops: [{ k: 'fx', v: { t: 'susto' } }], cid: 'x' }, pl)).status === 200 ? (await (await post('/api/ops', { ops: [{ k: 'fx', v: { t: 'susto' } }], cid: 'x' }, pl)).json()).ops.length : 0, 0, 'jogador não pode disparar efeitos');
  assert.equal((await post('/api/rdy', { a: 1, v: 1, p: 0, cid: 'y' }, pl)).status, 200);
  assert.equal((await fetch(base + '/api/rdy', { headers: { Authorization: 'Bearer ' + pl } })).status, 403);
  const snap = await (await fetch(base + '/api/rdy', { headers: { Authorization: 'Bearer ' + gm } })).json(); assert.equal(snap['Agente Teste'].a, 1);
});

test('arte do Bloco 1: SVGs bem formados, olho 400x240, elementos e crachás presentes', () => {
  const dir = path.join(pub, 'arte');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) { const s = fs.readFileSync(path.join(dir, f), 'utf8'); assert.match(s, /^<svg[\s>]/, f); assert.ok(s.trimEnd().endsWith('</svg>'), f); assert.equal((s.match(/<svg/g) || []).length, 1, f) }
  assert.match(fs.readFileSync(path.join(dir, 'olho.svg'), 'utf8'), /viewBox="0 0 400 240"/);
  for (const n of ['sangue', 'morte', 'energia', 'conhecimento', 'medo', 'sombra', 'av-agente', 'av-mestre', 'av-admin']) assert.ok(fs.existsSync(path.join(dir, n + '.svg')), n);
});
test('regra de campos não pinta o <main> (que tem a classe .in)', () => {
  assert.match(fs.readFileSync(path.join(pub, 'op.css'), 'utf8'), /\.in:not\(main\)\{/);
});
test('arte do Bloco 1 (v8.2): selo, círculo, hero e ícones deixaram de ser vetor chapado', () => {
  const dir = path.join(pub, 'arte');
  for (const n of ['selo', 'circulo', 'hero']) {
    const s = fs.readFileSync(path.join(dir, n + '.svg'), 'utf8');
    assert.match(s, /<feTurbulence/, n + ' sem textura de material');
    assert.match(s, /<feDiffuseLighting/, n + ' sem relevo iluminado');
  }
  assert.match(fs.readFileSync(path.join(dir, 'hero.svg'), 'utf8'), /preserveAspectRatio="xMaxYMid slice"/);
  for (const [n, px] of [['icon-192', 192], ['icon-512', 512]]) {
    const b = fs.readFileSync(path.join(dir, n + '.png'));
    assert.strictEqual(b.subarray(1, 4).toString(), 'PNG', n);
    assert.strictEqual(b.readUInt32BE(16), px, n + ' largura'); assert.strictEqual(b.readUInt32BE(20), px, n + ' altura');
    assert.ok(b.length > 20000, n + ' parece ícone liso');
  }
});
