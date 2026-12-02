# Arquitetura

Mesa virtual multijogador. **Servidor Node sem dependências** (`server.js`) + **cliente em JavaScript puro** (`public/`), sem etapa de build.

## Visão geral

```
navegador ──HTTP/JSON──▶ server.js ──▶ db.json (disco)  ──(opcional)──▶ Supabase (tabela kv)
    ▲                        │
    └────── SSE (/api/events) ◀┘   estado compartilhado: o servidor é a fonte da verdade
```

- **Estado:** um objeto `db` em memória (`users`, `sess`, `S` = campanha, `up` = metadados de arquivos). Salvo em `db.json`; opcionalmente espelhado no Supabase para sobreviver a reinícios no plano gratuito do Render.
- **Sincronização:** o cliente edita o objeto local `D` e envia só a **diferença** (`flushOps`) como operações (`/api/ops`). O servidor valida por papel (`applyOp`), aplica, incrementa `rev` e transmite as operações por **SSE** a todos. Mensagens de chat e efeitos não refazem a tela (só atualizam seu pedaço).
- **Papéis:** `jogador`, `mestre`, `admin`. Cada resposta é filtrada por papel (`viewFor`): jogador não recebe segredos do mestre.
- **Arquivos enviados** ficam em `uploads/` (e, com Supabase, em base64 como `f:<nome>`); são servidos com `ETag`, `Range` e, para arquivos grandes, em *streaming* (`serve()`).

## Persistência (v9.2) — regras que não devem ser quebradas
1. **Leitura:** `db.json` → `db.json.bak` → `db.json.tmp`. Arquivo ilegível é **guardado** como `db.corrupt-<hora>.json`; nunca se recomeça do zero em silêncio.
2. **Gravação:** assíncrona e atômica (`.tmp` + `rename`), no máximo 4 s de atraso mesmo sob ações contínuas; `db.json.bak` a cada 10 min; `SIGTERM/SIGINT` gravam de forma síncrona.
3. **Nuvem:** envio em **fila única** com recuo exponencial (a versão mais nova sempre vence). Se a leitura inicial da nuvem falhar, o servidor sobe em **modo seguro**: **não envia nada** à nuvem até conseguir ler; ao voltar, mantém a cópia com maior `rev`.
4. **Manutenção horária:** remove sessões vencidas (30 dias **sem uso**), tentativas de login e presenças antigas.

Testes: `tests/dados.test.js` (inclui um Supabase de mentira que cai e volta).

## Cliente: ordem de carga e responsabilidades
`index.html` contém o núcleo (estado `D`, `api()`, `R()` = render da tela ativa, módulos 1–15, efeitos básicos). Os demais arquivos **só acrescentam** por cima, na ordem abaixo — os que embrulham funções globais (`rollFx`, `chatNew`, `VIEW.mesa`) dependem dessa ordem.

| Ordem | Arquivo | Papel |
|---|---|---|
| 0 | script inline do `<head>` | **Compatibilidade:** `localStorage` bloqueado/cheio → memória; um `AudioContext` compartilhado (`window.OPAC`) |
| 1 | `ficha.js`, `perfil.js` | ficha visual; perfil, anexos (imagem/PDF abrem no app), `copiar()` |
| 2 | `v3.js`, `regras.js`, `wizard.js` | jogabilidade/celular; regras por classe; assistente em abas |
| 3 | `dados3d.js`, `livro.js` | dado 3D (Three.js sob demanda); Livro de regras |
| 4 | `surreal.js`, `v5.js`, `susto.js`, `v6.js`, `v7.js` | camadas de atmosfera, som, sustos, imersão, **modo leve** e medidor de FPS |
| 5 | `mapa3d.js`, `guia.js` | Mesa 3D; tour do mestre |
| 6 | `leitor.js` | **Leitor de PDFs** (pdf.js em `vendor/pdfjs`) |
| 7 | `acess.js` | **Acessibilidade** — sempre o último |

CSS na mesma lógica (`op.css` … `v8.css`, `leitor.css`, `acess.css`). `sw.js` é o service worker (rede primeiro para HTML/JS/CSS; cache primeiro para arte e `vendor`).

## Orçamento de desempenho
- **Nunca** usar `mix-blend-mode` em camadas de tela cheia (força recomposição de toda a tela a cada quadro: foi a maior causa de lentidão).
- Canvases decorativos de tela cheia (`#bg`, `#fx`) rodam em **resolução reduzida**, ≤ 25 quadros/s, e **param** no modo leve, na Mesa limpa, com o leitor aberto e com a aba oculta.
- O app mede os quadros por segundo e liga o **modo leve** sozinho (duas medições lentas seguidas).
- Listas grandes (páginas de PDF) desenham só o que está visível e liberam o resto.
- Todo `URL.createObjectURL` precisa de `revokeObjectURL`; todo `setInterval` de longa duração precisa checar `document.hidden` ou ser barato.

## Como verificar
```
npm test                                   # 65+ testes (sem navegador)
npm i --no-save puppeteer-core
node server.js &
CHROME_PATH=... node tools/auditoria.mjs   # vazamentos, CPU em repouso e estouro horizontal em navegador real
```
