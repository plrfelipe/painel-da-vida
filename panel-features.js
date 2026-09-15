'use strict';
/* UI additions use the existing account state and conflict-aware salvar(). */
function notaControles(date){return `<button class="pvNotaExcluir" data-notaremover="${date}" aria-label="Excluir nota de ${date}" title="Excluir nota">×</button>`}
function pvAudioIcone(tocando){return `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">${tocando?'<rect x="4" y="3" width="3" height="10" rx=".8"/><rect x="9" y="3" width="3" height="10" rx=".8"/>':'<path d="M5 3.5a.7.7 0 0 1 1.05-.6l6.3 4.5a.75.75 0 0 1 0 1.2l-6.3 4.5A.7.7 0 0 1 5 12.5z"/>'}</svg>`}
function pvAudioBotao(src,nome){const tocando=!!(audioEl&&audioSrc===src&&!audioEl.paused&&!audioEl.ended),label=(tocando?'Pausar ':'Ouvir ')+nome;return `<button class="btAudio${tocando?' tocando':''}" data-audio="${esc(src)}" data-audionome="${esc(nome)}" title="${esc(label)}" aria-label="${esc(label)}" aria-pressed="${tocando}">${pvAudioIcone(tocando)}</button>`}
function ambienteAtual(){return E.preferencias?.ambiente||AMBIENTE.map(([n,url,full])=>({n,url,full}))}
function ambienteHtml(){return ambienteAtual().map((m,i)=>`<span class="pvEditable pvMusic"><a class="chip dvAmb" href="${esc(PanelCore.url(m.url)||'#')}" target="_blank" rel="noopener noreferrer">${esc(m.n)}</a><button class="bt ghost pvTools" data-musicaedit="${i}" aria-label="Editar música ${esc(m.n)}">✎</button></span>`).join('')}
function pvUi(s){return typeof traduzUi==='function'?traduzUi(String(s)):String(s)}
function lembreteKey(r,i){return r.id||`${i}:${r.t}`}
function lembreteBotao(r,i){const key=lembreteKey(r,i),c=E.lembretes?.[key];return `<button class="bt ghost pvBlocoBotao pvLembreteChip" data-lembrete="${i}" aria-label="${esc(pvUi('Editar lembrete de '+r.t))}" title="${esc(pvUi('Editar lembrete'))}${c?.enabled?' · '+esc(c.time):''}">${esc(pvUi('Lembrete'))}</button>`}
function lembreteResumo(){const n=Object.values(E.lembretes||{}).filter(c=>c.enabled).length;return `<div class="secao"><div class="cab2">Lembretes dos blocos<span class="nota">${n} ${n===1?'ativo':'ativos'}</span></div><div class="pvLembreteConfig"><p class="nota">Os avisos funcionam com o painel aberto e o aparelho acordado. Para editar um horário, passe o mouse sobre o bloco na aba Rotina.</p><div class="pvLembreteConfigAcoes"><button class="bt ghost" data-permitirnotificacao>Permitir notificações</button><button class="bt ghost" data-testarnotificacao>Testar aviso</button><label class="pvVolume">Volume do aviso <input type="range" min="0" max="1" step=".01" value="${E.preferencias?.volumeAviso??.5}" data-volumeaviso aria-label="Volume dos lembretes"><output>${Math.round((E.preferencias?.volumeAviso??.5)*100)}%</output></label></div></div></div>`}

