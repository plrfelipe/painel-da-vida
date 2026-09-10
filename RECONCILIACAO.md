# RECONCILIAÇÃO — Painel da Vida (LOCAL ⇄ ONLINE)

Fonte da verdade da paridade entre os dois projetos. **Regra:** nenhuma mudança
nova diverge sem ser anotada aqui primeiro. Ao aplicar um item, marque o status.

> ## ⚖️ REGRA FIXA (Felipe, 2026-09-10)
> **Tudo que o Felipe alterar no LOCAL vira regra no ONLINE.** O local é onde ele
> decide; o online segue. Ao aplicar um pedido dele no local, aplicar também no
> online **e subir** (o push continua pedindo o OK dele). Só não seguem as
> diferenças estruturais listadas no fim deste documento.

- **LOCAL** (privado): `/Applications/Documentos/PROJETOS/painel da vida/` — `index.html` inline + `server.py`, dados em `dados.json`.
- **ONLINE** (produto): `~/Documents/Codex/2026-09-04/o-x20/outputs/painel-web/` — `index.html` + módulos (`panel-features.js`, `onboarding.js`, `account.js`, `editar.js`…), dados no Supabase.

**Base:** matriz de divergência de 2026-09-09 (leitura código-a-código dos dois). Linhas são aproximadas.

### Legenda de status
- `PENDENTE` — a portar
- `FEITO` — já está nos dois
- `DECIDIR` — precisa de decisão de produto do Felipe (conflito real, não mecânico)
- `INTENCIONAL` — diferença proposital, **não** sincronizar

### Contagem inicial
- Portar ONLINE → LOCAL: **13**
- Portar LOCAL → ONLINE: **3**
- Decisões de produto: **4**
- Correção nos dois lados: **1**

---

## A. Portar ONLINE → LOCAL (features que o local não tem)

