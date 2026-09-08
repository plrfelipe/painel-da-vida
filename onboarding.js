'use strict';
/* Questionário de Reinicialização — roda uma vez, na primeira entrada da conta.
   As respostas viram o painel: hábitos, promessas, metas, rotina no horário da
   pessoa e o dia 1 dos 90. O texto livre fica guardado em `perfil` para o Mapa. */
window.ONB = (() => {
 const raiz = document.getElementById('onb');
 let passo = 0, resp = {}, terminar = null;
 const somClique = new Audio('/static/click.mp3');
 somClique.preload = 'auto'; somClique.volume = .58;
 const tocarClique = () => { try{ somClique.currentTime = 0; somClique.play().catch(()=>{}); }catch(_){} };

 /* vinheta de abertura em vídeo: entra por cima, toca uma vez e some.
    Qualquer falha (rede, autoplay, codec) resolve na hora — o login nunca fica preso. */
 function introVideo(){
  if(document.querySelector('.introVideo'))return Promise.resolve();
  return new Promise(resolve=>{
   const ov=document.createElement('div');ov.className='introVideo';ov.setAttribute('aria-hidden','true');
   const v=document.createElement('video');
   v.muted=true;v.playsInline=true;v.autoplay=true;v.preload='auto';
   v.src=matchMedia('(orientation: portrait)').matches?'/static/intro-mobile.webm':'/static/intro.webm';
   ov.appendChild(v);document.body.appendChild(ov);
   let fimFeito=false,guarda=null;
   const fim=()=>{if(fimFeito)return;fimFeito=true;clearTimeout(guarda);
     ov.classList.add('saindo');setTimeout(()=>{ov.remove();resolve()},450)};
   v.addEventListener('ended',fim);v.addEventListener('error',fim);
   guarda=setTimeout(fim,7000);
   const p=v.play();if(p&&p.catch)p.catch(fim);
  });
 }

 /* frase opcional: a entrada normal fala em preparar, o fim do questionário fala em pronto */
 function transicao(frase){
  if(document.querySelector('.onbTransicao'))return Promise.resolve();
  const ov=document.createElement('div');ov.className='onbTransicao';ov.setAttribute('aria-hidden','true');
  ov.innerHTML=`<div class="onbTransCentro"><div class="onbTransMarca">
    <svg class="onbTransSimbolo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M17 3H9a6 6 0 0 0-6 6v14a6 6 0 0 0 6 6h14a6 6 0 0 0 6-6v-9" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="onbTransHalo" cx="26" cy="6" r="4.2"/>
      <circle class="onbTransPonto" cx="26" cy="6" r="4.2"/>
    </svg><div class="onbTransNome">Painel <span>da Vida</span></div></div>
    <div class="onbTransLinha"><i></i></div><p></p></div>`;
  ov.querySelector('p').textContent=frase||'Preparando seu recomeço.';
  document.body.appendChild(ov);
  return new Promise(resolve=>setTimeout(()=>{ov.remove();resolve()},5000));
 }

 const HABITOS = [
  {id:'acordar', n:'Acordar cedo'},   {id:'devocional', n:'Devocional'},
  {id:'treino',  n:'Treino'},         {id:'trabalho',   n:'Trabalho'},
  {id:'sol',     n:'Tomar sol'},      {id:'leitura',    n:'Leitura'},
  {id:'gratidao',n:'Gratidão'},       {id:'agua',       n:'Beber água'},
  {id:'dormir',  n:'Dormir cedo'},    {id:'cardio',     n:'Cardio'}];

 const PROMESSAS = [
  {id:'cafeina', n:'Sem cafeína depois das 16h'},
  {id:'celular', n:'Sem celular nos 30 min ao acordar'},
  {id:'sistema', n:'Entregar antes de construir'},
  {id:'telaJantar', n:'Jantar sem tela'},
  {id:'redes',   n:'Sem rede social antes do primeiro bloco'},
  {id:'esteira', n:'Exercício ou cardio', auto:'esteira'},
  {id:'dormirHorario', n:'Dormir no mesmo horário'},
  {id:'arrumarCama', n:'Arrumar cama'},
  {id:'organizarCasa', n:'Organizar a casa'},
  {id:'planejarDia', n:'Planejar o dia'},
  {id:'tarefaPrincipal', n:'Cumprir a tarefa principal'},
  {id:'aguaAcordar', n:'Beber água ao acordar'},
  {id:'prepararAmanha', n:'Preparar o dia seguinte'},
  {id:'semTelaDormir', n:'30 min sem tela antes de dormir'}];
 /* NoFap não entra aqui: quem decide é a tela "O que entra no seu painel".
    Ligando a área, a promessa é criada junto — sem pedir a mesma coisa duas vezes. */
 const PROMESSA_NOFAP={id:'nofap', n:'NoFap', auto:'nofap'};

 const AREAS = [['trabalho','Trabalho'],['dinheiro','Dinheiro'],['saude','Saúde'],
                ['sono','Sono'],['social','Social'],['proposito','Propósito']];

 const PRIORIDADES = [
  {id:'sono',    n:'Consertar o sono e o horário'},
  {id:'entrega', n:'Voltar a entregar todo dia'},
  {id:'corpo',   n:'Recuperar o corpo'},
  {id:'dinheiro',n:'Organizar o dinheiro'},
  {id:'foco',    n:'Cortar as distrações'},
  {id:'proposito',n:'Achar propósito no que faço'},
  {id:'alimentacao',n:'Melhorar a alimentação'},
  {id:'movimento',n:'Mover o corpo'},
  {id:'planejamento',n:'Planejar a semana'}];

 const META_CATEGORIAS = [
  {id:'intelectual', n:'Intelectual ou espiritual', ph:'Ex.: Ler 12 livros'},
  {id:'renda', n:'Renda mensal', ph:'Ex.: Ganhar R$ 20 mil por mês'},
  {id:'patrimonio', n:'Patrimônio', ph:'Ex.: Juntar R$ 100 mil'},
  {id:'corpo', n:'Corpo', ph:'Ex.: Chegar aos 80 kg'}];

 const DIAS = [['1','Seg'],['2','Ter'],['3','Qua'],['4','Qui'],['5','Sex'],['6','Sáb'],['0','Dom']];

 const esc = t => String(t==null?'':t).replace(/[&<>"']/g, c =>
   ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

 /* um campo de texto livre, com rótulo e dica */
 const texto = (id, rot, ph, dica, alto) => `<div class="onbCampo">
   <label class="onbRot">${rot}</label>
   <textarea data-campo="${id}" ${alto?'':'style="min-height:76px"'} placeholder="${esc(ph)}">${esc(resp[id]||'')}</textarea>
   ${dica?`<div class="onbDica">${dica}</div>`:''}</div>`;

 /* uma linha curta */
 const linha = (id, rot, ph) => `<div class="onbCampo">
   <label class="onbRot">${rot}</label>
   <input type="text" data-campo="${id}" value="${esc(resp[id]||'')}" placeholder="${esc(ph)}"></div>`;

 /* ── as telas ─────────────────────────────────────────────── */
 const TELAS = [
  { hero:true, titulo:'Noventa dias,<br>um recomeço só.',
    sub:'Sete respostas rápidas para montar um painel que combine com sua vida, suas metas e o que precisa mudar agora.',
    corpo(){ return `<div class="onbFatos">
      <div class="onbFato"><b>7</b><span>PERGUNTAS</span></div>
      <div class="onbFato"><b>5 min</b><span>MAIS OU MENOS</span></div>
      <div class="onbFato"><b>90</b><span>DIAS DE MAPA</span></div>
    </div>` }, bt:'Começar', semVoltar:true },

  { fase:'1 · Ponto de partida', titulo:'Onde você está hoje',
    sub:'Uma fotografia rápida da rotina e das áreas que mais importam.',
    corpo(){ return texto('diaTipico','Como é um dia comum seu',
      'Ex.: acordo tarde, olho o celular, demoro para trabalhar, treino quando dá e durmo depois da meia-noite.')
      + linha('trabalho','Trabalho e renda hoje','Ex.: trabalho sozinho, a renda cobre a vida e quero crescer')
      + `<div class="onbCampo"><label class="onbRot">Como está cada área, de 0 a 10</label>${AREAS.map(([id,nome])=>{
      const v = (resp.aval||{})[id] ?? 5;
      return `<div class="onbNota"><span class="n">${nome}</span>
        <input type="range" min="0" max="10" step="0.5" value="${v}" data-nota="${id}">
        <span class="v" data-vnota="${id}">${v}</span></div>`}).join('')}</div>` },
    liga(){ raiz.querySelectorAll('[data-nota]').forEach(r=>{
      r.oninput = () => { resp.aval = resp.aval||{}; resp.aval[r.dataset.nota] = +r.value;
        raiz.querySelector(`[data-vnota="${r.dataset.nota}"]`).textContent = r.value } }) } },

  { fase:'2 · Direção', titulo:'O que precisa mudar',
    sub:'O contraste entre o que você quer deixar e o dia que deseja construir.',
    corpo(){ return texto('antiRotina','O que você não aceita continuar vivendo',
        'Ex.: acordar sem horário, procrastinar, depender de uma renda só e terminar o dia sem entregar.')
      + texto('visao','Como seria um dia que deu certo',
        'Ex.: acordar 7h, treinar, entregar o trabalho principal, aumentar a renda, ler e dormir no horário.') } },

  { fase:'3 · Foco', titulo:'O que vem primeiro',
    sub:'Escolha a prioridade dos próximos dias e identifique a distração que mais atrapalha.',
    corpo(){ return `<div class="onbCampo"><label class="onbRot">Sua prioridade imediata</label>
        <div class="onbEscolhas">${PRIORIDADES.map(p=>
          `<span class="onbOp ${resp.prioridade===p.id?'on':''}" data-prio="${p.id}">${p.n}</span>`).join('')}</div></div>
      ${texto('distracao','Para onde você foge quando deveria agir','Ex.: abro redes sociais, vídeos ou começo outra ferramenta.')}
      ${linha('habitosRuins','O hábito que mais puxa você para trás','Ex.: celular na cama ou dormir sem horário')}` },
    liga(){ raiz.querySelectorAll('[data-prio]').forEach(o=>o.onclick=()=>{
      resp.prioridade = resp.prioridade===o.dataset.prio ? null : o.dataset.prio;
      raiz.querySelectorAll('[data-prio]').forEach(x=>x.classList.toggle('on', x.dataset.prio===resp.prioridade)) }) } },

  { fase:'4 · Metas', titulo:'O que você quer alcançar',
    sub:'O que precisa estar verdadeiro para você olhar para trás e falar <b>“valeu a pena”</b>.',
    corpo(){ return `<div class="onbCampo"><label class="onbRot">Uma meta clara para cada área</label>
      <div class="onbMetas">${META_CATEGORIAS.map((cat,i)=>`<label class="onbMeta"><span>${cat.n}</span><input type="text" data-meta="${i}" maxlength="40" value="${esc((resp.metas||[])[i]||'')}" placeholder="${cat.ph}"></label>`).join('')}</div>
      <div class="onbDica">Quatro direções: evolução interior, renda recorrente, patrimônio e corpo. Metas com número são acompanhadas automaticamente quando possível.</div></div>` } },

  { fase:'5 · Estrutura', titulo:'O relógio do seu dia',
    sub:'O horário é a alavanca que sustenta o resto. <b>A rotina inteira do painel nasce daqui</b>, ajustada a você.',
    corpo(){ return `<div class="onbCampo" style="display:flex;gap:14px">
        <div style="flex:1"><label class="onbRot">Acordar</label>
          <input type="time" data-campo="acordar" value="${esc(resp.acordar||'07:00')}"></div>
        <div style="flex:1"><label class="onbRot">Dormir</label>
          <input type="time" data-campo="dormir" value="${esc(resp.dormir||'23:00')}"></div>
      </div>
      <div class="onbCampo" style="display:flex;gap:14px">
        <div style="flex:1"><label class="onbRot">Peso atual (kg) — opcional</label>
          <div class="onbPesoChip"><input type="number" step="0.1" inputmode="decimal" data-campo="peso" value="${esc(resp.peso||'')}" placeholder="82"><span>kg</span></div></div>
        <div style="flex:1"><label class="onbRot">Meta de peso (kg) — opcional</label>
          <div class="onbPesoChip"><input type="number" step="0.1" inputmode="decimal" data-campo="pesoMeta" value="${esc(resp.pesoMeta||'')}" placeholder="75"><span>kg</span></div></div>
      </div>
      <div class="onbCampo"><label class="onbRot">Dias de treino</label>
        <div class="onbEscolhas">${DIAS.map(([d,n])=>
          `<span class="onbOp ${(resp.treino||['1','3','5']).includes(d)?'on':''}" data-dia="${d}">${n}</span>`).join('')}</div></div>` },
    liga(){
      resp.treino  = resp.treino  || ['1','3','5'];
      raiz.querySelectorAll('[data-dia]').forEach(o=>o.onclick=()=>{
        const d=o.dataset.dia, i=resp.treino.indexOf(d);
        i<0 ? resp.treino.push(d) : resp.treino.splice(i,1);
        o.classList.toggle('on', i<0)}) } },

  { fase:'6 · Hábitos', titulo:'O que você vai repetir',
    sub:'Escolha poucos hábitos que realmente sustentem suas metas.',
    corpo(){ return `<div class="onbCampo"><div class="onbEscolhas">${HABITOS.map(h=>
          `<span class="onbOp ${(resp.habitos||['acordar','treino','trabalho','leitura','dormir']).includes(h.id)?'on':''}" data-hab="${h.id}">${h.n}</span>`).join('')}</div>
        <div class="onbDica">Cinco hábitos cumpridos valem mais que dez esquecidos.</div></div>` },
    liga(){
      resp.habitos = resp.habitos || ['acordar','treino','trabalho','leitura','dormir'];
      raiz.querySelectorAll('[data-hab]').forEach(o=>o.onclick=()=>{
        const h=o.dataset.hab, i=resp.habitos.indexOf(h);
        i<0 ? resp.habitos.push(h) : resp.habitos.splice(i,1);
        o.classList.toggle('on', i<0)}) } },

  { fase:'7 · Compromissos', titulo:'O que completa seu painel',
    sub:'Escolha suas linhas pessoais e as áreas que deseja acompanhar.',
    corpo(){ return `<div class="onbCampo">
        <label class="onbRot">Promessas diárias</label>
        <div class="onbEscolhas">${PROMESSAS.map(p=>
          `<span class="onbOp ${(resp.promessas||['cafeina','celular']).includes(p.id)?'on':''}" data-prom="${p.id}">${p.n}</span>`).join('')}</div>
      </div>
      <div class="onbCampo"><label class="onbRot">Áreas opcionais</label>
        <div class="onbEscolhas" style="flex-direction:column;align-items:stretch">
          ${[['devocional','Devocional','A Palavra, salmos e diário espiritual'],['nofap','NoFap','Contador de reboot e diário pessoal']].map(([id,n,d])=>
            `<span class="onbOp ${(resp.modulos||{devocional:true})[id]?'on':''}" data-mod="${id}" style="display:block;text-align:left"><b>${n}</b> — ${d}</span>`).join('')}
        </div></div>` },
    liga(){
      resp.promessas = resp.promessas || ['cafeina','celular'];
      resp.modulos = resp.modulos || {devocional:true,nofap:false};
      raiz.querySelectorAll('[data-prom]').forEach(o=>o.onclick=()=>{
        const p=o.dataset.prom, i=resp.promessas.indexOf(p);
        i<0 ? resp.promessas.push(p) : resp.promessas.splice(i,1);
        o.classList.toggle('on', i<0)});
      raiz.querySelectorAll('[data-mod]').forEach(o=>o.onclick=()=>{
        resp.modulos[o.dataset.mod]=!resp.modulos[o.dataset.mod];
        o.classList.toggle('on', resp.modulos[o.dataset.mod]) }) } },

  { titulo:'Seu painel está pronto.',
    sub:'É isto que vai te esperar todo dia. Nada aqui é definitivo — tudo se ajusta depois, quando a vida mostrar o que precisa mudar.',
    corpo(){ const p = resumo();
      return `<div class="onbResumo">${p.map((l,i)=>
        `<div class="onbLin" style="animation-delay:${i*90}ms"><span class="k">${l[0]}</span><span class="v ${l[2]||''}">${esc(l[1])}</span></div>`).join('')}</div>` },
    bt:'Abrir meu painel', final:true }
 ];

 function resumo(){
  const hoje = new Date();
  const fim = new Date(hoje.getTime()+89*86400000);
  const dia = d => d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
  const nomes = (ids,lista) => ids.map(i=>(lista.find(x=>x.id===i)||{}).n).filter(Boolean);
  const metas = (resp.metas||[]).filter(m=>m&&m.trim());
  const prio = (PRIORIDADES.find(p=>p.id===resp.prioridade)||{}).n;
  return [
   ['Seus 90 dias', `${dia(hoje)} → ${dia(fim)}`, 'ok'],
   ['Primeiro foco', prio || 'consertar o horário', 'ok'],
   ['Rotina', `acordar ${resp.acordar||'07:00'} · dormir ${resp.dormir||'23:00'}`],
   ['Treino', (resp.treino||[]).length ? (resp.treino||[]).length+' dias por semana' : 'sem treino fixo'],
   ['Hábitos', nomes(resp.habitos||[],HABITOS).join(' · ') || '—'],
   ['Promessas', [...nomes(resp.promessas||[],PROMESSAS),
      (resp.modulos&&resp.modulos.nofap)?'NoFap':null].filter(Boolean).join(' · ') || '—'],
   ['Metas', metas.length ? metas.join(' · ') : 'a definir'],
   ['Opcionais', [ (resp.modulos?resp.modulos.devocional:true)?'Devocional':null,
                   (resp.modulos&&resp.modulos.nofap)?'NoFap':null ].filter(Boolean).join(' · ') || 'nenhuma'],
  ];
 }

 /* ── respostas → estado do painel ─────────────────────────── */
 function montarEstado(base){
  const e = base && typeof base==='object' ? base : {};
  const hoje = new Date();
  const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  e.perfil = Object.assign({}, e.perfil, {
    inicio: iso(hoje),
    acordar: resp.acordar||'07:00',
    dormir: resp.dormir||'23:00',
    treinoDias: (resp.treino||[]).map(Number).sort(),
    distracao: (resp.distracao||'').trim(),
    onboarding: new Date().toISOString()
  });

  // a anti-visão do painel junta as dimensões respondidas
  const junta = ids => ids.map(k=>(resp[k]||'').trim()).filter(Boolean).join('\n\n');
  e.direcao = {anti: junta(['antiRotina','antiTrabalho','antiCorpo','antiRelacoes','antiDinheiro']),
               visao:(resp.visao||'').trim()};

  // a entrevista inteira fica guardada — é a matéria-prima do Mapa
  e.perfil.mapa = {
    diaTipico:(resp.diaTipico||'').trim(),
    atual:{trabalho:(resp.trabalho||'').trim(), moradia:(resp.moradia||'').trim(),
           relacoes:(resp.relacoes||'').trim(), dinheiro:(resp.dinheiro||'').trim()},
    anti:{rotina:(resp.antiRotina||'').trim(), trabalho:(resp.antiTrabalho||'').trim(),
          corpo:(resp.antiCorpo||'').trim(), relacoes:(resp.antiRelacoes||'').trim(),
          dinheiro:(resp.antiDinheiro||'').trim()},
    visao:{dia:(resp.visao||'').trim(), trabalho:(resp.visTrabalho||'').trim(),
           lugar:(resp.visLugar||'').trim(), gente:(resp.visGente||'').trim(),
           corpo:(resp.visCorpo||'').trim(), dinheiro:(resp.visDinheiro||'').trim()},
    horizonte:{longo:(resp.longo||'').trim(),
               prioridade:resp.prioridade||'', prioridadeTxt:(resp.prioridadeTxt||'').trim()},
    obstaculos:{distracao:(resp.distracao||'').trim(), habitosRuins:(resp.habitosRuins||'').trim(),
                crenca:(resp.crenca||'').trim(), restricoes:(resp.restricoes||'').trim()},
    respondidoEm:new Date().toISOString()
  };
  e.tarefas = Object.assign({}, e.tarefas, semanaUm());
  e.aval = Object.assign({}, e.aval, {[iso(hoje).slice(0,7)]: Object.assign(
    {trabalho:5,dinheiro:5,saude:5,sono:5,social:5,proposito:5}, resp.aval||{})});

  const metaTipos = META_CATEGORIAS.map(c=>c.id);
  const metas = (resp.metas||[]).map((m,i)=>({texto:m||'',c:metaTipos[i]||''})).filter(m=>m.texto.trim())
    .map(m=>{let n=m.texto.trim().replace(/[.…]+$/,'');
      if(n.length>40){n=n.slice(0,40);const c=n.lastIndexOf(' ');if(c>20)n=n.slice(0,c)}
      return {n,p:0,c:m.c}});
  if(metas.length) e.metas = metas;

  const hab = resp.habitos||[];
  if(hab.length) e.habitos = HABITOS.filter(h=>hab.includes(h.id)).map(h=>({id:h.id,n:h.n}));

  e.perfil.modulos = {devocional: resp.modulos ? !!resp.modulos.devocional : true,
                      nofap: !!(resp.modulos && resp.modulos.nofap)};

  const pro = resp.promessas||[];
  const escolhidas = PROMESSAS.filter(p=>pro.includes(p.id));
  if(e.perfil.modulos.nofap) escolhidas.push(PROMESSA_NOFAP);
  if(escolhidas.length) e.promessas = escolhidas
    .map(p=>{const o={id:p.id,n:p.n,full:p.n}; if(p.auto)o.auto=p.auto; return o});

  const peso = parseFloat(String(resp.peso||'').replace(',','.'));
  const pesoMeta = parseFloat(String(resp.pesoMeta||'').replace(',','.'));
  e.corpo = e.corpo && typeof e.corpo==='object' ? e.corpo : {};
  if(peso>0){
    e.corpo.peso = peso;
    e.corpo.pesagens = Array.isArray(e.corpo.pesagens) ? e.corpo.pesagens.filter(p=>p.d!==iso(hoje)) : [];
    e.corpo.pesagens.push({d: iso(hoje), kg: peso});
    e.corpo.pesagens.sort((a,b)=>a.d.localeCompare(b.d));
  }
  if(pesoMeta>0) e.corpo.meta = pesoMeta;

  e.rotina = rotinaPessoal();
  return e;
 }

 /* a prioridade das 4 semanas vira as tarefas dos 7 primeiros dias */
 const PLANO_SEMANA = {
  sono:['Escolher o horário e colar num papel visível','Dormir no horário, mesmo sem sono',
        'Acordar no horário, mesmo cansado','Cortar cafeína depois das 16h',
        'Sem celular nos 30 min ao acordar','Repetir o horário num dia difícil','Revisão de 15 minutos'],
  entrega:['Definir a entrega de amanhã, hoje','Entregar antes de qualquer sistema',
           'Proteger o primeiro bloco inteiro','Entregar mesmo sem vontade',
           'Cortar uma tarefa que não é entrega','Entregar duas vezes seguidas','Revisão de 15 minutos'],
  corpo:['Marcar os dias de treino na semana','Primeiro treino no horário',
         'Beber água antes do café','15 minutos de sol','Segundo treino no horário',
         'Uma refeição com proteína em cada prato','Revisão de 15 minutos'],
  dinheiro:['Listar tudo que entra e sai','Anotar cada gasto do dia',
            'Cortar uma assinatura que não usa','Definir o teto do mês',
            'Separar a reserva do resto','Uma ação para aumentar a entrada','Revisão de 15 minutos'],
  foco:['Nomear a fuga por escrito','Bloquear a fuga no primeiro bloco',
        'Trabalhar 90 minutos sem trocar de tela','Sem rede social antes da entrega',
        'Um dia inteiro sem construir ferramenta nova','Repetir o dia que funcionou','Revisão de 15 minutos'],
  proposito:['Escrever por que isso importa','Uma hora estudando o que quer fazer',
             'Falar com uma pessoa da área','Escrever o primeiro post, sem publicar',
             'Publicar o primeiro post','Anotar o que voltou','Revisão de 15 minutos']
 };
 function semanaUm(){
  const extras={alimentacao:['Planejar as refeições de amanhã','Organizar a lista de compras','Preparar uma refeição em casa','Observar os horários das refeições','Separar alimentos para amanhã','Repetir o que funcionou','Revisar a semana'],movimento:['Escolher uma atividade e horário','Fazer a primeira sessão','Separar roupa e material','Repetir a atividade escolhida','Registrar como se sentiu','Ajustar a rotina','Revisar a semana'],planejamento:['Listar os compromissos da semana','Escolher a tarefa principal','Reservar horários para as tarefas','Revisar o que ficou pendente','Preparar o dia seguinte','Eliminar um compromisso desnecessário','Planejar a próxima semana']};
  const lista = extras[resp.prioridade] || PLANO_SEMANA[resp.prioridade] || PLANO_SEMANA.sono;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const t = {};
  lista.forEach((tarefa,i)=>{ const d=new Date(); d.setDate(d.getDate()+i); t[iso(d)]=tarefa });
  return t;
 }

 /* a grade do método, deslocada para o relógio da pessoa */
 function rotinaPessoal(){
  const min = t => {const [h,m]=String(t||'').split(':').map(Number);
    return Number.isFinite(h)&&Number.isFinite(m) ? h*60+m : null};
  const hhmm = m => `${String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
  const acordar = min(resp.acordar) ?? 420;
  let dormir = min(resp.dormir) ?? 1380;
  if(dormir <= acordar) dormir += 1440;              // dorme depois da meia-noite
  const janela = dormir - acordar;
  // proporções do método (fração do dia acordado), preservando a ordem dos blocos
  const BLOCOS = [
   [0.00,'Acordar','Água assim que acordar · agradecimento'],
   [0.02,'Devocional','A Palavra antes do mundo',{rend:1}],
   [0.04,'Bloco de entrega','A tarefa mais difícil, decidida na véspera',{destaque:1}],
   [0.27,'Treino','Força nos dias marcados · cardio no resto',{rend:1}],
   [0.34,'Sol','A janela de sol do dia · 15–30 min',{rend:1}],
   [0.39,'Almoço','Leve, com proteína',{rend:1}],
   [0.42,'Segundo bloco','Produção e execução'],
   [0.55,'Corte de cafeína','A partir daqui: estudo e ajustes'],
   [0.62,'Último bloco','Fechar o dia de trabalho'],
   [0.79,'Jantar','Sem tela',{rend:1}],
   [0.86,'Encerramento','Definir a tarefa mais difícil de amanhã'],
   [0.92,'Leitura','Já na cama · 10 páginas · luz baixa'],
   [1.00,'Dormir','Oração e apagar',{semRend:1}]];
  return BLOCOS.map(([f,t,d,extra])=>{
   const m = Math.round((acordar + janela*f)/5)*5;
   return Object.assign({h:hhmm(m), min:((m%1440)+1440)%1440, t, d}, extra||{})});
 }

 /* ── navegação ────────────────────────────────────────────── */
 function coletar(){
  raiz.querySelectorAll('[data-campo]').forEach(c=>resp[c.dataset.campo]=c.value);
  const metas = [...raiz.querySelectorAll('[data-meta]')];
  if(metas.length) resp.metas = metas.map(m=>m.value);
 }

 function pinta(dir){
  const t = TELAS[passo], pct = Math.round(passo/(TELAS.length-1)*100);
  raiz.innerHTML = `<div class="onbCaixa">
    ${t.hero?'':`<div class="onbTopo"><span class="onbPasso">${t.fase?t.fase+' · ':''}${passo}/${TELAS.length-1}</span>
      <span class="onbBarra"><i style="width:${pct}%"></i></span></div>`}
    <div class="onbTela ${t.hero?'onbHero':''}" id="onbTela">
      ${t.hero?'<span class="onbSelo"><i></i>Mapa de Reinicialização</span>':''}
      <h1 class="onbTit">${t.titulo}</h1>
      <p class="onbSub">${t.sub}</p>
      ${t.corpo()}
      <div class="onbErro" id="onbErro"></div>
      <div class="onbPe">
        ${t.semVoltar?'':'<button class="onbVoltar" id="onbVoltar">← voltar</button>'}
        <button class="onbBt" id="onbBt">${t.bt||'Continuar'}</button>
        ${t.final||t.semVoltar?'':'<button class="onbPular" id="onbPular">pular esta</button>'}
      </div>
    </div></div>`;
  requestAnimationFrame(()=>{ const b=raiz.querySelector('.onbBarra i'); if(b) b.style.width=pct+'%' });
  if(t.liga) t.liga();
  const vai = () => { tocarClique(); coletar(); avanca(1) };
  raiz.querySelector('#onbBt').onclick = t.final ? () => { tocarClique(); concluir() } : vai;
  const v = raiz.querySelector('#onbVoltar'); if(v) v.onclick = () => { coletar(); avanca(-1) };
  const p = raiz.querySelector('#onbPular'); if(p) p.onclick = () => avanca(1);
  const foco = raiz.querySelector('textarea,input[type=text]'); if(foco) foco.focus();
 }

 function avanca(n){
  const tela = raiz.querySelector('#onbTela');
  if(!tela){ passo += n; return pinta() }
  tela.classList.add('saindo');
  setTimeout(()=>{ passo = Math.max(0, Math.min(TELAS.length-1, passo+n)); pinta() }, 210);
 }

 async function concluir(){
  const bt = raiz.querySelector('#onbBt');
  bt.disabled = true; bt.textContent = 'Preparando…';
  try{
   await terminar(montarEstado);
   raiz.hidden = true; document.body.classList.remove('onb-aberto');
  }catch(err){
   raiz.querySelector('#onbErro').textContent = err && err.message ? err.message : 'Não foi possível salvar. Tente novamente.';
   bt.disabled = false; bt.textContent = 'Abrir meu painel';
  }
 }

 /* aplicar(fn) recebe uma função que transforma o estado e o grava */
 return { tocarClique,transicao,introVideo,abrir(aplicar){ terminar = aplicar; resp = {}; passo = 0;
   document.body.classList.add('onb-aberto'); raiz.hidden = false; pinta() } };
})();
