# RECONCILIAÇÃO — Painel da Vida (LOCAL ⇄ ONLINE)

Fonte da verdade da paridade entre os dois projetos. **Regra:** nenhuma mudança
nova diverge sem ser anotada aqui primeiro. Ao aplicar um item, marque o status.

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
| →L-01 | **Edição inline de conteúdo** (`Edit.lista`) em hábitos, promessas, metas, exames, ambiente, mercado | `editar.js`, `data-toggleedit`, `garanteIds` | Grande. Precisa portar `editar.js` e ganchos. Local não edita nada disso hoje | PENDENTE |
| →L-02 | **Constelação animada/dinâmica** no hero | `constelacaoSVG` O1942 (`csDesenha/csPop/csNovo/csCompleta`) | Portada para o local (função + CSS + state vars + reset ao trocar de aba). Verificado no DOM: csPop/csFade animam, sem NaN | ✅ FEITO 2026-09-10 |
| FIX-03 | **Card recolhível não recolhia quando o corpo tem classe com `display`** (Autoavaliação: `.radarCx{display:flex}` vencia o `[hidden]`) | Regra `[hidden]{display:none!important}` adicionada no LOCAL e no ONLINE. Bug existia nos dois | ✅ LOCAL / ⚠️ online no arquivo, falta deploy |
| FIX-04 | **Ajustes pedidos pelo Felipe (2026-09-10)** — pill "Sincronizado" removida (libera o botão de refresh, que já existia); "Histórico" removido dos blocos da Rotina; Finanças: Gastos fixos, Banco e Transações recentes viraram seções recolhíveis (`finDet`) com chevron e sem o traço solto do `.cab2` fechado | Só no LOCAL (pedido específico dele) | ✅ FEITO 2026-09-10 |
| FIX-02 | **Rótulos da constelação cortados** (Dormir cedo/Devocional) — bug existia no ONLINE e foi copiado ao local | `.heroConstel{overflow:visible}` aplicado no LOCAL (verificado, todos os nomes inteiros) e no ONLINE (index.html L358). Online precisa de deploy pra ir ao ar | ✅ LOCAL / ⚠️ online no arquivo, falta deploy |
| →L-03 | **Finanças editáveis** — orçamento, categorias, "em caixa", meta patrimônio | `data-orcedit`, `finCats()`, `abrirModalCategoria`, `data-caixaedit` | Ver decisão D-03 (base de cálculo das categorias difere) | PENDENTE |
| →L-04 | **Treino editável** — modal de exercícios/séries, arrastar dia, meta de peso, "+ pesagem" | `abrirModalTreino`, `moverTreino`, `data-pesometa`, `data-pesonovo` | Online semeia via questionário; no local precisa de um `treinosPadrao` default | PENDENTE |
| →L-05 | **Lembretes de bloco + avisos no canto** | `panel-features.js` (`mostrarLembrete`, `verificarLembretes` 10s, `lembreteBotao`, `#pvReminderAlerts`) | Notificação do navegador + som + snooze. Local não tem nada disso | PENDENTE |
| →L-06 | **Cards recolhíveis + player recolhível** — Autoavaliação, Mantra, Oração | `pvFoldCard`/`pvCardToggle`/`pvOracaoToggle`, `pvAudioBotao` | Portado (wrappers + CSS + listener dedicado). Reusa o áudio próprio do local (não importou `pvAudioBotao`); pref em `E.preferencias.cardsOcultos`/`oracaoOculta` via `salvar()`. Oração agora nasce visível. Verificado no DOM (recolhe/expande/persiste, áudio não é toggle) | ✅ FEITO 2026-09-10 |
| →L-07 | **Tag "HOJE"** no card do dia (Hábitos) + **apagar nota individual** do diário | O2117; `notaControles` ×, `pvEditable` O2149 | Dois ajustes pequenos na aba Hábitos | PENDENTE |
| →L-08 | **"Ritual das 21h" dinâmico** (do bloco de encerramento) | `rotinaAtual()` O2128 | Local está hardcoded "21h" (L1971) | PENDENTE |
| →L-09 | **Rotina: todo bloco marcável + histórico abaixo + chip Lembrete por bloco** | O2208, `data-blocolembrete` | Local só o bloco AO VIVO ganha botões e histórico fica acima | PENDENTE |
| →L-10 | **Estudo "Autofagia — reciclagem das células"** em Saúde (com fontes Nobel/PubMed/NIH) | `data-estudoautofagia` O3494 | Bloco de conteúdo, portável direto | PENDENTE |
| →L-11 | **Jejum configurável** — janela/jantar/dormir/regras dinâmicos | `jantarMin()`, `E.perfil.dormir`, `regrasJejum()` O3387/3484 | Local tem horários fixos. Portar sem questionário exige defaults | PENDENTE |
| →L-12 | **Livros: adicionar/editar + biblioteca inicial** | `data-livronovo`, `abrirModalLivro`, `data-livroedit`, `BIBLIOTECA_INICIAL` | Local usa PDF no Mac (`b.arq`); manter esse caminho e só somar edição | PENDENTE |
| →L-13 | **Metas do ano categorizadas** (`META_CATEGORIAS` + `metaCategoria`) | O2057–2063 | Enriquece o card de metas; ver se conflita com layout atual | PENDENTE |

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