function pvDialog(title,html,save,label='Salvar'){
 document.getElementById('pvFeatureDialog')?.remove();
 const d=document.createElement('dialog');d.id='pvFeatureDialog';d.className='pvDialog pvModal';d.setAttribute('aria-labelledby','pvDialogTitle');
 d.innerHTML=`<form><h2 class="cab2" id="pvDialogTitle">${esc(title)}</h2><div class="pvModalCorpo campo">${html}<p class="pvError" role="alert"></p></div><div class="pvModalBts"><button class="bt ghost" type="button" data-cancel>Cancelar</button><button class="bt" type="submit">${esc(label)}</button></div></form>`;
 document.body.append(d);d.querySelector('[data-cancel]').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());
 d.querySelector('form').onsubmit=async ev=>{ev.preventDefault();try{await save(new FormData(ev.target));d.close()}catch(e){d.querySelector('.pvError').textContent=e.message}};
 d.showModal();return d;
}
function prefs(){return E.preferencias||(E.preferencias={})}
const horaAgora=()=>hhmm(new Date().getHours()*60+new Date().getMinutes());
document.addEventListener('click',async ev=>{
 const cardHeader=ev.target.closest('[data-cardheader]');
 const cardToggle=ev.target.closest('[data-cardtoggle]')||(cardHeader&&!ev.target.closest('button,a,input,select,textarea')?cardHeader.querySelector('[data-cardtoggle]'):null);
 if(cardToggle){const key=cardToggle.dataset.cardtoggle;if(!['autoavaliacao','mantra'].includes(key))return;const p=prefs();p.cardsOcultos=p.cardsOcultos||{};const hidden=!p.cardsOcultos[key];p.cardsOcultos[key]=hidden;const corpo=document.getElementById(cardToggle.getAttribute('aria-controls'));if(corpo)corpo.hidden=hidden;cardToggle.setAttribute('aria-expanded',String(!hidden));cardToggle.closest('[data-card]')?.classList.toggle('pvRecolhido',hidden);salvar();return}
 const toggle=ev.target.closest('[data-oracaotoggle]');
 if(toggle){const hidden=!prefs().oracaoOculta;prefs().oracaoOculta=hidden;const texto=document.getElementById('oracaoTexto');if(texto)texto.hidden=hidden;toggle.setAttribute('aria-expanded',String(!hidden));salvar();return}
 const del=ev.target.closest('[data-notaremover]');
 if(del){const date=del.dataset.notaremover;pvDialog('Remover nota?',`<p>Apenas a nota de ${esc(fmtCurta(deIso(date)))} será removida. Os hábitos e horários desse dia serão mantidos.</p>`,()=>{delete E.dias[date].nota;salvar();pintar()},'Remover nota');return}
 const music=ev.target.closest('[data-musicaedit]');
 if(music){const i=+music.dataset.musicaedit,m=ambienteAtual()[i];pvDialog('Editar música vinculada',`<label>Nome<input name="nome" required maxlength="120" value="${esc(m.n)}"></label><label>Link<input name="url" type="url" required value="${esc(m.url)}"></label>`,f=>{const n=String(f.get('nome')).trim(),url=PanelCore.url(f.get('url'));if(!n||!url)throw Error('Preencha o nome e um link http ou https válido.');const list=ambienteAtual().map(x=>({...x}));list[i]={n,url,full:n};prefs().ambiente=list;salvar();pintar()});return}
 const reminder=ev.target.closest('[data-lembrete]');
 if(reminder){const i=+reminder.dataset.lembrete,r=rotinaAtual()[i],key=lembreteKey(r,i),c=E.lembretes?.[key]||{enabled:true,time:hhmm(r.min),days:[0,1,2,3,4,5,6]};
  pvDialog(pvUi('Lembrete')+' · '+pvUi(r.t),`<label class="pvCheck"><input name="enabled" type="checkbox" ${c.enabled?'checked':''}><span>Ativar lembrete</span></label><label>Horário<input type="time" name="time" required value="${esc(c.time)}"></label><fieldset class="pvDias"><legend>Repetir nos dias</legend><div class="pvWeek">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((n,d)=>`<label class="pvDay"><input name="day" type="checkbox" value="${d}" ${c.days.includes(d)?'checked':''}><span>${n}</span></label>`).join('')}</div></fieldset><p class="nota pvLembreteNota">Avisos com o painel aberto e o aparelho acordado.</p>`,f=>{const time=String(f.get('time')),enabled=f.has('enabled'),days=f.getAll('day').map(Number);if(!PanelCore.time(time)||enabled&&!days.length)throw Error(pvUi('Escolha um horário válido e pelo menos um dia.'));E.lembretes=E.lembretes||{};E.lembretes[key]={enabled,time,days,title:r.t};salvar();pintar();prepararSom()});return}
 if(ev.target.closest('[data-permitirnotificacao]')){prepararSom();if(!('Notification'in window)){toast('Este navegador não oferece notificações. Os avisos continuam dentro do painel.');return}try{const p=await Notification.requestPermission();toast(p==='granted'?'Notificações permitidas. Use Testar aviso.':p==='denied'?'Notificações bloqueadas. Você pode permitir nas configurações deste site.':'Os avisos continuam dentro do painel.')}catch{toast('Não foi possível pedir permissão neste navegador.')}return}
 if(ev.target.closest('[data-testarnotificacao]')){prepararSom();mostrarLembrete(pvUi('Teste de lembrete'),null,true)}
});
document.addEventListener('input',ev=>{
 const t=ev.target;if(!t.matches('[data-volumeaudio],[data-volumeaviso]'))return;
 const v=Math.max(0,Math.min(1,+t.value));
 if(t.hasAttribute('data-volumeaudio')){prefs().volumeAudio=v;if(audioEl)audioEl.volume=v}
 else{prefs().volumeAviso=v;prepararSom()}
 t.parentElement.querySelector('output').textContent=Math.round(v*100)+'%';salvar();
});
let somCtx=null,ultimoLembrete=Date.now(),avisosVistos=new Set();
function prepararSom(){try{const C=window.AudioContext||window.webkitAudioContext;if(C){somCtx=somCtx||new C();if(somCtx.state==='suspended')somCtx.resume().catch(()=>{})}}catch{}}
function somAviso(){if(!somCtx||somCtx.state!=='running')return;const v=E.preferencias?.volumeAviso??.5;if(!v)return;const o=somCtx.createOscillator(),g=somCtx.createGain(),t=somCtx.currentTime;o.frequency.value=660;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.2,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+.7);o.connect(g);g.connect(somCtx.destination);o.start(t);o.stop(t+.75)}
function irParaBloco(key){
 vista='rotina';chipRotina='blocos';ls.set('pvVista',vista);ls.set('pvChipRotina',chipRotina);pintar();
 const rows=[...document.querySelectorAll('[data-blocolembrete]')],row=key?rows.find(el=>el.dataset.blocolembrete===key):rows[0];
 if(row){row.focus({preventScroll:true});row.scrollIntoView({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});row.classList.add('pvBlocoAvisado');setTimeout(()=>row.classList.remove('pvBlocoAvisado'),2500)}
}
function mostrarLembrete(title,key,test=false){
 const c=E.lembretes?.[key],adiado=c?.snoozeUntil&&c.snoozeUntil<=Date.now()?new Date(c.snoozeUntil):null;
 const horario=adiado?hhmm(adiado.getHours()*60+adiado.getMinutes()):c?.time||horaAgora();
 somAviso();
 if('Notification'in window&&Notification.permission==='granted')try{const n=new Notification(pvUi(test?'Teste do painel':'Hora do seu bloco'),{body:pvUi(title)+' · '+horario,tag:'pv-'+(key||'teste')});n.onclick=()=>{window.focus();irParaBloco(key);n.close()}}catch{}
 let box=document.getElementById('pvReminderAlerts');if(!box){box=document.createElement('div');box.id='pvReminderAlerts';box.setAttribute('role','region');box.setAttribute('aria-label','Lembretes dos blocos');box.setAttribute('aria-live','polite');document.body.append(box)}
 const card=document.createElement('div');card.className='pvAlert';card.innerHTML=`<div class="pvAvisoCab"><b>${esc(pvUi(title))}</b><time>${esc(horario)}</time><button class="pvAvisoFechar" data-dismiss aria-label="Fechar aviso" title="Fechar aviso">×</button></div><div class="pvAvisoAcoes"><button class="bt ghost" data-gotoblock>Ir para o bloco</button>${test?'':'<button class="bt ghost" data-snooze>Adiar 10 min</button>'}</div>`;box.append(card);card.querySelector('[data-dismiss]').onclick=()=>card.remove();
 card.querySelector('[data-gotoblock]').addEventListener('click',()=>{irParaBloco(key);card.remove()});
 card.querySelector('[data-snooze]')?.addEventListener('click',()=>{const c=E.lembretes?.[key];if(c?.enabled){c.snoozeUntil=Date.now()+600000;salvar()}card.remove()});
}
function verificarLembretes(){
 const now=new Date(),last=ultimoLembrete;ultimoLembrete=now.getTime();
 if(document.body.classList.contains('auth-locked')||typeof E==='undefined')return;
 for(const [key,c] of Object.entries(E.lembretes||{})){
  if(!c.enabled)continue;
  const snoozed=c.snoozeUntil&&c.snoozeUntil>last&&c.snoozeUntil<=+now;
  if(!snoozed&&!PanelCore.due(c,now,last))continue;
  const id=[hojeIso(),key,snoozed?c.snoozeUntil:c.time].join('|');if(avisosVistos.has(id))continue;
  avisosVistos.add(id);mostrarLembrete(c.title,key);
  if(snoozed){delete c.snoozeUntil;salvar()}
 }
}
setInterval(verificarLembretes,10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verificarLembretes()});
