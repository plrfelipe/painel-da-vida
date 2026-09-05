# Painel da Vida — versão web de teste

Cópia independente do painel local, preparada para Render Free e Supabase Free. O painel original e seu arquivo de dados não foram alterados nem incluídos neste pacote.

**Estado atual:** banco criado no projeto Supabase `yyjgpbnwfcpwyitmprgv` em 04/09/2026. Publicado em https://painel-da-vida.onrender.com/ no Render Free. A tela de acesso pública foi verificada e as URLs de retorno foram configuradas no Supabase. Login real e envio de e-mails precisam de validação antes de convidar pessoas.

## O que está preparado

- Interface baseada no HTML e CSS originais, com cadastro, login, recuperação de senha e saída.
- Dados individuais no Supabase, protegidos por autenticação e políticas de acesso por usuário (RLS).
- Salvamento com versão: duas telas não sobrescrevem silenciosamente as alterações uma da outra.
- Exportação dos próprios registros em JSON. Erros de salvamento ficam visíveis e alterações pendentes impedem saída normal.
- Comandos de voz usando o interpretador original, isolado do disco e das integrações do Mac. A data vem do aparelho do usuário.
- Publicação no Render sem usar o disco temporário para guardar dados pessoais.

## Diferenças desta cópia

Os registros, saldos, avaliações e resultados de exames pessoais foram removidos. Novas contas têm hábitos sugeridos e dados vazios. Metas começam vazias. O ciclo começa na data da conta.

A área Saúde mantém a disposição original dos cartões, com o registro de refeições e uma seção vazia para exames. Resultados pessoais de exames não estão no pacote. O modelo inicial de rotina, treino e jejum ainda contém os parâmetros do painel de origem; sua personalização por usuário continua pendente para um produto geral.

Os cinco livros iniciais incluem capa e PDF, acessível somente depois de entrar na conta. PDFs adicionados pela pessoa ficam privados no Supabase Storage. A integração com o Handy no Mac não está no pacote. NVI não está configurada; a leitura bíblica tenta a alternativa pública Almeida. Não há sincronização automática por consulta periódica: outra tela recebe os dados ao recarregar; se tentar salvar uma versão antiga, verá um conflito e poderá exportar suas alterações.

Atualizações de conteúdo padrão usam uma versão gravada em `state.sistema.atualizacoes`. Cada atualização é aplicada uma única vez nas contas existentes e nas novas, acrescentando itens ausentes sem sobrescrever personalizações do usuário.

Não existe modo offline nesta versão. A sessão fica no armazenamento da aba; fechar a aba pode exigir novo login. O aplicativo não guarda o estado pessoal no cache local.

## Publicar sem contratar VPS

1. No Supabase, criar um projeto **Free** e executar `schema.sql` no SQL Editor. O script cria somente a tabela `panel_states`, suas políticas de acesso e a função de salvamento.
2. Em Authentication, manter confirmação de e-mail habilitada. Configurar o endereço do site e permitir o retorno para `/` e `/account/update-password` no domínio publicado.
3. Configurar SMTP para confirmação e recuperação de senha. O envio padrão do Supabase é restrito a membros do projeto e não atende convites a usuários comuns. Um serviço com plano gratuito, como Resend, pode ser usado com um domínio de envio verificado. Credenciais SMTP devem ficar somente nas configurações do Supabase.
4. Obter a URL do projeto e a chave **publishable** (ou a chave legada **anon**). Não usar `service_role` nem `sb_secret_`.
5. Colocar **somente esta pasta** em um repositório Git, sem `.env`, dados pessoais ou arquivos do projeto original.
6. No Render, conectar esse repositório e usar `render.yaml`, selecionando **Free**. Preencher `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`. O plano precisa continuar Free na confirmação.
7. Usar inicialmente o endereço gratuito fornecido pelo Render. Depois, se desejado, adicionar `painel.odarkflow.online` sem alterar o site principal.
8. Criar duas contas de teste, conferir confirmação de e-mail, login, recuperação e persistência; tentar acessar dados da conta B com a sessão A também diretamente na API do Supabase. Confirmar conflito de salvamento em duas abas. Só depois convidar usuários.

## Custos e limites verificados em 04/09/2026

- [Render Free](https://render.com/docs/free): dorme após 15 minutos sem tráfego; o próximo acesso pode esperar cerca de um minuto. Há franquias de uso. Não colocar dados no disco local do servidor.
- [Supabase Free](https://supabase.com/pricing): 500 MB de banco; projetos podem pausar após uma semana de inatividade. O pacote usa exportação manual, sem prometer backups automáticos do plano gratuito.
- [SMTP do Supabase](https://supabase.com/docs/guides/auth/auth-smtp): o serviço padrão só envia a endereços autorizados da equipe, com limite baixo. Não adicionar usuários finais como membros da equipe para contornar isso.
- [Resend Free](https://resend.com/pricing): opção gratuita de SMTP com limite diário; verificar os limites na conta antes de publicar.

## Executar localmente

Com Python instalado, definir as duas variáveis indicadas em `.env.example` no ambiente e executar `python3 app.py`. O endereço local é `http://127.0.0.1:8091`. O arquivo `.env` não é carregado automaticamente. Sem as variáveis, o login mostra que a configuração ainda está pendente e nenhum dado é acessível.

No Render, o Gunicorn de `requirements.txt` atende a aplicação. O servidor local é apenas para desenvolvimento.

## Verificação realizada

Oito testes locais do servidor passaram: bloqueio sem sessão, arquivos privados inacessíveis, configuração ausente, identificação do proprietário verificada no provedor, gravação com token do solicitante, conflito de versão, revisão inválida e comando de voz com data do usuário. O provedor foi simulado nesses testes. Também foi executado um teste transacional no Supabase real: duas identidades temporárias, leitura restrita à própria conta, tentativa de alterar a outra conta bloqueada, salvamento próprio e rejeição de versão antiga. O teste retornou PASS e terminou com rollback, sem manter as identidades nem os registros temporários.

As dez funções de tela renderizaram sem erros em um teste isolado de JavaScript, com estado inicial vazio. A tela de login foi aberta e inspecionada no navegador. Ainda falta verificar o fluxo autenticado real e a responsividade das telas autenticadas.

Para repetir os testes do servidor: `python3 -m unittest test_app -v` nesta pasta.

## Próximas etapas da publicação

- Conectar e verificar painel.odarkflow.online no Render e no DNS da Cloudflare.
- Configurar envio de e-mails no Supabase (SMTP ainda não configurado).
- Acrescentar os endereços de retorno do domínio próprio após sua configuração; o endereço onrender.com já está configurado.
- Criar contas reais pelo formulário para verificar o fluxo completo.
