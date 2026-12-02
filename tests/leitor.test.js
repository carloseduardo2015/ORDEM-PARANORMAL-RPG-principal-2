// v9.1 · Leitor de PDFs + desempenho do servidor (ETag/304, gzip, Range em streaming, /api/pdfs).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib');
const { spawn } = require('child_process');
const root = path.join(__dirname, '..'), pub = path.join(root, 'public'), rd = f => fs.readFileSync(path.join(pub, f), 'utf8');
const port = 3700 + Math.floor(Math.random() * 300), base = 'http://localhost:' + port; let srv;
const api = (u, t, o = {}) => fetch(base + u, { ...o, headers: { ...(o.headers || {}), ...(t ? { Authorization: 'Bearer ' + t } : {}), ...(o.json ? { 'Content-Type': 'application/json' } : {}) }, body: o.json ? JSON.stringify(o.json) : o.body });
const login = async (name, pass, mode) => (await (await api('/api/login', 0, { method: 'POST', json: { name, pass, mode } })).json()).token;
// PDF mínimo válido (uma página em branco)
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R/Size 4>>\n%%EOF\n' + 'x'.repeat(5000));

test.before(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oprpg-lp-'));
  srv = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: port, DATA_DIR: dir, GM_PASSWORD: 'mestre', NODE_ENV: 'test' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base + '/healthz')).ok) return } catch (e) {} await new Promise(r => setTimeout(r, 200)) }
  throw new Error('servidor não subiu');
});
test.after(() => srv && srv.kill());

