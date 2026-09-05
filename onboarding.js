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

 const HABITOS = [
  {id:'acordar', n:'Acordar cedo'},   {id:'devocional', n:'Devocional'},
  {id:'treino',  n:'Treino'},         {id:'trabalho',   n:'Trabalho'},
  {id:'sol',     n:'Tomar sol'},      {id:'leitura',    n:'Leitura'},
  {id:'gratidao',n:'Gratidão'},       {id:'agua',       n:'Beber água'},
  {id:'dormir',  n:'Dormir cedo'},    {id:'cardio',     n:'Cardio'}];

 const PROMESSAS = [
  {id:'cafeina', n:'Sem cafeína depois das 16h'},
  {id:'cochilo', n:'Cochilo de no máximo 20 min'},
  {id:'celular', n:'Sem celular nos 30 min ao acordar'},
  {id:'sistema', n:'Entregar antes de construir'},
  {id:'telaJantar', n:'Jantar sem tela'},
  {id:'redes',   n:'Sem rede social antes do primeiro bloco'},
  {id:'esteira', n:'Cardio no dia', auto:'esteira'}];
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
  {id:'proposito',n:'Achar propósito no que faço'}];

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
    sub:'Antes do painel, algumas perguntas sobre onde você está e para onde quer ir. Nenhuma resposta precisa ser bonita ou completa — <b>“não sei” é resposta válida</b>.',
    corpo(){ return `<div class="onbFatos">
      <div class="onbFato"><b>5</b><span>FASES</span></div>
      <div class="onbFato"><b>15 min</b><span>MAIS OU MENOS</span></div>
      <div class="onbFato"><b>90</b><span>DIAS DE MAPA</span></div>
    </div>` }, bt:'Começar', semVoltar:true },

  /* ── FASE 1 · onde você está hoje ───────────────────────── */
  { fase:'1 · Sua vida hoje', titulo:'Como é um dia seu',
    sub:'Da hora que acorda até a hora que dorme. O máximo de detalhe que conseguir — e <b>se não existe dia típico</b>, me conta os últimos dois ou três, do jeito que aconteceram.',
    corpo(){ return texto('diaTipico','O dia, do começo ao fim',
      'Ex.: acordo sem hora certa, pego o celular na cama, demoro pra começar. Trabalho à tarde, janto tarde, durmo depois da meia-noite.',
      'Essa é a base de tudo: é comparando este dia com o que você quer que o mapa aparece.', true) } },

  { fase:'1 · Sua vida hoje', titulo:'O terreno',
    sub:'Quatro linhas rápidas sobre onde a sua vida está apoiada hoje.',
    corpo(){ return linha('trabalho','Trabalho — o que você faz hoje','Ex.: opero 7 canais no YouTube, sozinho')
      + linha('moradia','Onde e como você mora','Ex.: sozinho, em Bali, volto ao Brasil em outubro')
      + linha('relacoes','Suas relações mais próximas','Ex.: poucas pessoas, converso mais com a família à distância')
      + linha('dinheiro','Situação financeira, sem rodeio','Ex.: a renda cobre a vida, tenho reserva, quero crescer') } },

  { fase:'1 · Sua vida hoje', titulo:'Como está cada área',
    sub:'De 0 a 10, <b>neste momento</b>. Sem pensar muito — a primeira impressão costuma ser a verdadeira.',
    corpo(){ return AREAS.map(([id,nome])=>{
      const v = (resp.aval||{})[id] ?? 5;
      return `<div class="onbNota"><span class="n">${nome}</span>
        <input type="range" min="0" max="10" step="0.5" value="${v}" data-nota="${id}">
        <span class="v" data-vnota="${id}">${v}</span></div>`}).join('') },
    liga(){ raiz.querySelectorAll('[data-nota]').forEach(r=>{
      r.oninput = () => { resp.aval = resp.aval||{}; resp.aval[r.dataset.nota] = +r.value;
        raiz.querySelector(`[data-vnota="${r.dataset.nota}"]`).textContent = r.value } }) } },

  /* ── FASE 2 · anti-visão ────────────────────────────────── */
  { fase:'2 · O que você não quer', titulo:'O que você já viveu e não repete',
    sub:'A parte mais útil do mapa. Pense no que <b>já experimentou e não quer de volta</b> — não no que teme, no que já doeu.',
    corpo(){ return texto('antiRotina','Rotina e dia a dia que te esgotam',
        'Ex.: acordar sem horário, procrastinar o dia todo, dormir tarde e acordar devendo.')
      + texto('antiTrabalho','Trabalho, ambientes e responsabilidades que você recusa',
        'Ex.: chefe no meu pé, reunião sem propósito, depender de uma única fonte.') } },

  { fase:'2 · O que você não quer', titulo:'Corpo, gente e dinheiro',
    sub:'As outras três dimensões da mesma pergunta.',
    corpo(){ return texto('antiCorpo','Como você não quer se sentir no corpo',
        'Ex.: sem energia, comendo mal, sem treinar, me achando não merecedor.')
      + texto('antiRelacoes','Dinâmicas com pessoas que te drenam',
        'Ex.: gente que só aparece quando precisa, estar disponível para qualquer um a toda hora.')
      + texto('antiDinheiro','Situações financeiras que você não aceita mais',
        'Ex.: viver no limite, depender de um cliente só, não saber quanto entra.') } },

  /* ── FASE 3 · visão ─────────────────────────────────────── */
  { fase:'3 · Para onde você vai', titulo:'O oposto exato disso',
    sub:'Agora a mesma cena virada do avesso: <b>como é o seu dia quando dá certo?</b> Do acordar ao dormir.',
    corpo(){ return texto('visao','O dia que você quer viver',
      'Ex.: acordar 7h sem pressa, treinar cedo, entregar o trabalho do dia antes do almoço, ler à noite, dormir tranquilo.',
      '', true) } },

  { fase:'3 · Para onde você vai', titulo:'A vida em volta do dia',
    sub:'Quatro linhas sobre o cenário onde esse dia acontece.',
    corpo(){ return linha('visTrabalho','Trabalho que valeria a pena','Ex.: ajudar pessoas a mudar de vida e viver disso')
      + linha('visLugar','Onde você quer estar','Ex.: apartamento só meu, perto do mar')
      + linha('visGente','Com quem, e como','Ex.: poucas pessoas de verdade, sem obrigação social')
      + linha('visCorpo','Como quer se ver e se sentir','Ex.: 80 kg, forte, com energia à tarde')
      + linha('visDinheiro','Quanto, e o que isso te permitiria','Ex.: R$ 20 mil por mês — escolher o que faço e para quem') } },

  /* ── FASE 4 · horizontes ────────────────────────────────── */
  { fase:'4 · Horizontes', titulo:'Daqui a cinco ou dez anos',
    sub:'Sem filtro de realismo. <b>Se der certo, o que é verdade nessa altura?</b>',
    corpo(){ return texto('longo','O horizonte longo',
      'Ex.: renda que não depende de mim aparecendo todo dia, casa própria, um trabalho que ajuda gente de verdade.') } },

  { fase:'4 · Horizontes', titulo:'Daqui a um ano',
    sub:'O que precisa estar verdadeiro para você olhar para trás e falar <b>“valeu a pena”</b>.',
    corpo(){ return `<div class="onbCampo"><label class="onbRot">Suas metas para os próximos 12 meses</label>
      ${[0,1,2,3].map(i=>`<input type="text" data-meta="${i}" maxlength="40" value="${esc((resp.metas||[])[i]||'')}"
         placeholder="${['Ex.: Ler 12 livros','Ex.: Juntar R$ 50.000','Ex.: Chegar aos 80 kg','Ex.: Publicar toda semana'][i]}"
         style="margin-bottom:8px">`).join('')}
      <div class="onbDica">Quatro no máximo, e <b>curtas, como um título</b> — não uma frase.
        Meta com número (livros, R$ ou kg) o painel acompanha sozinho, com barra e porcentagem.</div></div>` } },

  { fase:'4 · Horizontes', titulo:'E nas próximas quatro semanas',
    sub:'Se você só conseguisse consertar <b>uma coisa</b> agora, qual seria? É ela que vira a sua primeira semana.',
    corpo(){ return `<div class="onbCampo"><label class="onbRot">A prioridade imediata</label>
        <div class="onbEscolhas">${PRIORIDADES.map(p=>
          `<span class="onbOp ${resp.prioridade===p.id?'on':''}" data-prio="${p.id}">${p.n}</span>`).join('')}</div></div>
      ${texto('prioridadeTxt','Quer dizer em palavras suas?','Ex.: consertar o horário. Dormir e acordar na mesma hora todo dia.')}` },
    liga(){ raiz.querySelectorAll('[data-prio]').forEach(o=>o.onclick=()=>{
      resp.prioridade = resp.prioridade===o.dataset.prio ? null : o.dataset.prio;
      raiz.querySelectorAll('[data-prio]').forEach(x=>x.classList.toggle('on', x.dataset.prio===resp.prioridade)) }) } },

  /* ── FASE 5 · obstáculos ────────────────────────────────── */
  { fase:'5 · O que atrapalha', titulo:'Para onde você foge',
    sub:'Quando senta para trabalhar e não trabalha, <b>o que você faz em vez disso?</b> Quero o comportamento concreto, não “procrastinação”.',
    corpo(){ return texto('distracao','A fuga, do jeito que ela acontece',
        'Ex.: começo a construir uma ferramenta que ninguém pediu. Ou abro o YouTube “pra pesquisar”.',
        'Saber o caminho da fuga é o que permite bloquear ele.')
      + texto('habitosRuins','Hábitos que hoje te puxam para trás',
        'Ex.: celular na cama, café depois das 18h, cochilo de duas horas.') } },

  { fase:'5 · O que atrapalha', titulo:'O que você acredita sobre si',
    sub:'Alguma coisa que você acredita sobre você mesmo e atrapalha. <b>Sem maquiar</b> — isso aqui não é para ninguém ver.',
    corpo(){ return texto('crenca','A crença que trava',
        'Ex.: “não termino o que começo”, “não sou disciplinado”, “sempre travo perto de dar certo”.')
      + texto('restricoes','Limites reais que você precisa respeitar',
        'Ex.: dinheiro contado até dezembro, mudança de país em outubro, cuido de alguém da família.') } },

  /* ── estrutura: o que gera a rotina ─────────────────────── */
  { fase:'Sua estrutura', titulo:'O relógio do seu dia',
    sub:'O horário é a alavanca que sustenta o resto. <b>A rotina inteira do painel nasce daqui</b>, ajustada a você.',
    corpo(){ return `<div class="onbCampo" style="display:flex;gap:14px">
        <div style="flex:1"><label class="onbRot">Acordar</label>
          <input type="time" data-campo="acordar" value="${esc(resp.acordar||'07:00')}"></div>
        <div style="flex:1"><label class="onbRot">Dormir</label>
          <input type="time" data-campo="dormir" value="${esc(resp.dormir||'23:00')}"></div>
      </div>
      <div class="onbCampo" style="display:flex;gap:14px">
        <div style="flex:1"><label class="onbRot">Peso atual (kg) — opcional</label>
          <input type="number" step="0.1" inputmode="decimal" data-campo="peso" value="${esc(resp.peso||'')}" placeholder="82"></div>
        <div style="flex:1"><label class="onbRot">Meta de peso (kg) — opcional</label>
          <input type="number" step="0.1" inputmode="decimal" data-campo="pesoMeta" value="${esc(resp.pesoMeta||'')}" placeholder="75"></div>
      </div>
      <div class="onbCampo"><label class="onbRot">Dias de treino</label>
        <div class="onbEscolhas">${DIAS.map(([d,n])=>
          `<span class="onbOp ${(resp.treino||['1','3','5']).includes(d)?'on':''}" data-dia="${d}">${n}</span>`).join('')}</div></div>
      <div class="onbCampo"><label class="onbRot">Hábitos que você vai construir</label>
        <div class="onbEscolhas">${HABITOS.map(h=>
          `<span class="onbOp ${(resp.habitos||['acordar','treino','trabalho','leitura','dormir']).includes(h.id)?'on':''}" data-hab="${h.id}">${h.n}</span>`).join('')}</div>
        <div class="onbDica">Escolha poucos. Cinco hábitos cumpridos valem mais que dez na lista.</div></div>` },
    liga(){
      resp.treino  = resp.treino  || ['1','3','5'];
      resp.habitos = resp.habitos || ['acordar','treino','trabalho','leitura','dormir'];
      raiz.querySelectorAll('[data-dia]').forEach(o=>o.onclick=()=>{
        const d=o.dataset.dia, i=resp.treino.indexOf(d);
        i<0 ? resp.treino.push(d) : resp.treino.splice(i,1);
        o.classList.toggle('on', i<0)});
      raiz.querySelectorAll('[data-hab]').forEach(o=>o.onclick=()=>{
        const h=o.dataset.hab, i=resp.habitos.indexOf(h);
        i<0 ? resp.habitos.push(h) : resp.habitos.splice(i,1);
        o.classList.toggle('on', i<0)}) } },

  { fase:'Sua estrutura', titulo:'As linhas que você não cruza',
    sub:'Hábitos você constrói. Promessas são diferentes: <b>são linhas que você se recusa a cruzar</b>, e contam todo dia.',
    corpo(){ return `<div class="onbCampo">
        <div class="onbEscolhas">${PROMESSAS.map(p=>
          `<span class="onbOp ${(resp.promessas||['cafeina','celular']).includes(p.id)?'on':''}" data-prom="${p.id}">${p.n}</span>`).join('')}</div>
        <div class="onbDica">Escolha as que você realmente sustenta. Promessa quebrada todo dia vira ruído.</div></div>` },
    liga(){
      resp.promessas = resp.promessas || ['cafeina','celular'];
      raiz.querySelectorAll('[data-prom]').forEach(o=>o.onclick=()=>{
        const p=o.dataset.prom, i=resp.promessas.indexOf(p);
        i<0 ? resp.promessas.push(p) : resp.promessas.splice(i,1);
        o.classList.toggle('on', i<0)}) } },

  { fase:'Sua estrutura', titulo:'O que entra no seu painel',
    sub:'Duas áreas são opcionais. O que ficar desligado <b>nem aparece no menu</b>.',
    corpo(){ resp.modulos = resp.modulos || {devocional:true, nofap:false};
      const OPC=[['devocional','Devocional','A Palavra, salmos e diário espiritual, todo dia'],
                 ['nofap','NoFap','Contador de reboot e diário de transmutação — bem pessoal: só entra se você quiser']];
      return `<div class="onbCampo"><label class="onbRot">Toque para ligar ou desligar</label>
        <div class="onbEscolhas" style="flex-direction:column;align-items:stretch">
          ${OPC.map(([id,n,d])=>`<span class="onbOp ${resp.modulos[id]?'on':''}" data-mod="${id}" style="display:block;text-align:left">
            <b>${n}</b> — ${d}</span>`).join('')}
        </div></div>` },
    liga(){ raiz.querySelectorAll('[data-mod]').forEach(o=>o.onclick=()=>{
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

  const metas = (resp.metas||[]).filter(m=>m&&m.trim())
    .map(m=>{let n=m.trim().replace(/[.…]+$/,'');
      if(n.length>40){n=n.slice(0,40);const c=n.lastIndexOf(' ');if(c>20)n=n.slice(0,c)}
      return {n,p:0}});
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
  const lista = PLANO_SEMANA[resp.prioridade] || PLANO_SEMANA.sono;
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
 return { abrir(aplicar){ terminar = aplicar; resp = {}; passo = 0;
   document.body.classList.add('onb-aberto'); raiz.hidden = false; pinta() } };
})();
