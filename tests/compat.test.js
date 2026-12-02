// v9.2 · Compatibilidade (mobile/desktop, navegadores com recursos bloqueados ou ausentes) e vazamentos conhecidos.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const pub = path.join(__dirname, '..', 'public'), rd = f => fs.readFileSync(path.join(pub, f), 'utf8');
const idx = rd('index.html');
const shimSrc = /<head><meta charset="utf-8"><script>([\s\S]*?)<\/script>/.exec(idx)[1];
const run = win => { const w = Object.assign({ addEventListener() {}, removeEventListener() {} }, win); w.window = w; vm.runInNewContext(shimSrc, w); return w };

test('o script de compatibilidade é o PRIMEIRO do <head> (roda antes do app)', () => {
  assert.ok(idx.indexOf('<script>') === idx.indexOf('<head><meta charset="utf-8">') + '<head><meta charset="utf-8">'.length, 'primeiro script do documento');
  assert.ok(idx.indexOf('w.OPAC=function') < idx.indexOf('const LP=['), 'antes do código principal');
});

test('localStorage que LANÇA SecurityError (bloqueado): cai para memória e o app não quebra', () => {
  const blocked = {}; Object.defineProperty(blocked, 'localStorage', { configurable: true, get() { throw new Error('SecurityError') } });
  const w = run(blocked), ls = w.localStorage;
  assert.equal(w.__memStorage, true);
  ls.setItem('cls_t', 'abc'); assert.equal(ls.getItem('cls_t'), 'abc'); assert.equal(ls.getItem('nao'), null);
  ls.cls_fx = '0'; assert.equal(ls.cls_fx, '0', 'acesso por propriedade (localStorage.cls_fx) também funciona');
  assert.equal(ls.cls_snd, undefined, 'chave inexistente = undefined, como no navegador');
  ls.removeItem('cls_t'); assert.equal(ls.getItem('cls_t'), null); assert.equal(ls.length, 1);
});

test('localStorage CHEIO (setItem lança QuotaExceeded): também cai para memória', () => {
  const cheio = { getItem: () => null, setItem() { throw new Error('QuotaExceededError') }, removeItem() {} };
  const w = run({ localStorage: cheio }); assert.equal(w.__memStorage, true);
  w.localStorage.setItem('a', '1'); assert.equal(w.localStorage.getItem('a'), '1');
});

test('localStorage normal NÃO é substituído', () => {
  const mem = {}, ok = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v) }, removeItem: k => { delete mem[k] } };
  const w = run({ localStorage: ok }); assert.ok(!w.__memStorage); assert.equal(w.localStorage, ok);
});