| # | Item | Onde/como no online | Bloqueio / nota | Status |
|---|------|---------------------|-----------------|--------|
| →L-01 | **Edição inline de conteúdo** (`Edit.lista`) em hábitos, promessas, metas | `editar.js`, `data-toggleedit`, `garanteIds` | Motor `Edit` + CSS + `garanteIds`/`idLivro` portados para o local (arquivo único). Ligado em **hábitos**, **promessas** e **metas**, com link "editar" em cada seção. Testado: criar/editar/remover nos 3, ids gerados. **Exames ficaram de fora de propósito** — ver FIX-05 | ✅ FEITO 2026-09-10 |
| FIX-05 | **Exames NÃO viraram editáveis** (divergência mantida de propósito) | — | O `EXAME` do local é rico (alvo, via, o-que-é, o-que-move, prazo) e alimenta as tags e o detalhe expansível; a versão editável do online só tem nome/valor/unidade. Portar **degradaria** o local. Fica como diferença intencional até o Felipe decidir | 🔶 INTENCIONAL |
| →L-02 | **Constelação animada/dinâmica** no hero | `constelacaoSVG` O1942 (`csDesenha/csPop/csNovo/csCompleta`) | Portada para o local (função + CSS + state vars + reset ao trocar de aba). Verificado no DOM: csPop/csFade animam, sem NaN | ✅ FEITO 2026-09-10 |
| FIX-03 | **Card recolhível não recolhia quando o corpo tem classe com `display`** (Autoavaliação: `.radarCx{display:flex}` vencia o `[hidden]`) | Regra `[hidden]{display:none!important}` adicionada no LOCAL e no ONLINE. Bug era só do LOCAL (o online já tinha `[data-cardcorpo][hidden]` no panel-features.css); no online a regra global entrou como blindagem | ✅ NOS DOIS |
| FIX-04 | **Ajustes pedidos pelo Felipe (2026-09-10)** — pill "Sincronizado" removida (libera o botão de refresh, que já existia); "Histórico" removido dos blocos da Rotina; Finanças: Gastos fixos, Banco e Transações recentes viraram seções recolhíveis (`finDet`) com chevron e sem o traço solto do `.cab2` fechado | Só no LOCAL (pedido específico dele) | ✅ FEITO 2026-09-10 |
| FIX-02 | **Rótulos da constelação cortados** (Dormir cedo/Devocional) — bug existia no ONLINE e foi copiado ao local | `.heroConstel{overflow:visible}` aplicado no LOCAL (verificado, todos os nomes inteiros) e no ONLINE (index.html L358). Aplicado nos dois | ✅ NOS DOIS |
| →L-03 | **Finanças editáveis** — categorias | `finCats()`, `abrirModalCategoria` | Executado junto com a D-03: "+ categoria", "editar" por card, renomear (propaga nos lançamentos e fixos), apagar (manda para "Outros"), base = % do que saiu no mês, selects usando a lista editável. **Orçamento e "em caixa" não portados** — o local já edita ambos por outros caminhos | ✅ FEITO 2026-09-10 |
| →L-04 | **Treino editável** — modal de exercícios/séries, arrastar dia, meta de peso, "+ pesagem" | `abrirModalTreino`, `moverTreino`, `data-pesometa`, `data-pesonovo` | Portado. A constante `TREINOS` virou **semente** do `E.treinos` (`garanteTreinos`); exercício deixou de ser texto e virou `{n,s}`. Modal com nome/dia/exercícios+séries, arrastar para trocar de dia, meta de peso editável e "+ pesagem". Sem questionário: os modelos vêm do próprio `TREINOS`. Testado: modal, add exercício, mover dia | ✅ FEITO 2026-09-10 |
| →L-05 | **Lembretes de bloco + avisos no canto** | `panel-features.js` (`mostrarLembrete`, `verificarLembretes` 10s, `lembreteBotao`, `#pvReminderAlerts`) | Portado inteiro para o local (chip por bloco, `pvDialog` com horário+dias, som, notificação do navegador, snooze 10 min, cartão no canto, painel em Configurações). `PanelCore.due/time` viraram `pvNaHora`/`pvHoraOk` locais; `E.lembretes` no `normalizar()`. Testado: salvar lembrete, cartão, disparo no minuto certo sem repetir | ✅ FEITO 2026-09-10 |
| →L-06 | **Cards recolhíveis + player recolhível** — Autoavaliação, Mantra, Oração | `pvFoldCard`/`pvCardToggle`/`pvOracaoToggle`, `pvAudioBotao` | Portado (wrappers + CSS + listener dedicado). Reusa o áudio próprio do local (não importou `pvAudioBotao`); pref em `E.preferencias.cardsOcultos`/`oracaoOculta` via `salvar()`. Oração agora nasce visível. Verificado no DOM (recolhe/expande/persiste, áudio não é toggle) | ✅ FEITO 2026-09-10 |
| FIX-06 | **Cabeçalho do card recolhível só respondia no texto do título** (28% da largura) | — | Port do →L-06 ficou incompleto: trouxe o `data-cardheader` no HTML mas não o *fallback* do online que faz o cabeçalho inteiro alternar (menos botões). Corrigido no LOCAL; o online já tinha em `panel-features.js` | ✅ FEITO 2026-09-10 |
| →L-07 | **Tag "HOJE"** no card do dia (Hábitos) + **apagar nota individual** do diário | O2117; `notaControles` ×, `pvEditable` O2149 | Portados (tag no `hcTop`, botão `×` com `pvEditable`/`pvNotaExcluir` + handler com confirmação). Testado: apaga só a nota, hábitos e horários do dia ficam | ✅ FEITO 2026-09-10 |
| →L-08 | **"Ritual das 21h" dinâmico** (do bloco de encerramento) | `rotinaAtual()` O2128 | Portado com `hTx()` lendo o bloco "Encerramento" da `ROTINA` do local (o local não tem rotina editável) | ✅ FEITO 2026-09-10 |
| →L-09 | **Rotina: todo bloco marcável + histórico abaixo + chip Lembrete por bloco** | O2208, `data-blocolembrete` | Felipe decidiu em 10/09: **"quero como o online"** — revoga o pedido de 04/09 ("só a barra AO VIVO") e restaura o Histórico, agora ABAIXO da tabela. Os 3 pontos aplicados: 13 blocos marcáveis, 13 chips de lembrete, Histórico abaixo. Verificado no DOM | ✅ FEITO 2026-09-10 |
| →L-14 | **Jornada do sono e "Última noite" em cards separados** + padding do conteúdo alinhado a 18px (pedidos do Felipe 10/09) | — | Os 4 marcadores viraram card próprio "Última noite". O `.jornStep` estava com 12px de padding contra os 18px do resto do painel — alinhado. **Aplicado nos DOIS** | ✅ FEITO 2026-09-10 |
| →L-10 | **Estudo "Autofagia — reciclagem das células"** em Saúde (com fontes Nobel/PubMed/NIH) | `data-estudoautofagia` O3494 | Portado para o fim do `vSaude` (as 3 fontes e as 4 tags). Atenção: o estudo das lagostas do local fica no **vTreino**, não na Saúde — errei o alvo na 1ª tentativa e corrigi | ✅ FEITO 2026-09-10 |
| →L-11 | **Jejum configurável** — janela/jantar/dormir/regras dinâmicos | `jantarMin()`, `E.perfil.dormir`, `regrasJejum()` O3387/3484 | Portado com uma melhoria sobre o online: em vez de criar `E.perfil.dormir`, a hora de dormir vem do **ciclo circadiano da aba Sono** (`E.saude.sono.meta.dormir`, editável), e o jantar vem do bloco "Jantar" da `ROTINA`. `JEJUM_REGRAS` → `regrasJejum()`; janela, "fecha a janela" e "na cama" deixaram de ser texto fixo. Testado: mudar o dormir propaga em regra, detalhe e jornada | ✅ FEITO 2026-09-10 |
| →L-12 | **Livros: adicionar/editar** | `data-livronovo`, `abrirModalLivro`, `data-livroedit` | Portado em versão adaptada: "+ livro" e "Editar" com título/autor/páginas/prateleira/status/capa. **Sem o upload de PDF do online** — no local o PDF é caminho no Mac (`b.arq`) e continua assim. `BIBLIOTECA_INICIAL` não portada (o local já vem com 22 livros). Testado: criar → renomear → apagar | ✅ FEITO 2026-09-10 |
| →L-13 | **Metas do ano categorizadas** (`META_CATEGORIAS` + `metaCategoria`) | O2057–2063 | Portado junto com o →L-01: cada card mostra a área (Intelectual/Renda/Patrimônio/Corpo), inferida pelo nome quando não definida, e a área é escolhível no editor | ✅ FEITO 2026-09-10 |

