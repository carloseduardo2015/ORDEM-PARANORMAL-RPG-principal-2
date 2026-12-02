# Ordem Paranormal RPG

Mesa virtual multijogador para **Ordem Paranormal**: fichas, efeitos, Arquivo Pessoal, banco paranormal, investigação, mapa tático, calendário, motor de regras, chat com dados e três ambientes (jogador, mestre e administrador).

## Colocar no Render (5 passos)
1. Suba esta pasta para um repositório no GitHub.
2. No Render: **New → Blueprint** (usa o `render.yaml`) ou **New → Web Service** (Build: `echo ok` · Start: `node server.js`).
3. Defina a variável **`GM_PASSWORD`** com a senha do mestre. Sem ela, o servidor gera uma senha e a escreve nos *Logs*.
4. Abra o endereço `.onrender.com`. Jogadores usam a aba **Agente** (criam nome e senha na hora). O mestre usa a aba **Mestre**.
5. A aba **Admin** (mesma senha, ou `ADMIN_PASSWORD`) gerencia contas, backup e manutenção.

## Dados e imagens
- Tudo fica em `DATA_DIR` (padrão `./data`): `db.json` e `uploads/`.
- **Plano gratuito do Render tem disco temporário**: a campanha some quando o servidor reinicia. Use plano pago com disco (`DATA_DIR=/var/data`) ou baixe o **backup** no ambiente Admin ao fim de cada sessão.
- Jogadores e mestre enviam imagens (tokens, retratos, mapas, criaturas) pelo botão **Enviar imagem** ou pela **Galeria**. PNG, JPG, GIF e WebP; imagens grandes são reduzidas no navegador.

## Espetáculo: sons, efeitos e cena
- Os sons são sintetizados no próprio navegador (sem arquivos): cliques, dados, carimbos, sustos, batimentos e ambientações. O botão **Som** fica no canto da tela; o volume fica em Configurações. Navegadores só liberam áudio depois do primeiro clique (o login já conta).
- O **mestre** dispara para **todos os jogadores** (Central do mestre): Susto, Apagão, Sangue, Estática, Glitch, Ritual, Batimentos e Sussurros. A ambientação (Tensão, Névoa, Ritual, Silêncio) e o **Modo Narrador** (texto em máquina de escrever sobre imagem) também aparecem e tocam em todas as telas.
- Quando o PV ou a Sanidade do personagem ativo cai abaixo de 30%, a tela pulsa e distorce e o coração bate.
- Dados no chat: `/r 2d6+1` (dados comuns) e `/p 3+5 Furtividade` (um d20 por ponto de atributo + bônus). O resultado é sorteado no servidor, com animação, crítico e falha crítica.
- Quem usa "reduzir movimento" no sistema operacional vê tudo sem animações (dá para forçar em Configurações).

## Principais módulos
Ficha em 13 abas (com rolagem de perícias e evolução de NEX com prévia) · Arquivo Pessoal em cartões · Quadro de evidências com fios vermelhos · entrega de itens, ingredientes e habilidades secretas pelo mestre a um jogador · transferência de objetos · tokens com imagem · cartões de revelação com carimbo · calendário, efeitos, regras, banco paranormal, mapa e Central do mestre.

## Segurança
- Segredos do mestre (itens ocultos, tokens ocultos, NPCs, investigações, habilidades desconhecidas, diários e fichas privadas) **nunca são enviados** ao navegador dos jogadores.
- Jogadores só editam o que é deles; o servidor recusa o resto. Dados de dados (`/r 2d6+1`) são sorteados no servidor.
- Localmente: `node server.js` (senha do mestre padrão `mestre`, apenas fora de produção).

## v2.1 · Cobertura do PDF e visual Ordem Paranormal
Revisão item a item do PDF "Arquitetura geral do sistema". Acrescentado: camadas do mapa (grade, paredes, objetos, marcadores, tokens e névoa) e token visível só para um jogador; modelos de personagem ("Criar a partir do modelo"); caderno de ingredientes com informação ainda desconhecida e "Liberar descoberta" (campo só do mestre, nunca enviado ao jogador); período/condição de término nos efeitos Temporário e Condicional; tipo nos itens adicionais; local de achado e disparo de munição nos equipamentos; filtro por categoria nas listas e no Compêndio; coleções compartilhadas editáveis por todos; Investigação com "Documentos encontrados" e "Histórico de descobertas"; estrutura da campanha em árvore; linha do tempo no calendário.
Visual: tema preto e vermelho com os cinco elementos (Sangue, Morte, Conhecimento, Energia, Medo), títulos condensados, ícones no menu, banner com arte em cada módulo (`/arte/hero.svg` e demais SVGs), cartões de cantos cortados com a cor do elemento. Estilos em `public/op.css`.


## v2.2 · Fotos de perfil e arte por módulo
Agentes, mestre e administrador ganham foto de perfil, capa do painel e lema (Configurações → Meu perfil); aparecem no menu, na barra superior, no chat, no painel inicial e na lista de contas da Administração. Cada módulo tem banner próprio (`public/arte/b-*.svg`) e há avatares padrão por função (`av-*.svg`). Selo CONFIDENCIAL, granulado e vinheta dão a atmosfera de dossiê. Código do perfil em `public/perfil.js`.

