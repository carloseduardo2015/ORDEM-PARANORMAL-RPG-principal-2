'use strict';
// v8.8: envio de PDF/áudio/foto (servidor e componente de anexos) e assistente deslizante.
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const pub = path.join(__dirname, '..', 'public'), rd = f => fs.readFileSync(path.join(pub, f), 'utf8');

test('servidor: PDF com bytes antes do %PDF, limite com mensagem clara (413), formato inválido (415) e Range (206/416)', async () => {
  const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'op8-')), PORT = 4400 + Math.floor(Math.random() * 90), BASE = 'http://127.0.0.1:' + PORT;
  const srv = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT, DATA_DIR: DIR, GM_PASSWORD: 'm1', MAX_UPLOAD_MB: '1' }, stdio: 'ignore' });
  try {
    await new Promise(r => setTimeout(r, 800));
    const login = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Agente', pass: 'senha1', mode: 'jogador' }) }).then(r => r.json()), tk = login.token;
    const up = (buf, type = 'application/pdf') => fetch(BASE + '/api/upload?nm=a', { method: 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': type }, body: buf });
    const pdf = Buffer.concat([Buffer.from('\r\n\r\nlixo antes do cabeçalho\n'), Buffer.from('%PDF-1.4\n' + 'x'.repeat(3000))]);
    const ok = await up(pdf); assert.strictEqual(ok.status, 200, 'PDF com preâmbulo é aceito'); const u = (await ok.json()).url; assert.match(u, /^\/uploads\/\w+\.pdf$/);
    const big = await up(Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(1.6e6, 65)])); assert.strictEqual(big.status, 413); const bj = await big.json(); assert.match(bj.error, /grande demais.*1 MB/, 'mensagem clara, sem derrubar a conexão');
    const bad = await up(Buffer.from('isto não é um arquivo suportado'), 'application/octet-stream'); assert.strictEqual(bad.status, 415);
    const full = await fetch(BASE + u); assert.strictEqual(full.status, 200); assert.strictEqual(full.headers.get('accept-ranges'), 'bytes'); assert.strictEqual((await full.arrayBuffer()).byteLength, pdf.length);
    const r1 = await fetch(BASE + u, { headers: { Range: 'bytes=0-9' } }); assert.strictEqual(r1.status, 206); assert.strictEqual(r1.headers.get('content-range'), `bytes 0-9/${pdf.length}`); assert.strictEqual((await r1.arrayBuffer()).byteLength, 10);
    const r2 = await fetch(BASE + u, { headers: { Range: 'bytes=-5' } }); assert.strictEqual(r2.status, 206); assert.strictEqual(Buffer.from(await r2.arrayBuffer()).toString(), 'xxxxx');
    const r3 = await fetch(BASE + u, { headers: { Range: 'bytes=99999-' } }); assert.strictEqual(r3.status, 416);
  } finally { srv.kill(); await new Promise(r => setTimeout(r, 400)); try { fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 }) } catch (e) {} }
});

test('anexos: botões Foto / PDF / Áudio, vários arquivos, erro de um arquivo não perde os outros', async () => {
  const made = [], toasts = [], E = (t, c, h) => { const o = { tag: t, cls: c, kids: [], append(...a) { this.kids.push(...a) }, dispatchEvent(e) { (this.ev = this.ev || []).push(e.type) }, set innerHTML(v) { this.kids = [] }, get innerHTML() { return '' } }; made.push(o); return o };
  const ctx = { K: { chars: ['P', [['nome', 'Nome'], ['img', 'Img']]], ingr: ['I', [['nome', 'Nome']]] }, V: ['v', 'V', 's', ['Todos', 'Mestre']], E, B: (l, f, c) => { const b = { label: l, onclick: f, cls: c, type: '' }; made.push(b); return b }, ANXV: () => '', Event: class { constructor(t) { this.type = t } }, toast: m => toasts.push(m), matchMedia: () => ({ matches: false }), D: { elems: [] }, esc: s => s };
  let n = 0; ctx.up = async f => { if (/falha/.test(f.name)) throw new Error('Arquivo grande demais'); return '/uploads/f' + (++n) + '.' + f.name.split('.').pop() }; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(rd('wizard.js'), ctx);
  const d = ctx.ANX('[{"u":"/uploads/a.pdf","n":"a.pdf"},{"u":"javascript:x","n":"mau"}]'); assert.deepStrictEqual(JSON.parse(d.value), [{ u: '/uploads/a.pdf', n: 'a.pdf' }], 'ignora endereços inválidos');
  const ins = made.filter(x => x.tag == 'input'); assert.deepStrictEqual(ins.map(i => i.accept), ['image/*', 'application/pdf,.pdf', 'audio/*,.mp3,.m4a,.aac,.ogg,.wav,.webm']); assert.ok(ins.every(i => i.multiple === true && i.hidden === true));
  const pdfIn = ins[1]; pdfIn.files = [{ name: 'um.pdf' }, { name: 'falha.pdf' }, { name: 'dois.pdf' }]; pdfIn.value = 'x'; await pdfIn.onchange();
  const v = JSON.parse(d.value); assert.deepStrictEqual(v.map(x => x.n), ['a.pdf', 'um.pdf', 'dois.pdf']); assert.strictEqual(toasts.length, 1); assert.match(toasts[0], /falha\.pdf.*grande demais/);
  assert.ok(d.ev.includes('wzchange'), 'pré-visualização é avisada'); assert.ok(made.filter(x => x.label && /Foto|PDF|Áudio/.test(x.label)).every(b => b.disabled === false), 'botões liberados ao fim');
  assert.ok(ctx.K.ingr[1].some(f => f[0] == 'anx'), 'Ingredientes tem anexos');
});

test('assistente: etapas deslizantes (rolagem com encaixe), pontos e botões', () => {
  const w = rd('wizard.js'), css = rd('v8.css');
  assert.ok(w.includes("track.addEventListener('scroll'") && w.includes("track.scrollTo({ left: x") && w.includes('wz-dots') && w.includes('Deslize para mudar de etapa'));
  assert.ok(/\.wz-track\{[^}]*scroll-snap-type:x mandatory/.test(css) && /\.wz-pane[^{]*\{[^}]*scroll-snap-align:start/.test(css) && css.includes('.wz-dots{display:flex}'));
  assert.ok(!w.includes('p.hidden = n > 0'), 'todas as etapas ficam na trilha (nada escondido)');
});
