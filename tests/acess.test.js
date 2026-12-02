// v9.0 · Acessibilidade: funções puras do acess.js, preferências e ligação com o restante do app (sem navegador).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const pub = path.join(__dirname, '..', 'public'), rd = f => fs.readFileSync(path.join(pub, f), 'utf8');

// Navegador mínimo de mentira: o bastante para o acess.js iniciar e expor window.A11Y
function boot() {
  const store = {};
  const mkEl = tag => {
    const cls = new Set(), at = {}, el = {
      tagName: String(tag).toUpperCase(), nodeType: 1, children: [], dataset: {}, style: {}, textContent: '', tabIndex: -1,
      classList: { toggle: (c, f) => { (f === undefined ? !cls.has(c) : f) ? cls.add(c) : cls.delete(c) }, contains: c => cls.has(c), add: c => cls.add(c), remove: c => cls.delete(c) },
      setAttribute: (k, v) => { at[k] = String(v) }, getAttribute: k => (k in at ? at[k] : null), removeAttribute: k => { delete at[k] }, hasAttribute: k => k in at,
      append(...n) { this.children.push(...n) }, prepend(...n) { this.children.unshift(...n) }, addEventListener() {},
      querySelector: () => null, querySelectorAll: () => [], closest: () => null
    };
    el.__cls = cls; el.__at = at; return el;
  };
  const html = mkEl('html'), body = mkEl('body');
  const document = { documentElement: html, body, createElement: mkEl, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
  const ctx = {
    document, console, setTimeout, clearTimeout, setInterval: () => 0, requestAnimationFrame: () => 0, addEventListener() {},
    matchMedia: () => ({ matches: false }), MutationObserver: class { observe() {} },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } }
  };
  ctx.window = ctx; vm.runInNewContext(rd('acess.js'), ctx, { filename: 'acess.js' });
  return { A: ctx.window.A11Y, html, body, store, ctx };
}

test('acess.js inicia e expõe a API', () => {
  const { A, body } = boot();
  assert.ok(A && typeof A.say == 'function' && typeof A.setP == 'function' && A.__t);
  assert.ok(body.children.some(c => c.className == 'skip' && c.textContent == 'Pular para o conteúdo'), 'link de pular para o conteúdo');
  assert.ok(body.children.some(c => c.id == 'live' && c.getAttribute('aria-live') == 'polite'), 'região ao vivo');
});

test('nomes acessíveis para botões só com ícone', () => {
  const { btnName } = boot().A.__t;
  assert.equal(btnName('✕', ''), 'Remover'); assert.equal(btnName('×', ''), 'Fechar'); assert.equal(btnName('🎲', ''), 'Dados');
  assert.equal(btnName('✕', 'Excluir mapa'), 'Excluir mapa', 'title tem prioridade');
  assert.equal(btnName('Salvar', ''), '', 'botão com texto não ganha nome extra');
  assert.equal(btnName('🦄', ''), '', 'símbolo desconhecido não inventa nome');
});

test('mapa sem mouse: movimento respeita passo e limites', () => {
  const { kbMove } = boot().A.__t;
  assert.deepEqual({ ...kbMove({ x: 100, y: 100 }, 'right', 2, 40) }, { x: 180, y: 100 });
  assert.deepEqual({ ...kbMove({ x: 100, y: 100 }, 'up', 1, 40) }, { x: 100, y: 60 });
  assert.deepEqual({ ...kbMove({ x: 20, y: 20 }, 'left', 1, 40) }, { x: 20, y: 20 }, 'não sai pela esquerda');
  assert.deepEqual({ ...kbMove({ x: 880, y: 540 }, 'down', 3, 40) }, { x: 880, y: 540 }, 'não sai por baixo');
  assert.deepEqual({ ...kbMove({ x: 100, y: 100 }, 'xx', 1, 40) }, { x: 100, y: 100 }, 'direção inválida não move');
});

test('mapa sem mouse: descrição fala em colunas, linhas e direções', () => {
  const { describe, cell, rel } = boot().A.__t;
  const A = { id: 1, n: 'Ana', x: 60, y: 60 }, Bk = { id: 2, n: 'Bruno', x: 180, y: 100 };
  const m = { gs: 40, n: 'Porão', tk: [A, Bk], ob: [{ n: 'Porta', x: 20, y: 20, a: 0 }], fg: [{}] };
  assert.deepEqual({ ...cell(m, A) }, { c: 2, l: 2 });
  assert.equal(rel(m, A, A), 'na mesma casa');
  assert.equal(rel(m, A, Bk), '1 casa ao sul e 3 casas a leste');
  const t = describe(m, A).join('\n');
  assert.ok(t.includes('22 colunas por 14 linhas') && t.includes('Token Bruno: coluna 5, linha 3') && t.includes('Objeto Porta (fechado)') && t.includes('1 área(s) de névoa'), t);
});

