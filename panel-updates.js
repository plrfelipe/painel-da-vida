'use strict';
/* Updates are silent; never reload over drafts, media, dialogs or pending saves. */
window.PanelUpdates = (() => {
 const current=document.querySelector('meta[name="pv-build"]')?.content;
 let pending=null,lastActivity=Date.now(),lastCheck=0,checking=false,reloading=false;
 const drafts=new Set();
 function editable(el){return !!el?.matches?.('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]),[contenteditable="true"]')}
 function activeDrafts(){
  for(const el of drafts){if(!el.isConnected||(!el.isContentEditable&&el.value===el.defaultValue))drafts.delete(el)}
  return drafts.size>0;
 }
 function ready(){
  if(document.hidden||document.body.classList.contains('auth-locked')||document.body.classList.contains('auth-checking'))return false;
  if(Date.now()-lastActivity<30000||editable(document.activeElement)||activeDrafts())return false;
  if(document.body.classList.contains('onb-aberto'))return false;
  if(document.querySelector('dialog[open],.pvModalOv,[aria-modal="true"],#account-menu:not([hidden]),.introVideo,.onbTransicao,.luzOv'))return false;
  if([...document.querySelectorAll('audio,video')].some(el=>!el.paused&&!el.ended))return false;
  if(typeof audioEl!=='undefined'&&audioEl&&!audioEl.paused&&!audioEl.ended)return false;
  if(typeof ouvindo!=='undefined'&&ouvindo)return false;
  return !!window.PV?.flush&&!window.PV.hasPending();
 }
 function indicator(){
  document.documentElement.classList.toggle('pvAtualizacaoPendente',!!pending);
  document.querySelectorAll('[data-recarregar]').forEach(b=>{const label=pending?'Nova versão disponível — atualizar painel':'Atualizar painel';b.title=label;b.setAttribute('aria-label',label)});
 }
 async function apply(){
  if(!pending||reloading||!ready())return false;
  reloading=true;
  try{
   await window.PV.flush();
   if(!ready())return false;
   // One automatic reload per target/session prevents loops during rolling deployments.
   const key='pvAutoUpdate:'+pending;
   if(sessionStorage.getItem(key))return false;
   sessionStorage.setItem(key,'1');
   location.reload();return true;
  }catch{return false}finally{reloading=false}
 }
 async function check(force=false){
  if(!current||document.hidden||checking||(!force&&Date.now()-lastCheck<60000))return;
  checking=true;lastCheck=Date.now();
  try{
   const response=await fetch('/api/version',{cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!response.ok)return;
   const data=await response.json();
   if(!/^[a-f0-9]{24}$/.test(data.version))return;
   pending=data.version!==current?data.version:null;indicator();await apply();
  }catch{/* Offline or a deployment in progress: keep the current page intact. */}
  finally{checking=false}
 }
 for(const name of ['pointerdown','keydown','input','change','scroll'])document.addEventListener(name,ev=>{
  lastActivity=Date.now();
  if(name==='input'&&editable(ev.target))drafts.add(ev.target);
 },{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{lastActivity=Date.now();if(!document.hidden)check(true)});
 window.addEventListener('online',()=>check(true));
 function start(){check(true);setInterval(check,60000);setInterval(apply,5000)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 return {check,refresh:indicator};
})();
