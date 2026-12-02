const zlib = require('zlib');
'use strict';
// ORDEM PARANORMAL RPG — servidor sem dependências (Node 18+). Rode: node server.js
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, PROD = process.env.NODE_ENV === 'production';
const UPMAX = (+process.env.MAX_UPLOAD_MB || 30) * 1e6; // limite de envio (PDF, áudio, imagens)
const DATA = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data')), UP = path.join(DATA, 'uploads'), PUB = path.join(__dirname, 'public');
fs.mkdirSync(UP, { recursive: true });
const DBF = path.join(DATA, 'db.json'), now = () => Date.now(), rid = n => crypto.randomBytes(n).toString('hex');
const SB = (process.env.SUPABASE_URL || '').replace(/\/$/, ''), SK = process.env.SUPABASE_KEY || '';
const sb = async (m, q, b, h = {}) => { const r = await fetch(SB + '/rest/v1/kv' + q, { method: m, headers: { apikey: SK, Authorization: 'Bearer ' + SK, 'Content-Type': 'application/json', ...h }, body: b && JSON.stringify(b) }); if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 120)); return m === 'GET' ? r.json() : null };
const sbSet = (id, v) => sb('POST', '?on_conflict=id', { id, v }, { Prefer: 'resolution=merge-duplicates' });
const sbGet = async id => { const r = await sb('GET', '?select=v&id=eq.' + encodeURIComponent(id)); return r[0] && r[0].v };
const seed = () => ({ rev: 0, users: {}, sess: {}, up: {}, S: { C: {}, ses: { on: 0, rod: 1, cena: 1, sess: 1, ini: [], turn: 0 }, cal: { d: 1, m: 1, y: 1, h: 20, dm: 30, mm: 12, real: 0 },
  rules: { nome: 'Sistema exemplo', ver: '1.0', atr: 'FOR, AGI, INT, PRE, VIG', pv: '12+vig*2+floor(nex/5)*3', pe: '2+pre+floor(nex/5)*2', san: '12+floor(nex/5)*3', def: '10+agi' }, rv: [],
  elems: ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'], maps: [{ id: 'm1', n: 'Mapa 1', tp: 'Mapa tático', gs: 40, tk: [], fg: [], mk: [] }], chat: [], log: [] } });
// v9.2 · leitura robusta: se db.json estiver ilegível, o arquivo ruim é GUARDADO (db.corrupt-*.json) e tentamos o backup; antes recomeçava
// do zero em silêncio e o próximo salvamento apagava a campanha.
let db, dbFrom = 'novo';
for (const f of [DBF, DBF + '.bak', DBF + '.tmp']) { if (!fs.existsSync(f)) continue;
  try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); if (!d || typeof d !== 'object' || !d.users || !d.S) throw new Error('estrutura inválida'); db = d; dbFrom = path.basename(f); break }
  catch (e) { console.error('[DB] ' + path.basename(f) + ' ilegível (' + e.message + ')'); try { fs.copyFileSync(f, path.join(DATA, 'db.corrupt-' + Date.now() + '.json')) } catch (x) {} } }
if (!db) db = seed(); else if (dbFrom !== 'db.json') console.error('[DB] ⚠ campanha recuperada de ' + dbFrom);
db.cfg = db.cfg || { reg: 1 };
// Regras padrão (Livro de Regras 2022 + Sobrevivendo ao Horror 2024). Variáveis vêm de public/regras.js
// Classes (Bloco 3): o mestre só preenche números. PV = inicial + VIG + (nível-1)×(ganho + [soma VIG]×VIG); PE idem com PRE; SAN = inicial + (nível-1)×ganho.
const OPC = [
  { id: 'comb', n: 'Combatente', pv0: 20, pvn: 4, kv: 1, pe0: 2, pen: 2, kp: 1, san0: 12, sann: 3, est: 0 },
  { id: 'esp', n: 'Especialista', pv0: 16, pvn: 3, kv: 1, pe0: 3, pen: 3, kp: 1, san0: 16, sann: 4, est: 0 },
  { id: 'ocu', n: 'Ocultista', pv0: 12, pvn: 2, kv: 1, pe0: 4, pen: 4, kp: 1, san0: 20, sann: 5, est: 0 },
  { id: 'sob', n: 'Sobrevivente', pv0: 8, pvn: 2, kv: 0, pe0: 2, pen: 1, kp: 0, san0: 8, sann: 2, est: 1 }];
const FML = { pv: 'pv0+vig+(nv-1)*(pvn+kv*vig)', pe: 'pe0+pre+(nv-1)*(pen+kp*pre)', san: 'san0+(nv-1)*sann' };
const OPR = { nome: 'Ordem Paranormal RPG', ver: 'Livro de Regras 2022 + Sobrevivendo ao Horror 2024', atr: 'FOR, AGI, INT, PRE, VIG', ...FML, def: '10+agi', cls: OPC };
const num = (x, a, b) => Math.max(a, Math.min(b, Math.round(+x) || 0));
const cleanRules = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return null; const o = {}; for (const k in r) if (k !== 'cls' && typeof r[k] === 'string') o[k] = r[k].slice(0, 4000);
  if (Array.isArray(r.cls)) { const seen = new Set(); o.cls = r.cls.slice(0, 40).map((c, i) => c && ({ id: String(c.id || '').replace(/[^\w-]/g, '').slice(0, 20) || 'c' + i, n: String(c.n || '').trim().slice(0, 40) || 'Classe ' + (i + 1), pv0: num(c.pv0, 0, 9999), pvn: num(c.pvn, 0, 999), kv: c.kv ? 1 : 0, pe0: num(c.pe0, 0, 9999), pen: num(c.pen, 0, 999), kp: c.kp ? 1 : 0, san0: num(c.san0, 0, 9999), sann: num(c.sann, 0, 999), est: c.est ? 1 : 0 })).filter(c => c && !seen.has(c.id) && seen.add(c.id)); Object.assign(o, FML) }
  return o };
