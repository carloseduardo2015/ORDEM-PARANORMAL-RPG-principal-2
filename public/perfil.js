// v9.2 · copiar com plano B: navigator.clipboard NÃO existe em http (rede local) nem em navegadores embutidos (WhatsApp/Instagram); antes o botão
// "Convidar jogadores" lançava erro e não fazia nada. Tenta a API moderna, depois execCommand('copy'); quem chama ainda tem o prompt como último recurso.
window.copiar=t=>{const fb=()=>{try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}};
if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).catch(()=>fb()?0:Promise.reject());return fb()?Promise.resolve():Promise.reject(new Error('sem área de transferência'))};
/* CLASSIFIED v2.2 · fotos de perfil para agente, mestre e administrador */
(()=>{
const DEF={jogador:'/arte/av-agente.svg',mestre:'/arte/av-mestre.svg',admin:'/arte/av-admin.svg'},RL={jogador:'Agente',mestre:'Mestre',admin:'Administrador'};
let AVM={};
window.AVI=(img,role,c='')=>`<img class="pf ${c}" src="${esc(img||DEF[role]||DEF.jogador)}" alt="" loading=lazy>`;
const l0=load;load=function(st){AVM=st.av||{};return l0(st)};
chatDraw=function(){const m=$('#cm');if(!m)return;m.innerHTML=D.chat.slice(-80).map(c=>`<div class="m ${c.d?'dado':''}">${AVI(AVM[c.a],c.r,'sm')}<div><b class=${c.r}>${esc(c.a)}</b> ${esc(c.m)}</div></div>`).join('');m.scrollTop=m.scrollHeight};
function deco(){const nv=$('nav'),tp=$('.top');if(!nv||!ME)return;
if(!nv.querySelector('.chip')){const c=E('button','chip',`${AVI(ME.img,ME.role)}<span><b>${esc(ME.name)}</b><small class="rl ${ME.role}">${RL[ME.role]}</small>${ME.bio?`<em>${esc(ME.bio)}</em>`:''}</span>`);c.title='Editar perfil';c.onclick=()=>{D.mod='cfg';save();R()};const lg=nv.querySelector('.lg');lg?lg.after(c):nv.prepend(c)}
const me=tp&&tp.querySelector('.me');if(me&&!me.querySelector('.pf'))me.insertAdjacentHTML('afterbegin',AVI(ME.img,ME.role,'sm')+' ');
window.setBg&&setBg(ME.bg);const h=$('.ban');if(h&&D.mod=='dash'){if(ME.cap)h.style.setProperty('--bi',`url(${ME.cap})`);const bn=h.querySelector('.bn');if(bn&&!bn.querySelector('.pf'))bn.insertAdjacentHTML('afterbegin',AVI(ME.img,ME.role,'lg'))}}
const f0=fxPost;fxPost=function(){f0();try{deco()}catch(e){}};
function Perfil(){const c=E('div','card perfil'),pv=E('div','pvw'),img=E('input','in'),cap=E('input','in'),bio=E('input','in'),bg=E('input','in');
c.dataset.el=ME.role=='mestre'?'sangue':ME.role=='admin'?'energia':'conhecimento';
img.placeholder='Foto de perfil';cap.placeholder='Capa do painel inicial';bio.placeholder='Lema (até 80 caracteres)';bio.maxLength=80;img.value=ME.img||'';cap.value=ME.cap||'';bio.value=ME.bio||'';
const draw=()=>{pv.innerHTML=`<div class=cv style="background-image:url(${esc(cap.value||'/arte/hero.svg')})"></div>${AVI(img.value,ME.role,'xl')}<div><b>${esc(ME.name)}</b><small class="rl ${ME.role}">${RL[ME.role]}</small><em>${esc(bio.value)}</em></div>`};
[img,cap,bio].forEach(x=>x.oninput=draw);draw();bg.value=ME.bg||'';bg.placeholder='Fundo do jogo';const th=E('div','row');for(let k=1;k<=9;k++){const t=E('img','bgth');t.src=`/fundo/f${k}.jpg`;t.onclick=()=>{bg.value=`/fundo/f${k}.jpg`;setBg(bg.value)};th.append(t)}th.append(B('Padrão da função',()=>{bg.value='';setBg('')}),B('Sem fundo',()=>{bg.value='none';setBg('none')}));
c.append(E('b',0,'Meu perfil'),E('p','mu','Foto, capa e lema aparecem no menu, no chat, no painel inicial e na lista de contas. Vale para agentes, mestre e administrador.'),pv,
E('div','mu','Foto de perfil'),img,imgTools(img,draw),E('div','mu','Capa'),cap,imgTools(cap,draw),E('div','mu','Lema'),bio,E('div','mu','Fundo do jogo: escolha uma imagem, envie a sua ou deixe o padrão'),th,bg,imgTools(bg,v=>setBg(v)),
B('Salvar perfil',async()=>{try{await api('/api/profile',{method:'POST',body:JSON.stringify({img:img.value,cap:cap.value,bio:bio.value,bg:bg.value})});toast('Perfil atualizado.')}catch(e){toast(e.message)}},'on'),
B('Remover fotos',()=>{img.value='';cap.value='';draw()}));return c}
const c0=VIEW.cfg;VIEW.cfg=()=>{const w=c0();(w.querySelector('.grid')||w).prepend(Perfil());return w};
})();