| FIX-07 | **Metas do ano sem categorias** (pedido do Felipe 10/09) | — | Desfaz o →L-13 na tela: o card volta a mostrar só o nome da meta e o editor perde o campo "Área". No LOCAL o código morto (`META_CATEGORIAS`, `metaCategoria`, `.metaNome`) foi removido; no ONLINE a função **fica**, porque as Finanças a usam para achar as metas de renda e patrimônio. Aplicado nos dois | ✅ FEITO 2026-09-10 |
| FIX-08 | **"Depois · <próximo bloco>" removido do card Agora** (pedido do Felipe 10/09) | — | Aplicado nos dois | ✅ FEITO 2026-09-10 |
| FIX-09 | **Botões dos blocos apareciam sempre** | — | Erro meu no port do →L-09: trouxe o HTML mas não a regra de opacidade do online. Agora ficam ocultos e surgem **só no hover** (mais o foco, para teclado). O Felipe pediu em 10/09 que nem a linha do bloco atual mostre botões — a exceção `agoraLin` foi removida dos dois. Também troquei a largura fixa de 108px por `min-width` **só no LOCAL**, porque lá os rótulos são longos ("Fiz o devocional agora") e cortavam. No ONLINE a largura fixa fica: os rótulos de lá são curtos ("Fiz", "Comecei") e há um teste (`test_features.cjs`) que trava essa dimensão de propósito | ✅ FEITO 2026-09-10 |
| →L-15 | **Saudação do hero contextual** (pedido do Felipe 10/09: "extraia esse mecanismo") | — | Mecanismo das saudações que mudam a cada visita, reescrito com conteúdo próprio (nada copiado da Anthropic): faixa da hora (6 faixas) + contexto do painel (dia do plano, hábitos de hoje, sequência do reboot, dia da semana) + sorteio que nunca repete a anterior (`ls.pvSaudacao`). Antes trocava só uma vez por dia. **No LOCAL** o nome sai de `E.perfil.nome` e há a contagem do Brasil; **no ONLINE** o nome vem de `USUARIO_NOME` (sem vocativo quando vazio ou "Minha conta"), a linha do Brasil não existe (dado pessoal) e o reboot respeita `modOn("nofap")` | ✅ FEITO 2026-09-10 |
| FIX-10 | **Botão de atualizar esmagado a 2px e fora da tela** | — | A `.tbar` tinha `flex:none` sem `flex-wrap`: com as pills ocupando mais que a largura, os itens encolhiam e o SVG do refresh virava 2px de largura (a altura seguia 14px), impossível de clicar. Agora a barra encolhe e quebra linha (`flex:0 1 auto` + `flex-wrap` + `.cabecalho` com `flex-wrap`), e o botão e o ícone ganharam `flex:none`. Testado em 820/1000/1200/1440px: sempre 30px, ícone 14px, dentro da área visível. Aplicado nos dois | ✅ FEITO 2026-09-10 |
| FIX-11 | **Nome em todas as saudações** (pedido do Felipe 10/09) | — | Antes só parte das frases tinha vocativo. Agora as 30 frases carregam o nome, com posição variada (início, meio, fim) para não soar mecânico. Placeholder `{n}`: sem nome, o vocativo é removido e a primeira letra recapitalizada, sem vírgula solta | ✅ FEITO 2026-09-10 |
| FIX-12 | **Tom das saudações simplificado** (Felipe 10/09: "está sendo criativo demais") | — | As frases estavam aforísticas ("a parte que rende é agora", "amanhã começa hoje", "a cama está chamando"). Reescritas no registro de saudação simples — curta, muitas vezes em pergunta, sem lição de moral ("Como foi o dia, {n}?", "De volta, {n}?", "Pronto quando você estiver, {n}."). Contextos também ficaram factuais: "dia 10 de 90" no lugar de "dois dígitos redondos". Aplicado nos dois | ✅ FEITO 2026-09-10 |

