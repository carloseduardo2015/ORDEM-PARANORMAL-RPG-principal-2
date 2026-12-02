#!/usr/bin/env node
// Auditoria de regressão no navegador real: vazamentos, CPU em repouso e estouro horizontal.
//   npm i --no-save puppeteer-core            (ferramenta de desenvolvimento; não é usada em produção)
//   node server.js &                           (ou BASE=https://seu-app.onrender.com)
//   CHROME_PATH=/caminho/do/chrome node tools/auditoria.mjs [vazamento] [cpu] [responsivo]   (sem argumentos = tudo)
// Variáveis: BASE (padrão http://localhost:3000), GM_PASSWORD (padrão "mestre"), CHROME_PATH.
// Saída termina com código 1 se algum limite for violado (serve em CI).
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'http://localhost:3000', GM = process.env.GM_PASSWORD || 'mestre', sleep = ms => new Promise(r => setTimeout(r, ms));
const quais = process.argv.slice(2).length ? process.argv.slice(2) : ['vazamento', 'cpu', 'responsivo'];
let falhas = 0; const ok = (c, msg) => { console.log((c ? '  ✔ ' : '  ✘ ') + msg); if (!c) falhas++ };
const token = async () => (await (await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Auditoria', pass: GM, mode: 'mestre' }) })).json()).token;
const TK = await token(); if (!TK) { console.error('Não consegui entrar como mestre (GM_PASSWORD?)'); process.exit(2) }
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', '--js-flags=--expose-gc'], headless: 'shell' });
const abrir = async (vp, ls = {}) => { const pg = await b.newPage(); await pg.setViewport(vp); pg.erros = []; pg.on('pageerror', e => pg.erros.push(e.message.slice(0, 120)));
  await pg.evaluateOnNewDocument((t, ls) => { localStorage.setItem('cls_t', t); for (const k in ls) localStorage.setItem(k, ls[k]) }, TK, ls);
  await pg.goto(BASE, { waitUntil: 'networkidle2' }); await sleep(3500);
  await pg.evaluate(() => { for (const x of document.querySelectorAll('button')) if (/^(entrar|pular)$/i.test(x.textContent.trim())) x.click() }); await sleep(500); return pg };
const telas = pg => pg.evaluate(() => document.querySelectorAll('nav .nb').length);
const irPara = (pg, i) => pg.evaluate(i => document.querySelectorAll('nav .nb')[i].click(), i);

if (quais.includes('vazamento')) { console.log('\n▶ Vazamentos: 10 ciclos por todas as telas + 30× abrir/fechar canal, dados e leitor');
  const pg = await abrir({ width: 1366, height: 800 }, { v7_lite: 'on' }), cdp = await pg.createCDPSession(); await cdp.send('Performance.enable');
  const m = async () => { await cdp.send('HeapProfiler.collectGarbage'); await sleep(300); const x = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(a => [a.name, a.value])); return { el: await pg.evaluate(() => document.getElementsByTagName('*').length), heap: x.JSHeapUsedSize / 1e6 } };   // elementos VIVOS: "Nodes" do Chrome inclui nós já removidos que o coletor ainda não limpou (oscila sem ser vazamento)
  const n = await telas(pg), ciclo = async () => { for (let i = 0; i < n; i++) { await irPara(pg, i); await sleep(120) } };
  await ciclo(); const a = await m(); for (let c = 0; c < 10; c++) await ciclo(); const z = await m();
  ok(z.el - a.el < 40, `DOM estável ao navegar (${a.el} → ${z.el} elementos)`); ok(z.heap - a.heap < 3, `memória estável (${a.heap.toFixed(1)} → ${z.heap.toFixed(1)} MB)`);
  for (const [nome, id] of [['canal', 'chat'], ['bandeja de dados', 'dtf'], ['leitor de PDFs', 'lpf']]) { await pg.evaluate(id => document.getElementById(id).click(), id); await pg.evaluate(id => document.getElementById(id).click(), id); const p = await m();
    for (let i = 0; i < 30; i++) { await pg.evaluate(id => document.getElementById(id).click(), id); await sleep(80); await pg.evaluate(id => document.getElementById(id).click(), id); await sleep(60) } const q = await m(); ok(q.el - p.el < 40, `${nome}: abrir/fechar 30× não acumula (${p.el} → ${q.el} elementos)`) }
  ok(!pg.erros.length, 'sem erros de JavaScript' + (pg.erros.length ? ': ' + pg.erros[0] : '')); await pg.close() }

if (quais.includes('cpu')) { console.log('\n▶ CPU em repouso (tela inicial, efeitos ligados, 6 s)');
  const pg = await abrir({ width: 1366, height: 800 }, { v7_lite: 'off' }), cdp = await pg.createCDPSession(); await cdp.send('Performance.enable');
  const g = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(a => [a.name, a.value])); const a = await g(), t0 = Date.now(); await sleep(6000); const z = await g(), pct = (z.TaskDuration - a.TaskDuration) / ((Date.now() - t0) / 1000) * 100;
  const blend = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).mixBlendMode != 'normal').map(e => e.id || e.className)); console.log(`  CPU: ${pct.toFixed(0)}% (referência: medido em Chromium headless com renderização por software; compare entre versões, não com a sua máquina)`);
  ok(!blend.length, 'nenhum elemento com mix-blend-mode (obriga a recompor a tela inteira a cada quadro)' + (blend.length ? ': ' + blend.join(',') : '')); ok(pct < 45, 'CPU em repouso abaixo de 45% neste ambiente'); await pg.close() }

if (quais.includes('responsivo')) { console.log('\n▶ Responsivo: rolagem horizontal em todas as telas');
  for (const [nome, vp] of [['celular 360', { width: 360, height: 740, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['tablet 768', { width: 768, height: 1024, isMobile: true, hasTouch: true }], ['desktop 1366', { width: 1366, height: 768 }]]) {
    const pg = await abrir(vp, { v7_lite: 'on' }), n = await telas(pg), ruins = [];
    for (let i = 0; i < n; i++) { await irPara(pg, i); await sleep(450); const r = await pg.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (r[0] > r[1] + 1) ruins.push(i + ':' + r.join('>')) }
    ok(!ruins.length, `${nome}: ${n} telas sem estouro horizontal` + (ruins.length ? ' (' + ruins.join(', ') + ')' : '')); await pg.close() } }

await b.close(); console.log(falhas ? `\n✘ ${falhas} verificação(ões) falharam` : '\n✔ tudo dentro dos limites'); process.exit(falhas ? 1 : 0);
