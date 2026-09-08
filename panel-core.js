/* Shared state operations. No network or browser dependencies. */
(function(root){
 const api={
  time(v){return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(v));},
  url(v){try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}},
  sync(e,date,done,time){
   e.devocional=e.devocional||{historico:{}};
   const h=e.devocional.historico[date]||(e.devocional.historico[date]={});
   h.concluido=!!done;h.concluidoEm=done?(h.concluidoEm||time):null;
   const r=e.dias[date]||(e.dias[date]={});r.habitos=r.habitos||{};r.horarios=r.horarios||{};
   const ids=e.habitos.filter(x=>x.id==='devocional'||/^devocional$/i.test(x.n.trim())).map(x=>x.id);
   if(done&&!ids.length){e.habitos.push({id:'devocional',n:'Devocional'});ids.push('devocional')}
   ids.forEach(id=>r.habitos[id]=!!done);
   if(done)r.horarios.devocional=r.horarios.devocional||time;
   else{delete r.horarios.devocional;h.estagios=[false,false,false,false,false]}
  },
  migrate(e){
   if(e.sistema.atualizacoes.pedidosSetembro)return false;
   for(const p of e.promessas){if(p.id==='esteira'&&['Cardio','Cardio no dia','Cardio do dia'].includes(p.n)){p.n='Exercício ou cardio';p.full=p.n}}
   for(const [id,n] of [['dormirHorario','Dormir no mesmo horário'],['arrumarCama','Arrumar cama'],['organizarCasa','Organizar a casa']]){
    if(!e.promessas.some(p=>p.id===id||p.n.toLowerCase()===n.toLowerCase()))e.promessas.push({id,n,full:n,o:'Minha'});
   }
   for(const [date,h] of Object.entries(e.devocional.historico)){
    if(h.concluido===true||(h.estagios?.length===5&&h.estagios.every(Boolean)))api.sync(e,date,true,h.concluidoEm||e.dias[date]?.horarios?.devocional||null);
   }
   e.sistema.atualizacoes.pedidosSetembro=1;return true;
  },
  due(c,now,last){
   if(!c?.enabled||!api.time(c.time)||!c.days?.includes(now.getDay()))return false;
   const [h,m]=c.time.split(':').map(Number),at=new Date(now);at.setHours(h,m,0,0);
   return at.getTime()>last&&at.getTime()<=now.getTime()&&now-at<120000;
  }
 };
 if(typeof module!=='undefined')module.exports=api;else root.PanelCore=api;
})(globalThis);