## B. Portar LOCAL → ONLINE (features que o online não tem)

| # | Item | Onde/como no local | Bloqueio / nota | Status |
|---|------|--------------------|-----------------|--------|
| →O-01 | **Aba Sono inteira** — rastreio dormir/acordar, jornada circadiana, relatório da semana, 4 marcadores | `vSono` L3211 + 5 modais + `sonoQualidadeAuto` L1845 | Portada (CSS+funções+modais+handlers+tickSono+NAV+ICO). **Sem mudança de schema**: o Supabase guarda o estado inteiro em JSONB; bastou estender o `normalizar()` pra preservar `saude.sono`. Verificado: node --check ok, testes .cjs 0 falhas, aba renderiza no navegador | ✅ FEITO 2026-09-10 (no arquivo; falta deploy) |
| →O-02 | **Card de sono rápido no Dashboard** (cafeína/água/qualidade) | `sonoRapidosHTML("dashSonoRapidos")` L1855/L1905 | Portado junto com →O-01; D-01 executado: card "Tarefa mais difícil de hoje" removido, `duasDash` aplicado. Dashboard do online = local. Verificado no navegador | ✅ FEITO 2026-09-10 (no arquivo; falta deploy) |
| →O-03 | **Festa / conquistas** (dia perfeito, recorde NoFap, meta 100%, marco concluído) | `checarFesta` L3942–3969 | Portada (festa+conquistas+checarFesta+CSS+flag confeteDoCard+gancho no pintar). Adaptações: confetti em `/static/confetti.json`; guarda `MODO==="server"` pra não festejar retroativo do estado vazio pré-login. Verificado no navegador | ✅ FEITO 2026-09-10 (no arquivo; falta deploy) |

