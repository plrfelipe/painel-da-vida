'use strict';
/* Edição no lugar — padrão C: sem lápis nem lixeira.
   A linha inteira é clicável; no hover aparece só um "editar" cinza.
   Clicou, a linha vira formulário ali mesmo, com Remover dentro dele.

   Uso:
     Edit.lista({
       itens:  [...],                      // o array que será editado
       campos: [{k:'n', r:'Exercício'}, {k:'s', r:'Séries', tipo:'number'}],
       aoMudar: () => { salvar(); pintar() },   // chamado depois de cada alteração
       add:    'adicionar exercício'            // texto da última linha (opcional)
     })
   Devolve o HTML das linhas. Os cliques são tratados por um único ouvinte global. */
window.Edit = (() => {
 const registros = new Map();          // id -> configuração da lista
 let seq = 0, abertoEm = null;         // qual linha está em edição
 const esc = t => String(t==null?'':t).replace(/[&<>"']/g,c=>
   ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

 function lista(cfg){
  if(seq>5000){registros.clear();seq=0}   // não deixa o mapa crescer sem fim
  const id = 'ed'+(++seq);
  registros.set(id, cfg);
  const meu = abertoEm && abertoEm.itens===cfg.itens;   // compara pela referência do array
  const linhas = (cfg.itens||[]).map((item,i)=>{
    if(meu && abertoEm.i===i) return form(id,i,item,cfg);
    const corpo = cfg.linha ? cfg.linha(item,i)
      : cfg.campos.map((c,n)=>`<span class="${n?'edSec':'edPrin'}">${esc(item[c.k]??'')}</span>`).join('');
    return `<div class="edLin" data-edlin="${id}:${i}">${corpo}</div>`;
  }).join('');
  const novo = meu && abertoEm.i===-1
    ? form(id,-1,{},cfg)
    : (cfg.add!==false ? `<div class="edAdd" data-edadd="${id}">+ ${esc(cfg.add||'adicionar')}</div>` : '');
  return linhas + novo;
 }

 function form(id,i,item,cfg){
  const campos = cfg.campos.map(c=>{
    const v = esc(item[c.k]??c.padrao??'');
    if(c.tipo==='opcoes')
      return `<label class="edCampo"><span>${esc(c.r)}</span><select data-edcampo="${c.k}">
        ${(c.opcoes||[]).map(o=>`<option value="${esc(o.v??o)}"${String(item[c.k])===String(o.v??o)?' selected':''}>${esc(o.n??o)}</option>`).join('')}
      </select></label>`;
    if(c.tipo==='texto')
      return `<label class="edCampo edLargo"><span>${esc(c.r)}</span><textarea data-edcampo="${c.k}" rows="3">${v}</textarea></label>`;
    return `<label class="edCampo${c.largo?' edLargo':''}"><span>${esc(c.r)}</span>
      <input data-edcampo="${c.k}" type="${c.tipo||'text'}" value="${v}"${c.tipo==='number'?' step="any"':''}
       placeholder="${esc(c.ph||'')}"></label>`;
  }).join('');
  return `<div class="edForm" data-edform="${id}:${i}">
    <div class="edCampos">${campos}</div>
    <div class="edPe">
      <button class="edBt" data-edsalvar>Salvar</button>
      <button class="edBtG" data-edcancelar>Cancelar</button>
      ${i>=0?'<button class="edBtR" data-edremover>Remover</button>':''}
    </div></div>`;
 }

 function fecha(){ abertoEm = null; }

 function valores(form,cfg){
  const o = {};
  form.querySelectorAll('[data-edcampo]').forEach(el=>{
    const c = cfg.campos.find(x=>x.k===el.dataset.edcampo);
    let v = el.value;
    if(c && c.tipo==='number'){ v = parseFloat(String(v).replace(',','.')); if(!isFinite(v)) v = 0 }
    else v = String(v).trim();
    o[el.dataset.edcampo] = v;
  });
  return o;
 }

 document.addEventListener('click', ev=>{
  const lin = ev.target.closest('[data-edlin]');
  if(lin && !ev.target.closest('.edForm')){
   const [id,i] = lin.dataset.edlin.split(':');
   const cfg = registros.get(id); if(!cfg) return;
   abertoEm = {itens:cfg.itens, i:+i}; cfg.aoMudar?.(); return;
  }
  const add = ev.target.closest('[data-edadd]');
  if(add){ const c = registros.get(add.dataset.edadd); if(!c) return;
           abertoEm = {itens:c.itens, i:-1}; c.aoMudar?.(); return }

  const form = ev.target.closest('[data-edform]');
  if(!form) return;
  const [id,i] = form.dataset.edform.split(':');
  const cfg = registros.get(id); if(!cfg) return;

  if(ev.target.closest('[data-edcancelar]')){ fecha(); cfg.aoMudar?.(); return }
  if(ev.target.closest('[data-edremover]')){ cfg.itens.splice(+i,1); fecha(); cfg.aoMudar?.(true); return }
  if(ev.target.closest('[data-edsalvar]')){
   const o = valores(form,cfg);
   if(cfg.valida && !cfg.valida(o)) return;
   if(+i<0) cfg.itens.push(o); else Object.assign(cfg.itens[+i], o);
   fecha(); cfg.aoMudar?.(true);
  }
 });

 // Enter salva, Esc cancela
 document.addEventListener('keydown', ev=>{
  const form = ev.target.closest?.('[data-edform]'); if(!form) return;
  if(ev.key==='Escape'){ ev.preventDefault(); form.querySelector('[data-edcancelar]')?.click() }
  if(ev.key==='Enter' && ev.target.tagName!=='TEXTAREA'){ ev.preventDefault(); form.querySelector('[data-edsalvar]')?.click() }
 });

 return { lista, fecha, get aberto(){ return abertoEm } };
})();
