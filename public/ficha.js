/* Ficha visual (estilo C.R.I.S.) · mobile primeiro · usa os mesmos dados da ficha completa */
function FichaCris(c){
const ro=!can('chars',c),w=E('div','fc'),sv=()=>{if(!ro)save()},mx=s=>{try{return ev(D.rules[s],vars(c))}catch(e){return 0}};
const TABS=[['geral','Ficha',1],['per','Perícias',1],['cb','Combate'],['hab','Habilidades'],['rit','Rituais'],['inv','Inventário'],['des','Descrição']];
let tab=D.tab.fcv||'geral';
const cls=n=>{D.tab.fcl=1;D.tab.fc=n;Ficha(c)};
const jog=()=>{try{return c.o==ME.id?ME.name:(PLY.find(p=>p.id==c.o)||{}).name||''}catch(e){return ''}};
const T=(k,l,ty)=>{const e=E(ty=='a'?'textarea':'input','fi');if(ty=='a')e.rows=5;else if(ty=='n')e.type='number';e.value=c[k]??'';e.disabled=ro;e.placeholder=l;e.oninput=()=>{c[k]=ty=='n'?(+e.value||0):e.value;sv()};const lb=E('label','fl2');lb.append(E('small',0,l),e);return lb};
const head=()=>{const h=E('div','fh'),im=E('div','fim');if(window.Carousel&&Array.isArray(c.gal)&&c.gal.length>1&&c.gal[0]===c.img)im.append(Carousel(c.gal));else if(c.img){const i=E('img');i.src=c.img;i.alt='';im.append(i)}else im.textContent='◍';
 const jg=E('label','fl2');jg.append(E('small',0,'Jogador'),E('input','fi'));jg.lastChild.value=jog();jg.lastChild.disabled=true;
 h.append(im,T('nome','Personagem'),jg,T('origem','Origem'),T('classe','Classe'));
 const dt=E('details','fx'),fi=T('img','Imagem (URL)');dt.append(E('summary',0,'Trilha e foto'),T('trilha','Trilha'),fi);if(!ro)dt.append(imgTools(fi.querySelector('input'),u=>{c.img=u;if(Array.isArray(c.gal))c.gal=[u,...c.gal.filter(x=>x!==u)];sv();draw()}));h.append(dt);return h};
const pent=()=>{const p=E('div','pt'),pos={AGI:[50,13],INT:[88,40],VIG:[74,86],PRE:[26,86],FOR:[12,40]};
 p.innerHTML='<svg viewBox="0 0 100 100"><polygon points="50,13 88,40 74,86 26,86 12,40"/></svg><div class=pc>ATRIBUTOS</div>';
 ATT.forEach(a=>{const d=E('div','pa'),i=E('input');d.style.left=pos[a][0]+'%';d.style.top=pos[a][1]+'%';i.type='number';i.min=0;i.value=+c[a]||0;i.disabled=ro;i.onchange=()=>{c[a]=Math.max(0,+i.value||0);sv();draw()};const b=B(a,()=>say('/p '+(+c[a]||0)+' '+a));b.title='Testar '+a;d.append(i,b);p.append(d)});return p};
const nex=()=>{const r=E('div','nx'),pt=(window.OPLV?OPLV(c):Math.max(1,Math.floor((+c.nex||0)/5)));
 r.innerHTML='<div><small>NEX</small><b>'+(+c.nex||0)+'%</b></div><div><small>PE por turno</small><b>'+pt+'</b></div>';const d=T('desl','Deslocamento');r.append(d);if(!ro)r.append(B('Evoluir NEX',()=>cls(12)));return r};
const vit=(s,l)=>{const m=mx(s)||0,v=+c[s]||0,r=E('div','vt v-'+s),has=c[s]!=null&&c[s]!==''&&ATT.some(a=>+c[a]>0),st=n=>{if(ro)return;c[s]=Math.max(0,v+n);sv();draw()};
 const lab=E('b',0,l+(has&&v<=0&&s=='pv'?' · <span class=tg>Morrendo</span>':'')+(has&&v<=0&&s=='san'?' · <span class=tg>Enlouquecendo</span>':''));
 const bar=E('div','vb'),f=E('i'),mid=E('div','vm'),i=E('input');f.style.width=(m?Math.max(0,Math.min(100,v/m*100)):0)+'%';i.type='number';i.value=v;i.disabled=ro;i.onchange=()=>{c[s]=Math.max(0,+i.value||0);sv();draw()};
 mid.append(i,E('span',0,'/ '+m));bar.append(f,B('«',()=>st(-5)),B('‹',()=>st(-1)),mid,B('›',()=>st(1)),B('»',()=>st(5)));r.append(lab,bar);return r};
const def=()=>{let df='—';try{df=ev(D.rules.def,vars(c))+(+c.defb||0)}catch(e){}const r=E('div','df'),s=E('div','sh','<b>'+df+'</b>'),g=E('div','dg');
 g.append(T('defb','Bônus de defesa','n'),T('blq','Bloqueio'),T('esq','Esquiva'));r.append(s,g);return r};
const per=()=>{const d=E('div','sk'),L=(String(D.rules.per||'').trim()?String(D.rules.per).split(',').map(s=>[s.trim(),'INT']):SKL.split(',').map(s=>s.split(':'))).filter(x=>x[0]),
 ST=new Set('Adestramento Artes Ciências Crime Ocultismo Pilotagem Profissão Religião Tática Tecnologia'.split(' ')),CP=new Set(['Acrobacia','Crime','Furtividade']);c.sk=c.sk||{};
 d.append(E('div','skh','<span></span><span>Perícia</span><span>Dados</span><span>Bônus</span><span>Treino</span><span>Outros</span>'));
 L.forEach(([n,a])=>{const s=c.sk[n]=c.sk[n]||{t:0,b:0,a},r=E('div','skr'),tot=()=>TB[s.t]+s.b,rl=B('⬢',()=>say('/p '+(+c[s.a]||0)+(tot()?'+'+tot():'')+' '+n),'rl'),
  at=E('select','fs',ATT.map(x=>`<option>${x}</option>`).join('')),tr=E('select','fs',TB.map((x,i)=>`<option value=${i}>${x}</option>`).join('')),bn=E('input','fs'),bt=E('span','skb');
  rl.title='Rolar '+n;bn.type='number';at.value=s.a;tr.value=s.t;bn.value=s.b;[at,tr,bn].forEach(e=>e.disabled=ro);
  const rf=()=>{bt.textContent='('+tot()+')';r.classList.toggle('tr1',s.t>0)};rf();
  at.onchange=()=>{s.a=at.value;sv()};tr.onchange=()=>{s.t=+tr.value;rf();sv()};bn.oninput=()=>{s.b=+bn.value||0;rf();sv()};
  r.append(rl,E('span','skn',esc(n)+(ST.has(n)?'*':'')+(CP.has(n)?'+':'')),at,bt,tr,bn);d.append(r)});
 d.append(E('p','mu','+ Penalidade de carga. * Somente treinada. Toque em ⬢ para rolar: o dado é sorteado no servidor e todos veem.'));return d};
const cb=()=>{const d=E('div'),q=E('input','fi'),rd=E('input','fi'),lst=E('div'),ini=B('Rolar iniciativa',()=>{const s=(c.sk||{}).Iniciativa,t=s?TB[s.t]+s.b:0;say('/p '+(+c[s?s.a:'AGI']||0)+(t?'+'+t:'')+' Iniciativa')});
 q.placeholder='Filtrar ataques';rd.placeholder='Rolar dados (ex.: 2d6+3) e Enter';rd.onkeydown=e=>{if(e.key=='Enter'&&rd.value.trim()){say('/r '+rd.value.trim().slice(0,40));rd.value=''}};
 c.atks=c.atks||[];let nw=null;
 const atk=a=>{const k=E('details','ak'),sm=E('summary',0,'<b>'+esc(a.n||'Ataque')+'</b><span>Dano: '+esc(a.d||'—')+' · Crítico: '+esc(a.c||'x2')+'</span>'),sk=a.s||'Luta',S=(c.sk||{})[sk],t=S?TB[S.t]+S.b:0,at=S?S.a:(sk=='Luta'?'FOR':'AGI'),r=E('div','row'),ed=E('div','ae');
  k.open=a===nw;r.append(B('Atacar',()=>say('/p '+(+c[at]||0)+(t?'+'+t:'')+' '+(a.n||'Ataque')+' ('+sk+')')),B('Dano',()=>a.d&&say('/r '+a.d)));
  const f=(l,key)=>{const e=E('input','fi');e.value=a[key]||'';e.disabled=ro;e.placeholder=l;e.onchange=()=>{a[key]=e.value;sv();draw2()};const lb=E('label','fl2');lb.append(E('small',0,l),e);return lb},
   so=E('select','fs','<option>Luta</option><option>Pontaria</option>');so.value=sk;so.disabled=ro;so.onchange=()=>{a.s=so.value;sv();draw2()};const sl=E('label','fl2');sl.append(E('small',0,'Perícia do ataque'),so);
  ed.append(f('Nome','n'),sl,f('Dano (ex.: 2d4)','d'),f('Crítico (ex.: x4)','c'),f('Alcance / tipo','t'));if(!ro)ed.append(B('Excluir',()=>{if(confirm('Excluir este ataque?')){c.atks=c.atks.filter(x=>x!==a);sv();draw2()}}));
  k.append(sm,r,ed);return k},
 draw2=()=>{lst.innerHTML='';const f=q.value.toLowerCase();c.atks.filter(a=>!f||String(a.n||'').toLowerCase().includes(f)).forEach(a=>lst.append(atk(a)));if(!c.atks.length)lst.append(E('p','mu','Nenhum ataque cadastrado.'))};
 q.oninput=draw2;draw2();d.append(q,rd,E('div','row',''),lst);d.lastChild.previousSibling.append(ini);if(!ro)d.insertBefore(B('Novo Ataque',()=>{nw={n:'Novo ataque',s:'Luta',d:'1d6',c:'x2'};c.atks.push(nw);sv();draw2()}),lst);
 const o=E('details','fx');o.append(E('summary',0,'Anotações de ataques (ficha antiga)'),T('atq','Ataques','a'));d.append(o);return d};
const hab=()=>{const d=E('div');d.append(T('habc','Habilidades de classe, origem e trilha','a'),T('pod','Poderes e habilidades especiais','a'),B('Compêndio de habilidades e poderes',()=>cls(6)));return d};
const rit=()=>{const d=E('div'),L=col('comp').filter(i=>(c.rit||[]).includes(i.id));if(!L.length)d.append(E('p','mu','Nenhum ritual conhecido ainda.'));
 L.forEach(i=>d.append(E('div','card','<b>'+esc(i.nome)+'</b> '+(i.elem?'<span class=tg>'+esc(i.elem)+'</span>':'')+'<div class=mu>'+esc([i.custo&&'Custo: '+i.custo,i.exe&&'Execução: '+i.exe,i.alc&&'Alcance: '+i.alc,i.dur&&'Duração: '+i.dur].filter(Boolean).join(' · '))+'</div><div>'+esc(i.ef||i.desc||'')+'</div>')));
 d.append(B('Gerenciar rituais',()=>cls(8)));return d};
const inv=()=>{const L=col('eq').filter(i=>i.dono==c.nome||i.eqp),t=L.filter(i=>i.eqp).reduce((s,i)=>s+(+i.peso||0)*(+i.qtd||1),0),d=E('div');d.append(E('p',0,'Peso equipado: <b>'+t+'</b> / capacidade '+D.capa));
 if(!L.length)d.append(E('p','mu','Nenhum item ligado a este personagem. Em Equipamentos, preencha “Dono ou armazenamento” com o nome dele.'));
 L.forEach(i=>d.append(E('div','card','<b>'+esc(i.nome)+'</b> x'+(i.qtd||1)+(i.eqp?' <span class=tg>equipado</span>':'')+'<div class=mu>'+esc(i.desc||'')+'</div>')));return d};
const des=()=>{const d=E('div');d.append(T('hist','Biografia e história','a'),T('apar','Aparência','a'),T('pers','Personalidade','a'),T('obj','Objetivos','a'),T('extra','Campos adicionais','a'));return d};
const draw=()=>{const mb=$('#md .mb'),y=mb?mb.scrollTop:0,P={cb,hab,rit,inv,des};w.innerHTML='';w.dataset.t=tab;
 const nav=E('div','ft');TABS.forEach(([id,l,m])=>nav.append(B(l,()=>{tab=D.tab.fcv=id;draw()},(id==tab?'on ':'')+(m?'m':''))));
 const g=E('div','pn pg'+(tab=='geral'?' on':''));g.append(head(),pent(),nex(),vit('pv','VIDA'),vit('san','SANIDADE'),vit('pe','ESFORÇO'),def(),T('prot','Proteção'),T('resi','Resistências'),T('prof','Proficiências'));
 const p=E('div','pn pp'+(tab=='per'?' on':''));p.append(per());w.append(nav,g,p);
 for(const k in P){const e=E('div','pn pr p-'+k+(tab==k?' on':''));e.append(P[k]());w.append(e)}
 const ft=E('div','ff row');ft.append(B('Ficha completa (13 abas)',()=>cls(0)),B('Exportar PDF',()=>Sheet(c)));w.append(ft);if(mb)mb.scrollTop=y};
draw();Md(w);const mb=$('#md .mb');mb&&mb.classList.add('wide','fcw');
}