// Migração: campanhas antigas ganham as classes padrão e as fórmulas simples; a configuração anterior vai para o histórico de versões
// Elementos personalizados: nomes únicos (sem acento/maiúscula), até 30 caracteres, sem "+" (usado nas combinações); cores só em #rrggbb
const nzE = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cleanElems = a => { if (!Array.isArray(a)) return null; const seen = new Set(); return a.slice(0, 60).map(x => String(x == null ? '' : x).replace(/[+<>"]/g, '').trim().slice(0, 30)).filter(x => x && !seen.has(nzE(x)) && seen.add(nzE(x))) };
const cleanElc = (o, el) => { const r = {}; if (o && typeof o === 'object') for (const n of el) if (/^#[0-9a-f]{6}$/i.test(String(o[n] || ''))) r[n] = String(o[n]).toLowerCase(); return r };
const upg = S => { if (!S) return; if (!S.rules || S.rules.nome === 'Sistema exemplo') S.rules = Object.assign({}, S.rules, OPR);
  else if (!Array.isArray(S.rules.cls)) { (S.rv = S.rv || []).unshift({ t: new Date().toLocaleString('pt-BR'), r: { ...S.rules } }); S.rv = S.rv.slice(0, 30); S.rules = Object.assign({}, S.rules, FML, { cls: OPC.map(c => ({ ...c })) }) } };
upg(db.S);
// Livro de regras: base em public/regras-base.json; edições do administrador ficam em db.S.rb (entram no backup)
const rbMerge = () => { const b = rbBase(), r = db.S.rb; if (!r) return { e: b, custom: false }; const seen = new Set(r.e.map(x => x.id).concat(r.x || [])); return { e: r.e.concat(b.filter(x => !seen.has(x.id))), custom: true } };
const rbGone = (old, list) => { const have = new Set(list.map(x => String(x && x.id))); return [...new Set((old || []).concat(rbBase().filter(x => !have.has(x.id)).map(x => x.id)))] };
const rbBase = () => { try { return JSON.parse(fs.readFileSync(path.join(PUB, 'regras-base.json'), 'utf8')).e } catch (e) { return [] } };
// Versões automáticas da campanha no Supabase: 24 horárias (bk-h0..23) + 7 diárias (bk-d0..6)
let snapRev = -1, snapT = 0;
const snap = () => { const t = now(); if (db.rev === snapRev || t - snapT < 36e5) return; snapRev = db.rev; snapT = t; const d = new Date(t), v = { t, rev: db.rev, d: { S: db.S } };
  sbSet('bk-h' + d.getUTCHours(), v).catch(e => console.log('[DB] versão:', e.message)); sbSet('bk-d' + d.getUTCDay(), v).catch(() => {}) };
// v9.2 · gravação: (1) assíncrona (não trava o servidor), (2) nunca adia além de 4 s mesmo com ações contínuas (antes cada ação reiniciava o
// relógio de 400 ms e, durante uma cena movimentada, nada era salvo), (3) mantém db.json.bak (a cada 10 min) e (4) envia ao Supabase em
// FILA ÚNICA (antes várias gravações simultâneas podiam chegar fora de ordem e a mais antiga vencer).
let wt = 0, dirtyAt = 0, writing = false, again = false, lastBak = 0, sbOk = !SB, sbBusy = false, sbDirty = false, sbFails = 0;
const save = () => { if (!dirtyAt) dirtyAt = now(); clearTimeout(wt); wt = setTimeout(flush, now() - dirtyAt > 4000 ? 0 : 400) };
const flush = async () => {
  clearTimeout(wt); wt = 0; if (writing) { again = true; return } writing = true; dirtyAt = 0;
  try { const txt = JSON.stringify(db), fp = fs.promises; await fp.writeFile(DBF + '.tmp', txt);
    if (now() - lastBak > 6e5 && fs.existsSync(DBF)) { await fp.copyFile(DBF, DBF + '.bak').catch(() => {}); lastBak = now() }
    await fp.rename(DBF + '.tmp', DBF); sbPush() }
  catch (e) { console.error('Falha ao salvar:', e.message) }
  writing = false; if (again) { again = false; save() } };
const flushSync = () => { try { fs.writeFileSync(DBF + '.tmp', JSON.stringify(db)); fs.renameSync(DBF + '.tmp', DBF) } catch (e) { console.error('Falha ao salvar:', e.message) } };
const sbPush = () => { if (!SB || !sbOk) return; sbDirty = true; if (sbBusy) return; sbBusy = true;
  setTimeout(async () => { while (sbDirty) { sbDirty = false; try { await sbSet('db', db); sbFails = 0; snap() } catch (e) { sbDirty = true; sbFails++; console.log('[DB]', e.message); await new Promise(r => setTimeout(r, Math.min(60000, 3000 * 2 ** Math.min(sbFails, 5)))) } } sbBusy = false }, +process.env.SB_PUSH_MS || 2500) };
['SIGTERM', 'SIGINT'].forEach(s => process.on(s, () => { flushSync(); process.exit(0) }));

// ---- Senhas ----
const GM = process.env.GM_PASSWORD || (PROD ? (db.gm = db.gm || rid(4)) : 'mestre'), AD = process.env.ADMIN_PASSWORD || GM;
if (!process.env.GM_PASSWORD) console.log(`[OP-RPG] GM_PASSWORD não definida. Senha do mestre/admin atual: ${GM}  (defina GM_PASSWORD no Render para escolher a sua)`);
const hash = (p, s) => crypto.scryptSync(p, s, 32).toString('hex');
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());
const bad = {}, limited = ip => bad[ip] && bad[ip].n >= 8 && now() - bad[ip].t < 6e5, fail = ip => { const b = bad[ip] = bad[ip] && now() - bad[ip].t < 6e5 ? bad[ip] : { n: 0 }; b.n++; b.t = now() };
const pub = u => ({ id: u.id, name: u.name, role: u.role, bg: u.bg || '', img: u.img || '', cap: u.cap || '', bio: u.bio || '' });
function login(b, ip) {
  const name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 24), pass = String(b.pass || ''), mode = b.mode, key = name.toLowerCase();
  if (name.length < 2) throw [400, 'Informe um nome com pelo menos 2 caracteres.'];
  if (limited(ip)) throw [429, 'Muitas tentativas. Aguarde alguns minutos.'];
  let u = Object.values(db.users).find(x => x.key === key);
  if (mode === 'jogador') {
    if (pass.length < 4) throw [400, 'A senha precisa ter pelo menos 4 caracteres.'];
    if (u && u.role !== 'jogador') throw [403, 'Este nome é reservado.'];
    if (u) { if (!same(hash(pass, u.salt), u.hash)) { fail(ip); throw [401, 'Senha incorreta para este agente.'] } }
    else { if (db.cfg.reg === 0) throw [403, 'Novos cadastros estão fechados pelo administrador.']; const salt = rid(8), id = rid(5); u = db.users[id] = { id, name, key, role: 'jogador', salt, hash: hash(pass, salt), created: now() } }
  } else if (mode === 'mestre' || mode === 'admin') {
    if (!same(pass, mode === 'admin' ? AD : GM)) { fail(ip); throw [401, 'Senha incorreta.'] }
    if (u && u.role === 'jogador') throw [403, 'Este nome pertence a um agente.'];
    if (!u) { const id = rid(5); u = db.users[id] = { id, name, key, created: now() } }
    u.role = mode;
  } else throw [400, 'Modo inválido.'];
  u.seen = now(); const token = rid(24); db.sess[token] = { u: u.id, t: now() }; save(); return { token, me: pub(u) };
}
const auth = (req, url) => { const t = (req.headers.authorization || '').slice(7) || url.searchParams.get('t'), s = t && db.sess[t]; if (!s || now() - s.t > 30 * 864e5) return null; const u = db.users[s.u]; if (u) u.seen = now(); if (u && now() - s.t > 864e5) { s.t = now(); save() } return u || null };

// ---- Visibilidade (o servidor nunca envia segredos aos jogadores) ----
const GMONLY = new Set(['npc', 'inv', 'perm']), OWN = new Set(['chars', 'pets', 'ingr', 'dia', 'col']), SHW = new Set(['eq', 'itx', 'qd', 'ql']), TOP = new Set(['ses', 'cal', 'rules', 'rv', 'elems', 'elc']);
const hid = i => i.v === 'Mestre' || i.st === 'Oculta' || i.dis === 'Desconhecida';
const priv = (c, i) => c === 'col' && i.v === 'Privada' || c === 'chars' && i.priv === 'Privada' || c === 'hsec' || c === 'ingr';
const vis = (c, i, u) => c === 'dia' && i.v === 'Privado' ? i.o === u.id : u.role !== 'jogador' || !GMONLY.has(c) && !hid(i) && (!priv(c, i) || i.o === u.id);
const tvis = (t, u) => t.v !== 'Mestre' && !(String(t.v || '').startsWith('p:') && t.v !== 'p:' + u.id), strip = i => { const r = {}; for (const k in i) if (!k.startsWith('_gm')) r[k] = i[k]; return r };
const RDY = {}, rdySnap = () => Object.fromEntries(Object.entries(RDY).filter(([n, r]) => Date.now() - r.t < 70000));
const clients = new Set(), online = () => [...new Set([...clients].map(c => c.u.name))];
const viewFor = u => { const S = db.S, C = {}, gm = u.role !== 'jogador'; upg(S); for (const c in S.C) C[c] = S.C[c].filter(i => vis(c, i, u)).map(i => gm ? i : strip(i));
  return { me: pub(u), fresh: !db.rev, C, ses: S.ses, cal: S.cal, rules: S.rules, rv: gm ? S.rv : [], elems: S.elems, elc: S.elc || {},
    maps: gm ? S.maps : S.maps.map(m => ({ ...m, tk: m.tk.filter(t => tvis(t, u)) })), chat: S.chat.slice(-100),
    log: gm ? S.log : S.log.filter(l => l.g === 'cron').slice(0, 100), online: online(), av: Object.fromEntries(Object.values(db.users).filter(x => x.img).map(x => [x.name, x.img])) } };
const forUser = (o, u) => { if (u.role !== 'jogador') return o;
  if (o.k.startsWith('C.')) return o.v == null || vis(o.k.slice(2), o.v, u) ? (o.v ? { ...o, v: strip(o.v) } : o) : { k: o.k, id: o.id, v: null };
  if (o.k === 'maps' && o.v) return { ...o, v: { ...o.v, tk: o.v.tk.filter(t => tvis(t, u)) } };
  if (o.k === 'mv') { const m = db.S.maps.find(m => m.id === o.m), t = m && m.tk.find(t => t.id === o.t); return t && !tvis(t, u) ? null : o }
  if (o.k === 'T.rv' || o.k === 'rdy') return null; if (o.k === 'log') return o.v.g === 'cron' ? o : null; return o };
function applyOp(op, u) {
  const gm = u.role !== 'jogador', S = db.S, k = String(op.k);
  if (k.startsWith('C.')) { const c = k.slice(2); if (!/^\w{1,12}$/.test(c)) return; const L = S.C[c] || (S.C[c] = []), id = String(op.id || '').slice(0, 20); if (!id) return;
    const ix = L.findIndex(i => i.id === id), old = L[ix];
    if (!gm) { if (!OWN.has(c) && !SHW.has(c)) return; if (old && (OWN.has(c) ? old.o !== u.id && !(c === 'col' && old.v === 'Compartilhada') : !vis(c, old, u))) return }
    if (op.v == null) { if (old) L.splice(ix, 1); return { k, id, v: null } }
    const v = op.v; if (typeof v !== 'object' || JSON.stringify(v).length > 2e5) return; v.id = id;
    if (!gm) { for (const k in v) if (k.startsWith('_gm')) delete v[k]; if (old) for (const k in old) if (k.startsWith('_gm')) v[k] = old[k]; v.o = old ? old.o : u.id; if (v.v === 'Mestre') v.v = 'Todos' } else if (old && old.o && !v.o) v.o = old.o; else if (!old && !v.o) v.o = u.id;
    ix < 0 ? L.push(v) : L[ix] = v; return { k, id, v } }
  if (k.startsWith('T.')) { const t = k.slice(2); if (!gm || !TOP.has(t)) return; if (t === 'elems') { const a = cleanElems(op.v); if (!a) return; S.elems = a; S.elc = cleanElc(S.elc, a); return { k, v: a } }
    if (t === 'elc') { const c = cleanElc(op.v, S.elems || []); S.elc = c; return { k, v: c } }
    if (t === 'rules') { const r = cleanRules(op.v); if (!r) return; S.rules = r; return { k, v: r } } S[t] = op.v; return { k, v: op.v } }
  if (k === 'maps') { if (!gm || typeof op.id !== 'string') return; const ix = S.maps.findIndex(m => m.id === op.id);
    if (op.v == null) { if (ix < 0 || S.maps.length < 2) return; S.maps.splice(ix, 1); return { k, id: op.id, v: null } }
    if (JSON.stringify(op.v).length > 5e5) return; op.v.id = op.id; ix < 0 ? S.maps.push(op.v) : S.maps[ix] = op.v; return { k, id: op.id, v: op.v } }
  if (k === 'mv') { const m = S.maps.find(m => m.id === op.m), t = m && m.tk.find(t => t.id === op.t); if (!t || !gm && (t.mv !== 'Jogadores' || !tvis(t, u))) return; t.x = Math.max(0, Math.min(900, +op.x || 0)); t.y = Math.max(0, Math.min(560, +op.y || 0)); return { k, m: op.m, t: op.t, x: t.x, y: t.y } }
  if (k === 'ob') { const m = S.maps.find(m => m.id === op.m), o = m && (m.ob || []).find(o => o.id === op.o); if (!o || !gm && o.mv !== 'Jogadores') return; o.a = op.a ? 1 : 0; return { k, m: op.m, o: op.o, a: o.a } }
  if (k === 'chat') { const m = String(op.v && op.v.m || '').trim().slice(0, 500); if (!m) return; const e = { a: u.name, r: u.role, m, t: now() };
    const r = /^\/r\s+(\d{1,2})d(\d{1,3})\s*([+-]\s*\d{1,3})?$/i.exec(m), p = /^\/p\s+(\d{1,2})\s*([+-]\s*\d{1,3})?\s*(.{0,30})$/i.exec(m);
    if (r) { const n = +r[1], f = +r[2]; if (f < 2 || !n) return; const d = Array.from({ length: n }, () => crypto.randomInt(1, f + 1)), md = +(r[3] || '0').replace(/\s/g, ''), tot = d.reduce((a, b) => a + b, 0) + md;
      e.m = `🎲 ${n}d${f}${md ? (md > 0 ? '+' : '') + md : ''} → [${d.join(', ')}] = ${tot}`; e.d = 1; e.n = tot; e.f = f; if (n === 1 && !md) e.k = d[0] }
    else if (p) { const n = +p[1], md = +(p[2] || '0').replace(/\s/g, ''), lb = (p[3] || '').trim() || 'Teste', d = Array.from({ length: n ? Math.min(n, 20) : 2 }, () => crypto.randomInt(1, 21)), kept = n ? Math.max(...d) : Math.min(...d), tot = kept + md;
      e.m = `🎲 ${lb}: [${d.join(', ')}] → ${kept}${md ? (md > 0 ? ' +' : ' ') + md : ''} = ${tot}`; e.d = 1; e.n = tot; e.f = 20; e.k = kept; e.l = lb }
    S.chat.push(e); S.chat = S.chat.slice(-300); return { k, v: e } }
  if (k === 'fx') { if (!gm) return; const v = op.v || {}; return { k, v: { t: String(v.t || '').slice(0, 12), x: String(v.x || '').slice(0, 1500), i: String(v.i || '').slice(0, 300), d: Math.min(+v.d || 0, 20000), to: Array.isArray(v.to) ? v.to.slice(0, 20).map(s => String(s).slice(0, 40)) : [], dl: Math.min(Math.max(+v.dl || 0, 0), 60000), lv: Math.min(Math.max(+v.lv || 2, 1), 3), an: v.an ? 1 : 0 } } }
  if (k === 'log') { const v = op.v || {}, e = { t: String(v.t || '').slice(0, 40), m: String(v.m || '').slice(0, 300), g: String(v.g || '').slice(0, 8), by: u.name }; if (!e.m) return; S.log.unshift(e); S.log = S.log.slice(0, 300); return { k, v: e } }
}
const send = (c, d) => { try { c.res.write('data: ' + JSON.stringify(d) + '\n\n') } catch (e) {} };
const bcast = (ops, from) => clients.forEach(c => { if (c.cid === from) return; const o = ops.map(x => forUser(x, c.u)).filter(Boolean); if (o.length) send(c, { ops: o }) });
let pt; const presence = () => { clearTimeout(pt); pt = setTimeout(() => bcast([{ k: 'pres', v: online() }]), 300) };
setInterval(() => clients.forEach(c => { try { c.res.write(':\n\n') } catch (e) {} }), 20000);

// ---- manutenção: remove sessões vencidas, tentativas de login antigas e presenças velhas (antes cresciam para sempre e iam para o banco) ----
const prune = () => { const t = now(); let n = 0; for (const k in db.sess) if (t - db.sess[k].t > 30 * 864e5) { delete db.sess[k]; n++ } for (const k in bad) if (t - bad[k].t > 6e5) delete bad[k]; for (const k in RDY) if (t - RDY[k].t > 70000) delete RDY[k]; if (n) { console.log('[DB] ' + n + ' sessão(ões) vencida(s) removida(s)'); save() } };
prune(); setInterval(prune, 36e5).unref();

// ---- HTTP ----
const MT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.json': 'application/json', '.ico': 'image/x-icon' };
const out = (res, code, o) => { let s = JSON.stringify(o); const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Accept-Encoding' }; if (s.length > 2048 && /\bgzip\b/.test((res.req && res.req.headers['accept-encoding']) || '')) { s = zlib.gzipSync(s, { level: 5 }); h['Content-Encoding'] = 'gzip' } res.writeHead(code, h); res.end(s) };
// Se passar do limite, continua LENDO (e descartando) até o fim e só então responde 413 com mensagem clara; cortar a conexão no meio fazia o celular mostrar só "erro de rede".
const body = (req, max) => new Promise((ok, no) => { const a = []; let n = 0, over = false; const big = () => no([413, `Arquivo grande demais. O limite é ${Math.round(max / 1e6)} MB.`]);
  req.on('data', c => { n += c.length; if (n > max) { over = true; a.length = 0; if (n > max * 3 + 1e6) req.destroy() } else if (!over) a.push(c) });
  req.on('end', () => over ? big() : ok(Buffer.concat(a))); req.on('close', () => { if (over) big() }); req.on('error', () => no([400, 'Erro de leitura.'])) });
const jbody = async (req, max = 3e6) => { try { return JSON.parse((await body(req, max)).toString() || '{}') } catch (e) { if (Array.isArray(e)) throw e; throw [400, 'JSON inválido.'] } };
const magic0 = b => b.slice(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.slice(0, 4).toString() === 'GIF8' ? 'gif' : b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' ? 'webp' : null;
Object.assign(MT, { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.webm': 'audio/webm', '.pdf': 'application/pdf', '.json': 'application/json', '.png': 'image/png', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.pfb': 'application/octet-stream' });
const magic = b => magic0(b) || (b.slice(0, 1024).toString('latin1').includes('%PDF-') ? 'pdf' : b.slice(0, 4).toString() === 'OggS' ? 'ogg' : b.slice(0, 3).toString() === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) ? 'mp3' : b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WAVE' ? 'wav' : b.slice(4, 8).toString() === 'ftyp' ? 'm4a' : b.slice(0, 4).equals(Buffer.from('1a45dfa3', 'hex')) ? 'webm' : null);
const GZ = new Map(), GZRE = /\.(html|css|js|mjs|json|svg)$/;
// v9.1 · ETag + 304 (o navegador deixa de baixar tudo a cada abertura), gzip em cache e arquivos grandes/PDF em STREAMING
// (antes cada pedido parcial de um PDF lia o arquivo inteiro na memória).
function serve(res, base, rel, immutable) {
  let f = path.join(base, path.normalize('/' + rel)); if (!f.startsWith(base)) return out(res, 403, { error: 'Proibido' });
  let st; try { st = fs.statSync(f); if (st.isDirectory()) { f = path.join(f, 'index.html'); st = fs.statSync(f) } } catch (e) { if (base === PUB && !path.extname(rel)) { f = path.join(PUB, 'index.html'); try { st = fs.statSync(f) } catch (x) { return out(res, 404, { error: 'Não encontrado' }) } } else return out(res, 404, { error: 'Não encontrado' }) }
  if (!st.isFile()) return out(res, 404, { error: 'Não encontrado' });
  const rq = res.req.headers, vend = f.includes(path.sep + 'vendor' + path.sep), et = 'W/"' + st.size.toString(36) + '-' + Math.floor(st.mtimeMs).toString(36) + '"';
  const h = { 'Content-Type': MT[path.extname(f)] || 'application/octet-stream', 'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : vend ? 'public, max-age=604800' : 'no-cache', Vary: 'Accept-Encoding', ETag: et, 'Accept-Ranges': 'bytes' };
  if (rq['if-none-match'] === et) { res.writeHead(304, h); return res.end() }
  const gz = st.size > 1024 && st.size < 6e6 && GZRE.test(f) && /\bgzip\b/.test(rq['accept-encoding'] || '');
  if (gz) return fs.readFile(f, (e, d) => { if (e) return out(res, 404, { error: 'Não encontrado' });
    const k = f + et; let z = GZ.get(k); if (!z) { z = zlib.gzipSync(d, { level: st.size > 5e5 ? 6 : 9 }); GZ.set(k, z); if (GZ.size > 80) GZ.delete(GZ.keys().next().value) }
    h['Content-Encoding'] = 'gzip'; h['Content-Length'] = z.length; res.writeHead(200, h); res.end(z) });
  // Range (206): iPhone/Safari e o leitor de PDF só abrem arquivos grandes se o servidor aceitar pedidos parciais
  const rg = /^bytes=(\d*)-(\d*)$/.exec(rq.range || ''); let a = 0, b = st.size - 1, code = 200;
  if (rg && (rg[1] || rg[2])) { a = rg[1] === '' ? Math.max(0, st.size - +rg[2]) : +rg[1]; b = rg[1] === '' || rg[2] === '' ? st.size - 1 : Math.min(+rg[2], st.size - 1);
    if (a > b || a >= st.size) { h['Content-Range'] = 'bytes */' + st.size; res.writeHead(416, h); return res.end() }
    h['Content-Range'] = `bytes ${a}-${b}/${st.size}`; code = 206 }
  h['Content-Length'] = b - a + 1; res.writeHead(code, h);
  if (st.size === 0) return res.end();
  const rs = fs.createReadStream(f, { start: a, end: b }); rs.on('error', () => res.destroy()); res.on('close', () => rs.destroy()); rs.pipe(res) }

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'SAMEORIGIN'); res.setHeader('Referrer-Policy', 'same-origin');
  const url = new URL(req.url, 'http://x'), p = url.pathname, ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  try {
    if (p === '/healthz') { res.writeHead(200); return res.end('ok') }
    if (p.startsWith('/uploads/')) { const fn = path.basename(p); if (SB && !fs.existsSync(path.join(UP, fn))) { try { const b64 = await sbGet('f:' + fn); if (b64) fs.writeFileSync(path.join(UP, fn), Buffer.from(b64, 'base64')) } catch (e) {} } return serve(res, UP, p.slice(9), true) }
    if (!p.startsWith('/api/')) return serve(res, PUB, p.slice(1));
    if (p === '/api/login' && req.method === 'POST') return out(res, 200, login(await jbody(req, 1e4), ip));
    const u = auth(req, url); if (!u) return out(res, 401, { error: 'Sessão expirada. Entre novamente.' });
    const gm = u.role !== 'jogador', adm = u.role === 'admin';
    if (p === '/api/rb') return out(res, 200, rbMerge());
    if (p === '/api/state') return out(res, 200, viewFor(u));
    if (p === '/api/events') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      try { req.socket.setNoDelay(true); req.socket.setKeepAlive(true, 15000) } catch (e) {} res.write('retry: 3000\n\n: conectado\n\n'); const c = { res, u, cid: url.searchParams.get('c') }; clients.add(c); presence(); req.on('close', () => { clients.delete(c); presence() }); return }
    if (p === '/api/rdy') { if (req.method === 'GET') { if (u.role === 'jogador') throw [403, 'Somente o mestre.']; return out(res, 200, rdySnap()) }
      if (req.method === 'POST') { const b = await jbody(req, 500); if (RDY[u.name] && Date.now() - RDY[u.name].t < 800) return out(res, 200, { ok: 1 }); RDY[u.name] = { a: b.a ? 1 : 0, v: b.v ? 1 : 0, p: b.p ? 1 : 0, t: Date.now() }; bcast([{ k: 'rdy', v: rdySnap() }], b.cid); return out(res, 200, { ok: 1 }) } }
    if (p === '/api/ops' && req.method === 'POST') { const b = await jbody(req), ops = [];
      for (const o of (Array.isArray(b.ops) ? b.ops : []).slice(0, 300)) { const r = applyOp(o, u); if (r) ops.push(r) }
      if (ops.length) { db.rev++; save(); bcast(ops, b.cid) } return out(res, 200, { ops: ops.map(o => forUser(o, u)).filter(o => o && !/^(maps|mv|T\..*)$/.test(o.k)) }) }
    if (p === '/api/upload' && req.method === 'POST') { const buf = await body(req, UPMAX), ext = magic(buf); if (!ext) throw [415, 'Formato não suportado. Use imagem, PDF ou áudio (MP3, OGG, WAV, M4A).'];
      const nm = rid(8) + '.' + ext; fs.writeFileSync(path.join(UP, nm), buf); if (SB) sbSet('f:' + nm, buf.toString('base64')).catch(e => console.log('[DB]', e.message)); db.up[nm] = { nm: String(url.searchParams.get('nm') || '').slice(0, 60), by: u.name, u: u.id, t: now(), n: buf.length }; save(); return out(res, 200, { url: '/uploads/' + nm }) }
    if (p === '/api/profile' && req.method === 'POST') { const b = await jbody(req, 2e3), ok = s => s === '' || s === 'none' || /^\/(arte|fundo)\/[\w-]+\.(svg|jpg)$/.test(s) || /^\/uploads\/\w+\.\w+$/.test(s) && !!db.up[path.basename(s)];
      const img = String(b.img || ''), cap = String(b.cap || ''), bg = String(b.bg || ''); if (!ok(img) || !ok(cap) || !ok(bg)) throw [400, 'Imagem inválida. Use o botão Enviar imagem ou a Galeria.'];
      u.img = img; u.cap = cap; u.bg = bg; u.bio = String(b.bio || '').replace(/[<>]/g, '').slice(0, 80); save(); clients.forEach(c => send(c, { reload: 1 })); return out(res, 200, pub(u)) }
    if (p === '/api/sons') { if (!gm) throw [403, 'Somente o mestre.']; return out(res, 200, Object.entries(db.up).filter(([n]) => /\.(mp3|ogg|wav|m4a|webm)$/.test(n)).map(([n, x]) => ({ url: '/uploads/' + n, nm: x.nm || n })).reverse()) }
    if (p === '/api/som' && req.method === 'POST') { if (!gm) throw [403, 'Somente o mestre.']; const b = await jbody(req, 1e3), s = String(b.u || ''); if (s && !(/^\/uploads\/\w+\.\w+$/.test(s) && db.up[path.basename(s)])) throw [400, 'Áudio inválido.']; clients.forEach(c => send(c, { som: { u: s, vol: Math.min(1, Math.max(0.05, +b.vol || 0.8)) } })); return out(res, 200, { ok: 1 }) }
    if (p === '/api/players') { if (!gm) throw [403, 'Somente o mestre.']; return out(res, 200, Object.values(db.users).filter(x => x.role === 'jogador').map(x => ({ id: x.id, name: x.name }))) }
    // v9.1 · biblioteca de PDFs do leitor: o mestre vê todos; o jogador vê os que enviou e os enviados pelo mestre/admin
    if (p === '/api/pdfs') return out(res, 200, Object.entries(db.up).filter(([n, x]) => /\.pdf$/.test(n) && (gm || x.u === u.id || (db.users[x.u] && db.users[x.u].role !== 'jogador'))).map(([n, x]) => ({ url: '/uploads/' + n, nm: x.nm || n, by: x.by, t: x.t, n: x.n || 0, mine: x.u === u.id })).sort((a, b) => b.t - a.t));
    if (p === '/api/gallery') return out(res, 200, Object.entries(db.up).filter(([n]) => /\.(png|jpe?g|gif|webp)$/.test(n)).map(([n, x]) => ({ url: '/uploads/' + n, by: x.by, t: x.t, mine: x.u === u.id })).sort((a, b) => b.t - a.t));
    if (p === '/api/upload' && req.method === 'DELETE') { const n = path.basename(url.searchParams.get('n') || ''), x = db.up[n]; if (!x) throw [404, 'Imagem não encontrada.']; if (x.u !== u.id && !gm) throw [403, 'Sem permissão.'];
      delete db.up[n]; try { fs.unlinkSync(path.join(UP, n)) } catch (e) {} save(); return out(res, 200, { ok: 1 }) }
    if (p.startsWith('/api/admin/')) { if (!adm) throw [403, 'Somente o administrador.'];
      if (p === '/api/admin/stats') { const f = Object.values(db.up); return out(res, 200, { users: Object.keys(db.users).length, online: online().length, files: f.length, bytes: f.reduce((a, x) => a + x.n, 0), up: process.uptime(), rev: db.rev, reg: db.cfg.reg, dir: DATA, ephemeral: !!process.env.RENDER && !process.env.DATA_DIR }) }
      if (p === '/api/admin/users') return out(res, 200, Object.values(db.users).map(x => ({ id: x.id, name: x.name, role: x.role, img: x.img || '', seen: x.seen, on: online().includes(x.name) })));
      if (p === '/api/admin/user' && req.method === 'POST') { const b = await jbody(req, 1e4), x = db.users[b.id]; if (!x || x.id === u.id) throw [400, 'Conta inválida.'];
        if (b.action === 'del') { delete db.users[x.id]; for (const t in db.sess) if (db.sess[t].u === x.id) delete db.sess[t]; save(); return out(res, 200, { ok: 1 }) }
        if (b.action === 'pw' && x.role === 'jogador') { const tmp = rid(3); x.hash = hash(tmp, x.salt); for (const t in db.sess) if (db.sess[t].u === x.id) delete db.sess[t]; save(); return out(res, 200, { temp: tmp }) } throw [400, 'Ação inválida.'] }
      if (p === '/api/admin/rb' && req.method === 'POST') { const b = await jbody(req, 4e6); if (!Array.isArray(b.e) || b.e.length > 3000) throw [400, 'Dados inválidos.']; const t = (x, n) => String(x == null ? '' : x).slice(0, n);
        db.S.rb = { e: b.e.map((x, i) => ({ id: t(x.id, 30) || 'n' + Date.now().toString(36) + i, c: t(x.c, 40) || 'Outros', n: t(x.n, 120) || 'Sem nome', t: t(x.t, 8000), g: t(x.g, 120) })), x: rbGone(db.S.rb && db.S.rb.x, b.e) }; save(); return out(res, 200, { n: db.S.rb.e.length }) }
      if (p === '/api/admin/rb-reset' && req.method === 'POST') { delete db.S.rb; save(); return out(res, 200, { ok: 1 }) }
      if (p === '/api/admin/cfg' && req.method === 'POST') { const b = await jbody(req, 1e3); db.cfg.reg = b.reg ? 1 : 0; save(); return out(res, 200, { reg: db.cfg.reg }) }
      if (p === '/api/admin/clear' && req.method === 'POST') { const b = await jbody(req, 1e3); if (b.what === 'log') db.S.log = []; else if (b.what === 'chat') db.S.chat = []; else throw [400, 'Ação inválida.']; save(); clients.forEach(c => send(c, { reload: 1 })); return out(res, 200, { ok: 1 }) }
      if (p === '/api/admin/backup') { const files = {}; for (const n in db.up) try { files[n] = fs.readFileSync(path.join(UP, n)).toString('base64') } catch (e) {}
        res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="ordem-paranormal-backup.json"' }); return res.end(JSON.stringify({ v: 1, S: db.S, up: db.up, files })) }
      if (p === '/api/admin/snapshots') { if (!SB) return out(res, 200, { list: [] }); const r = await sb('GET', '?select=id,t:v->>t,rev:v->>rev&id=like.bk-*'); return out(res, 200, { list: r.map(x => ({ id: x.id, t: +x.t, rev: +x.rev })).filter(x => x.t).sort((a, b) => b.t - a.t) }) }
      if (p === '/api/admin/snapshot-restore' && req.method === 'POST') { const b = await jbody(req, 1e3); if (!SB || !/^bk-[hd]\d{1,2}$/.test(String(b.id))) throw [400, 'Versão inválida.']; const r = await sbGet(b.id); if (!r || !r.d || !r.d.S) throw [404, 'Versão não encontrada.']; db.S = r.d.S; db.rev++; save(); clients.forEach(c => send(c, { reload: 1 })); return out(res, 200, { ok: 1 }) }
      if (p === '/api/admin/restore' && req.method === 'POST') { const b = await jbody(req, 9e7); if (!b || b.v !== 1 || !b.S) throw [400, 'Arquivo de backup inválido.'];
        db.S = b.S; db.up = {}; for (const n in b.up || {}) { const nm = path.basename(n), d = Buffer.from((b.files || {})[n] || '', 'base64'); if (d.length && magic(d)) { fs.writeFileSync(path.join(UP, nm), d); db.up[nm] = b.up[n] } }
        db.rev++; save(); clients.forEach(c => send(c, { reload: 1 })); return out(res, 200, { ok: 1 }) } }
    out(res, 404, { error: 'Rota inexistente' });
  } catch (e) { if (Array.isArray(e)) out(res, e[0], { error: e[1] }); else { console.error(e); out(res, 500, { error: 'Erro interno' }) } }
});
const sleep = ms => new Promise(r => setTimeout(r, ms)), SBWAIT = +process.env.SB_RETRY_MS || 15000;
// Carrega o banco da nuvem. Se ele estiver fora do ar, o servidor sobe em MODO SEGURO (usa o que há no disco, mas NÃO envia nada à nuvem
// até conseguir ler): antes, o primeiro salvamento mandava um banco vazio por cima da campanha inteira.
const sbLoad = async () => { const r = await sbGet('db'); if (r && (!r.users || !r.S)) throw new Error('registro do banco inválido');
  if (r) { if ((db.rev || 0) > (r.rev || 0)) { sbOk = true; sbPush(); console.log('[DB] a cópia local é mais nova que a do banco: mantida e enviada'); return 'local' } db = r; db.cfg = db.cfg || { reg: 1 }; upg(db.S); db.sess = db.sess || {}; db.up = db.up || {}; console.log('[DB] dados carregados do banco'); clients.forEach(c => send(c, { reload: 1 })); sbOk = true; return 'banco' }
  sbOk = true; flush(); return 'novo' };
(async () => {
  if (SB) { for (let i = 1; i <= 3 && !sbOk; i++) { try { await sbLoad() } catch (e) { console.log('[DB] banco indisponível (tentativa ' + i + '/3):', e.message); if (i < 3) await sleep(Math.min(2000, SBWAIT)) } }
    if (!sbOk) { console.log('[DB] ⚠ MODO SEGURO: servindo os dados do disco; nada será enviado ao banco até ele responder.'); (async function again() { await sleep(SBWAIT); try { await sbLoad() } catch (e) { return again() } })() } }
  server.listen(PORT, () => console.log(`[OP-RPG] online na porta ${PORT} · dados em ${DATA}${SB ? ' · banco ' + (sbOk ? 'ativo' : 'INDISPONÍVEL (modo seguro)') : ''}`)) })();
