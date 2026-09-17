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
Buckets privados de storage, um por finalidade, sempre com a pasta `<id-da-conta>/`
como fronteira: `reading-pdfs` (PDFs da Leitura) e `profile-avatars` (foto de perfil,
5 MB, JPG/PNG/WebP). Leitura só por URL assinada. O `schema.sql` recria os dois.

**Resend** — envio de e-mail. Domínio `contas.odarkflow.online` **verificado**,
região Tokyo. Ligado ao Supabase por SMTP: `smtp.resend.com:465`,
remetente `painel@contas.odarkflow.online`, nome "Painel da Vida".
Confirmação de cadastro e recuperação de senha **funcionando** (entregas confirmadas em 04/09).

**Cadastro por código (17/09)** — a confirmação deixou de ser link e virou código de 6 dígitos.
- *E-mail do código*: `supabase-email-confirmacao.html` usa `{{ .Token }}`. Vai colado no Supabase
  em Authentication → Emails → **Confirm signup** (assunto: "Seu código do Painel da Vida").
  Em Authentication → Sign In / Providers → Email, **Email OTP Length = 6** e **Email OTP
  Expiration = 3600** (o texto do e-mail diz "expira em 1 hora" — mudou um, muda o outro).
- *Modal*: `#otp-modal` no `index.html`, lógica em `account.js` (`abrirOtp`, `confirmarOtp`,
  `reenviarOtp`). Abre após o cadastro e também quando alguém tenta entrar com e-mail não
  confirmado (manda código novo). Valida com `verifyOtp({type:'email'})`, reenvia com
  `resend({type:'signup'})`, espera de 60 s entre reenvios (o intervalo do SMTP é 60 s).
- *Boas-vindas*: o Supabase não manda. `POST /api/boas-vindas` (com sessão) envia
  `email-boas-vindas.html` pela **API do Resend**, com a variável `RESEND_API_KEY` no Render.
  Só manda para o próprio e-mail da conta, só se a confirmação foi há ≤ 15 min, e uma vez por
  processo — o endpoint não serve de disparador de e-mail. Sem a variável, responde
  `{"enviado":false}` e o cadastro segue normal.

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

1. ~~Os dados do Felipe fixos no código~~ — **resolvido em 05/09**: alavancas nascem da
   prioridade do questionário, marcos contam 3 meses a partir do cadastro, treino/jejum/
   rotina/ritual seguem os horários da pessoa, orçamento e meta de peso viraram campos
   editáveis, e as frases do painel local ("Fale com o Claude", "python3 server.py") saíram.
   A Leitura ganhou biblioteca inicial de 6 livros + cadastro manual ("+ livro").
2. ~~O cold start do Render~~ — **resolvido em 08/09**: o `app.py` passou a responder
   `HEAD` e o UptimeRobot (conta do Felipe) monitora `/` e `/healthz` a cada 5 min.
   O serviço não dorme mais; de bônus, e-mail avisa se o site cair de verdade.
3. **A tela de entrada não explica o produto**: quem chega sem conta vê só e-mail e senha.
4. **Celular**: não há media query que recolha a sidebar — em 375px a página rola de lado.
5. ~~Depois do questionário não dá para adicionar hábito, promessa ou meta~~ — **resolvido
   em 05/09**: "Editar hábitos" (aba Hábitos), "Editar promessas" (Rotina → Promessas) e
   "Editar metas" (Dashboard), todos com o mesmo editor da ficha de treino. No mesmo dia:
   NoFap e Devocional viraram opcionais escolhidos no questionário (desligado some do menu),
   o questionário pergunta peso atual e meta, "+ pesagem" no Progresso corporal, exames de
   referência com cadastro manual, lista básica de mercado para conta nova, botões
   "fiz agora / outro horário" em todos os blocos da rotina, e os áudios do Mantra e da
   Oração da manhã (mantra.mp3 / mantra-grana.mp3, servidos em /static/).
6. A view `marcos` (Semana 1 + marcos dos 3 meses) existe e funciona, mas não tem item
   de menu — decidir se entra na sidebar.
