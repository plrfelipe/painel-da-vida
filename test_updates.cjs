const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('panel-updates.js','utf8');
test('news indicator stays beside its label and shares accessible refresh animation',()=>{
 const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('panel-features.css','utf8');
 assert.match(html,/<span class="pvNovidadesRotulo">Novidades do painel<span class="pvNovidadesMarca"/);
 assert.match(css,/\.contaAcao \.pvNovidadesRotulo\{[^}]*gap:6px/);
 assert.doesNotMatch(css,/\.contaAcao \.pvNovidadesMarca\{[^}]*margin-left:auto/);
 assert.match(css,/\.pvNovidadesMarca i,\.pvAtualizacaoPendente \[data-recarregar\]::after\{animation:pvIndicadorPulsa 1.6s/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\).*animation:none/);
});
function harness(){
 const h={now:100000,version:'b'.repeat(24),reloads:0,pending:false,modal:false,classes:new Set(),handlers:{},timers:{},storage:new Map(),media:[]};
 const button={setAttribute:(k,v)=>button[k]=v};
 const document={hidden:false,readyState:'loading',activeElement:null,body:{classList:{contains:k=>h.classes.has(k)}},documentElement:{classList:{toggle:(k,v)=>h.dot=v}},querySelector:s=>s.startsWith('meta')?{content:'a'.repeat(24)}:h.modal?{}:null,querySelectorAll:s=>s==='audio,video'?h.media:[button],addEventListener:(n,f)=>h.handlers[n]=f};
 const ctx={document,window:{PV:{hasPending:()=>h.pending,flush:async()=>{if(h.flush)await h.flush()}},addEventListener:()=>{}},Date:{now:()=>h.now},setInterval:(f,t)=>h.timers[t]=f,AbortSignal:{timeout:()=>null},sessionStorage:{getItem:k=>h.storage.get(k),setItem:(k,v)=>h.storage.set(k,v)},location:{reload:()=>h.reloads++},fetch:async()=>{if(h.offline)throw Error('offline');return {ok:true,json:async()=>({version:h.version})}},audioEl:null,ouvindo:false};
 vm.createContext(ctx);vm.runInContext(source,ctx);h.handlers.DOMContentLoaded();
 h.ctx=ctx;h.document=document;h.check=()=>ctx.window.PanelUpdates.check(true);h.apply=()=>h.timers[5000]();h.idle=()=>h.now+=31000;return h;
}
test('new version marks refresh and silently reloads once when idle',async()=>{const h=harness();await new Promise(setImmediate);assert.equal(h.dot,true);assert.equal(h.reloads,0);h.idle();await h.apply();assert.equal(h.reloads,1);await h.apply();assert.equal(h.reloads,1)});
test('same or malformed version and offline response do not reload',async()=>{for(const version of ['a'.repeat(24),'invalid']){const h=harness();await new Promise(setImmediate);h.version=version;h.idle();if(version==='invalid'){h.version='a'.repeat(24);await h.check();h.version=version}await h.check();await h.apply();assert.equal(h.reloads,0)}const h=harness();h.offline=true;await new Promise(setImmediate);h.version='a'.repeat(24);h.offline=false;await h.check();h.offline=true;h.idle();await h.check();await h.apply();assert.equal(h.reloads,0)});
test('drafts survive blur and block automatic reload until discarded',async()=>{const h=harness();await new Promise(setImmediate);const input={matches:()=>true,isConnected:true,value:'draft',defaultValue:''};h.document.activeElement=input;h.idle();await h.apply();assert.equal(h.reloads,0);h.handlers.input({target:input});h.document.activeElement=null;h.idle();await h.apply();assert.equal(h.reloads,0);input.isConnected=false;await h.apply();assert.equal(h.reloads,1)});
test('modals, media, microphone, saves and authentication block reload',async()=>{for(const kind of ['modal','pending','hidden','audio','video','microphone','auth','onboarding']){const h=harness();await new Promise(setImmediate);h.idle();if(kind==='modal'||kind==='pending')h[kind]=true;if(kind==='hidden')h.document.hidden=true;if(kind==='audio')h.ctx.audioEl={paused:false,ended:false};if(kind==='video')h.media.push({paused:false,ended:false});if(kind==='microphone')h.ctx.ouvindo=true;if(kind==='auth')h.classes.add('auth-locked');if(kind==='onboarding')h.classes.add('onb-aberto');await h.apply();assert.equal(h.reloads,0,kind)}});
test('save errors and user activity during flush prevent reload',async()=>{for(const fail of [true,false]){const h=harness();await new Promise(setImmediate);h.idle();h.flush=async()=>{if(fail)throw Error('save');h.handlers.keydown({})};await h.apply();assert.equal(h.reloads,0)}});
test('news badge is unread initially and read state persists across serialization',()=>{
 const html=fs.readFileSync('index.html','utf8'),start=html.indexOf('function novidadeAtualId()'),end=html.indexOf('\nfunction ',html.indexOf('function marcarNovidadesLidas()',start)+10),badge={hidden:true},attrs={};let saves=0;
 const ctx={NOVIDADES:[{id:'new'}],E:{sistema:{}},document:{querySelector:s=>s==='.pvNovidadesMarca'?badge:{setAttribute:(k,v)=>attrs[k]=v}},salvar:()=>saves++};vm.createContext(ctx);vm.runInContext(html.slice(start,end),ctx);ctx.atualizarIndicadorNovidades();assert.equal(badge.hidden,false);ctx.marcarNovidadesLidas();assert.equal(badge.hidden,true);assert.equal(saves,1);ctx.E=JSON.parse(JSON.stringify(ctx.E));ctx.atualizarIndicadorNovidades();assert.equal(badge.hidden,true);ctx.NOVIDADES.push({id:'newer'});ctx.atualizarIndicadorNovidades();assert.equal(badge.hidden,false);
});
