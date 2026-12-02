'use strict';
// v8.7: (1) todos os scripts do index.html carregam, na ordem real, sem erro de referência; (2) correções de desempenho e login.
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '..', 'public'), rd = f => fs.readFileSync(path.join(pub, f), 'utf8');
function carregar() {

const html=fs.readFileSync(path.join(pub,'index.html'),'utf8');
// ordem real: <head> scripts, inline, scripts finais
const order=[];const re=/<script(?:\s+src=([^>\s]+))?[^>]*>([\s\S]*?)<\/script>/g;let m;
while((m=re.exec(html))){order.push(m[1]?{src:m[1].replace(/['"]/g,'')}:{inline:m[2]})}
const mkEl=()=>{const t=function(){};const o=new Proxy(t,{get(_,k){if(k==='style')return new Proxy({},{get:(_,p)=>(p==='setProperty'||p==='removeProperty')?()=>{}:p==='getPropertyValue'?()=>'':'',set:()=>true});if(k==='classList')return {add(){},remove(){},toggle(){},contains:()=>false};if(k==='dataset')return {};if(k==='children'||k==='childNodes')return [];if(k==='length')return 0;if(k===Symbol.toPrimitive)return()=>'';if(k==='getContext')return()=>new Proxy({},{get:()=>()=>({}),set:()=>true});if(k==='getBoundingClientRect')return()=>({width:800,height:600,left:0,top:0,right:800,bottom:600});if(k==='querySelectorAll')return()=>[];if(k==='querySelector'||k==='closest')return()=>mkEl();if(k==='value'||k==='textContent'||k==='innerHTML'||k==='className'||k==='id')return'';if(k==='then')return undefined;return mkEl()},set:()=>true,apply:()=>mkEl()});return o};
const doc=new Proxy({},{get(_,k){if(k==='hidden')return false;if(k==='body'||k==='documentElement'||k==='head')return mkEl();if(k==='createElement'||k==='createElementNS'||k==='createTextNode')return()=>mkEl();if(k==='getElementById'||k==='querySelector')return()=>mkEl();if(k==='querySelectorAll')return()=>[];if(k==='addEventListener'||k==='removeEventListener')return()=>{};if(k==='readyState')return'complete';if(k==='activeElement')return mkEl();return mkEl()},set:()=>true});
const store={};
const ctx={console:{log(){},warn(){},error(){},info(){}},document:doc,navigator:{userAgent:'node',hardwareConcurrency:8,deviceMemory:8,serviceWorker:{register:()=>Promise.resolve(),addEventListener(){}},clipboard:{},vibrate(){},mediaDevices:{}},location:{href:'http://x/',hash:'',search:'',pathname:'/',origin:'http://x',reload(){}},
 localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},
 matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),addEventListener(){},removeEventListener(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},
 fetch:()=>Promise.reject(new Error('offline')),EventSource:class{close(){}},MutationObserver:class{observe(){}disconnect(){}},ResizeObserver:class{observe(){}disconnect(){}},IntersectionObserver:class{observe(){}},
 performance:{now:()=>Date.now()},innerWidth:1200,innerHeight:800,devicePixelRatio:1,screen:{},history:{pushState(){},replaceState(){}},Image:class{},Audio:class{play(){return Promise.resolve()}},AudioContext:class{},FormData:class{},URL,Blob,File:class{},getComputedStyle:()=>({getPropertyValue:()=>''}),crypto:{getRandomValues:a=>a},structuredClone:globalThis.structuredClone,Event:class{},CustomEvent:class{},requestIdleCallback:()=>1};
ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
let bad=0;const errs=[];
order.forEach((s,i)=>{const name=s.src||'inline#'+i;let code=s.inline;if(s.src){const p=path.join(pub,s.src.replace(/^\//,''));if(!fs.existsSync(p)){errs.push('AUSENTE '+s.src);return}code=fs.readFileSync(p,'utf8')}
 try{vm.runInContext(code,ctx,{filename:name})}catch(e){bad++;errs.push(name+' → '+e.constructor.name+': '+e.message)}});
assert.deepStrictEqual(errs,[],'scripts com erro de carga'); assert.ok(order.length>=14); return {ctx,order};

}

test('todos os scripts carregam sem erro (ambiente simulado)', () => { carregar() });

test('login: botão de mostrar/ocultar senha', () => {
  const idx = rd('index.html'); assert.ok(idx.includes('class=pwb') && idx.includes('aria-label="Mostrar senha"'));
  const m = idx.match(/const pb=g\.querySelector\('\.pwb'\)[^\n]*/); assert.ok(m, 'handler do botão');
  const mk = () => { const a = {}; return { type: 'password', _a: a, setAttribute(k, v) { a[k] = v }, getAttribute(k) { return a[k] }, focus() { this.f = 1 }, textContent: '', title: '' } };
  const pb = mk(), pi = mk(), g = { querySelector: q => q == '.pwb' ? pb : pi };
  const r = vm.runInNewContext(m[0] + "; pb.onclick(); const a = pi.type + '|' + pb.getAttribute('aria-label'); pb.onclick(); a + '#' + pi.type + '|' + pb.getAttribute('aria-label')", { g });
  assert.strictEqual(r, 'text|Ocultar senha#password|Mostrar senha', 'alterna entre texto visível e oculto');
});

test('desempenho: ops de chat/efeitos não refazem a tela; mouse não repinta a tela inteira; salvar com atraso', () => {
  const idx = rd('index.html');
  assert.ok(idx.includes("if(k!='chat'&&k!='fx'&&(k!='pres'||D.mod=='dash'))dirty=1") && idx.includes('if(dirty)rr()'));
  assert.ok(!idx.includes("r.setProperty('--mx'"), 'sem atualização de --mx a cada movimento do mouse');
  assert.ok(idx.includes('save.t=setTimeout(persist,500)') && idx.includes("addEventListener('pagehide'"));
  assert.ok(idx.includes('rr.q=setTimeout(R,60)'));
  const css = rd('v8.css'); assert.ok(css.includes('html:root:root main') && /backdrop-filter:none!important/.test(css) && css.includes('#cir,.gc,main::after{animation:none!important}'));
  const sr = rd('surreal.js'); assert.ok(sr.includes('ts - lt >= 40') && sr.includes("'.m3on'"));
  const m3 = rd('mapa3d.js'); assert.ok(!/castShadow = true; (L|pl)\.shadow/.test(m3), 'luzes pontuais sem sombra (cubemap caro)'); assert.ok(m3.includes('T.ema > 30'));
});

test('rede cai durante a gravação: alterações não são perdidas, são reenviadas; erro do servidor recarrega', async () => {
  const { ctx } = carregar(), run = c => vm.runInContext(c, ctx);
  run("ME={id:'u1',name:'Mestre',role:'mestre'};D.role='mestre';var __rl=0,__cap=null;reload=async()=>{__rl++};toast=()=>{};S0=snap();");
  run("col('chars').push({id:'c1',nome:'Zed'});");
  run("api=async()=>{throw new TypeError('Failed to fetch')};"); await run('flushOps()');
  assert.strictEqual(run('__rl'), 0, 'queda de rede não pode recarregar (descartaria o que foi digitado)'); assert.strictEqual(run('netBad.p'), 1, 'marcado como pendente');
  run("api=async(p,o)=>{__cap=JSON.parse(o.body);return{ops:[]}};"); await run('flushOps()');
  const cap = run('__cap'); assert.ok(cap && cap.ops.some(o => o.k == 'C.chars' && o.id == 'c1' && o.v.nome == 'Zed'), 'a ficha criada offline foi enviada depois');
  assert.strictEqual(run('netBad.p'), 0, 'pendência limpa após enviar');
  run("col('chars').push({id:'c2',nome:'Rejeitada'});api=async()=>{const e=Error('Sem permissão');e.st=403;throw e};"); await run('flushOps()');
  assert.strictEqual(run('__rl'), 1, 'recusa do servidor (4xx) recarrega o estado oficial');
});

test('robustez: tela com erro vira cartão, rascunho do formulário, Escape fecha janela', () => {
  const { ctx } = carregar(); vm.runInContext("VIEW.dash=()=>{throw new Error('boom')};D.mod='dash';", ctx);
  const r = vm.runInContext('viewSafe()', ctx); assert.ok(r, 'devolve um cartão em vez de lançar');
  const w = rd('wizard.js'); assert.ok(w.includes("localStorage.setItem(DK") && w.includes('Restaurar') && w.includes("localStorage.removeItem(DK)") && w.includes('L[ix] = base'));
  const idx = rd('index.html'); assert.ok(idx.includes("e.key=='Escape'&&$('#md')") && idx.includes("addEventListener('beforeunload'"));
});