test('AudioContext único e compartilhado (Safari/iOS limita a ~4 contextos)', () => {
  let n = 0; class AC { constructor() { n++; this.state = 'suspended' } resume() { this.state = 'running'; return Promise.resolve() } }
  const w = run({ localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, AudioContext: AC });
  const a = w.OPAC(), b = w.OPAC(), c = w.OPAC(); assert.equal(n, 1); assert.ok(a === b && b === c);
  assert.equal(run({}).OPAC(), null, 'sem suporte a áudio: devolve null, sem lançar');
  // os módulos usam o compartilhado (susto.js fica separado de propósito: ele suspende/retoma o próprio contexto)
  assert.ok(!/new\s*\(?\s*window\.AudioContext/.test(rd('dados3d.js') + rd('v5.js')) && !/new AudioContext/.test(idx));
  assert.ok(idx.includes('ac=window.OPAC()') && rd('dados3d.js').includes('window.OPAC()') && rd('v5.js').includes('window.OPAC()'));
});

test('envio de arquivos: revoga blob URLs e só usa WebP se o navegador consegue codificar', () => {
  assert.ok(idx.includes('URL.revokeObjectURL(u);const s=Math.min') && idx.includes("i.onerror=()=>{URL.revokeObjectURL(u)"), 'foto enviada não fica na memória');
  assert.ok(idx.includes('WEBP?\'image/webp\':f.type==\'image/png\'?\'image/png\':\'image/jpeg\'') && idx.includes("toDataURL('image/webp')"), 'Safari antigo não gera WebP');
  assert.ok(idx.includes("setTimeout(()=>URL.revokeObjectURL(a.href),30000)"), 'backup baixado também é liberado');
});

test('api(): tempo limite + mensagem clara; SSE tolera mensagem malformada e reconecta ao voltar para a aba', () => {
  assert.ok(idx.includes('new AbortController()') && idx.includes("e.name=='AbortError'") && idx.includes('timeout:to=25000'));
  assert.ok(idx.includes('let d;try{d=JSON.parse(e.data)}catch(x){return}'), 'JSON ruim do servidor não gera erro');
  assert.ok(idx.includes('ES.readyState===2)connect()'), 'volta para a aba e a conexão tinha caído: reconecta');
});

test('copiar o link do convite funciona sem navigator.clipboard (http/WebView) e se a permissão for negada', async () => {
  const src = rd('perfil.js'), m = /window\.copiar=t=>\{[\s\S]*?\n[^\n]*Promise\.reject\(new Error\('sem área de transferência'\)\)\};/.exec(src); assert.ok(m, 'helper copiar existe');
  const mk = nav => { const doc = { createElement: () => ({ style: {}, setAttribute() {}, select() {}, setSelectionRange() {}, remove() {}, set value(v) { doc.copied = v } }), body: { appendChild() {} }, execCommand: () => true }; const w = { navigator: nav, document: doc, Promise }; w.window = w; vm.runInNewContext(m[0], w); return { w, doc } };
  const a = mk({}); await a.w.copiar('https://x'); assert.equal(a.doc.copied, 'https://x', 'sem clipboard: usa execCommand');
  const b = mk({ clipboard: { writeText: () => Promise.reject(new Error('negado')) } }); await b.w.copiar('https://y'); assert.equal(b.doc.copied, 'https://y', 'permissão negada: plano B');
  let ok = ''; const c = mk({ clipboard: { writeText: t => { ok = t; return Promise.resolve() } } }); await c.w.copiar('https://z'); assert.equal(ok, 'https://z');
  assert.ok(!/navigator\.clipboard\.writeText\(location\.origin\)/.test(src), 'chamada direta (que quebrava) removida');
});

test('service worker: instalação resiliente (um arquivo que falha não cancela o cache)', () => {
  const sw = rd('sw.js'); assert.ok(sw.includes('Promise.all(SHELL.map(u => c.add(u).catch(() => {})))') && !sw.includes('c.addAll(SHELL)'));
});

test('responsivo: sem rolagem horizontal causada por animações; dvh no iOS; alvos de toque', () => {
  const css = rd('v8.css');
  assert.ok(css.includes('@supports (overflow:clip){main{overflow-x:clip}}') && css.includes('@supports not (overflow:clip){html,body{overflow-x:hidden}}'));
  assert.ok(/max-height:calc\(100vh - 290px\);max-height:calc\(100dvh - 290px\)/.test(css) && /calc\(100dvh - 32px\)/.test(rd('v7.css')), '100vh do iOS (inclui a barra do Safari) ganha alternativa dvh');
  assert.ok(css.includes('@media(pointer:coarse){.b{min-width:40px}'));
});

test('desempenho: mistura "screen" do círculo removida; canvases de fundo em resolução reduzida e parados no modo leve', () => {
  const css = rd('v8.css'), sr = rd('surreal.js');
  assert.ok(css.includes('#cir,.sx-eye{mix-blend-mode:normal!important}') && css.includes('html.v7-lite #bg,html.v7-lite #fx,html.v7-lite #cir{display:none!important}'));
  assert.ok(sr.includes('D = coarse ? .5 : .65') && sr.includes("classList.contains('lp-open')"));
  assert.ok(idx.includes("hc.contains('v7-lite')") && idx.includes('x.setTransform(BS,0,0,BS,0,0)') && !idx.includes('x.shadowBlur=p.h&&W>700?8:0'), '#bg: sem shadowBlur (caro) e quieto no modo leve/Mesa/leitor');
  assert.ok(/#bg\{position:fixed;inset:0;width:100%;height:100%/.test(idx), 'CSS estica o canvas reduzido');
});
