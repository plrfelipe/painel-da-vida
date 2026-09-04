# Estado da publicação — 04/09/2026

- Publicado em https://painel-da-vida.onrender.com/ no Render Free, Singapore.
- Serviço: srv-dad93qoae00c739bamjg. Deploy dep-dad93rgae00c739baoo0 confirmado Live.
- Repositório privado: https://github.com/plrfelipe/painel-da-vida
- Commit publicado: dba640c91b6bcf03ac2d0bf9d042ae95f371e9a2.
- Supabase: yyjgpbnwfcpwyitmprgv. Tabela, RLS e função de gravação criadas. Teste transacional de isolamento passou e terminou em rollback.
- URL e chave publicável configuradas no Render; nenhuma chave administrativa usada.
- Site URL configurada no Supabase: https://painel.odarkflow.online. Retornos / e /account/update-password autorizados tanto no domínio próprio quanto no endereço onrender.com.
- Verificação pública: / e /static/account.js retornaram 200; /healthz retornou 200 com ok; /api/estado sem sessão retornou 401. Tela de login carregou com botão Entrar habilitado.
- Login real, confirmação por e-mail, recuperação e persistência em conta real ainda precisam de validação.
- SMTP Resend ativo no Supabase; configuração persistiu após recarregar. Remetente painel@contas.odarkflow.online, nome Painel da Vida, smtp.resend.com:465, usuário resend, intervalo 60s. Chave restrita Sending access ao domínio contas.odarkflow.online, guardada somente no Supabase.
- Domínio painel.odarkflow.online adicionado ao Render e verificado, Certificate Issued. CNAME painel -> painel-da-vida.onrender.com, DNS only. HTTPS abriu login, /healthz e /static/account.js responderam 200.
- Usuário concluiu a verificação solicitada pelo Render; não repetir criação nem contratar plano pago.

- Resend: contas.odarkflow.online, id e4508cd1-fbde-4418-9f3f-e2353552f939, Tokyo. DKIM TXT resend._domainkey.contas e SPF TXT/MX send.contas criados na Cloudflare, verificados via DNS público. Resend confirmou Domain verified. SMTP configurado e salvo. Chave id 88f87d70-be61-4de4-a788-72231ca0e445; segredo não registrado em arquivos. Falta o usuário criar conta no site e confirmar o e-mail para testar fluxo real.
