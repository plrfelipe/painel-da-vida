# AGENTS.md — Painel da Vida

## Objetivo
Guia operacional para agentes que trabalham neste repositório. Priorize alterações pequenas, verificáveis e fáceis de reverter.

## Projeto
- Produção: https://painel.odarkflow.online
- Repositório: https://github.com/plrfelipe/painel-da-vida
- Branch principal: `main`
- Backend: Python WSGI (`app.py`) servido por Gunicorn no Render.
- Dados/Auth/Storage: Supabase.
- Frontend: HTML/CSS/JavaScript vanilla; `index.html` ainda concentra grande parte da UI.
- E-mail: Supabase Auth + Resend SMTP.

## Arquivos principais
- `app.py`: rotas, autenticação Bearer, acesso ao Supabase e arquivos estáticos.
- `index.html`: UI principal e parte relevante do CSS/JS.
- `account.js` / `account.css`: autenticação e conta.
- `onboarding.js` / `onboarding.css`: questionário inicial.
- `panel-features.js` / `panel-features.css`: recursos do painel.
- `panel-updates.js`: atualização silenciosa/versionamento.
- `schema.sql`: banco, RLS, funções e Storage do Supabase.
- `render.yaml`: deploy do Render.
- `test_app.py`, `test_features.cjs`, `test_updates.cjs`, `test_notes.cjs`: testes.

## Fluxo rápido
1. Antes de editar, rode `./scripts/sync.sh`.
2. Localize código com `grep`/Python; use `rg` quando estiver instalado.
3. Faça mudanças focadas. Evite reformatar arquivos inteiros.
4. Durante iteração, rode somente o teste afetado quando isso for suficiente.
5. Antes de commit/push, rode `./scripts/test.sh`.
6. Revise `git diff --check` e `git diff`.
7. Commit curto e descritivo.
8. Use `./scripts/deploy.sh` para validar e enviar a `main`.

## Segurança
- Nunca ler, imprimir, commitar ou substituir segredos, tokens ou credenciais.
- Nunca adicionar `.env` ao Git.
- Nunca usar chave `service_role`/secret no frontend ou em acesso de usuário.
- Não usar `git push --force` na `main`.
- Não apagar dados de usuário nem executar migrations destrutivas sem autorização explícita.
- Preserve RLS e isolamento por `user_id`.

## Convenções de edição
- Prefira patches pequenos e cirúrgicos.
- Mantenha PT/EN quando a área já for bilíngue.
- Reutilize variáveis CSS e componentes visuais existentes.
- Não introduza dependência nova para uma mudança simples.
- Não altere comportamento não relacionado ao pedido.
- Se o remoto mudou durante o trabalho, sincronize/rebase antes do push e resolva conscientemente.

## Ferramentas locais
- Disponíveis nesta máquina: `gh` e `jq`.
- Opcionais para navegação mais rápida: `rg` (ripgrep) e `fd`. Não são obrigatórios e não devem ser instalados automaticamente sem necessidade.

## Plano de modularização futura
Não modularizar `index.html` como efeito colateral de outra tarefa. Fazer em etapa própria, com baseline de testes e commits pequenos. Ordem sugerida:
1. extrair CSS de modais/menu/conta;
2. extrair JS de modais e menu da conta;
3. extrair blocos do dashboard por domínio;
4. manter IDs, classes e API global estáveis durante a migração;
5. validar visualmente e rodar a suíte completa a cada etapa.

## Execução local
Com `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` definidos no ambiente:
```bash
python3 app.py
```
Servidor local padrão: http://127.0.0.1:8091

## Comandos
```bash
./scripts/sync.sh
./scripts/test.sh
./scripts/deploy.sh
```