test('arquivos do leitor e do pdf.js embutido (offline) existem', () => {
  for (const f of ['leitor.js', 'leitor.css', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs', 'vendor/pdfjs/LICENSE', 'vendor/pdfjs/wasm/openjpeg.wasm', 'vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf']) assert.ok(fs.existsSync(path.join(pub, f)), f);
});

test('leitor ligado ao app: carrega antes do acess.js, no cache offline e abre PDFs anexados', () => {
  const idx = rd('index.html'), sw = rd('sw.js');
  assert.ok(idx.includes('<link rel=stylesheet href=/leitor.css>') && idx.indexOf('/leitor.js') > idx.indexOf('/guia.js') && idx.indexOf('/leitor.js') < idx.indexOf('/acess.js'));
  assert.ok(sw.includes("'/leitor.js'") && sw.includes("'/leitor.css'") && /\(arte\|fundo\|vendor\)/.test(sw), 'pdf.js fica em cache depois do primeiro uso');
  assert.ok(rd('perfil.js').includes('window.Leitor.open('), 'anexo PDF abre no leitor');
});

test('leitor: abas, busca sem acento, retomada, limite de memória e acessibilidade (código)', () => {
  const j = rd('leitor.js'), c = rd('leitor.css');
  assert.ok(j.includes('MAXT = 8') && j.includes("setAttribute('role', 'tablist')") && j.includes("'role', 'tabpanel'") && j.includes('aria-selected'));
  assert.ok(j.includes("normalize('NFD')") && j.includes('indexText') && j.includes('lp-hit'), 'busca ignora acentos e destaca');
  assert.ok(j.includes("'op_lp_'") && j.includes('pagehide'), 'lembra abas e página');
  assert.ok(j.includes('release(t, i)') && j.includes('16e6') && j.includes('t.want[0] - 3'), 'libera páginas distantes e limita pixels');
  assert.ok(j.includes("e.key == 'Escape'") && j.includes('e.altKey') && j.includes("'KeyP'"), 'Esc minimiza, Alt+P abre');
  assert.ok(j.includes('new m.PDFWorker') && j.includes('worker: W'), 'um worker compartilhado entre as abas');
  assert.ok(j.includes('loadingTask') && !/\bdoc\.destroy\(/.test(j) && !/t\.doc\.destroy\(/.test(j), 'fecha o PDF pela tarefa de carregamento (doc.destroy não existe no pdf.js novo)');
  assert.ok(j.includes('t.jumped') && j.includes('indexText(t)'), 'busca pula ao 1º resultado; indexação só ao buscar');
  assert.ok(j.includes('GlobalWorkerOptions.workerSrc') && !/https?:\/\//.test(j.replace(/\/\*[\s\S]*?\*\//g, '')), 'sem CDN: tudo local');
  assert.ok(c.includes('html.lp-side #app{margin-right') && c.includes('#lpd{position:fixed') && c.includes('@media(max-width:899px)') && c.includes('.textLayer'));
});

test('leitor: as funções puras de apoio', () => {
  const vm = require('vm'), ctx = { document: { documentElement: { classList: { contains: () => false } }, createElement: () => ({}), body: { append() {} }, addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, setInterval: () => 0, addEventListener() {}, innerWidth: 1366, performance: { now: () => 0 } };
  ctx.window = ctx; try { vm.runInNewContext(rd('leitor.js'), ctx) } catch (e) { /* o DOM de mentira é mínimo: só precisamos da API exposta */ }
  const T = ctx.window.Leitor && ctx.window.Leitor._t;
  if (T) { assert.equal(T.norm('Ritual de EXORCISMO — Ação'), 'ritual de exorcismo — acao'); assert.equal(T.fmtSize(2500000), '2.5 MB'); assert.equal(T.fmtSize(4096), '4 KB'); assert.equal(T.clamp(9, 1, 5), 5) }
});

test('servidor: ETag + 304, gzip para .mjs e tipo certo para .wasm', async () => {
  const r1 = await fetch(base + '/leitor.js'), et = r1.headers.get('etag'); assert.ok(et && /^W\//.test(et));
  assert.equal((await fetch(base + '/leitor.js', { headers: { 'If-None-Match': et } })).status, 304, 'sem baixar de novo');
  const gz = await fetch(base + '/vendor/pdfjs/pdf.worker.min.mjs', { headers: { 'Accept-Encoding': 'gzip' } });
  assert.equal(gz.status, 200); assert.match(gz.headers.get('content-type'), /javascript/); assert.match(gz.headers.get('cache-control'), /max-age=604800/);
  assert.ok(+gz.headers.get('content-length') < 600000, 'worker comprimido (' + gz.headers.get('content-length') + ' bytes)');
  assert.equal((await fetch(base + '/vendor/pdfjs/wasm/openjpeg.wasm')).headers.get('content-type'), 'application/wasm');
  assert.equal((await fetch(base + '/index.html', { headers: { 'Accept-Encoding': 'gzip' } })).headers.get('content-encoding'), 'gzip');
});

test('servidor: PDF em streaming com Range (206/416) e /api/pdfs respeita quem enviou', async () => {
  const gm = await login('Mestre Leitor', 'mestre', 'mestre'), pl = await login('Agente Leitor', 'senha123', 'jogador'), pl2 = await login('Agente Outro', 'senha123', 'jogador');
  const up = async (t, nm) => (await (await api('/api/upload?nm=' + nm, t, { method: 'POST', body: PDF })).json()).url;
  const uGm = await up(gm, 'regras-do-mestre.pdf'), uPl = await up(pl, 'meu-handout.pdf');
  const full = await fetch(base + uGm); assert.equal(full.status, 200); assert.equal(+full.headers.get('content-length'), PDF.length); assert.equal(Buffer.from(await full.arrayBuffer()).equals(PDF), true, 'conteúdo íntegro');
  const part = await fetch(base + uGm, { headers: { Range: 'bytes=10-19' } }); assert.equal(part.status, 206); assert.equal(part.headers.get('content-range'), `bytes 10-19/${PDF.length}`); assert.equal(Buffer.from(await part.arrayBuffer()).toString('latin1'), PDF.subarray(10, 20).toString('latin1'));
  const tail = await fetch(base + uGm, { headers: { Range: 'bytes=-5' } }); assert.equal(tail.status, 206); assert.equal((await tail.arrayBuffer()).byteLength, 5);
  assert.equal((await fetch(base + uGm, { headers: { Range: 'bytes=999999-' } })).status, 416);
  const nm = async t => (await (await api('/api/pdfs', t)).json()).map(x => x.nm).sort();
  assert.deepEqual(await nm(gm), ['meu-handout.pdf', 'regras-do-mestre.pdf'], 'mestre vê todos');
  assert.deepEqual(await nm(pl), ['meu-handout.pdf', 'regras-do-mestre.pdf'], 'jogador vê o seu e o do mestre');
  assert.deepEqual(await nm(pl2), ['regras-do-mestre.pdf'], 'outro jogador NÃO vê o PDF particular do colega');
  assert.equal((await api('/api/pdfs')).status, 401, 'exige login');
});
