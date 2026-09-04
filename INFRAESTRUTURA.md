# Infraestrutura — Painel da Vida (site)

> Atualizado em 04/09/2026. **Este projeto é o site para outras pessoas.**
> O painel privado do Felipe é outro, em `/Applications/Documentos/PROJETOS/painel da vida`,
> roda local com `dados.json` e **não compartilha código com este** (decisão de 04/09).

## Endereços

| O que | Onde |
|---|---|
| Site | https://painel.odarkflow.online |
| Endereço do Render | https://painel-da-vida.onrender.com |
| Código | github.com/plrfelipe/painel-da-vida (privado) |
| Pasta local | `~/Documents/Codex/2026-09-04/o-x20/outputs/painel-web` |

## As quatro contas que sustentam o site

**Render** — serve o Python (`app.py` via gunicorn). Plano **Free**, região Singapura,
serviço `srv-dad93qoae00c739bamjg`. Publica sozinho a cada commit na `main`.
⚠️ No plano Free o serviço **dorme após ~15 min sem visita** e o próximo acesso espera
30–60 s vendo uma tela do Render. Depois de acordado responde em ~0,3 s.
Resolver com ping externo a cada 10 min (grátis) ou plano pago (~US$7/mês).
Variáveis: `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` (só chave pública; nunca `service_role`).

**Supabase** — contas e dados. Projeto `yyjgpbnwfcpwyitmprgv` (RMIDIA LTDA, plano Free).
Tabela `panel_states` (uma linha por usuário) com RLS ativo, `anon` revogado e a função
`save_panel_state` controlando conflito por revisão. O `schema.sql` recria tudo.
Verificado: nem com a chave pública em mãos alguém lê dados de outra conta.

**Resend** — envio de e-mail. Domínio `contas.odarkflow.online` **verificado**,
região Tokyo. Ligado ao Supabase por SMTP: `smtp.resend.com:465`,
remetente `painel@contas.odarkflow.online`, nome "Painel da Vida".
Confirmação de cadastro e recuperação de senha **funcionando** (entregas confirmadas em 04/09).

**Cloudflare** — DNS de `odarkflow.online`. `painel` → CNAME para o Render (DNS only),
certificado emitido. DKIM e SPF do Resend em `contas`.

## O questionário de reinicialização

`onboarding.js` + `onboarding.css`, servidos em `/static/`. Roda **uma vez**, logo após o
login, quando `state.perfil.onboarding` não existe. São 15 telas cobrindo as 5 fases do
Mapa (vida atual, anti-visão, visão, horizontes, obstáculos) mais a estrutura.

Do que a pessoa responde, o painel monta sozinho:

- `perfil.inicio` — dia 1 dos 90 é a data do cadastro
- `rotina` — a grade do método **deslocada para o horário dela** (proporções preservadas)
- `habitos`, `promessas`, `metas`, `aval` (o radar), `direcao.anti` / `direcao.visao`
- `tarefas` — as 7 tarefas da primeira semana, escolhidas pela prioridade que ela marcou
- `perfil.mapa` — a entrevista inteira guardada, matéria-prima para escrever o Mapa depois

A **síntese** (diagnóstico, as 3 alavancas, o estacionamento) ainda é feita à mão: não há
chave de API da Anthropic no projeto. Automatizar isso custa centavos por pessoa.

Para testar sem publicar: `teste-questionario.html` na raiz roda o questionário inteiro e
mostra o estado que seria gravado. Servir com
`python3 -m http.server 8077 --directory .` e abrir `/teste-questionario.html`.

## Publicar

A pasta não é um repositório git e não há `gh` nem credencial do GitHub nesta máquina.
Em 04/09 o commit foi feito pela interface web (Add file → Upload files), enviando os
arquivos alterados para a `main`. O Render publica em 1–2 minutos.
Para automatizar: `brew install gh && gh auth login`, depois `git init`, remote e push.

## Ainda pendente

1. **Os dados do Felipe continuam fixos no código** do site: marcos de set/out/nov,
   as 3 alavancas, os livros de estudo e a data da volta ao Brasil (24/10).
   Quem se cadastrar vê esses pedaços. É o próximo passo antes de convidar pessoas.
2. **O cold start do Render** (item acima) — a primeira impressão de quem chega é uma
   tela preta do Render.
3. **A tela de entrada não explica o produto**: quem chega sem conta vê só e-mail e senha.