## v2.3
Perícias da ficha em tabela única (rolar, dados, bônus, treino e outros), como no C.R.I.S.

## v2.4 · Banco de dados, anexos, sustos sonoros e fundos
- **Banco de dados (Supabase, grátis):** crie um projeto em supabase.com e rode no SQL Editor: `create table kv (id text primary key, v jsonb not null); alter table kv enable row level security;`. No Render, adicione `SUPABASE_URL` (Project URL) e `SUPABASE_KEY` (chave **service_role**, secreta). Campanha, contas, fotos, anexos e áudios passam a sobreviver a reinícios.
- **Anexos** (fotos, PDF, áudio) em Diário pessoal e Animais. **Sustos sonoros** na Central do mestre. **Fundos** em Configurações → Meu perfil (9 imagens em `public/fundo`).

## v2.5 · Ordem Paranormal RPG
Novo nome e tela de entrada com fundo sorteado; botão **Convidar jogadores** (mestre/admin); dados rápidos (d4 a d100) no chat; o app pode ser instalado no celular (Adicionar à tela inicial); cada navegador aberto mantém o servidor acordado durante a sessão.

## v2.6 · Instalável, celular e versões
- **Service worker** (`public/sw.js`): o app instalado abre mais rápido e guarda arte, fundos e a interface em cache. A campanha em si continua precisando do servidor.
- **Celular:** barra de abas fixa no topo, respeito às áreas seguras do aparelho e botões maiores ao toque.
- **Versões automáticas** (precisa do Supabase): até 24 versões por hora e 7 por dia da campanha. Admin → *Versões salvas* para restaurar. Contas e arquivos não são alterados.

## v2.7 · Ficha visual (estilo C.R.I.S.)
Nova ficha com pentágono de atributos, barras de Vida, Sanidade e Esforço (« ‹ › »), defesa, perícias em tabela com treino e bônus, e abas Combate, Habilidades, Rituais, Inventário e Descrição. No celular mostra uma aba por vez; no computador, três colunas. Usa os mesmos dados da ficha anterior; o botão *Ficha completa (13 abas)* abre a versão antiga e *Ficha visual* volta. Ataques novos (nome, perícia, dano, crítico) ficam em `c.atks`. Código em `public/ficha.js` e `public/ficha.css`.

## v2.8 · Polimento visual
Fundo menos intrusivo atrás do conteúdo (painéis mais sólidos), janelas com fundo escurecido, menu mais compacto em telas baixas e correções de botões e de grade na ficha visual. Estilos em `public/tema.css`.