/* v2.4 · fundos, anexos e sustos sonoros */
(()=>{
const DB={jogador:'/fundo/f9.jpg',mestre:'/fundo/f4.jpg',admin:'/fundo/f8.jpg'};
window.setBg=v=>document.documentElement.style.setProperty('--bgi',v=='none'?'none':`url(${v||DB[ME&&ME.role]||DB.jogador})`);
const lst=v=>{try{return Array.isArray(v)?v:JSON.parse(v||'[]')}catch(e){return[]}};
window.ANXV=v=>lst(v).map(a=>{const u=esc(a.u),n=esc(a.n||'arquivo');return /\.(mp3|ogg|wav|m4a|webm)$/.test(a.u)?`<div class=mu>🔊 ${n}<audio controls preload=none src="${u}" style="width:100%"></audio></div>`:/\.pdf$/.test(a.u)?`<div class=mu>📄 <a href="${u}" class="zv zp" title="Abrir PDF no app" target=_blank rel=noopener>${n}</a></div>`:`<a href="${u}" class=zv title="Ampliar imagem" target=_blank rel=noopener><img src="${u}" alt="${n}" style="max-width:100%;max-height:140px"></a>`}).join('');
window.ANX=v=>{const L=lst(v),d=E('div'),ls=E('div'),f=E('input'),b=B('📎 Anexar arquivo',()=>f.click());f.type='file';f.accept='image/*,audio/*,.pdf';f.hidden=true;
const dr=()=>{ls.innerHTML='';L.forEach((a,i)=>{const r=E('div','row');r.innerHTML=ANXV([a]);r.append(B('✕',()=>{L.splice(i,1);dr()},'d'));ls.append(r)})};
f.onchange=async()=>{const x=f.files[0];if(!x)return;b.textContent='Enviando…';try{L.push({u:await up(x,x.name),n:x.name});dr()}catch(e){toast(e.message)}b.textContent='📎 Anexar arquivo'};
Object.defineProperty(d,'value',{get:()=>JSON.stringify(L)});d.append(ls,f,b);dr();return d};
const AX=['x','Anexos (fotos, PDFs, áudio)'];[K.pets,K.dia,K.ingr].forEach(k=>k&&k[1].push(['anx',AX[1],'x']));
let AU;window.tocar=(u,v=.8)=>{try{AU&&AU.pause();if(!u)return;AU=new Audio(u);AU.volume=v;AU.play().catch(()=>toast('Toque na tela para liberar o som.'));if(!matchMedia('(prefers-reduced-motion:reduce)').matches){const d=E('div','susto');document.body.append(d);setTimeout(()=>d.remove(),1500)}}catch(e){}};
const ES=window.EventSource;window.EventSource=function(u,o){const s=new ES(u,o);s.addEventListener('message',e=>{try{const m=JSON.parse(e.data);if(m.som)tocar(m.som.u,m.som.vol)}catch(x){}});return s};window.EventSource.prototype=ES.prototype;
function Sons(){const c=E('div','card'),box=E('div'),nm=E('input','in'),f=E('input'),vl=E('input'),bar=E('div','row');f.type='file';f.accept='audio/*';f.hidden=true;nm.placeholder='Nome do som (ex.: Passos no corredor)';vl.type='range';vl.min=.1;vl.max=1;vl.step=.05;vl.value=.8;
const post=u=>api('/api/som',{method:'POST',body:JSON.stringify({u,vol:+vl.value})}).catch(e=>toast(e.message));
const lista=async()=>{box.innerHTML='';let L=[];try{L=await api('/api/sons')}catch(e){}if(!L.length)box.append(E('p','mu','Nenhum som enviado ainda.'));L.forEach(s=>{const r=E('div','row');r.append(E('span',0,esc(s.nm)),B('▶ Tocar para todos',()=>post(s.url),'on'),B('Ouvir só eu',()=>tocar(s.url,+vl.value)),B('Excluir',async()=>{await fetch('/api/upload?n='+s.url.slice(9),{method:'DELETE',headers:{Authorization:'Bearer '+TK}});lista()},'d'));box.append(r)})};
f.onchange=async()=>{const x=f.files[0];if(!x)return;try{await up(x,nm.value||x.name);nm.value='';lista()}catch(e){toast(e.message)}};
bar.append(B('Enviar áudio',()=>f.click()),f,B('■ Parar todos',()=>post('')),E('span','mu','Volume'),vl);
c.append(E('b',0,'Sustos sonoros'),E('p','mu','Envie áudios (MP3, OGG, WAV, M4A) e toque para todos os jogadores ao mesmo tempo. A tela pisca em vermelho.'),nm,bar,box);lista();return c}
if(VIEW.mes){const m=VIEW.mes;VIEW.mes=()=>{const w=m();w.append(Sons());return w}}
})();