test('preferências: tamanho, contraste e "reduzir animações" (com restauração)', () => {
  const { A, html, store } = boot();
  A.setP({ big: 1 }); assert.ok(html.__cls.has('a11y-big') && !html.__cls.has('a11y-xl'));
  A.setP({ big: 2, hc: 1 }); assert.ok(html.__cls.has('a11y-xl') && html.__cls.has('a11y-hc') && !html.__cls.has('a11y-big'));
  store.cls_fx = '1'; A.setCalm(true);
  assert.ok(html.__cls.has('a11y-calm')); assert.equal(store.cls_fx, '0', 'efeitos do app desligados');
  A.setCalm(false);
  assert.ok(!html.__cls.has('a11y-calm')); assert.equal(store.cls_fx, '1', 'valor anterior devolvido');
  delete store.cls_fx; A.setCalm(true); A.setCalm(false); assert.ok(!('cls_fx' in store), 'sem valor anterior, a chave some');
});

test('ligação com o app: arquivos carregados por último, no cache offline e com estilos', () => {
  const idx = rd('index.html'), sw = rd('sw.js'), css = rd('acess.css');
  assert.ok(idx.includes('<link rel=stylesheet href=/acess.css>') && idx.indexOf('/acess.css') > idx.indexOf('/v8.css'));
  assert.ok(idx.indexOf('<script src=/acess.js></script>') > idx.indexOf('<script src=/guia.js></script>'), 'acess.js carrega por último');
  assert.ok(sw.includes("'/acess.js'") && sw.includes("'/acess.css'"));
  for (const c of ['.sr{', '.skip', 'a11y-big', 'a11y-xl', 'a11y-hc', 'a11y-calm', '.kb-pad', '.kb-btn', ':focus-visible']) assert.ok(css.includes(c), c);
  assert.equal((css.match(/{/g) || []).length, (css.match(/}/g) || []).length, 'chaves balanceadas');
});

test('janelas: Esc fecha, foco fica preso e toast não é lido em dobro', () => {
  const js = rd('acess.js');
  assert.ok(js.includes("e.key != 'Escape'") && js.includes("d.id == 'gal'"), 'Esc fecha galeria e janela');
  assert.ok(js.includes("n.removeAttribute('role')"), 'toast sem role próprio (região única)');
  assert.ok(js.includes("e.key != 'Tab'") && js.includes("setAttribute('aria-modal', 'true')"));
});

test('v9.0.1: Mesa abre para mestre/admin com o 3D ainda não iniciado (T nulo)', () => {
  const m = rd('mapa3d.js');
  assert.ok(!/const upd = \(\) => \{ T\.opt =/.test(m), 'upd não pode gravar em T.opt sem checar T');
  assert.ok(m.includes('OPT = {') && m.includes('if (T) T.opt = OPT') && m.includes('T.opt || OPT || {}'), 'opções guardadas fora do T');
  assert.ok(m.indexOf('const upd') < m.indexOf('if (!T) init()'), 'o painel é criado antes do init(): foi o que quebrava');
});

test('v9.0.1: imagem anexada abre ampliada no app, com Fechar/Esc e sem link cru em outra aba', () => {
  const pf = rd('perfil.js'), css = rd('v8.css'), ac = rd('acess.js');
  assert.ok(pf.includes('class=zv') && pf.includes("id='zoomv'") && pf.includes("e.key=='Escape'") && pf.includes("B('Fechar',close)"));
  assert.ok(pf.includes('e.preventDefault();open(a)'), 'clique normal não navega para o arquivo');
  assert.ok(css.includes('#zoomv{') && ac.includes("getElementById('zoomv')"), 'estilo e foco preso');
});

test('v9.0.1: com animações desligadas o resultado do dado aparece num aviso', () => {
  assert.ok(rd('acess.js').includes("LS('cls_fx') === '0'") && rd('acess.js').includes('window.toast('));
});

test('v9.0.2: PDF anexado abre dentro do app (iframe), com Baixar e aviso quando o aparelho não exibe PDF', () => {
  const pf = rd('perfil.js'), css = rd('v8.css');
  assert.ok(pf.includes('class="zv zp"') && !/📄 <a href="\$\{u\}" target=_blank/.test(pf), 'PDF não é mais link cru em outra aba');
  assert.ok(pf.includes("E('iframe')") && pf.includes('navigator.pdfViewerEnabled===false') && pf.includes("'Baixar'") && pf.includes("setAttribute('download'"));
  assert.ok(css.includes('#zoomv .zpf{'), 'estilo do PDF');
});

test('v9.0.2: Mesa limpa (sem grão/vinheta sobre o mapa) e dado 3D acima do mapa em tela cheia', () => {
  const css = rd('v8.css'), ac = rd('acess.js');
  assert.ok(/\.m3d::after\{display:none!important\}/.test(css), 'grão e vinheta do mapa 3D desligados');
  assert.ok(css.includes('html.mesa-limpa body::before') && css.includes('html.mesa-limpa #bg') && css.includes('html.mesa-limpa::after'));
  assert.ok(ac.includes("classList.toggle('mesa-limpa'") && ac.includes("D.mod == 'mesa'"));
  const z = id => +new RegExp('body\\.m3lock #' + id + '\\{z-index:(\\d+)\\}').exec(css)[1], mapa = +/\.m3f\{position:fixed;inset:0;z-index:(\d+)/.exec(css)[1];
  assert.ok(z('d3c') > mapa && z('d3o') > z('d3c'), 'dado 3D (' + z('d3c') + '/' + z('d3o') + ') acima do mapa (' + mapa + ')');
});
