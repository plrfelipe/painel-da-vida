'use strict';
window.PV = (() => {
 let client=null,user=null,mode='login',busy=false,opening=false;
 let recovering=location.pathname==='/account/update-password';
 const el=id=>document.getElementById(id);
 const pv={revision:0,onReady:null,hasPending:()=>false,flush:async()=>{},exportState:()=>({})};
 function feedback(text,error=false){el('auth-message').textContent=text;el('auth-message').classList.toggle('error',error)}
 function showMode(next){
  mode=next;
  el('auth-screen').dataset.mode=mode;
  el('auth-title').textContent={login:'Seu espaço para cuidar da vida.',signup:'Criar uma conta',reset:'Recuperar senha',password:'Criar nova senha'}[mode];
  el('name-field').hidden=mode!=='signup';
  el('auth-name').required=mode==='signup';
  el('email-field').hidden=mode==='password';el('auth-email').required=mode!=='password';
  el('password-field').hidden=mode==='reset';el('auth-password').required=mode!=='reset';
  el('auth-password').autocomplete=mode==='login'?'current-password':'new-password';
  el('auth-submit').textContent={login:'Entrar',signup:'Inscrever-se',reset:'Enviar link',password:'Salvar nova senha'}[mode];
  el('auth-description').textContent={login:'Entre na sua conta para continuar.',signup:'Crie sua conta. Seus registros ficam no seu painel.',reset:'Enviaremos um link para você criar uma nova senha.',password:'Escolha uma nova senha com pelo menos oito caracteres.'}[mode];
  el('auth-register').hidden=mode!=='login';el('auth-reset').hidden=mode!=='login';el('auth-back').hidden=mode==='login'||mode==='password';
  el('auth-back').textContent=mode==='signup'?'Já está cadastrado? Entrar':'Voltar para entrar';
  feedback('');
 }
 function friendly(error){
  const code=error?.code;
  if(code==='invalid_credentials')return 'Confira seu e-mail e sua senha.';
  if(code==='email_not_confirmed')return 'Confirme seu e-mail antes de entrar.';
  if(code==='over_email_send_rate_limit'||code==='over_request_rate_limit')return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
  if(code==='user_already_exists')return 'Tente entrar ou recuperar sua senha.';
  if(code==='weak_password')return 'Escolha uma senha mais forte, com pelo menos oito caracteres.';
  if(code==='otp_expired'||code==='otp_disabled')return 'Código incorreto ou expirado. Confira ou peça um novo.';
  return error?.status===503?'A publicação ainda está sendo configurada.':'Não foi possível concluir. Tente novamente em instantes.';
 }
 async function unlock(session){
  if(opening)return;
  if(!session){document.body.classList.add('auth-locked');document.body.classList.remove('auth-checking');el('auth-screen').hidden=false;return;}
  if(user&&user.id!==session.user.id){location.replace('/');return;}
  if(recovering){user=session.user;document.body.classList.remove('auth-checking');showMode('password');return;}
  if(user?.id===session.user.id&&!document.body.classList.contains('auth-locked'))return;
  opening=true;user=session.user;
  try{
   await Promise.all([pv.onReady(user),window.ONB?.transicao?.()||Promise.resolve()]);
   el('auth-password').value='';
   document.body.classList.remove('auth-locked','auth-checking');el('auth-screen').hidden=true;feedback('');
  }catch(error){feedback(error.message||friendly(error),true)}
  finally{opening=false}
 }
 // ── verificação por código de 6 dígitos ──────────────────────
 // O modelo "Confirm signup" do Supabase manda {{ .Token }}; aqui a pessoa digita e entra.
 const otp={email:'',timer:null};
 function otpMsg(text,tipo=''){const m=el('otp-message');m.textContent=text;m.className=tipo}
 function otpEspera(segundos=60){
  const bt=el('otp-resend');clearInterval(otp.timer);let s=segundos;
  const tick=()=>{if(s<=0){clearInterval(otp.timer);bt.disabled=false;bt.textContent='Reenviar código';return}
   bt.disabled=true;bt.textContent=`Reenviar em ${s}s`;s--};
  tick();otp.timer=setInterval(tick,1000);
 }
 function abrirOtp(email,jaEnviado=true){
  otp.email=email;el('otp-email').textContent=email.replace('@','​@');   // quebra de linha no @, não no meio do nomeel('otp-code').value='';otpMsg('');
  el('otp-modal').hidden=false;el('otp-verify').disabled=false;
  if(jaEnviado)otpEspera();else{el('otp-resend').disabled=false;el('otp-resend').textContent='Reenviar código'}
  setTimeout(()=>el('otp-code').focus(),50);
 }
 function fecharOtp(){el('otp-modal').hidden=true;clearInterval(otp.timer);el('auth-submit').focus()}
 async function reenviarOtp(){
  if(!client||!otp.email)return;
  otpEspera();otpMsg('Enviando um novo código…');
  const {error}=await client.auth.resend({type:'signup',email:otp.email});
  if(error){otpMsg(friendly(error),'error');if(error.code!=='over_email_send_rate_limit'){clearInterval(otp.timer);el('otp-resend').disabled=false;el('otp-resend').textContent='Reenviar código'}return}
  otpMsg('Novo código enviado.','ok');
 }
 async function confirmarOtp(event){
  event?.preventDefault();
  const token=el('otp-code').value.replace(/\D/g,'');
  if(token.length!==6){otpMsg('Digite os 6 dígitos do código.','error');el('otp-code').focus();return}
  if(el('otp-verify').disabled)return;
  el('otp-verify').disabled=true;otpMsg('Confirmando…');
  try{
   const {data,error}=await client.auth.verifyOtp({email:otp.email,token,type:'email'});
   if(error)throw error;
   el('otp-modal').hidden=true;clearInterval(otp.timer);
   await unlock(data.session);
   // boas-vindas saem do servidor, uma vez; falha aqui nunca atrapalha a entrada
   pv.api('/api/boas-vindas',{method:'POST'}).catch(()=>{});
  }catch(error){otpMsg(friendly(error),'error');el('otp-verify').disabled=false;el('otp-code').select()}
 }
 pv.message=text=>{
  const box=el('sync-message');box.hidden=!text;box.textContent=text;
  if(text){const retry=document.createElement('button');retry.textContent='Tentar salvar';retry.onclick=()=>pv.flush();box.append(retry);
   const exp=document.createElement('button');exp.textContent='Exportar';exp.onclick=exportData;box.append(exp)}
 };
 function exportData(){
  const blob=new Blob([JSON.stringify(pv.exportState(),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='meu-painel-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 pv.exportData=exportData;
 pv.api=async(path,options={})=>{
  const {data,error}=await client.auth.getSession();
  if(error||!data.session){const e=new Error('Sua sessão expirou. Exporte alterações pendentes e entre novamente.');e.status=401;throw e}
  const headers=new Headers(options.headers||{});headers.set('Authorization','Bearer '+data.session.access_token);
  if(options.body)headers.set('Content-Type','application/json');
  const response=await fetch(path,{...options,headers,cache:'no-store',signal:AbortSignal.timeout(30000)});
  if(!response.ok){const j=await response.json().catch(()=>({}));const e=new Error(j.erro||'Não foi possível concluir.');e.status=response.status;throw e}
  return response;
 };
 pv.uploadPdf=async(file,bookId)=>{
  if(!client||!user)throw new Error('Entre novamente para enviar o PDF.');
  if(!file||!(file.type==='application/pdf'||/\.pdf$/i.test(file.name||'')))throw new Error('Escolha um arquivo PDF.');
  if(file.size>25*1024*1024)throw new Error('O PDF pode ter no máximo 25 MB.');
  const safe=String(bookId||'livro').toLowerCase().replace(/[^a-z0-9-]/g,'-').slice(0,60)||'livro';
  const path=`${user.id}/${safe}.pdf`;
  const {error}=await client.storage.from('reading-pdfs').upload(path,file,
    {upsert:true,contentType:'application/pdf',cacheControl:'3600'});
  if(error)throw new Error('Não foi possível enviar o PDF. Tente novamente.');
  return path;
 };
 pv.pdfUrl=async path=>{
  const builtin=String(path||'').match(/^builtin:([a-z0-9-]{1,40})$/);
  if(builtin){
   const response=await pv.api('/api/livros/'+builtin[1]+'.pdf');
   return URL.createObjectURL(await response.blob());
  }
  if(!client||!user||!String(path||'').startsWith(user.id+'/'))throw new Error('PDF inválido.');
  const {data,error}=await client.storage.from('reading-pdfs').createSignedUrl(path,3600);
  if(error||!data?.signedUrl)throw new Error('Não foi possível abrir o PDF.');
  return data.signedUrl;
 };
 pv.deletePdf=async path=>{
  if(!client||!user||!String(path||'').startsWith(user.id+'/'))return;
  const {error}=await client.storage.from('reading-pdfs').remove([path]);
  if(error)throw new Error('Não foi possível remover o PDF.');
 };
 pv.avatarUrl=async()=>{
  if(!client||!user)return '';
  const {data,error}=await client.storage.from('profile-avatars').createSignedUrl(`${user.id}/avatar`,86400);
  return error||!data?.signedUrl?'':`${data.signedUrl}&v=${Date.now()}`;
 };
 pv.uploadAvatar=async file=>{
  if(!client||!user)throw new Error('Entre novamente para enviar sua foto.');
  const tipos=['image/jpeg','image/png','image/webp'];
  if(!file||!tipos.includes(file.type))throw new Error('Escolha uma imagem JPG, PNG ou WebP.');
  if(file.size>5*1024*1024)throw new Error('A foto pode ter no máximo 5 MB.');
  const path=`${user.id}/avatar`;
  const {error}=await client.storage.from('profile-avatars').upload(path,file,
    {upsert:true,contentType:file.type,cacheControl:'60'});
  if(error)throw new Error('Não foi possível enviar a foto. Tente novamente.');
  return pv.avatarUrl();
 };
 pv.deleteAvatar=async()=>{
  if(!client||!user)throw new Error('Entre novamente para remover sua foto.');
  const {error}=await client.storage.from('profile-avatars').remove([`${user.id}/avatar`]);
  if(error)throw new Error('Não foi possível remover a foto.');
 };
 pv.deleteAccount=async()=>{
  if(!client||!user)throw new Error('Entre novamente para excluir sua conta.');
  const {data:files,error:listError}=await client.storage.from('reading-pdfs').list(user.id,{limit:1000});
  if(listError)throw new Error('Não foi possível verificar seus PDFs.');
  if(files?.length){
   const paths=files.map(file=>`${user.id}/${file.name}`);
   const {error:removeError}=await client.storage.from('reading-pdfs').remove(paths);
   if(removeError)throw new Error('Não foi possível remover seus PDFs.');
  }
  const {error:avatarError}=await client.storage.from('profile-avatars').remove([`${user.id}/avatar`]);
  if(avatarError)throw new Error('Não foi possível remover sua foto de perfil.');
  const {error}=await client.rpc('delete_own_account');
  if(error)throw new Error('Não foi possível excluir sua conta. Tente novamente.');
  await client.auth.signOut({scope:'local'}).catch(()=>{});location.replace('/');
 };
 pv.updateName=async name=>{
  if(!client||!user)throw new Error('Entre novamente para editar seu nome.');
  const clean=String(name||'').trim().slice(0,60);
  if(!clean)throw new Error('Digite seu nome.');
  const {data,error}=await client.auth.updateUser({data:{...(user.user_metadata||{}),name:clean}});
  if(error)throw new Error('Não foi possível atualizar seu nome.');
  user=data.user;return clean;
 };
 pv.start=async()=>{
  showMode(mode);
  el('auth-register').onclick=()=>showMode('signup');el('auth-reset').onclick=()=>showMode('reset');el('auth-back').onclick=()=>showMode('login');
  const btExp=el('account-export'); if(btExp)btExp.onclick=exportData;   // sai da barra; a exportação vive na mensagem de erro
  el('auth-submit').disabled=true;
  el('otp-form').onsubmit=confirmarOtp;el('otp-close').onclick=fecharOtp;el('otp-resend').onclick=reenviarOtp;
  el('otp-code').oninput=()=>{const v=el('otp-code').value.replace(/\D/g,'').slice(0,6);el('otp-code').value=v;
   if(v.length===6)confirmarOtp()};
  el('otp-modal').onclick=event=>{if(event.target===el('otp-modal'))fecharOtp()};
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!el('otp-modal').hidden)fecharOtp()});
  try{
   const response=await fetch('/api/config',{cache:'no-store'});const config=await response.json();
   if(!response.ok){document.body.classList.remove('auth-checking');feedback(config.erro||'Publicação em preparação.',true);return}
   if(!window.supabase){document.body.classList.remove('auth-checking');feedback('Não foi possível carregar o acesso. Recarregue a página.',true);return}
   // A conta permanece conectada automaticamente neste aparelho.
   try{const k='painel-web-auth',antiga=sessionStorage.getItem(k);
     if(!localStorage.getItem(k)&&antiga)localStorage.setItem(k,antiga);sessionStorage.removeItem(k)}catch(_){}
   const criaCliente=()=>window.supabase.createClient(config.url,config.key,
     {auth:{storage:localStorage,storageKey:'painel-web-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
   client=criaCliente();
   client.auth.onAuthStateChange((event,session)=>{
    if(event==='PASSWORD_RECOVERY')recovering=true;
    if(event==='SIGNED_OUT'&&user){if(pv.hasPending()){pv.message('Sua sessão terminou. Exporte as alterações pendentes antes de recarregar.');return}location.replace('/');return}
    // Defer auth calls outside the SDK's auth-state lock.
    setTimeout(()=>unlock(session),0);
   });
   el('auth-form').onsubmit=async event=>{
    event.preventDefault();if(busy)return;window.ONB?.tocarClique?.();busy=true;el('auth-submit').disabled=true;feedback('Aguarde…');
    const email=el('auth-email').value.trim(),password=el('auth-password').value;
    try{
     if(mode==='login'){
      const {data,error}=await client.auth.signInWithPassword({email,password});
      if(error?.code==='email_not_confirmed'){
       // conta criada mas nunca confirmada: manda um código novo e abre a verificação
       feedback('');const r=await client.auth.resend({type:'signup',email});abrirOtp(email,!r.error);
       if(r.error)otpMsg(friendly(r.error),'error');return;
      }
      if(error)throw error;await unlock(data.session);
     }else if(mode==='signup'){
      const {data,error}=await client.auth.signUp({email,password,options:{data:{name:el('auth-name').value.trim()},emailRedirectTo:location.origin+'/'}});
      if(error)throw error;
      if(data.session){await unlock(data.session);pv.api('/api/boas-vindas',{method:'POST'}).catch(()=>{})}
      else{feedback('');abrirOtp(email)}
     }else if(mode==='reset'){
      const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/account/update-password'});if(error)throw error;
      feedback('Se houver uma conta para esse e-mail, você receberá um link.');
     }else{
      const {error}=await client.auth.updateUser({password});if(error)throw error;recovering=false;location.replace('/');
     }
    }catch(error){feedback(friendly(error),true)}
    finally{busy=false;el('auth-submit').disabled=false}
   };
   el('account-logout').onclick=async()=>{
    await pv.flush();
    if(pv.hasPending()){pv.message('Há alterações que ainda não foram salvas. Tente salvar ou exporte uma cópia antes de fechar a sessão.');return}
    const {error}=await client.auth.signOut({scope:'local'});
    if(error){pv.message('Não foi possível sair. Tente novamente.');return}
    location.replace('/');
   };
   const {data,error}=await client.auth.getSession();if(error)throw error;
   if(recovering&&!data.session)feedback('Abra o link de recuperação enviado para seu e-mail.',true);
   else{feedback('');await unlock(data.session)}
   el('auth-submit').disabled=false;
  }catch(error){document.body.classList.remove('auth-checking');feedback('Não foi possível conectar. Recarregue a página para tentar novamente.',true)}
 };
 return pv;
})();