/* v2.5 · convite, dados rápidos, fundo na entrada e conexão estável */
(()=>{
setBg('/fundo/f'+(1+Math.floor(Math.random()*9))+'.jpg');
setInterval(()=>{if(!document.hidden)fetch('/healthz').catch(()=>{})},240000);
const f1=fxPost;fxPost=function(){f1();try{ex()}catch(e){}};
function ex(){const nv=$('nav'),cm=$('#cm');
if(nv&&ME&&ME.role!='jogador'&&!nv.querySelector('.inv')){const b=B('🔗 Convidar jogadores',()=>copiar(location.origin).then(()=>toast('Link copiado! Mande para os jogadores.'),()=>prompt('Copie o link:',location.origin)));b.classList.add('inv');const ch=nv.querySelector('.chip');ch?ch.after(b):nv.prepend(b)}
if(cm&&typeof say=='function'&&!cm.parentNode.querySelector('.dq')){const r=E('div','dq');[4,6,8,10,12,20,100].forEach(n=>r.append(B('d'+n,()=>say('/r 1d'+n))));cm.before(r)}}
})();

// v9.0.1/9.0.2 · Imagem e PDF anexados abrem DENTRO do app (antes abria o arquivo cru em outra aba, sem como voltar).
// Fechar: botão, Esc ou toque no fundo; o foco volta à miniatura. Ctrl/Shift/clique do meio ainda abrem o original.
(()=>{let ov=null,from=null;
const close=()=>{if(!ov)return;ov.remove();ov=null;document.removeEventListener('keydown',kd,true);if(from&&from.isConnected)try{from.focus()}catch(e){}from=null};
const kd=e=>{if(!ov)return;if(e.key=='Escape'){e.preventDefault();e.stopPropagation();close()}
  else if(e.key=='Tab'&&!window.A11Y){const f=[...ov.querySelectorAll('button,a[href]')],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}};
const open=a=>{if(a.classList.contains('zp')&&window.Leitor&&/\.pdf$/i.test(a.getAttribute('href')||'')){window.Leitor.open(a.getAttribute('href'),a.textContent.trim());return}close();from=a;const im=a.querySelector('img'),src=a.getAttribute('href'),pdf=a.classList.contains('zp'),nm=(im&&im.alt)||a.textContent.trim()||(pdf?'PDF':'Imagem');
  ov=E('div');ov.id='zoomv';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',pdf?'PDF: '+nm:'Imagem ampliada');
  const bar=E('div','zb'),cb=B('Fechar',close),ol=E('a','b',pdf?'Abrir em outra aba':'Abrir original');ol.href=src;ol.target='_blank';ol.rel='noopener';bar.append(cb,ol);
  if(pdf){ov.classList.add('zpv');
    if(navigator.pdfViewerEnabled===false){const p=E('p','mu','Este aparelho não mostra PDF dentro do app. Use “Baixar” ou “Abrir em outra aba”.');ov.append(p)}
    else{const f=E('iframe');f.title=nm;f.src=src;f.className='zpf';ov.append(f)}
    const dl=E('a','b','Baixar');dl.href=src;dl.setAttribute('download',nm.replace(/[^\w.-]+/g,'_')+(/\.pdf$/i.test(nm)?'':'.pdf'));bar.append(dl)}
  else{const bi=E('img');bi.src=src;bi.alt=nm;ov.append(bi)}
  ov.append(bar);ov.onclick=e=>{if(e.target==ov)close()};document.body.append(ov);document.addEventListener('keydown',kd,true);cb.focus()};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a.zv');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();open(a)});
})();
