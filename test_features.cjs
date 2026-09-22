const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const core=require('./panel-core.js');
function state(){return {sistema:{atualizacoes:{}},promessas:[],habitos:[],dias:{},devocional:{historico:{}}}}
test('devotional completion survives save/reload and undo preserves other records',()=>{
 let s=state();s.dias['2026-09-08']={nota:'manter',habitos:{agua:true}};
 core.sync(s,'2026-09-08',true,'07:20');core.sync(s,'2026-09-08',true,'07:25');
 s=JSON.parse(JSON.stringify(s));assert.equal(s.habitos.length,1);assert.equal(s.dias['2026-09-08'].habitos.devocional,true);assert.equal(s.dias['2026-09-08'].horarios.devocional,'07:20');
 core.sync(s,'2026-09-08',false,null);assert.equal(s.dias['2026-09-08'].habitos.devocional,false);assert.equal(s.dias['2026-09-08'].habitos.agua,true);assert.equal(s.dias['2026-09-08'].nota,'manter');assert.equal(s.dias['2026-09-08'].horarios.devocional,undefined);
 core.sync(s,'2026-09-09',true,'08:00');assert.equal(s.dias['2026-09-08'].habitos.devocional,false);
});
test('custom devotional habit identifier is reused',()=>{const s=state();s.habitos=[{id:'pessoal',n:'Devocional'}];core.sync(s,'2026-09-08',true,'08:00');assert.equal(s.habitos.length,1);assert.equal(s.dias['2026-09-08'].habitos.pessoal,true);core.sync(s,'2026-09-08',false,null);assert.equal(s.dias['2026-09-08'].habitos.pessoal,false)});
test('migration is idempotent, retains custom promises and backfills only completed days',()=>{const s=state();s.promessas=[{id:'esteira',n:'Meu treino especial',full:'Manter'},{id:'abc',n:'Arrumar cama'}];s.devocional.historico={'2026-09-07':{estagios:[true,true,true,true,true]},'2026-09-08':{estagios:[true,false,false,false,false]}};assert.equal(core.migrate(s),true);assert.equal(s.promessas.length,4);assert.equal(s.promessas[0].n,'Meu treino especial');assert.equal(s.dias['2026-09-07'].habitos.devocional,true);assert.equal(s.dias['2026-09-08'],undefined);s.promessas.pop();assert.equal(core.migrate(s),false);assert.equal(s.promessas.length,3)});
test('standard cardio promise is renamed without changing its identifier/history',()=>{const s=state();s.promessas=[{id:'esteira',n:'Cardio no dia',auto:'esteira'}];core.migrate(s);assert.equal(s.promessas[0].n,'Exercício ou cardio');assert.equal(s.promessas[0].id,'esteira')});
test('reminders fire only on selected day at crossing and never disabled/stale',()=>{const now=new Date(2026,8,8,7,20,5),last=+now-10000,c={enabled:true,time:'07:20',days:[now.getDay()]};assert.equal(core.due(c,now,last),true);assert.equal(core.due(c,now,+now),false);assert.equal(core.due({...c,enabled:false},now,last),false);assert.equal(core.due({...c,days:[]},now,last),false);assert.equal(core.due({...c,time:'25:00'},now,last),false);assert.equal(core.due(c,new Date(2026,8,8,8),last),false)});
test('music rejects executable URLs; reminder time rejects malformed inputs',()=>{for(const u of ['javascript:alert(1)','data:text/html,test','file:///tmp/foo','invalid'])assert.equal(core.url(u),null);assert.equal(core.url('https://example.com/music'),'https://example.com/music');for(const t of ['7:20','24:00','12:60','-1:00'])assert.equal(core.time(t),false)});
test('all browser scripts parse together without duplicate declarations',()=>{const html=fs.readFileSync('index.html','utf8');const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim());new vm.Script(fs.readFileSync('panel-features.js','utf8')+'\n'+scripts.join('\n'))});
test('audio volume changes update current playback and persist the preference',()=>{
 const handlers={},s=state();let saves=0;const audio={volume:1};const ctx={document:{addEventListener:(n,f)=>handlers[n]=f},setInterval:()=>{},E:s,audioEl:audio,salvar:()=>saves++,window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('panel-features.js','utf8'),ctx);const output={};handlers.input({target:{matches:()=>true,value:'.25',hasAttribute:()=>true,parentElement:{querySelector:()=>output}}});assert.equal(audio.volume,.25);assert.equal(s.preferencias.volumeAudio,.25);assert.equal(output.textContent,'25%');assert.equal(saves,1);
});
test('prayer header has no volume control or plus/minus symbol',()=>{
 const html=fs.readFileSync('index.html','utf8'),header=html.split('\n').find(line=>line.includes('data-oracaotoggle'));
 assert.ok(header);assert.match(header,/>Oração da manhã<\/button>/);assert.match(header,/aria-controls="oracaoTexto"/);assert.match(header,/pvAudioBotao\('\/static\/mantra.mp3'/);assert.doesNotMatch(header,/volumeAudioHtml|oracaoVolume|data-volumeaudio|aria-hidden/);
});
test('English mode force-hides morning prayer and mantra and stops their audio',()=>{
 const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('panel-features.css','utf8');
 assert.match(css,/:root\[lang="en"\] \.pvOracaoCard,:root\[lang="en"\] \[data-card="mantra"\]\{display:none!important\}/);
 assert.match(html,/IDIOMA==="en"&&audioEl&&\/\\\/static\\\/mantra/);assert.match(html,/audioEl\.pause\(\);audioEl\.currentTime=0/);
 assert.match(html,/document\.documentElement\.lang=IDIOMA==="en"\?"en":"pt-BR"/);
});
test('prayer title still collapses and expands text without a symbol element',async()=>{
 const handlers={},s=state(),texto={hidden:false},attrs={};let saves=0;
 const toggle={setAttribute:(k,v)=>attrs[k]=v};
 const ctx={document:{addEventListener:(n,f)=>handlers[n]=f,getElementById:id=>id==='oracaoTexto'?texto:null},setInterval:()=>{},E:s,salvar:()=>saves++,window:{}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('panel-features.js','utf8'),ctx);
 const event={target:{closest:selector=>selector==='[data-oracaotoggle]'?toggle:null}};
 await handlers.click(event);assert.equal(texto.hidden,true);assert.equal(s.preferencias.oracaoOculta,true);assert.equal(attrs['aria-expanded'],'false');
 await handlers.click(event);assert.equal(texto.hidden,false);assert.equal(s.preferencias.oracaoOculta,false);assert.equal(attrs['aria-expanded'],'true');assert.equal(saves,2);
});
test('dashboard cards collapse independently and retain preferences through serialization',async()=>{
 const handlers={},s=state(),bodies={cardAutoavaliacao:{hidden:false},cardMantra:{hidden:false}};let saves=0;
 const ctx={document:{addEventListener:(n,f)=>handlers[n]=f,getElementById:id=>bodies[id]},setInterval:()=>{},E:s,salvar:()=>saves++,window:{}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('panel-features.js','utf8'),ctx);
 const buttons=Object.fromEntries([['autoavaliacao','cardAutoavaliacao'],['mantra','cardMantra']].map(([key,id])=>{const attrs={'aria-controls':id};return [key,{dataset:{cardtoggle:key},getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v,closest:()=>({classList:{toggle:(c,v)=>attrs[c]=v}}),attrs}]}));
 const click=key=>handlers.click({target:{closest:selector=>selector==='[data-cardtoggle]'?buttons[key]:null}});
 await click('autoavaliacao');assert.equal(bodies.cardAutoavaliacao.hidden,true);assert.equal(bodies.cardMantra.hidden,false);assert.equal(buttons.autoavaliacao.attrs['aria-expanded'],'false');
 await click('mantra');assert.equal(bodies.cardMantra.hidden,true);assert.equal(buttons.mantra.attrs.pvRecolhido,true);
 ctx.E=JSON.parse(JSON.stringify(s));assert.deepEqual(ctx.E.preferencias.cardsOcultos,{autoavaliacao:true,mantra:true});
 await click('autoavaliacao');assert.equal(bodies.cardAutoavaliacao.hidden,false);assert.equal(ctx.E.preferencias.cardsOcultos.mantra,true);assert.equal(saves,3);
});
test('dashboard omits caffeine and water quick cards while keeping their health renderer',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const dashboard=html.slice(html.indexOf('function vDash()'),html.indexOf('function vHab()'));
 assert.doesNotMatch(dashboard,/sonoRapidosHTML\("dashSonoRapidos"\)/);
 assert.match(html,/function sonoRapidosHTML\(classeExtra=""\)/);
});
test('audio button renders aligned SVG and preserves the current playback state on rerender',()=>{
 const ctx={document:{addEventListener:()=>{}},setInterval:()=>{},audioEl:{paused:false,ended:false},audioSrc:'/static/mantra.mp3',esc:s=>s};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('panel-features.js','utf8'),ctx);
 let html=ctx.pvAudioBotao('/static/mantra.mp3','oração');assert.match(html,/aria-label="Pausar oração"/);assert.match(html,/aria-pressed="true"/);assert.match(html,/<svg/);assert.match(html,/<rect/);assert.doesNotMatch(html,/❚|▶/);
 html=ctx.pvAudioBotao('/static/mantra-grana.mp3','mantra');assert.match(html,/aria-label="Ouvir mantra"/);assert.match(html,/aria-pressed="false"/);
 ctx.audioEl.paused=true;html=ctx.pvAudioBotao('/static/mantra.mp3','oração');assert.match(html,/aria-label="Ouvir oração"/);assert.match(html,/<path/);
});
test('reminder controls live in settings and alerts do not inherit sidebar layout',()=>{
 const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('panel-features.js','utf8');
 const rotina=html.slice(html.indexOf('function rotBlocos()'),html.indexOf('function rotPromessas()'));
 const config=html.slice(html.indexOf('function vConfiguracoes()'),html.indexOf('function vPrivacidade()'));
 assert.doesNotMatch(rotina,/lembreteResumo\(\)/);assert.match(config,/lembreteResumo\(\)/);assert.match(rotina,/class="pvBloco/);
 assert.match(js,/box=document.createElement\('div'\)/);assert.doesNotMatch(js,/createElement\('aside'\)/);
 const ctx={document:{addEventListener:()=>{}},setInterval:()=>{},E:{lembretes:{'0:Acordar':{enabled:true,time:'07:15'}}},esc:s=>s};
 vm.createContext(ctx);vm.runInContext(js,ctx);
 const chip=ctx.lembreteBotao({t:'Acordar'},0);assert.match(chip,/pvLembreteChip/);assert.match(chip,/Editar lembrete de Acordar/);assert.match(chip,/07:15/);assert.match(chip,/>Lembrete<\/button>/);assert.doesNotMatch(chip,/◷|🔔/);
});
test('routine action buttons share dimensions and spacing',()=>{
 const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('panel-features.css','utf8');
 const rotina=html.slice(html.indexOf('function rotBlocos()'),html.indexOf('function rotPromessas()'));
 assert.match(rotina,/class="bt ghost pvBlocoBotao" data-horaedit/);assert.match(rotina,/class="bt pvBlocoBotao" data-horaja/);assert.match(rotina,/class="pvBlocoAcoes"/);
 assert.match(css,/\.rotTb \.pvBlocoBotao,\.rotTb \.pvBlocoHora\{width:108px;height:28px/);assert.match(css,/\.pvBlocoAcoes,\.pvBlocoAcoes \.rotAcao\{display:inline-flex;gap:8px/);
 assert.match(fs.readFileSync('panel-features.js','utf8'),/bt ghost pvBlocoBotao pvLembreteChip/);
});
test('routine blocks can be dragged between fixed time slots and keep reminders aligned',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const rotina=html.slice(html.indexOf('function rotBlocos()'),html.indexOf('function rotPromessas()'));
 const drag=html.slice(html.indexOf('let rotinaArrastando=null'),html.indexOf('document.addEventListener("mouseover"'));
 assert.match(rotina,/data-rotinaarrasta=/);assert.match(rotina,/draggable="true"/);assert.match(drag,/moverBlocoRotina/);
 const source=rotina.slice(rotina.indexOf('function moverBlocoRotina'));
 const E={rotina:[
  {id:'acordar',t:'Acordar',min:420,h:'07:00'},
  {id:'devocional',t:'Devocional',min:440,h:'07:20'},
  {id:'treino',t:'Treino',min:510,h:'08:30'}
 ],lembretes:{acordar:{enabled:true,time:'07:00'},devocional:{enabled:false,time:'07:20'}}};
 const ctx={E,rotinaAtual:()=>E.rotina,hhmm:min=>`${String(Math.floor(min/60)%24).padStart(2,'0')}:${String(min%60).padStart(2,'0')}`};
 vm.createContext(ctx);vm.runInContext(source,ctx);const movido=ctx.moverBlocoRotina('acordar','treino');
 assert.equal(movido.id,'acordar');assert.deepEqual(E.rotina.map(r=>r.id),['devocional','treino','acordar']);
 assert.deepEqual(E.rotina.map(r=>r.h),['07:00','07:20','08:30']);
 assert.equal(E.lembretes.acordar.time,'08:30');assert.equal(E.lembretes.devocional.time,'07:00');
});
test('muscle figure follows renamed sessions even when an old cardio flag remains',()=>{
 const html=fs.readFileSync('index.html','utf8'),start=html.indexOf('function gruposDoTreino('),end=html.indexOf('function atualizarDiasDeForca',start);
 const ctx={};vm.createContext(ctx);vm.runInContext(html.slice(start,end),ctx);
 assert.deepEqual([...ctx.gruposDoTreino([2,'Back and biceps',[],1])],['UPPER_BACK','LOWER_BACK','TRAPEZIUS','BICEPS']);
 assert.deepEqual([...ctx.gruposDoTreino([2,'Sessão personalizada',[{n:'Puxada alta'},{n:'Rosca direta'}],0])],['UPPER_BACK','LOWER_BACK','TRAPEZIUS','BICEPS']);
 assert.deepEqual([...ctx.gruposDoTreino([2,'Cardio',[{n:'Treadmill'}],1])],[]);
 assert.deepEqual([...ctx.gruposDoTreino([3,'Chest and triceps',[],0])],['CHEST','TRICEPS']);
 assert.match(html,/traduzUi\(n\)\.toLowerCase\(\)===nomeCmp/);
});
test('every built-in routine block and routine control has an English translation',()=>{
 const html=fs.readFileSync('index.html','utf8'),translations=html.slice(html.indexOf('const UI_EN='),html.indexOf('const UI_RE='));
 const defaults=html.slice(html.indexOf('const ROTINA=['),html.indexOf('/* As três alavancas'));
 const blockText=[...defaults.matchAll(/\b[td]:"([^"]+)"/g)].map(m=>m[1]);
 const routineUi=[
  'Sol','Café','Acordei','A tarefa mais difícil, decidida na véspera','Força nos dias marcados · cardio no resto',
  'A janela de sol do dia · 15–30 min','Leve, com proteína','Produção e execução','A partir daqui: estudo e ajustes',
  'Fechar o dia de trabalho','Definir a tarefa mais difícil de amanhã','Oração e apagar','Fiz agora','Comecei agora',
  'Nenhuma promessa ainda','Segure o ponto para marcar, como nos hábitos. As automáticas marcam sozinhas — vêm do que o painel já sabe.',
  'Nome curto','A promessa por inteiro','adicionar promessa','Pronto','Escrever',
  'Reserve 30 minutos e escreva tudo o que você não quer no seu futuro.','Tudo o que você não quer na sua vida',
  'Depois da anti-visão: escreva o oposto dela, item por item.','O oposto exato da anti-visão',
  'Repetir nos dias','Avisos com o painel aberto e o aparelho acordado.','Ir para o bloco','Fechar aviso'
 ];
 for(const text of new Set([...blockText,...routineUi]))assert.ok(translations.includes(JSON.stringify(text)+':'),`missing English translation: ${text}`);
 assert.match(html,/esc\(traduzUi\(r\.t\)\)/);assert.match(html,/esc\(traduzUi\(r\.d\)\)/);assert.match(html,/esc\(traduzUi\(p\.n\)\)/);
 const features=fs.readFileSync('panel-features.js','utf8');assert.match(features,/function pvUi/);assert.match(features,/pvUi\(title\)/);
});
test('every priority-based dashboard lever is rendered through English translation',()=>{
 const html=fs.readFileSync('index.html','utf8'),translations=html.slice(html.indexOf('const UI_EN='),html.indexOf('const UI_RE='));
 const levers=html.slice(html.indexOf('const ALAVANCAS_PRIO='),html.indexOf('const alavancasDe='));
 const texts=[...levers.matchAll(/\b[td]:"([^"]+)"/g)].map(m=>m[1]);
 assert.equal(texts.length,36);for(const text of texts)assert.ok(translations.includes(JSON.stringify(text)+':'),`missing lever translation: ${text}`);
 assert.match(html,/alavancasDe\(\)\.map\(\(a,i\)=>`[^`]*traduzUi\(a\.t\)[^`]*traduzUi\(a\.d\)/);
 assert.match(html,/traduzUi\(atual\.t\)/);assert.match(html,/traduzUi\(atual\.d\)/);
});
test('every built-in grocery category and item is translated before display',()=>{
 const html=fs.readFileSync('index.html','utf8'),translations=html.slice(html.indexOf('const UI_EN='),html.indexOf('const UI_RE='));
 const market=html.slice(html.indexOf('const MERCADO_BASE='),html.indexOf('const BIBLIOTECA_INICIAL='));
 const texts=[...market.matchAll(/"([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(texts).size,51);for(const text of new Set(texts))assert.ok(translations.includes(JSON.stringify(text)+':'),`missing grocery translation: ${text}`);
 assert.match(html,/traduzUi\(cat\)/);assert.match(html,/traduzUi\(i\.n\)/);assert.match(html,/traduzUi\(ed\.n\)/);assert.match(html,/traduzUi\(ed\.cat/);
});
test('dynamic devotional mood and completion states are translated before rendering',()=>{
 const html=fs.readFileSync('index.html','utf8'),translations=html.slice(html.indexOf('const UI_EN='),html.indexOf('const UI_RE='));
 for(const text of ['Humor de hoje','sugestão','refúgio para um dia pesado','direção para um dia morno','gratidão para coroar o dia bom','Devocional completo','“Aquietai-vos e sabei que eu sou Deus.” — Salmo 46:10','✓ Devocional de hoje. Cinco minutos também contam.'])
  assert.ok(translations.includes(JSON.stringify(text)+':'),`missing devotional translation: ${text}`);
 assert.match(html,/traduzUi\(MOOD_NOME\[hm-1\]\)/);assert.match(html,/traduzUi\(sug\[0\]\)/);assert.match(html,/traduzUi\(sug\[1\]\)/);
 const light=html.slice(html.indexOf('function efeitoLuz()'),html.indexOf('function abrirModal('));
 assert.equal((light.match(/traduzUi\(/g)||[]).length,2);
});
test('health dynamic cards and rules render their English variants at the source',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const healthStart=html.indexOf('function comi('),health=html.slice(healthStart,html.indexOf('/* ── aba Sono',healthStart));
 const rules=html.slice(html.indexOf('function regrasJejum()'),html.indexOf('const AVAL_DIMS'));
 for(const english of ['Meal at','today','tomorrow','yesterday','Eating window open','No meal recorded','May break fast at','last meal','broke fast at','break fast at','no records yet','average'])
  assert.ok(health.includes(english),`missing dynamic Health English: ${english}`);
 for(const english of ['Sleep at','Eat twice','Nothing new after','The single anchor.'])
  assert.ok(rules.includes(english),`missing fasting rule English: ${english}`);
 assert.match(health,/IDIOMA==="en"\?`\$\{JEJUM_META\}-hour fast/);
});
test('finance dynamic summaries and empty states render their English variants at the source',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const finance=html.slice(html.indexOf('function vFinancas()'),html.indexOf('const hm2min'));
 for(const english of ['every real saved buys one more day of freedom.','entry','entries','fixed','variables','result for','No budget limit set for this month.','set limit','of monthly spending','exchange rate','No transactions yet'])
  assert.ok(finance.includes(english),`missing dynamic Finance English: ${english}`);
 assert.match(finance,/toLocaleDateString\(IDIOMA==="en"\?"en-US":"pt-BR",\{month:"long"\}\)/);
});
test('go to block opens the blocks tab and focuses the matching row without marking habits',()=>{
 const target={dataset:{blocolembrete:'2:Treino'},focus:()=>target.focused=true,scrollIntoView:o=>target.scroll=o,classList:{add:c=>target.highlight=c,remove:()=>{}}},saved={};let paints=0;
 const ctx={document:{addEventListener:()=>{},querySelectorAll:()=>[{dataset:{blocolembrete:'0:Acordar'}},target]},setInterval:()=>{},setTimeout:()=>{},window:{matchMedia:()=>({matches:true})},ls:{set:(k,v)=>saved[k]=v},pintar:()=>paints++,vista:'config',chipRotina:'promessas'};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('panel-features.js','utf8'),ctx);ctx.irParaBloco('2:Treino');
 assert.equal(ctx.vista,'rotina');assert.equal(ctx.chipRotina,'blocos');assert.equal(saved.pvVista,'rotina');assert.equal(saved.pvChipRotina,'blocos');assert.equal(paints,1);assert.equal(target.focused,true);assert.equal(target.scroll.behavior,'auto');assert.equal(target.highlight,'pvBlocoAvisado');
});
test('compact reminder has time, dismiss and navigation; snooze preserves its schedule',()=>{
 const cards=[],box={append:card=>cards.push(card)};let saves=0;
 const ctx={document:{addEventListener:()=>{},getElementById:()=>box,createElement:()=>{const actions={};return{actions,set innerHTML(v){this.html=v},get innerHTML(){return this.html},querySelector(s){return this.html.includes(s.slice(1,-1))?(actions[s]||(actions[s]={addEventListener:(ev,fn)=>actions[s].click=fn})):null},remove(){this.removed=true}}}},setInterval:()=>{},window:{},E:{lembretes:{'2:Treino':{enabled:true,time:'11:20',days:[1,2,3]}}},esc:s=>s,salvar:()=>saves++,hhmm:()=>'',horaAgora:()=>''};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('panel-features.js','utf8'),ctx);ctx.mostrarLembrete('Treino','2:Treino');
 const card=cards[0];assert.match(card.html,/<time>11:20<\/time>/);assert.match(card.html,/Ir para o bloco/);assert.match(card.html,/Adiar 10 min/);assert.match(card.html,/aria-label="Fechar aviso"/);assert.doesNotMatch(card.html,/Chegou o horário/);
 const before=Date.now();card.actions['[data-snooze]'].click();assert.ok(ctx.E.lembretes['2:Treino'].snoozeUntil>=before+600000);assert.equal(ctx.E.lembretes['2:Treino'].time,'11:20');assert.equal(saves,1);assert.equal(card.removed,true);
 ctx.mostrarLembrete('Treino','2:Treino');cards[1].actions['[data-dismiss]'].onclick();assert.equal(cards[1].removed,true);assert.equal(saves,1);
});
test('compact reminder preserves rounded card and button corners inside its scroll area',()=>{
 const css=fs.readFileSync('panel-features.css','utf8');
 assert.match(css,/#pvReminderAlerts\{[^}]*padding:4px[^}]*overflow-x:hidden/);
 assert.match(css,/#pvReminderAlerts \.pvAlert\{[^}]*box-sizing:border-box[^}]*background-clip:padding-box[^}]*overflow:hidden/);
 assert.match(css,/#pvReminderAlerts \.pvAlert \.bt\{[^}]*border-radius:var\(--r-item\)[^}]*background-clip:padding-box/);
 assert.match(css,/#pvReminderAlerts \.pvAvisoAcoes\{width:100%;flex-wrap:nowrap\}/);
});