## v3.0 · Celular primeiro, bandeja de dados e atalhos
Base: a v2.8, que já contém tudo da v2.5. A novidade é uma camada em `public/v3.css` e `public/v3.js`; nada do app anterior foi removido.
- **Celular:** barra de navegação **inferior** (ao alcance do polegar) que mantém o módulo ativo visível, janelas que sobem de baixo como folha, campos em 16 px (o iPhone não dá zoom), botões maiores ao toque e efeitos pesados (granulado e desfoque) desligados para poupar bateria.
- **Bandeja de dados:** botão ao lado do *Canal* (ou tecla **D**). Teste de perícia d20 (`/p`, atributo 0 rola 2d20 e fica o pior), dados comuns de d4 a d100 (`/r`) com quantidade e bônus, memória dos últimos valores e opção de **manter a tela acesa** durante a sessão.
- **Vibração** nos resultados: padrão curto nos dados, em sequência no crítico e longa na falha crítica.
- **Computador:** atalhos **D** (dados), **/** (chat), **Alt+1…9** (módulos) e **Esc** (fecha a bandeja); conteúdo centralizado em monitores largos; barra superior fixa.
- **Conexão:** aviso quando a internet cai e quando volta. Service worker atualizado (cache `op-v5`).

## v3.1 · Ficha com vitais fixos, bandeja com histórico e carregamento mais rápido
- **Ficha visual (celular):** faixa fixa com PV, Sanidade e Esforço (− e +) em todas as abas, para ajustar a vida no meio do combate sem voltar à primeira aba; pisca quando passa de 30%.
- **Bandeja de dados:** mostra as últimas 4 rolagens da mesa, sem abrir o chat.
- **Servidor:** compressão gzip para HTML, CSS, JS, SVG e para as respostas JSON da API (a tela inicial passa de 104 KB para cerca de 38 KB em rede móvel).
- **Instalar app:** botão na barra superior quando o navegador permite instalar. Cache do service worker atualizado (`op-v6`).

## v4.1 · Regras do livro
As fórmulas padrão do motor de regras seguem o *Livro de Regras* (2022) e *Sobrevivendo ao Horror* (2024). Defina a **Classe** na ficha (Combatente, Especialista, Ocultista ou Sobrevivente) e o NEX: Vida, Esforço e Sanidade máximos, Defesa (10 + Agilidade) e o limite de PE por turno são calculados sozinhos.
- Combatente: PV 20+Vig (+4+Vig por nível) · PE 2+Pre (+2+Pre) · SAN 12 (+3)
- Especialista: PV 16+Vig (+3+Vig) · PE 3+Pre (+3+Pre) · SAN 16 (+4)
- Ocultista: PV 12+Vig (+2+Vig) · PE 4+Pre (+4+Pre) · SAN 20 (+5)
- Sobrevivente: PV 8+Vig (+2) · PE 2+Pre (+1) · SAN 8 (+2) · limite de PE sempre 1. Digite o **estágio (1 a 5) no campo NEX**.
Nível = NEX ÷ 5 (NEX 99% é o 20º). Campanhas que ainda usam o "Sistema exemplo" são migradas sozinhas; campanhas com regras editadas não mudam (ajuste em Regras). Variáveis disponíveis nas fórmulas: `nv`, `pv0`, `pvn`, `kv`, `pe0`, `pen`, `kp`, `san0`, `sann`. Código em `public/regras.js`.

## v4.2 · Livro de regras (editável pelo administrador)
O botão 📖 (ao lado da bandeja de dados) abre o **Livro de regras**: busca, categorias e verbetes. Todos consultam; só o **administrador** pode criar, editar e excluir verbetes, importar/exportar JSON e restaurar o padrão.
- Base em `public/regras-base.json`: 149 verbetes (regras gerais, classes, origens, patentes, 36 condições, 35 armas, munição, proteções e equipamento geral).
- As edições ficam no banco da campanha (`S.rb`) e entram no backup. API: `GET /api/rb`, `POST /api/admin/rb`, `POST /api/admin/rb-reset`.
- Importar aceita `{ "e": [ { "c": "Categoria", "n": "Nome", "t": "Texto", "g": "Fonte" } ] }`.
- Conteúdo: tabelas e resumos próprios a partir do *Livro de Regras* (2022) e de *Sobrevivendo ao Horror* (2024), sem copiar textos corridos. Rituais, poderes paranormais, Sanidade e dano mental, ameaças e cenário não foram incluídos: a página de licença do próprio livro os declara Identidade do Produto. O administrador pode cadastrá-los pelo painel.

## v4.3 · Classes e combate no Livro de regras
O livro agora tem a progressão de NEX das três classes, 50 poderes (19 de Combatente, 15 de Especialista e 16 de Ocultista), as 15 trilhas e o combate detalhado (iniciativa, ações, manobras, reações de defesa, dano massivo, morte, cobertura, objetos e investigação), tudo em resumos próprios.
- Campanhas que já tinham o livro editado recebem os verbetes novos automaticamente, sem perder edições; o que o administrador excluiu não volta. **Restaurar padrão** continua descartando tudo.
- Fora do livro por serem Identidade do Produto: rituais, poderes paranormais, Sanidade/dano mental, ameaças e cenário (o administrador pode cadastrá-los). Nas trilhas, o ritual exclusivo de 99% aparece só como "ritual exclusivo de Medo".

## v5.0 · Acabamento: luz de terror, HUD nas bordas e microinterações
Camada nova em `public/v5.css` e `public/v5.js` (carrega por último; nada foi removido, servidor e dados intactos).
- **Luz:** vinheta com tremulação de lâmpada, lanterna que segue o cursor (desktop) e pulso vermelho nas bordas quando PV/Sanidade ficam baixos. Foco visível, contraste de textos secundários e títulos com brilho.
- **HUD nas extremidades:** avisos empilhados no canto superior direito (entram e saem animados); dados e Som nos cantos inferiores; o conteúdo ganha folga para nunca ficar atrás dos botões flutuantes.
- **Controles adaptativos:** no toque, dados à esquerda e chat à direita, acima da barra inferior; no desktop, a tecla **D** aparece no botão de dados e **?** abre a folha de atalhos.
- **Feedback:** tremor de tela leve nas rolagens, impacto forte na falha crítica, brilho dourado com partículas no crítico e ao recuperar PV/SAN/PE, pancada ao reduzir. Respeita “reduzir movimento”.
- **Som procedural (Web Audio, sem arquivos):** impacto, brilho, cura, sino de aviso e alerta de vitais baixos, com eco sombrio. Obedece ao botão Som e ao volume. Service worker `op-v11`.

## v5.0.1 · Correção dos fundos
- Os arquivos `fundo/f1`, `f5`, `f6` e `f7` estavam como `.jpeg`, mas o app e o servidor só aceitam `.jpg`: quatro dos nove fundos davam erro 404 (sorteio da entrada, seletor do perfil e salvamento). Foram renomeados para `.jpg`.
- Os painéis (`main`, menu e barra superior) cobriam o fundo quase por completo; agora são mais translúcidos e o desfoque diminuiu. Cartões e janelas seguem sólidos. A vinheta da v5 ficou mais leve. Service worker `op-v12`.

## v5.0.2 · Imagens em tela cheia
- **Modo Narrador:** a imagem agora cobre a tela inteira (antes ficava limitada a 80% × 46% e com faixas pretas), entra com zoom brusco e o texto aparece por cima, sobre um degradê escuro.
- **Susto com imagem (Central do mestre):** envia uma imagem em tela cheia para todos os jogadores por cerca de 2 segundos, com flash, tremor e som grave. Botão “Testar só eu” para ensaiar antes. Respeita a opção de efeitos visuais de cada jogador. Service worker `op-v13`.

## v5.1.0 · Susto 2.0
Novo módulo `public/susto.js` (e pequenos acréscimos no `server.js`, que só repassa campos extras do efeito e o estado “pronto”).
- **Antecipação e silêncio:** o Susto agora cresce em ruído e tom (1,5 s), cai em silêncio total (0,5 s), dá o golpe (com a imagem em tela cheia, se houver) e termina com zumbido no ouvido, batimentos e a vinheta pulsando.
- **Alvo e atraso:** o mestre escolhe um jogador específico ou todos, e um atraso oculto (3, 5, 10 ou 20 s). **Sequências prontas:** Corredor, Presença e Emboscada.
- **Painel ☠ na borda direita (só mestre):** botões dos 8 efeitos com teclas **1 a 8**, alvo, intensidade (suave/normal/forte), atraso, antecipação, “Só eu (ensaio)” e recarga de 2,5 s contra clique duplo. A imagem escolhida em Central do mestre → Susto com imagem é usada pelo 💀.
- **Segurança:** limitador de áudio (compressor) no som procedural; cada jogador escolhe **Normal, Suave ou Desligado** em Configurações e tem um botão **⏸** discreto para pausar tudo. O mestre vê quem está **pronto, sem som, com aba oculta ou pausado** (jogadores só informam ao servidor “som liberado / aba visível / pausado”). Os áudios enviados pelo mestre também obedecem à pausa e ao “desligado”.
- Fica para depois: gatilhos automáticos (armar o susto para a próxima rolagem de um jogador). Service worker `op-v14`.

## v6.0 · Imersão: dossiê da Ordem
Camada nova em `public/v6.css` e `public/v6.js` (só acrescenta; layout e dados do jogo intactos).
- **Monitor biométrico:** PV, Sanidade e Esforço do agente ativo ficam sempre visíveis na barra superior, em medidores segmentados com eletrocardiograma que acelera quando a vida cai (e fica reto em 0 PV). Clique para abrir a ficha. Sem agente ativo, o monitor some.
- **A interface adoece com o agente:** com Sanidade abaixo de 50% os títulos começam a falhar; abaixo de 30% ganham aberração de cor e tremor, e as bordas pulsam em vermelho (também quando a vida está crítica). Ao entrar em estado crítico durante a sessão há alerta sonoro e flash. Atributos `data-san` e `data-pv` no `<html>` (ok, warn, crit) para quem quiser estilizar mais.
- **Dossiê:** cartões com marcas de registro nos cantos, menu lateral indexado (01, 02…) com trilho aceso no item ativo, campos com foco aceso e carimbo CONFIDENCIAL na ficha. Ao trocar de módulo, uma linha vermelha “lê” o arquivo de cima a baixo. Barras de rolagem e seleção de texto temáticas. Respeita “reduzir movimento”. Service worker `op-v15`.

## v7.0 · Acabamento final (testado com navegador real)
Camada `public/v7.css` + `public/v7.js`, ajustes em `v5.js`, `susto.js`, `v6.js` e `server.js`, e testes em `tests/`.
- **Legibilidade (corrigida a partir de capturas):** a lanterna da camada surreal escurecia 74% de tudo fora do cursor, e ficava presa no canto até o mouse se mexer. Agora começa no centro e escurece no máximo 44%; a vinheta da v5 também ficou mais leve.
- **Celular:** a fileira de botões flutuantes (dados, livro, som, canal) ficou alinhada sem sobreposição; verificado em celular, tablet e desktop, como mestre e como jogador.
- **Desempenho e conforto:** *modo leve* automático (mede os quadros por segundo e considera memória/núcleos) ou manual; *reduzir efeitos intensos* (sem flashes, tremor, glitch nem luz tremulante; sustos viram “suaves”). Em Configurações → Meu perfil.
- **Som:** sussurros em estéreo (esquerda/direita), drone dissonante que cresce quando a Sanidade cai (abaixo de 50% e de 30%), volumes separados para efeitos de cena e ambiente de sanidade, e limitador de áudio.
- **Entrada na sessão:** tela que libera o áudio, avisa do tema e deixa cada um escolher a intensidade; seguida de um tutorial curto (revisável em Configurações).
- **Central do mestre:** abas Mesa / Conteúdo / Atmosfera e **Cenas salvas** (fundo atual + ambientação + sequência de entrada, trocados para todos com um clique; ficam salvas no aparelho do mestre). O fundo troca com transição suave.
- **Mesa:** faixa de iniciativa na borda inferior (rodada e turno atual) em desktop e tablet; d20 que gira em 3D e pousa, com fundo escurecido para ler o resultado.
- **Imagens:** envios acima de 350 KB são reduzidos (até 1920 px) e convertidos para WebP no navegador; carregamento sob demanda; anexos com moldura de foto de evidência.
- **Testes:** `npm test` (sintaxe de todo o JS, CSS balanceado, camadas carregadas, 9 fundos, service worker, login e efeitos com alvo/atraso/“pronto”). `/api/rdy` agora tem limite de frequência. Service worker `op-v16`.
- **Ainda não feito:** unificar o motor de áudio original com o da v5+ (hoje são dois), reduzir o volume do ambiente original durante o Narrador, dividir o JavaScript embutido no `index.html` e consolidar o CSS em variáveis, ilustrações para telas vazias e iniciativa no celular.

## v7.0.1 · Excluir mapa
- **Mesa de jogo → botão “Excluir mapa”** (ao lado de “+ Mapa”, só mestre): apaga o mapa selecionado para todos, com confirmação. O servidor exige pelo menos um mapa; por isso, no último, o botão vira **limpar** (remove imagem, tokens, paredes e marcadores, mantendo nome e identificador). Service worker `op-v17`.

## v8.0 · Mesa 3D imersiva e tour do mestre
- **Vista 3D** (Mesa de jogo → botão *Vista 3D imersiva*; volta ao 2D com *Voltar ao mapa 2D*). Usa os mesmos dados do mapa (tokens, paredes, objetos, marcadores, névoa, luz, imagem de fundo): terreno com relevo e vale ao redor, sombras reais, neblina, céu dinâmico (sol/lua, nuvens, estrelas; *Auto* segue a hora do Calendário; *Noite* automática quando a iluminação do mapa está ligada para jogadores), texturas procedurais com relevo, árvores, rochas, lápides, ruínas, montanhas e brasas ao redor. Câmera com inércia (mouse e toque: 1 dedo gira, 2 dedos fazem zoom e mover). Arraste um token para movê-lo (mesmas regras do 2D: casa da grade, paredes bloqueiam jogadores); toque num objeto para abrir/fechar. Paredes, névoa e objetos novos continuam sendo desenhados no 2D. Código em `public/mapa3d.js` e `public/v8.css`.
- **Three.js** é carregado de `/vendor/three.min.js` e `/vendor/OrbitControls.js` se existirem; senão do jsDelivr (r128). Para funcionar offline, copie esses dois arquivos para `public/vendor/`. Sem WebGL ou sem internet o app volta sozinho ao 2D.
- **Tour do mestre e administrador** (`public/guia.js`): botão *? Tour* na Vista 3D, em Regras, Central do mestre e Administração.
- **Regras em modo fácil** (topo de Regras): predefinições *Ordem Paranormal (Livro)* e *Sistema simples*, botões de variáveis que inserem na fórmula em edição e simulador de PV/PE/SAN/Defesa por classe e NEX. Service worker `op-v18`.

## v8.1.1 · Bloco 1 (revisão) · Runas, olho, crachás e dossiê visível

Revisão do Bloco 1 depois de rodar o app e olhar a arte de verdade. Mudou só visual e ferramentas de arte; servidor, dados e módulos intactos.

- **Relíquias dos elementos** (`arte/sangue|morte|energia|conhecimento|medo|sombra.svg`): os glifos deixaram de ser ícones (gota, caveira, fantasma) e viraram **runas compostas** (haste, ramos, losango, cruz), no vocabulário das runas de referência. Materiais: ferro oxidado enegrecido (Sangue), osso talhado (Morte), pedra com musgo (Energia), madeira queimada (Conhecimento), basalto frio (Medo) e madeira calcinada (Sombra, agora um eclipse com olho rubro). Sulco entalhado, relevo iluminado e brilho próprio de cada elemento.
- **Olho** (`arte/olho.svg`): íris grande em anéis riscados e espiral com relevo vítreo, cortada pelas pálpebras; cílios longos de fibra branca sobre pálpebra carbonizada; costura com grampos de metal; veias saltadas; canto lacrimal costurado (antes era um triângulo solto). Legível de 52 px até tela cheia.
- **Crachás** (`arte/av-*.svg`): placa militar de cantos arredondados com furo para cordão e bisel. **Faixas** (`arte/b-*.svg`): tinta descascada e metal escovado corrigidos (sumiram os riscos claros soltos).
- **Dossiê visível** (`op.css`, `v7.css`, `v8.css`): o Bloco 1 original cobria o papel com véus de 84% de preto; agora a textura aparece. Novo: canto de papel dobrado nos cartões, fita adesiva nas faixas, clipe de papel e carimbo nas janelas, parafuso nos botões de chapa, riscos de película, bolor quente e vinheta nas bordas, granulação analógica.
- **Correção:** o `<main>` do app tem a classe `.in` (animação de entrada) e herdava o estilo dos campos de texto, ficando quase preto. A regra agora é `.in:not(main)`.
- `fundo/papel.jpg` mais claro, sem emendas, com vincos de dobra. `couro.jpg` e `grao.png` iguais.
- `sw.js`: cache `op-v20` (as imagens usam cache primeiro; sem isso os jogadores continuariam vendo a arte antiga).
- `tools/gerador-arte/`: `elementos.py`, `olho.py`, `placas.py`, `mats.py` e `texgen.py` atualizados. Rode `python3 elementos.py && python3 olho.py && python3 placas.py && python3 texgen.py ../../public/fundo` para regerar tudo.
- Teste novo: toda a arte em `public/arte/` é SVG bem formado e o olho mantém o formato 400×240.

## v8.2.0 · Bloco 1 (conclusão) · Olho fiel à referência, selo, círculo, hero e ícones do app

Fecha o Bloco 1. Mudou só visual e ferramentas de arte; servidor, dados e módulos intactos.

- **Olho** (`arte/olho.svg`): refeito sobre a imagem de referência. A íris em espiral agora domina a abertura (antes era pequena e cortada pelas pálpebras), com anéis riscados e relevo vítreo; cílios longos e grossos só na pálpebra superior, curtos e poucos na inferior; arcos concêntricos riscados dentro da órbita e anéis elípticos por fora; veias saltadas até a borda da íris; costura com grampos de metal; halo quase preto.
- **Selo** (`arte/selo.svg`): chapa de ferro enegrecido com tinta de sangue seca, texto CONFIDENCIAL · ORDEM PARANORMAL gravado em volta, olho de pupila vertical e rebites. Recortado em disco (sem fundo quadrado), pois é usado como marca d'água.
- **Círculo ritual** (`arte/circulo.svg`): pedra fria rachada com o pentagrama, as cinco pontas dos elementos e runas pequenas; brilho violeta nos sulcos. Usado na camada surreal e no fundo da entrada.
- **Hero** (`arte/hero.svg`): parede de madeira calcinada com o olho-selo entalhado e brilhando em brasa, cidade em silhueta com janelas acesas e névoa. Usado na entrada e na capa do perfil.
- **Ícones do app** (`arte/icon-192.png`, `icon-512.png`): chapa de ferro com pentagrama e olho em sangue, rebites nos cantos; legível a 192 px. Gerados a partir do SVG com navegador (Playwright).
- Novo `tools/gerador-arte/extras.py` gera os quatro itens acima; `olho.py` ajustado. Para regerar tudo: `python3 elementos.py && python3 olho.py && python3 placas.py && python3 extras.py && python3 texgen.py ../../public/fundo` (o `extras.py` precisa de `playwright` só para exportar os PNGs).
- `sw.js`: cache `op-v21`. Teste novo confere textura/relevo no selo, círculo e hero e as dimensões dos ícones.

## Novidades v8.3 a v8.6 (Blocos 2, 3 e 4)

- **Mapa 3D e sincronização (8.3):** mapa ativo compartilhado (o mestre escolhe, os jogadores acompanham), nome do mapa editável pelo mestre, atualização instantânea do 3D a cada operação recebida, movimentos enviados como deltas (`mv`), objetos acionáveis por jogadores (`ob`), ferramentas de criação só para mestre/admin (painel 🛠 no 3D), HUD recolhível, texturas com relevo (concreto, metal, madeira), lâmpadas tremeluzentes com sombra e névoa volumétrica.
- **Regras por classe (8.4):** `regras.js` mostra um cartão por classe (PV, PE e SAN com valor inicial, ganho por nível e caixas "soma Vigor/Presença"). As fórmulas são fixas e ficam no servidor; campanhas antigas migram sozinhas (a configuração anterior vai para o histórico).
- **Assistente em abas, galeria e elementos (8.5):** `wizard.js` (formulário em etapas com pré-visualização, galeria de até 12 imagens com capa, anexos em Ingredientes e editor de elementos com cor).
- **Dados 3D e trilha sonora (8.6):** `dados3d.js` (física própria, osso/pedra/metal, crítico e desastre) e música ambiente gerada em tempo real no fim de `susto.js` (volume, mudo e clima; tecla M). Preferências em Configurações > Preferências: "Rolar dados 3D na tela", "Material dos dados", "Trilha sonora".

## v8.7 · Desempenho e login

- **Login:** botão 👁 para mostrar/ocultar a senha digitada.
- **Menos travamentos:** a tela inteira não é mais refeita a cada mensagem de chat, efeito ou presença (só quando o dado exibido muda); rajadas de atualizações viram uma renderização; salvar no navegador espera 0,5 s; sem desfoque de fundo (`backdrop-filter`) nem mistura `screen` em tela cheia; gradientes de tela cheia deixaram de acompanhar o mouse; partículas de fundo em 30 quadros/s e pausadas sobre o mapa 3D; luzes pontuais do 3D sem sombra de cubemap; texturas procedurais menores; regulador automático de resolução do 3D.

## v8.8 · Anexos (PDF/áudio/foto) e assistente deslizante

- **Envio de arquivos:** limite padrão de 30 MB (variável `MAX_UPLOAD_MB`); acima disso o servidor responde com mensagem clara em vez de cortar a conexão; PDFs com bytes antes do `%PDF-` são aceitos; o servidor entende `Range` (206), necessário para tocar áudio no iPhone e abrir PDFs grandes; o app mostra o motivo exato da falha.
- **Anexos:** botões separados 📷 Foto, 📄 PDF e 🔊 Áudio (o seletor único com `image/*` só abria a galeria em alguns celulares), com seleção de vários arquivos de uma vez. Valem para Animais, Ingredientes e Diário.
- **Assistente em abas:** as etapas ficam lado a lado e se deslizam com o dedo (rolagem com encaixe), com pontos, indicação "2 de 4" e botões Anterior/Próximo; no celular o formulário ocupa a largura toda e cada etapa rola sozinha.

## v8.9 · Robustez (não perder o que foi digitado)

- **Queda de conexão:** se o envio falhar por rede, as alterações ficam guardadas, aparece o aviso "Sem conexão com o servidor" e o envio é repetido (2 s, 4 s … 15 s) e ao voltar a rede. Antes o app recarregava do servidor e descartava o que estava digitado. Recusas do servidor (permissão etc.) continuam recarregando o estado oficial.
- **Formulários:** rascunho automático (7 dias) com "Restaurar/Descartar" ao reabrir; salvar funciona mesmo se a lista foi recarregada com o formulário aberto; Esc fecha a janela.
- **Telas:** erro em uma tela mostra um cartão com "Tentar de novo / Ir ao painel" em vez de travar o app; erros inesperados viram um aviso discreto (no máximo um a cada 15 s).
- **Celular em repouso:** ao voltar depois de 30 s com a tela bloqueada, o app ressincroniza sozinho.

## v9.0 · Acessibilidade
Camada nova, carregada por último (`public/acess.js` + `public/acess.css`); não altera dados nem regras do jogo.
- **Configurações → Preferências → Acessibilidade:** tamanho do texto (normal, 115%, 130%), **alto contraste** (liga sozinho se o sistema pedir `prefers-contrast: more`), **reduzir animações e efeitos** (também desliga sustos, flashes e partículas e devolve o ajuste anterior ao desmarcar; `prefers-reduced-motion` do sistema também é respeitado) e **ler o chat em voz alta** (leitor de tela).
- **Teclado:** link "Pular para o conteúdo", foco visível amarelo em tudo, foco vai para o conteúdo ao trocar de tela, **Esc fecha janelas e a galeria**, Tab/Shift+Tab ficam presos dentro da janela aberta e o foco volta ao botão de origem.
- **Leitor de tela:** região "ao vivo" para avisos e chat; nomes para botões só com ícone (✕, ☰, 🎲…), campos sem rótulo (inclusive a senha do login), imagens decorativas, itens clicáveis que viram botões (Enter/Espaço), menu principal rotulado, item atual marcado e título da página por tela; mensagens de erro do login são anunciadas.
- **Mapa sem mouse:** painel "Mover tokens pelo teclado e descrever o mapa" abaixo da Mesa, com escolha do token, passo de 1 a 5 casas, setas (norte/sul/leste/oeste) e descrição falada de tokens, objetos e névoa por coluna/linha.
- Correções internas: "×" agora recebe nome acessível; o aviso (toast) não é mais lido duas vezes; o script não quebra se a Mesa ainda não existir.
- Service worker `op-v29`. `npm test` ganhou `tests/acess.test.js` (37 testes no total).

## v9.0.1 · Correções
- **Mesa de jogo abria com erro** ("Cannot set properties of null (setting 'opt')") para mestre/admin na primeira abertura do mapa 3D: o painel de ferramentas gravava `T.opt` antes de o 3D iniciar. As opções agora ficam guardadas à parte e são entregues ao 3D quando ele inicia.
- **Imagem anexada (Arquivo Pessoal etc.)** abria o arquivo cru em outra aba, sem volta. Agora abre ampliada dentro do app, com **Fechar**, **Esc**, toque no fundo e "Abrir original" (Ctrl/Shift+clique ainda abrem a aba).
- Com **Reduzir animações** marcado, o resultado do dado aparece num aviso (antes só tocava o som). Service worker `op-v30`.

## v9.0.2 · Mesa limpa, PDF no app e dado sobre o mapa
- **Mesa limpa:** na tela Mesa de jogo somem o grão, a vinheta escura, os riscos de película, a poeira e o brilho que ficavam por cima do mapa (o `.m3d::after` do 3D, que escurecia a cena, foi removido de vez). Nas outras telas o clima continua.
- **PDF dentro do app:** o anexo em PDF abre num visualizador com **Fechar**, **Esc**, **Baixar** e **Abrir em outra aba**. Em aparelhos que não exibem PDF embutido (a maioria dos Androids) aparece um aviso com os botões de baixar/abrir.
- **Dado 3D acima do mapa em tela cheia:** antes o mapa (camada 60) cobria o dado (camada 50/51), então a rolagem "sumia" na Mesa. Service worker `op-v31`.

## v9.1 · Leitor de PDFs e desempenho
**Leitor de PDFs (botão 📄 ao lado do Livro de regras, ou Alt+P)**
- Abra **até 8 PDFs ao mesmo tempo**, cada um numa aba; troque entre eles sem perder a página. As abas, a página e o zoom de cada PDF são lembrados, inclusive depois de recarregar.
- Painel **lateral** no computador (a mesa se desloca para o lado e não fica coberta; arraste a borda ou use ⇔ para mudar a largura; ⛶ é tela cheia) e **gaveta** no celular. **Esc ou –** minimiza sem fechar nada.
- Busca no PDF (ignora acentos, destaca o trecho e pula para o primeiro resultado; Enter/Shift+Enter avançam), ir para a página, zoom (+/−/largura; teclas + − 0) e texto selecionável/copiável.
- **☰ Biblioteca:** lista os PDFs da campanha (o mestre vê todos; o jogador vê os seus e os enviados pelo mestre/admin), com filtro por nome e botão **＋ Enviar PDF**. Clicar num PDF anexado a uma ficha/arquivo também abre no leitor.
- Usa o **pdf.js 6.2 embutido** em `public/vendor/pdfjs` (Apache-2.0): funciona sem internet e em celular, que não mostra PDF embutido. Se algo falhar, aparece "Abrir em outra aba / Baixar".
- Leve: só as páginas visíveis são desenhadas (as distantes são liberadas; 150 páginas rolando sem parar mantêm ≤ 6 desenhadas), um único worker para todas as abas e a indexação da busca só começa quando você clica em buscar.

**Desempenho**
- Servidor: **ETag + 304** nos arquivos estáticos (o navegador deixa de baixar tudo a cada abertura), gzip em cache também para `.mjs`, `/vendor` em cache por 7 dias e PDFs/arquivos grandes enviados em **streaming com Range** (antes cada pedido parcial lia o arquivo inteiro na memória).
- **Modo leve automático contínuo:** o app mede os quadros por segundo a cada 25 s; duas medições lentas seguidas ligam o modo leve sozinho (e avisam). Escolha manual em Configurações continua valendo.
- Poeira/partículas não são mais desenhadas na Mesa limpa.
- Service worker `op-v32`; `/vendor` entra no cache depois do primeiro uso.
- Observação: o 3D (mapa e dados) ainda busca `three.min.js` r128 em `/vendor/three.min.js` e, se não existir, no CDN jsDelivr. Para funcionar 100% offline, coloque `three.min.js` (r128) e `OrbitControls.js` em `public/vendor/`.
- Testes: `tests/leitor.test.js` (48+ testes no total).

## v9.2 · Auditoria: dados, compatibilidade e desempenho
Detalhes técnicos em `ARQUITETURA.md`. Tudo foi medido/testado num Chromium real (ferramenta em `tools/auditoria.mjs`).

**Dados (servidor)**
- **Risco de perda da campanha corrigido:** se o Supabase falhasse ao ler no início, o primeiro salvamento enviava um banco vazio por cima da campanha inteira (reproduzido na v8.9). Agora o servidor sobe em *modo seguro* (não envia nada à nuvem até conseguir ler) e, quando a nuvem volta, mantém a cópia mais nova.
- `db.json` ilegível não é mais ignorado: usa `db.json.bak` e guarda o arquivo ruim em `db.corrupt-*.json`.
- Gravação assíncrona, com atraso máximo de 4 s (antes uma cena movimentada adiava o salvamento indefinidamente), backup a cada 10 min e envio à nuvem em fila única (antes gravações simultâneas podiam chegar fora de ordem).
- Sessões expiram por **inatividade** (30 dias sem uso) e as vencidas são removidas (antes cresciam para sempre e iam para o banco).

**Compatibilidade**
- Navegador com armazenamento **bloqueado ou cheio** (Safari com bloqueio de cookies, WebViews): antes a tela ficava preta (`SecurityError` na primeira linha); agora funciona em memória e avisa.
- **Um só `AudioContext`** compartilhado (Safari/iOS limita a ~4 e o som sumia em silêncio), liberado no primeiro toque.
- Botão **Convidar jogadores** não funcionava em `http`/WhatsApp/Instagram (sem `navigator.clipboard`): agora tem plano B.
- Envio de foto: libera a memória da imagem e não gera PNG gigante onde o navegador não codifica WebP.
- `api()` com tempo limite (rede móvel travada deixava a requisição pendurada), SSE tolera mensagem malformada e reconecta ao voltar para a aba, instalação do service worker não falha por um arquivo.
- **Responsivo:** a animação de entrada das telas criava rolagem horizontal momentânea (barra no desktop, "balanço" e zoom-out no celular): corrigido em 15 telas × 4 tamanhos. Janelas usam `dvh` (a barra do Safari não corta mais), botões de toque com ≥ 40 px.

**Desempenho**
- A maior causa de lentidão: o círculo ritual de 1500 px usava `mix-blend-mode`, que recompõe a tela inteira a cada quadro. Removido + canvases de fundo em resolução reduzida e sem `shadowBlur`: **CPU em repouso 56% → ~22%** neste ambiente (modo leve: ~16%), visual praticamente igual.
- Modo leve e leitor de PDF/Mesa limpa pausam as camadas decorativas.
- Sem vazamentos de memória: 36 ciclos pelas 15 telas, 30× abrir/fechar canal/dados/leitor, 60 mensagens e 25 rolagens — elementos vivos e listeners estáveis.
- Testes novos: `tests/dados.test.js` e `tests/compat.test.js` (65 no total). Service worker `op-v33`.
