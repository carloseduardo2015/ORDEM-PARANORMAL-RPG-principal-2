'use strict';
// Bloco 4A (v8.5): etapas do assistente, galeria, anexos de Ingredientes e elementos personalizados.
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const pub = path.join(__dirname, '..', 'public');
const V = ['v', 'Visibilidade', 's', ['Todos', 'Mestre']];
const mkK = () => ({
  chars: ['Personagens', [['nome', 'Nome'], ['img', 'Imagem (URL)'], ['idade', 'Idade'], ['origem', 'Origem'], ['classe', 'Classe'], ['trilha', 'Trilha'], ['nex', 'NEX %', 'n'], ['FOR', 'FOR', 'n'], ['AGI', 'AGI', 'n'], ['INT', 'INT', 'n'], ['PRE', 'PRE', 'n'], ['VIG', 'VIG', 'n'], ['per', 'Perícias e treinamentos'], ['pv', 'PV', 'n'], ['pe', 'PE', 'n'], ['san', 'Sanidade', 'n'], ['hist', 'História e objetivos', 'a'], ['extra', 'Campos adicionais', 'a'], ['mod', 'Modelo', 's', ['Não', 'Sim']], V]],
  ingr: ['Ingredientes', [['nome', 'Nome'], ['img', 'Imagem (URL)'], ['tp', 'Tipo'], ['qtd', 'Qtd', 'n'], ['desc', 'Descrição', 'a'], ['priv', 'Visibilidade', 's', ['Só o dono', 'Todos']]]],
  cap: ['Capítulos', [['nome', 'Nome'], ['res', 'Resumo', 'a'], V]],
  npc: ['NPCs', [['nome', 'Nome'], ['papel', 'Papel'], ['img', 'Imagem (URL)'], ['desc', 'Descrição', 'a'], ['pv', 'PV', 'n'], ['seg', 'Segredo', 'a'], V]]
});
function load() {
  const ctx = { K: mkK(), V, D: { elems: ['Sangue', 'Morte', 'Sombra'], elc: { Sombra: '#112233' } } }; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(pub, 'wizard.js'), 'utf8'), ctx); return ctx;
}
const vis = (K, k) => K[k][1].some(f => f[0] == 'v') ? K[k][1] : [...K[k][1], V];

test('galeria em todos os cadastros com imagem; Ingredientes ganha Anexos; perícias vira área', () => {
  const x = load(); for (const k of ['chars', 'ingr', 'npc']) assert.ok(x.K[k][1].some(f => f[0] == 'gal' && f[2] == 'g'), k + ' sem galeria');
  assert.ok(!x.K.cap[1].some(f => f[0] == 'gal'), 'cap não tem imagem');
  assert.ok(x.K.ingr[1].some(f => f[0] == 'anx' && f[2] == 'x'), 'Ingredientes sem anexos');
  assert.strictEqual(x.K.chars[1].find(f => f[0] == 'per')[2], 'a');
});
test('etapas: personagem em 4 abas fixas, outros por heurística, cada campo em uma única etapa', () => {
  const x = load(), g = x.WZ.groups('chars', vis(x.K, 'chars'), ['_dono']);
  assert.deepStrictEqual(Array.from(g.map(a => a[0])), ['Identificação e Galeria', 'Atributos e Classe', 'Perícias', 'História e Permissões']);
  assert.ok(g[3][1].includes('_dono') && g[3][1].includes('v') && g[3][1].includes('mod') && g[0][1].includes('gal'));
  for (const k of ['chars', 'ingr', 'npc', 'cap']) { const F = vis(x.K, k), all = x.WZ.groups(k, F, []).flatMap(a => a[1]); assert.deepStrictEqual(Array.from(all).sort(), F.map(f => f[0]).sort(), 'campos de ' + k + ' devem aparecer 1x'); }
  assert.strictEqual(x.WZ.groups('cap', vis(x.K, 'cap'), []).length, 1, 'cadastro minúsculo fica numa etapa só');
  const ing = x.WZ.groups('ingr', vis(x.K, 'ingr'), []).map(a => a[0]); assert.ok(ing.includes('Mídia e anexos') && ing.includes('Permissões e segredos') && ing[0] == 'Identificação e Galeria');
  const pl = x.WZ.groups('chars', vis(x.K, 'chars').filter(f => f[0] != 'v'), []); assert.ok(!pl.flatMap(a => a[1]).includes('v'), 'jogador não recebe o campo oculto');
});
test('cor dos elementos e validação de URL de imagem', () => {
  const x = load(); assert.strictEqual(x.WZ.elemColor('Sangue + Morte'), '#c1121f'); assert.strictEqual(x.WZ.elemColor('sombra'), '#112233'); assert.strictEqual(x.WZ.elemColor('Inexistente'), '');
  assert.ok(x.WZ.okUrl('/uploads/a.png') && x.WZ.okUrl('https://x.io/a.jpg')); assert.ok(!x.WZ.okUrl('javascript:alert(1)') && !x.WZ.okUrl('/a" onerror="x') && !x.WZ.okUrl(''));
});

test('servidor: elementos e cores são validados, só mestre edita e jogador recebe', async () => {
  const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'op4-')), PORT = 4300 + Math.floor(Math.random() * 90), BASE = 'http://127.0.0.1:' + PORT;
  const srv = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT, DATA_DIR: DIR, GM_PASSWORD: 'm1' }, stdio: 'ignore' });
  try {
    await new Promise(r => setTimeout(r, 800));
    const api = async (p, o = {}, tk) => { const r = await fetch(BASE + p, { ...o, headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: 'Bearer ' + tk } : {}) } }); return r.json() };
    const lg = (n, p, m) => api('/api/login', { method: 'POST', body: JSON.stringify({ name: n, pass: p, mode: m }) }).then(r => r.token);
    const gm = await lg('Mestre', 'm1', 'mestre'), pl = await lg('Agente', 'senha1', 'jogador');
    const ops = (tk, o) => api('/api/ops', { method: 'POST', body: JSON.stringify({ ops: o, cid: 'x' }) }, tk);
    await ops(pl, [{ k: 'T.elems', v: ['Hack'] }]); assert.ok(!(await api('/api/state', {}, gm)).elems.includes('Hack'), 'jogador não cria elemento');
    await ops(gm, [{ k: 'T.elems', v: ['Sangue', ' sangue ', 'Som+bra', 'Árvore', 'arvore', '', 'X'.repeat(50), '<b>'] }, { k: 'T.elc', v: { Sangue: '#AA0000', Sombra: '#112233', Ghost: '#ffffff', 'Árvore': 'red' } }]);
    const st = await api('/api/state', {}, pl);
    assert.deepStrictEqual(st.elems, ['Sangue', 'Sombra', 'Árvore', 'X'.repeat(30), 'b'], 'duplicados/vazios/"+" tratados');
    assert.deepStrictEqual(st.elc, { Sangue: '#aa0000', Sombra: '#112233' }, 'só cores válidas de elementos existentes');
  } finally { srv.kill(); await new Promise(r => setTimeout(r, 400)); try { fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 }) } catch (e) {} }
});