## C. Decisões de produto — RESOLVIDAS (2026-09-10)

| # | Conflito | Decisão do Felipe | Vira ação | Status |
|---|----------|-------------------|-----------|--------|
| D-01 | **2º card do Dashboard** | Dashboard **igual ao local, mesmo design**. Remover "Tarefa mais difícil de hoje" do online; 2º card = **sono rápido** nos dois | Executado junto com →O-01/→O-02 em 2026-09-10 (no arquivo; falta deploy) | ✅ EXECUTADO |
| D-02 | **Aba "Marcos" / "Minha conta"** | **"Minha conta" com o resumo do mês (`resumoPlanoMes`) nos dois.** No LOCAL substitui o Marcos clássico e fica **sem login**. No ONLINE é a mesma página + login (multiusuário) | Executado no LOCAL 2026-09-10: `resumoPlanoMes`+`vMarcos` portados, pill "Minha conta" no topo (`data-vconta`), CSS `pl*`/`tpillConta`; Marcos clássico removido, 30 desafios mantidos. Verificado no navegador com dados reais | ✅ EXECUTADO |
| D-03 | **Base das categorias de Finanças** | **Igual ao online**: % sobre o que saiu no mês, categorias editáveis (`finCats()`) | Executado no LOCAL 2026-09-10: `finCats()`+`abrirModalCategoria` portados, "+ categoria"/"editar", base = % do que saiu, selects de transação/fixo usam a lista editável. Testado: criar/renomear/apagar persistem | ✅ EXECUTADO |
| D-04 | **Bíblia: NVI + Comparar + Entender (IA)** | **NVI só no local**; online **só Almeida**. Comparar/Entender-IA ficam **só no local**; futuro: IA barata via API (decidir depois, sob autorização) | Não sincronizar Bíblia. Vira INTENCIONAL. Entender-IA = backlog futuro | DECIDIDO |

## D. Correção para os dois lados

| # | Item | Nota | Status |
|---|------|------|--------|
| FIX-01 | **`esc()` e `barra()`** — usar a versão do online (escape completo `& < > " '` + 3º parâmetro `marcaInicio`) | Local igualado ao online (L1619-1621). Online já era a fonte. Verificado no navegador (sem erros, barras ok) | ✅ FEITO 2026-09-10 |

---

## Diferenças estruturais INTENCIONAIS (não sincronizar)

- **Login / Supabase / contas por usuário** — `account.*`, `body.auth-locked`, `flushSave`, `excluirConta`. (só online). **Nota (Felipe):** a "Minha conta" do local NÃO tem login e assim fica; não levar login/auth ao online por enquanto. Plano: melhorar a "Minha conta" no local primeiro, depois portar a versão melhorada ao online (sem login).
- **Questionário/onboarding de 8 telas** + vinheta de abertura (`intro.webm`), `modOn`, `refazerQuestionario`. (só online)
- **Persistência** — Supabase (`app.py`) × `dados.json` (`server.py`). (por natureza)
- **Handy / menu bar / comando de voz / parser de fala** — `/api/falar`, `alternarMic`, `avisoLocal`, ajuda de voz. (só local, por design)
- **Marca "Ponto vivo" / favicon adaptativo** — `favicon-dark/light.svg`. (produto online)
- **E-mail de contato / atualização silenciosa / cold start do Render** — `EMAIL_CONTATO`, `panel-updates.js`, `/api/version`. (infra do produto)
- **Sinalização de novidades não lidas** (`atualizarIndicadorNovidades`, ponto verde) — nasceu como infra do produto; se você quiser no local, promover para item →L novo.
- **Conteúdo pessoal do dono** — "Brasil em X dias · 24 out" e stat "Brasil" do hero. Dado pessoal, não recurso.
