/* ---------- acciones ---------- */
const reG=()=>{S.pg={};render()};
const ACT={
go:b=>{goView(b.dataset.v)},
skip:()=>$('#main').focus(),
discard:()=>closeDrawer(),
filters:()=>{S.fopen=!S.fopen;render();if(S.fopen){const s=$('.fpanel select');if(s)s.focus()}},
unf:b=>{delete S.f[b.dataset.k];reG()},clearf:()=>{S.f={};S.q[S.view]='';reG()},
sort:b=>{const v=b.dataset.view,k=b.dataset.k,s=S.sort[v];S.sort[v]=s.k===k?{k,d:-s.d}:{k,d:['name','rival','num'].includes(k)?1:-1};render()},
page:b=>{const v=b.dataset.view;S.pg[v]=Math.max(0,(S.pg[v]||0)+ +b.dataset.v);render()},
mf:b=>{S.mf=b.dataset.v;render()},lt:b=>{S.lt=b.dataset.v;S.rf={...S.rf,j:''};render()},
jump:b=>{const el=document.getElementById(b.dataset.v);if(el){el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});const f=el.querySelector('input,select,button');if(f)f.focus({preventScroll:true})}},
close:()=>requestClose(),
askConfirm:()=>{dr.confirm=true;renderDrawer();const b=$('.confirm .btn');if(b)b.focus()},
noConfirm:()=>{dr.confirm=false;dr.discard=false;renderDrawer()},
newPlayer:()=>openDrawer({type:'pform',id:null,d:{num:'',name:'',nick:'',line:'',pos:'',foot:'',year:'',status:'ok',rt:{},extra:[],notes:''}}),
openPlayer:b=>openDrawer({type:'player',id:b.dataset.id}),
editPlayer:b=>openDrawer({type:'pform',id:b.dataset.id,d:{rt:{},extra:[],...clone(S.players[b.dataset.id])}}),
rate:b=>{dr.dirty=true;dr.d.rt=dr.d.rt||{};const v=+b.dataset.v;dr.d.rt[b.dataset.k]=num(dr.d.rt[b.dataset.k])===v?0:v;renderDrawer()},
addKv:()=>{dr.dirty=true;dr.d.extra=dr.d.extra||[];dr.d.extra.push({k:'',v:''});renderDrawer();const i=$$('.kv input[data-kv=k]');if(i.length)i[i.length-1].focus()},
rmKv:b=>{dr.dirty=true;dr.d.extra.splice(+b.dataset.i,1);renderDrawer()},
seg:b=>{dr.dirty=true;const v=b.dataset.v;if(b.dataset.pfs)dr.d[b.dataset.pfs]=v;if(b.dataset.mfs)dr.d[b.dataset.mfs]=b.dataset.mfs==='home'?v==='true':v;renderDrawer()},
savePlayer:()=>{const p=dr.d;p.name=clean(p.name||'');if(!p.name){dr.err='Escribe el nombre del jugador.';renderDrawer();$('#pf-name').focus();return}
  p.extra=(p.extra||[]).filter(e=>clean(e.k)||clean(e.v));const id=dr.id||gid('p_');const was=dr.id;put(id,{...p,created:p.created||Date.now()});toast('Jugador guardado');
  if(was)openDrawer({type:'player',id});else closeDrawer()},
delPlayer:()=>{put(dr.id,null);closeDrawer();toast('Jugador borrado')},
newMatch:()=>{const c=cfg();openDrawer({type:'mform',id:null,d:{rival:'',date:today(),type:'liga',home:true,j:'',gf:'',ga:'',dur:c.dur,notes:'',lineup:{}}})},
openMatch:b=>openDrawer({type:'match',id:b.dataset.id}),
editMatch:b=>{const m=clone(S.matches[b.dataset.id]);m.lineup=m.lineup||{};for(const k of ['gf','ga','j'])if(m[k]==null)m[k]='';openDrawer({type:'mform',id:b.dataset.id,d:m})},
allConv:()=>{dr.dirty=true;for(const p of players())if(!p.status||p.status==='ok'){const r=dr.d.lineup[p.id]||(dr.d.lineup[p.id]={});r.c=true}renderDrawer()},
saveMatch:()=>{const m=dr.d;m.rival=clean(m.rival||'');if(!m.rival){dr.err='Escribe contra quién se juega.';renderDrawer();$('#mf-rival').focus();return}
  const lu={};for(const [pid,r] of Object.entries(m.lineup))if(r.c){const o={c:true};if(r.t)o.t=true;for(const k of ['min','g','a','ya','ra','v'])if(num(r[k]))o[k]=num(r[k]);if(r.t&&Array.isArray(r.xy))o.xy=r.xy.map(v=>Math.round(v*10)/10);lu[pid]=o}
  const out={...m,lineup:lu,gf:m.gf===''||m.gf==null?null:num(m.gf),ga:m.ga===''||m.ga==null?null:num(m.ga),dur:num(m.dur)||cfg().dur,j:m.j===''||m.j==null?null:(num(m.j)||null)};
  const id=dr.id||gid('m_');put(id,out);toast('Partido guardado');openDrawer({type:'match',id})},
delMatch:()=>{put(dr.id,null);closeDrawer();toast('Partido borrado')},
pickDay:b=>{S.tday=b.dataset.v;render();window.scrollTo(0,0)},
newSession:()=>{const d=S.tday||($('#tdate')&&$('#tdate').value)||today();const ex=sessions().find(s=>s.date===d);if(ex){S.tday=d;render();return}
  if(!players().length){toast('Primero mete jugadores en Plantilla.');return}
  put('t_'+d,{...newSes(d)});S.tday=d;render();toast('Entreno añadido. Toca a quien faltó.')},
toggleAtt:b=>{const s=clone(S.trainings[b.dataset.s]);if(!s)return;const set=new Set(s.present||[]);set.has(b.dataset.p)?set.delete(b.dataset.p):set.add(b.dataset.p);s.present=[...set];if(s.why&&set.has(b.dataset.p)){delete s.why[b.dataset.p]}if(s.date<=today())s.ok=true;put(b.dataset.s,s);render()},
listOk:b=>{const s=clone(S.trainings[b.dataset.s]);if(!s)return;s.ok=true;put(b.dataset.s,s);render();toast(`Lista del ${fdl(s.date)} pasada.`)},
allIn:b=>{const s=clone(S.trainings[b.dataset.s]);if(!s)return;s.present=players().filter(p=>p.status!=='baja').map(p=>p.id);s.why={};if(s.date<=today())s.ok=true;put(b.dataset.s,s);render();toast('Todos presentes.')},
sesOff:b=>{const s=clone(S.trainings[b.dataset.s]);if(!s)return;s.off=!s.off;if(s.off)s.offw=($('#ses-offw')||{}).value||s.offw||'';put(b.dataset.s,s);render();toast(s.off?`El ${fdl(s.date)} queda como día sin entreno. No cuenta en la asistencia.`:'Vuelve a contar como entreno.')},
sanAdd:b=>{const sid=b.dataset.s;const pid=($('#san-p')||{}).value;const txt=clean(($('#san-t')||{}).value||'');if(!pid){toast('Elige el jugador sancionado.');return}const s=clone(S.trainings[sid]);if(!s)return;s.san={...(s.san||{}),[pid]:{t:txt,at:Date.now()}};if(s.date<=today())s.ok=true;put(sid,s);render();toast(`Sanción apuntada a ${short(S.players[pid])}.`)},
sanDel:b=>{const s=clone(S.trainings[b.dataset.s]);if(!s||!s.san)return;delete s.san[b.dataset.p];put(b.dataset.s,s);render()},
saveTdays:async()=>{const days=[...document.querySelectorAll('[data-tday]')].filter(x=>x.checked).map(x=>+x.dataset.tday);const from=($('#c-tfrom')||{}).value||cfg().tfrom||today();await put('cfg',{...S.cfg,tdays:days,tfrom:from});const n=await ensureTrainings();render();toast(days.length?`Días de entreno guardados${n?`: ${n} entreno${n>1?'s':''} creado${n>1?'s':''}`:''}.`:'Sin días fijos: los entrenos se añaden a mano.')},
openSession:b=>openDrawer({type:'session',id:b.dataset.id}),
saveSession:()=>{const s=clone(S.trainings[dr.id]);s.notes=$('#ss-notes').value;put(dr.id,s);toast('Notas guardadas');closeDrawer()},
allPresent:()=>{const s=clone(S.trainings[dr.id]);s.present=players().filter(p=>p.status!=='baja').map(p=>p.id);put(dr.id,s);renderDrawer();render()},
delSession:()=>{const s=S.trainings[dr.id];if(s&&s.auto)put('cfg',{...S.cfg,tskip:[...new Set([...(cfg().tskip||[]),s.date])]});put(dr.id,null);closeDrawer();toast('Entreno borrado')},
fetch:()=>{const u=clean(S.url||($('#fvfurl')&&$('#fvfurl').value)||'');if(/NFG_CmpJornada|NFG_VisCalendario/i.test(u))startLeague(u);else addSource(u)},
sync:()=>syncLeague(false),
leagueSwitch:()=>{const u=S.newLeague;if(u)startLeague(u)},
leagueKeep:()=>{S.newLeague='';render()},
syncNow:async()=>{clearTimeout(SY.timer);const sy=(S.league&&S.league.sync)||{};await saveLeague({sync:sy.delay?{until:1,delay:sy.delay,pend:false}:null});syncLeague(false)},
syncStop:()=>{SY.stop=true;if(SY.wake)SY.wake();const el=$('#busy');if(el)el.textContent='Parando…'},
actaOpen:()=>{const L=leagueData();const ms=L?L.played.filter(m=>(m.x||m.j!=null)&&(isMe(m.h)||isMe(m.a))).sort((a,b)=>(b.j??0)-(a.j??0)):[];openDrawer({type:'acta',step:'pick',ms,sel:ms[0]?mkey(ms[0]):'',list:[],err:'',busy:''})},
actaSel:b=>{dr.sel=b.dataset.v;dr.err='';renderDrawer()},
actaRead:()=>readActa(),
actaBack:()=>{dr.step='pick';dr.err='';renderDrawer()},
actaAdd:()=>addActaPlayers(),
lmatch:b=>{openDrawer({type:'lmatch',k:b.dataset.k,busy:''})},
lActa:async()=>{const L=leagueData();const m=L&&L.all.find(z=>mkey(z)===dr.k);if(!m)return;let x=m.x;if(!x){dr.busy='Buscando el acta en la página de la jornada…';renderDrawer();try{x=await ensureActaCode(m)}catch(e){dr.busy='';renderDrawer();toast(e.block?'La FVF no ha respondido. Prueba en un rato.':'No se ha podido buscar el acta.');return}if(!x){dr.busy='';renderDrawer();toast('Este partido no tiene acta en la FVF.');return}await nap(GAP())}loadActa(x,m)},
mActa:b=>fillMatchFromActa(b.dataset.id),
rfClear:()=>{S.rf={...S.rf,j:'',t:''};render()},

gateForgot:()=>{S.gateMode='forgot';S.gateErr='';S.gateMsg='';render()},
gateBack:()=>{S.gateMode='';S.gateErr='';S.gateMsg='';render()},
logout:()=>{if(dr)closeDrawer();clearTimeout(SY.timer);SY.stop=true;if(SY.wake)SY.wake();S.gateMode='';S.gateErr='';S.gateMsg='';S.view='plantilla';SB&&SB.auth.signOut()},
asExit:()=>switchTo(null),
fvfDiag:async()=>{S.fvfd={busy:true};render();try{S.fvfd=await api('/api/admin',{action:'fvf'})}catch(e){S.fvfd={err:e.message}}render()},
fvfResume:async()=>{try{await api('/api/admin',{action:'fvfResume'});toast('Pausa quitada. Ojo: si la FVF sigue bloqueando, vuelve a frenar.');ACT.fvfDiag()}catch(e){toast(e.message)}},
admLoad:async()=>{S.adm={...(S.adm||{}),busy:'Cargando las cuentas…',err:''};if(S.view==='ajustes')render();
  try{const r=await api('/api/admin',{action:'list'});S.adm={list:r.users,me:r.me}}catch(e){S.adm={...(S.adm||{}),busy:'',err:e.message,list:(S.adm&&S.adm.list)||[]}}if(S.view==='ajustes')render()},
admOpen:b=>{const u=(S.adm.list||[]).find(x=>x.id===b.dataset.id);if(u)switchTo(u.id===S.adm.me?null:{id:u.id,name:u.name})},
admPw:b=>{const u=S.adm.list.find(x=>x.id===b.dataset.id);if(u)openDrawer({type:'admPw',id:u.id,name:u.name})},
admPwSave:async()=>{const pw=$('#ap-1').value;if(pw.length<6){dr.err='Mínimo 6 caracteres.';renderDrawer();$('#ap-1').value=pw;return}dr.busy=true;dr.err='';renderDrawer();$('#ap-1').value=pw;
  try{await api('/api/admin',{action:'password',id:dr.id,password:pw});const n=dr.name;closeDrawer();toast(`Contraseña de ${n} cambiada.`)}catch(e){dr.busy=false;dr.err=e.message;renderDrawer();$('#ap-1').value=pw}},
admNew:()=>openDrawer({type:'admNew'}),
admNewSave:async()=>{const u=$('#an-u').value.trim(),pw=$('#an-p').value;const keep=()=>{$('#an-u').value=u;$('#an-p').value=pw};if(!u){dr.err='Escribe un usuario o un correo.';renderDrawer();keep();return}if(pw.length<6){dr.err='La contraseña necesita al menos 6 caracteres.';renderDrawer();keep();return}
  dr.busy=true;dr.err='';renderDrawer();keep();try{await api('/api/admin',{action:'create',user:u,password:pw});closeDrawer();toast(`Cuenta ${u} creada. Pásale el usuario y la contraseña.`);ACT.admLoad()}catch(e){dr.busy=false;dr.err=e.message;renderDrawer();keep()}},
admRole:async b=>{const u=S.adm.list.find(x=>x.id===b.dataset.id);if(!u)return;try{await api('/api/admin',{action:'admin',id:u.id,on:!u.admin});toast(u.admin?`${u.name} ya no es administrador.`:`${u.name} ahora es administrador.`);ACT.admLoad()}catch(e){toast(e.message)}},
admDel:b=>{const u=S.adm.list.find(x=>x.id===b.dataset.id);if(u)openDrawer({type:'admDel',id:u.id,name:u.name,confirm:true})},
admDelGo:async()=>{if(dr.busy)return;dr.busy=true;renderDrawer();const id=dr.id,n=dr.name;try{await api('/api/admin',{action:'delete',id});closeDrawer();if(AS&&AS.id===id)await switchTo(null);toast(`Cuenta de ${n} borrada.`);ACT.admLoad()}catch(e){dr.busy=false;dr.err=e.message;renderDrawer()}},
actaUp:()=>{if(!dr||dr.type!=='team')return;openDrawer({type:'actaUp',t:dr.t,items:[]})},
actaBackTeam:()=>{const t=dr&&dr.t;if(t)openDrawer({type:'team',t});else closeDrawer()},
actaPasteGo:()=>{const v=($('#au-paste')||{}).value||'';if(!clean(v)){toast('Pega primero el texto del acta.');return}dr.items.push({name:'Texto pegado',text:v,st:'cola'});renderDrawer();runActaUp()},
actaPick:async b=>{const it=dr.items[+b.dataset.i];const sel=$('#au-m-'+b.dataset.i);if(!it||!sel||!sel.value)return;const m=it.cand.find(x=>mkey(x)===sel.value);if(!m)return;it.st='leyendo';renderDrawer();try{await saveManualActa(it,m);it.st='ok';it.msg=`${m.j!=null?'Jornada '+m.j+': ':''}${m.h} – ${m.a}`}catch(e){it.st='error';it.msg=e.message}renderDrawer()},
copyClaude:async()=>{if(!dr||dr.type!=='team')return;const p=scoutPrompt(dr.t);try{await navigator.clipboard.writeText(p);toast('Copiado. Pégalo en un chat nuevo de Claude.')}catch(e){const ta=document.createElement('textarea');ta.value=p;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();toast('Copiado. Pégalo en un chat nuevo de Claude.')}window.open('https://claude.ai/new','_blank','noopener')},
pwChange:()=>{S.gateMode='pw';S.gateErr='';S.gateMsg='';render()},
pwaInstall:async()=>{const p=window.__bip;if(!p)return;p.prompt();const r=await p.userChoice.catch(()=>null);window.__bip=null;S.canInstall=false;renderSide();render();if(r&&r.outcome==='accepted')toast('Instalando Banquillo.')},
refetch:b=>{const p=S.league.pages[+b.dataset.i];if(p)addSource(p.u)},
addLink:b=>addSource(b.dataset.u),
fetchTeams:()=>fetchTeams(),
importPages:()=>$('#pagefiles').click(),
rmPage:b=>{const pages=[...S.league.pages];pages.splice(+b.dataset.i,1);put('league',pages.length?{pages}:null);render()},
paste:()=>openDrawer({type:'paste'}),
parsePaste:()=>{const t=$('#pastebox').value;if(!clean(t)){toast('Pega primero el texto de la página.');return}const pg=parseText(t);S.toks[pg.u]=pg.toks;savePage(pg);closeDrawer();
  toast(pg.ms.length||pg.st?`Leídos ${pg.ms.length} partidos${pg.st?' y la clasificación':''}.`:'No hay partidos ni clasificación en ese texto. Prueba con otra página de la FVF.')},
claudeRead:async b=>{const p=S.league.pages[+b.dataset.i];const toks=S.toks[p.u];if(!toks||!sample)return;b.disabled=true;b.textContent='Leyendo…';
  try{const txt=await askClaude(`Extrae datos de fútbol del texto de una página de la Federación Vizcaína de Fútbol. Devuelve SOLO un JSON válido, sin explicaciones, con esta forma: {"standings":{"h":["Pos","Equipo","PJ","G","E","P","GF","GC","PTS"],"r":[["1","EQUIPO","0","0","0","0","0","0","0"]]},"matches":[{"j":1,"d":"2026-10-04","h":"LOCAL","a":"VISITANTE","hg":2,"ag":1}]}. Usa null en lo que no aparezca y hg/ag null si el partido no se ha jugado. Copia los nombres de equipo tal cual. No inventes nada.\n\nTEXTO:\n${toks.join('\n').slice(0,40000)}`);
    const js=JSON.parse(txt.slice(txt.indexOf('{'),txt.lastIndexOf('}')+1));const ms=(js.matches||[]).filter(m=>m&&m.h&&m.a).map(m=>({j:m.j??null,d:m.d||null,h:String(m.h),a:String(m.a),hg:m.hg==null?null:num(m.hg),ag:m.ag==null?null:num(m.ag)}));
    const st=js.standings&&Array.isArray(js.standings.r)&&js.standings.r.length?{h:(js.standings.h||[]).map(String),r:js.standings.r.map(r=>r.map(x=>String(x??'')))}:null;
    savePage({...p,ms,st});render();toast(`Claude ha leído ${ms.length} partidos${st?' y la clasificación':''}.`)}
  catch(e){toast('Claude no ha podido leer esta página.');b.disabled=false;b.textContent='Leer con Claude'}},
team:b=>openDrawer({type:'team',t:b.dataset.t}),
analyze:()=>analyzeTeam(),
scoutActas:()=>scoutActas(),
copyTable:async()=>{const L=leagueData();if(!L)return;const txt=['Pos\tEquipo\tPJ\tG\tE\tP\tGF\tGC\tPts',...L.table.map((t,i)=>[i+1,t.name,t.pj,t.g,t.e,t.p,t.gf,t.gc,t.pts].join('\t'))].join('\n');
  try{await navigator.clipboard.writeText(txt);toast('Clasificación copiada. Pégala en Excel o en un mensaje.')}catch(e){toast('No se ha podido copiar.')}},
saveCfg:()=>{const v=id=>$(id).value;put('cfg',{...S.cfg,team:clean(v('#c-team'))||CFG0.team,season:clean(v('#c-season'))||CFG0.season,format:num(v('#c-format'))||11,dur:num(v('#c-dur'))||CFG0.dur,fvfTeam:clean(v('#c-fvf'))});renderSide();toast('Cambios guardados')},
export:()=>exportData(),
import:()=>$('#impfile').click(),
doImport:()=>runImport(false),doReplace:()=>runImport(true),
wipeAsk:()=>{$('#wipebox').innerHTML=confirmBox(`¿Borrar los ${Object.keys(allDocs()).length} elementos guardados (jugadores, partidos, entrenos y liga)? No se puede deshacer.`,'wipe','Borrar todos los datos');$('#wipebox .btn').focus()},
wipe:async()=>{const ks=Object.keys(allDocs());for(const k of ks)await put(k,null);render();toast('Datos borrados')},
getApp:()=>{},
openApp:async()=>{try{await desk.install.open()}catch(e){}},
perms:async()=>{try{await desk.permissions.manage();S.perm=await desk.permissions.state('full-access');render()}catch(e){}}
};
const $$=s=>[...document.querySelectorAll(s)];
ACT.noConfirm=(()=>{const f=ACT.noConfirm;return b=>{if(!dr&&S.view==='ajustes'){render();return}f(b)}})();
async function runImport(replace){const docs=dr.docs;const st=$('#ibusy');$$('.df .btn').forEach(x=>x.disabled=true);
  const ids=Object.keys(docs).filter(k=>k==='cfg'||k==='league'||/^[pmt]_[\w.~:@+-]+$/.test(k));let i=0;
  if(replace)for(const k of Object.keys(allDocs()))if(!docs[k]){await put(k,null);if(st)st.textContent='Borrando… '+(++i)}
  i=0;for(const k of ids){await put(k,docs[k]);if(st)st.textContent=`Importando ${++i} de ${ids.length}…`}
  closeDrawer();toast('Copia importada')}

async function addSource(url){if(!/^https?:\/\/[^\s"'<>]+$/i.test(url)){toast('Pega un enlace que empiece por http.');$('#fvfurl')&&$('#fvfurl').focus();return}
  if(!desk||!desk.childProcess){toast('La descarga directa funciona en la app instalada. Mientras, usa “Pegar texto”.');return}
  if(S.busy)return;if(!await ensureFull())return;
  S.busy='Descargando la página de la FVF…';render();
  try{const r=await fetchRaw(url),pg=parseHTML(r.html,url);
    if(!pg.ms.length&&!pg.st){S.busy='';render();toast('Esa página no trae partidos ni clasificación. Prueba con la página de una jornada o importa la página guardada.');return}
    if(pg.bad)await saveDebug('banquillo-jornada-'+(pg.j||'x')+'.html',r.bytes);
    S.toks[url]=pg.toks;savePage(pg);S.url='';S.busy='';render();
    toast(`Leídos ${pg.ms.length} partidos${pg.st?' y la clasificación':''}${pg.j?` de la jornada ${pg.j}`:''}.`)}
  catch(e){S.busy='';render();toast(e.block?'La FVF no ha respondido: está frenando las descargas. Espera un rato o importa la página guardada desde el navegador.':'No se ha podido descargar: '+(e.message||e))}}
async function fetchTeams(){if(S.busy||!desk||!desk.childProcess)return;if(!await ensureFull())return;
  const have=new Set(S.league.pages.map(p=>p.u));const todo=teamLinks().filter(u=>!have.has(u));const pages=[...S.league.pages];let ok=0,bad=0;
  for(let i=0;i<todo.length;i++){S.busy=`Descargando equipo ${i+1} de ${todo.length}…`;const el=$('#busy');if(el)el.textContent=S.busy;
    try{const pg=parseHTML(await fetchPage(todo[i]),todo[i]);delete pg.toks;pg.ln=[];pages.push(pg);ok++}catch(e){bad++}await sleep(700)}
  S.busy='';savePages(pages);render();toast(`Descargados ${ok} equipos${bad?`; ${bad} no se pudieron descargar`:''}.`)}
function jBase(){const p=((S.league&&S.league.pages)||[]).find(p=>p.j!=null&&/^https?:/.test(p.u)&&/CodJornada=/i.test(p.u));return p?p.u:null}
function clLink(){for(const p of (S.league&&S.league.pages)||[])for(const l of p.ln||[])if(/NFG_VisClasificacion/i.test(l.u)){const pj=((S.league&&S.league.pages)||[]).filter(p=>p.j!=null&&p.ms.some(m=>m.hg!=null)).map(p=>p.j);const lj=pj.length?Math.max(...pj):0;return lj?l.u.replace(/(codjornada=)\d+/gi,'$1'+lj):l.u}return null}
async function fillFromActas(){let n=0;const actas=Object.values(S.actas||{});if(!actas.length||!players().length)return 0;
  for(const [id,m] of Object.entries(S.matches)){if(Object.values(m.lineup||{}).some(r=>r&&r.c))continue;
    let A=m.fvf&&m.fvf.x?S.actas['a_'+m.fvf.x]:null;
    if(!A&&m.j!=null){const k=m.fvf&&m.fvf.k?m.fvf.k.split('|'):null;A=actas.find(a=>a.j===m.j&&(isMe(a.h)||isMe(a.a))&&(k?fz(a.h,k[1])&&fz(a.a,k[2]):(fz(a.h,m.rival)||fz(a.a,m.rival))))}
    if(!A)continue;const home=A.h?isMe(A.h):m.home!==false;const {lu}=lineupFromActa(A,home,num(m.dur)||cfg().dur);if(!Object.keys(lu).length)continue;
    const o={...m,lineup:lu};if(A.x&&m.fvf&&m.fvf.k&&!m.fvf.x)o.fvf={...m.fvf,x:A.x};await put(id,o);n++}
  return n}
async function syncMyMatches(){const L=leagueData();if(!L||!cfg().fvfTeam)return 0;const ex=matches('all');let n=0;const d0=cfg().dur;
  for(const m of L.all){if(!(isMe(m.h)||isMe(m.a))||m.j==null)continue;const home=isMe(m.h),rival=home?m.a:m.h,k=mkey(m);
    const lv=m.live&&m.hg!=null;const gf=m.hg==null||lv?null:(home?m.hg:m.ag),ga=m.hg==null||lv?null:(home?m.ag:m.hg);const fvf={k};if(m.x)fvf.x=m.x;if(m.t)fvf.t=m.t;if(m.c)fvf.c=m.c;if(lv)fvf.live=[home?m.hg:m.ag,home?m.ag:m.hg];
    const cur=ex.find(x=>x.fvf&&x.fvf.k===k)||ex.find(x=>x.type==='liga'&&x.j===m.j&&!(x.fvf&&x.fvf.k))||ex.find(x=>x.type==='liga'&&!(x.fvf&&x.fvf.k)&&norm(x.rival)===norm(rival)&&x.date===m.d);
    if(cur){const o={...S.matches[cur.id]};let ch=JSON.stringify(o.fvf||{})!==JSON.stringify(fvf)||o.j!==m.j||o.home!==home;o.fvf=fvf;o.j=m.j;o.home=home;
      if(m.d&&o.date!==m.d){o.date=m.d;ch=true}if(gf!=null&&(o.gf!==gf||o.ga!==ga)){o.gf=gf;o.ga=ga;ch=true}if(ch){await put(cur.id,o);n++}}
    else{await put(gid('m_'),{rival,date:m.d||today(),type:'liga',home,j:m.j,gf,ga,dur:d0,notes:'',lineup:{},fvf});n++}}
  return n}
async function ensureActaCode(m){if(m.x||m.j==null)return m.x||null;const base=lgBase();if(!base)return null;const u=jURL(base,m.j);
  const r=await fetchRaw(u,S.how,base);const pg=parseHTML(r.html,u);if(!pg.ms.length)return null;delete pg.toks;pg.ln=keepLn(pg.ln);await saveLeague({pages:upsertJ((S.league.pages||[]),pg)});
  const c=pg.ms.find(z=>norm(z.h)===norm(m.h)&&norm(z.a)===norm(m.a));return c&&c.x||null}
async function loadActa(code,m,then){if(!desk||!desk.childProcess){toast('Las actas se descargan desde la app instalada en tu PC.');return}
  if(SY.on){toast('Espera a que termine la descarga de la liga.');return}const sy=(S.league&&S.league.sync)||{};if(sy.until&&sy.until>Date.now()){toast(`La FVF ha frenado las descargas hasta las ${hhmm(sy.until)}. En Liga FVF puedes pulsar “Seguir ahora”.`);return}
  if(!await ensureFull())return;if(dr){dr.busy='Descargando el acta…';renderDrawer()}
  try{const A=await getActa(code,m,lgBase());if(dr)dr.busy='';if(then)await then(A);else if(dr)renderDrawer()}
  catch(e){if(dr){dr.busy='';renderDrawer()}toast(e.block?'La FVF no ha respondido. Espera un rato y vuelve a probar.':e.noplayers?e.message:'No se ha podido leer el acta: '+(e.message||e))}}
async function fillMatchFromActa(id){const mm=S.matches[id];if(!mm||!mm.fvf)return;const L=leagueData();const lm=L&&L.all.find(z=>mkey(z)===mm.fvf.k)||{h:mm.home!==false?cfg().fvfTeam:mm.rival,a:mm.home!==false?mm.rival:cfg().fvfTeam,j:mm.j};
  let x=mm.fvf.x||lm.x;if(!x){if(dr){dr.busy='Buscando el acta en la página de la jornada…';renderDrawer()}try{x=await ensureActaCode(lm)}catch(e){x=null}if(!x){if(dr){dr.busy='';renderDrawer()}toast('No encuentro el acta de este partido en la FVF.');return}await put(id,{...S.matches[id],fvf:{...S.matches[id].fvf,x}});await nap(GAP())}
  await loadActa(x,lm,async A=>{const {lu,miss}=lineupFromActa(A,mm.home!==false,num(mm.dur)||cfg().dur);const cur=S.matches[id];const keep=cur.lineup||{};const out={};
    for(const [pid,o] of Object.entries(lu)){const k=keep[pid]||{};out[pid]={...k,...o,...(k.a?{a:k.a}:{}),...(k.v?{v:k.v}:{})};if(o.min==null&&k.min!=null)out[pid].min=k.min}
    for(const [pid,o] of Object.entries(keep))if(!out[pid])out[pid]=o;
    await put(id,{...cur,lineup:out});renderDrawer();toast(`Convocatoria rellenada con ${Object.keys(lu).length} jugadores del acta.${miss.length?` ${miss.length} no están en tu plantilla: añádelos con “Traer del acta”.`:''}`)})}
async function scoutActas(){if(!dr||dr.type!=='team')return;if(!desk||!desk.childProcess){toast('Las actas se descargan desde la app instalada en tu PC.');return}
  if(SY.on){toast('Espera a que termine la descarga de la liga.');return}const sy=(S.league&&S.league.sync)||{};if(sy.until&&sy.until>Date.now()){toast(`La FVF ha frenado las descargas hasta las ${hhmm(sy.until)}. En Liga FVF puedes pulsar “Seguir ahora”.`);return}
  if(!await ensureFull())return;const t=dr.t;const need=scout(t).need;let ok=0;
  for(let i=0;i<need.length;i++){if(!dr||dr.t!==t)return;dr.busy=`Leyendo acta ${i+1} de ${need.length} (jornada ${need[i].j??'?'})…`;renderDrawer();
    try{let x=need[i].x;if(!x){dr.busy=`Buscando el acta de la jornada ${need[i].j}…`;renderDrawer();x=await ensureActaCode(need[i]);if(!x)continue;await nap(GAP());if(!dr||dr.t!==t)return;dr.busy=`Leyendo acta ${i+1} de ${need.length} (jornada ${need[i].j??'?'})…`;renderDrawer()}await getActa(x,need[i],lgBase());ok++}catch(e){if(e.block){const until=Date.now()+15*60e3;await saveLeague({sync:{until,delay:15,pend:false}});if(dr){dr.busy='';renderDrawer()}toast(`La FVF ha frenado las descargas. Tienes ${ok} actas nuevas; prueba el resto a partir de las ${hhmm(until)}.`);return}}
    if(i<need.length-1)await nap(GAP())}
  if(dr&&dr.t===t){dr.busy='';renderDrawer()}toast(`${ok} acta${ok===1?'':'s'} leída${ok===1?'':'s'}.`)}
/* ---------- actas subidas a mano ---------- */
const b64=buf=>{let s='';const b=new Uint8Array(buf);for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)};
async function imgB64(file){const url=URL.createObjectURL(file);try{const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=url});
  const k=Math.min(1,2200/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.86).split(',')[1]}finally{URL.revokeObjectURL(url)}}
const ACTA_JSON='{"home":"NOMBRE DEL LOCAL","away":"NOMBRE DEL VISITANTE","jornada":5,"fecha":"2026-11-28","h":{"players":[{"num":"1","name":"APELLIDOS, NOMBRE","tit":true,"por":true}]},"a":{"players":[]},"goals":[{"min":12,"side":"h","num":"9","name":"...","own":false,"pen":false}],"cards":[{"min":40,"side":"a","num":"5","name":"...","c":"A"}],"subs":[{"min":35,"side":"h","out":"7","in":"14"}],"ref":"..."}';
function actaPrompt(teams){return `Esto es un acta de un partido de fútbol de la Federación Vizcaína de Fútbol (puede ser la página web, un PDF o una foto).${teams?`\nEquipos de la liga: ${teams}.`:''}\n\nSaca SOLO lo que aparezca, sin inventar nada:\n- Nombre del equipo local (home) y visitante (away) tal cual, jornada y fecha si aparecen.\n- Jugadores de cada equipo con dorsal, nombre tal cual, tit=true si es titular y false si es suplente (null si no se sabe) y por=true si es portero.\n- Goles con minuto, equipo (side "h" local o "a" visitante), dorsal y nombre; own=true si es en propia puerta y pen=true si es de penalti.\n- Tarjetas con minuto, equipo, dorsal, nombre y c "A" amarilla o "R" roja.\n- Cambios con minuto, equipo, dorsal que sale (out) y dorsal que entra (in).\n- Árbitro (ref).\nNo incluyas entrenadores, delegados ni auxiliares como jugadores.\n\nResponde SOLO con este JSON:\n${ACTA_JSON}\nSi algo no aparece, deja su lista vacía o pon null.`}
function actaTeamsIn(text){const L=leagueData();if(!L)return [];const n=norm(text);return L.table.map(r=>r.name).filter(t=>{const w=norm(t);return w.length>3&&n.includes(w)})}
function actaMatchFor(home,away,j,t){const L=leagueData();if(!L)return {m:null,cand:[]};const all=[...L.played,...L.pending];const mine=t?all.filter(m=>norm(m.h)===norm(t)||norm(m.a)===norm(t)):all;
  let m=all.find(m=>home&&away&&fz(m.h,home)&&fz(m.a,away)&&(j==null||m.j==null||+m.j===+j))||all.find(m=>home&&away&&fz(m.h,home)&&fz(m.a,away));
  return {m:m||null,cand:mine.sort((a,b)=>(a.j??0)-(b.j??0))}}
async function processActa(it,t){const f=it.file;const ext=f?(f.name||'').toLowerCase().split('.').pop():'txt';const L=leagueData();const teams=L?L.table.map(r=>r.name).join('; '):'';
  let J=null,lines=null;
  if(it.text!=null||['html','htm','txt','mht','mhtml'].includes(ext)){
    if(it.text!=null)lines=it.text.split(/\r?\n/).map(x=>clean(x)).filter(Boolean);
    else{const raw=decode(new Uint8Array(await f.arrayBuffer()),'');lines=/<html|<table|<body/i.test(raw)?actaLines(raw):raw.split(/\r?\n/).map(x=>clean(x)).filter(Boolean)}
    if(sample){let txt=lines.join('\n');if(txt.length>60000)txt=txt.slice(0,60000);J=JSON.parse(((x)=>x.slice(x.indexOf('{'),x.lastIndexOf('}')+1))(await askClaude(actaPrompt(teams)+'\n\nTEXTO DEL ACTA:\n'+txt,{task:'acta'})))}
    else{const tt=actaTeamsIn(lines.join(' '));if(tt.length<2)throw new Error('No encuentro en el acta dos equipos de tu liga.');
      const pm=actaMatchFor(tt[0],tt[1],null,t).m||actaMatchFor(tt[1],tt[0],null,t).m;if(!pm)throw new Error('No encuentro ese partido en tu liga.');
      return {A:{hp:actaPlayers(lines,pm.h,pm).list,ap:actaPlayers(lines,pm.a,pm).list,goals:[],cards:[],subs:[],ref:''},home:pm.h,away:pm.a,j:pm.j,src:'lectura'}}}
  else if(ext==='pdf'||/pdf/.test(f.type)){if(!sample)throw new Error('Para leer PDF hace falta activar Claude.');const buf=await f.arrayBuffer();if(buf.byteLength>3e6)throw new Error('El PDF pesa más de 3 MB.');
    J=JSON.parse(((x)=>x.slice(x.indexOf('{'),x.lastIndexOf('}')+1))(await askClaude(actaPrompt(teams),{task:'acta',files:[{media:'application/pdf',data:b64(buf)}]})))}
  else if(/^image\//.test(f.type)||['jpg','jpeg','png','webp'].includes(ext)){if(!sample)throw new Error('Para leer fotos hace falta activar Claude.');
    J=JSON.parse(((x)=>x.slice(x.indexOf('{'),x.lastIndexOf('}')+1))(await askClaude(actaPrompt(teams),{task:'acta',files:[{media:'image/jpeg',data:await imgB64(f)}]})))}
  else throw new Error('Formato no admitido. Sube la página guardada (.html), un PDF o una foto.');
  const A=actaNorm(J);if(!A.hp.length&&!A.ap.length)throw new Error('No he encontrado jugadores en el acta.');
  return {A,home:clean(String(J.home||'')),away:clean(String(J.away||'')),j:J.jornada!=null&&/^\d+$/.test(String(J.jornada))?+J.jornada:null,src:'claude'}}
async function saveManualActa(it,m){const k=m.x?m.x:('man'+(m.j??'x')+'_'+norm(m.h).replace(/ /g,'').slice(0,12)+'_'+norm(m.a).replace(/ /g,'').slice(0,12));
  let A=it.res.A;const swap=it.res.home&&it.res.away&&fz(m.h,it.res.away)&&fz(m.a,it.res.home)&&!fz(m.h,it.res.home);
  if(swap){const sw=s=>s==='h'?'a':s==='a'?'h':s;A={...A,hp:A.ap,ap:A.hp,goals:A.goals.map(g=>({...g,side:sw(g.side)})),cards:A.cards.map(c=>({...c,side:sw(c.side)})),subs:A.subs.map(x=>({...x,side:sw(x.side)}))}}
  const doc={x:m.x||null,at:Date.now(),h:m.h,a:m.a,j:m.j??null,src:it.res.src+'-manual',...A};await put('a_'+k,doc);setTimeout(()=>fillFromActas().then(n=>{if(n)render()}),0);return doc}
async function runActaUp(){const items=dr.items.filter(x=>x.st==='cola');for(const it of items){if(!dr||dr.type!=='actaUp')return;it.st='leyendo';renderDrawer();
    try{it.res=await processActa(it,dr.t);const {m,cand}=actaMatchFor(it.res.home,it.res.away,it.res.j,dr.t);it.cand=cand;
      if(m){await saveManualActa(it,m);it.st='ok';it.msg=`${m.j!=null?'Jornada '+m.j+': ':''}${m.h} – ${m.a}`}else{it.st='elige';it.msg=`${it.res.home||'¿?'} – ${it.res.away||'¿?'}${it.res.j?' (jornada '+it.res.j+')':''}`}}
    catch(e){it.st='error';it.msg=(e&&e.message)||'No se ha podido leer.';if(e&&e.code==='rate_limited')it.msg='Has llegado al límite de consultas a Claude de hoy.'}
    if(dr&&dr.type==='actaUp')renderDrawer()}}
function scoutData(t){const R=scout(t);const L=leagueData();const us=L.table.find(x=>isMe(x.name));const usR=us&&!isMe(t)?scout(us.name):null;const h2h=R.ms.filter(m=>isMe(m.h)||isMe(m.a));
  const det=R.ms.map(m=>{const A=actaFor(m);const home=norm(m.h)===norm(t);let s=`J${m.j??'?'} ${m.d?'('+m.d+') ':''}${m.h} ${m.hg}-${m.ag} ${m.a} [${home?'en casa':'fuera'}]`;if(!A)return s+' (sin acta)';
    const side=home?'h':'a',list=home?A.hp:A.ap,riv=home?A.ap:A.hp;const pl=p=>`${p.num||'?'} ${p.name}${p.por?' (POR)':''}`;
    const tit=list.filter(p=>p.tit===true),sup=list.filter(p=>p.tit===false),unk=list.filter(p=>p.tit==null);
    s+=`\n  Titulares: ${tit.map(pl).join(', ')||'—'}\n  Suplentes: ${sup.map(pl).join(', ')||'—'}${unk.length?`\n  Convocados (sin saber si titulares): ${unk.map(pl).join(', ')}`:''}`;
    const ev=(a,f)=>a.map(f).join('; ');s+=`\n  Goles: ${ev(A.goals||[],g=>`${g.min??'?'}' ${g.side===side?'SUYO':'RIVAL'} ${g.num||''} ${g.name||''}${g.pen?' (penalti)':''}${g.own?' (propia puerta)':''}`)||'—'}`;
    s+=`\n  Tarjetas suyas: ${ev((A.cards||[]).filter(c=>c.side===side),c=>`${c.min??'?'}' ${c.c==='R'?'roja':'amarilla'} ${c.num||''} ${c.name||''}`)||'—'}`;
    s+=`\n  Cambios suyos: ${ev((A.subs||[]).filter(x=>x.side===side),x=>`${x.min??'?'}' sale ${x.out} entra ${x.in}`)||'—'}`;
    if(riv&&riv.length)s+=`\n  Rival ese día: ${riv.length} convocados`;return s}).join('\n');
  return {R,usR,h2h,det}}
function scoutPrompt(t){const {R,usR,h2h,det}=scoutData(t);const me=cfg().fvfTeam;const mine=isMe(t);
  const ctx=`DATOS ${mine?'DE NUESTRO EQUIPO':'DEL RIVAL'} (${t})\n${scoutTxt(R)}\n\nPARTIDO A PARTIDO (con lo que traen las actas)\n${det}${usR?`\n\nDATOS DE NUESTRO EQUIPO (${me})\n${scoutTxt(usR)}`:''}${h2h.length&&!mine?`\n\nENFRENTAMIENTOS DIRECTOS: ${h2h.map(m=>`J${m.j} ${m.h} ${m.hg}-${m.ag} ${m.a}`).join('; ')}`:''}`;
  const cat=cfg().cat||'fútbol base';
  return mine?`Eres el analista de un entrenador de ${cat} en Bizkaia. Con estos datos de SU propio equipo escribe en español un análisis exhaustivo y práctico. Apartados con "## " y viñetas con "- ":\nResumen\nPuntos fuertes\nPuntos débiles\nCuándo marcamos y cuándo encajamos (por tramos de minutos)\nJugadores clave (goles, regularidad, minutos)\nRotaciones, cambios y disciplina\nQué trabajar en los entrenamientos (concreto)\nUsa solo los datos; di cuándo una conclusión sale de pocos partidos o faltan actas. No inventes nombres, dorsales ni cifras.\n\n${ctx}`
   :`Eres el analista de un entrenador de ${cat} en Bizkaia${me?'; nosotros somos '+me:''}. Con estos datos escribe en español un informe de scouting EXHAUSTIVO del rival para preparar el partido. Apartados con "## " y viñetas con "- ":\nResumen del rival (nivel, dinámica, en casa y fuera)\nPuntos fuertes\nPuntos débiles\nGoleadores y jugadores a vigilar (con dorsal)\nOnce tipo (con dorsales y portero) y suplentes fijos\nPatrón de cambios (minutos y quién entra/sale)\nTarjetas y disciplina (quién está cargado)\nCuándo marcan y cuándo encajan (tramos de minutos)\nComparación con nosotros\nClaves del partido: qué hacer y qué evitar\nPlan de partido propuesto\nUsa solo los datos: si algo sale de pocos partidos o faltan actas, dilo. No inventes nombres, dorsales ni cifras.\n\n${ctx}`}
async function analyzeTeam(){if(!dr||dr.type!=='team'||!sample)return;const t=dr.t;dr.busy='Claude está preparando el análisis exhaustivo (puede tardar un minuto)…';renderDrawer();
  try{const txt=await askClaude(scoutPrompt(t),{task:'informe'});if(dr&&dr.type==='team'&&dr.t===t){dr.ai=clean(txt)?txt.trim():'Claude no ha devuelto nada.';dr.busy='';renderDrawer()}}
  catch(e){if(dr){dr.busy='';renderDrawer()}toast(e&&e.code==='rate_limited'?'Has llegado al límite de consultas a Claude de hoy.':(e&&e.message)||'No se ha podido contactar con Claude.')}}
async function importFiles(files){let n=0,ms=0,st=0;const pages=[...((S.league&&S.league.pages)||[])];
  for(const f of files){try{const b=new Uint8Array(await f.arrayBuffer());const pg=parseSaved(decode(b,''),f.name);delete pg.toks;if(!pg.ms.length&&!pg.st)continue;
    if(pg.u.startsWith('archivo:'))pg.u=pg.j!=null?'archivo:jornada-'+pg.j:'archivo:'+f.name;if(pg.j!=null){const k=pages.findIndex(p=>p.j===pg.j&&p.u!==pg.u);if(k>=0)pages.splice(k,1)}const i=pages.findIndex(p=>p.u===pg.u);if(i>=0)pages.splice(i,1);pages.push(pg);n++;ms+=pg.ms.length;if(pg.st)st++}catch(e){}}
  if(n){await savePages(pages);await syncMyMatches()}render();toast(n?`Importadas ${n} página${n>1?'s':''}: ${ms} partidos${st?' y la clasificación':''}.`:'Esos archivos no traen partidos ni clasificación.')}
function savePage(pg){const pages=((S.league&&S.league.pages)||[]).filter(p=>p.u!==pg.u);pages.push(pg);savePages(pages)}
function savePages(pages){return saveLeague({pages})}
function saveLeague(patch){const L={...(S.league||{}),...patch};let pages=(L.pages||[]).map(p=>({u:p.u,t:p.t,at:p.at,...(p.jat?{jat:p.jat}:{}),j:p.j??null,jmax:p.jmax||null,st:p.st||null,ms:p.ms||[],ln:p.ln||[]}));
  if(JSON.stringify({pages}).length>230000)pages=pages.map(p=>({...p,ln:p.ln.filter(l=>/resultadosequipo|idequipo|[?&]ideq=/i.test(l.u))}));
  if(JSON.stringify({pages}).length>240000){toast('Hay demasiados datos de liga. Quita alguna página en Fuentes.');return}
  const doc={pages};if(L.cal&&L.cal.length)doc.cal=L.cal;if(L.sync&&L.sync.until)doc.sync=L.sync;if(L.clf)doc.clf=L.clf;if(L.calf)doc.calf=L.calf;if(L.jb)doc.jb=L.jb;if(L.calAt)doc.calAt=L.calAt;if(L.autoAt)doc.autoAt=L.autoAt;
  if(!pages.length&&!doc.cal&&!doc.sync)return put('league',null);return put('league',doc)}

/* ---------- sincronización suave con la FVF ---------- */
const SY={on:false,stop:false,wake:null,timer:null};
const GAP=()=>window.__GAP!=null?window.__GAP:25000+Math.random()*15000;
function nap(ms){return new Promise(r=>{const t=setTimeout(r,ms);SY.wake=()=>{clearTimeout(t);r()}})}
function lgBase(){const c=cfg();if(c.fvfUrl&&/[?&]CodJornada=/i.test(c.fvfUrl))return c.fvfUrl;const L=S.league||{};if(L.jb)return L.jb;return jBase()}
function lgCal(){const L=S.league||{};return L.cal||[]}
function lastPlayedJ(){const td=today();const p=lgCal().filter(c=>c.d<=td);return p.length?p[p.length-1].j:0}
function jNeeded(){const cal=lgCal(),td=today(),pages=(S.league&&S.league.pages)||[];const out=[];
  for(const c of cal){const p=pages.find(p=>p.j===c.j&&p.ms&&p.ms.length);if(c.d>td){const my=p&&p.ms.find(m=>isMe(m.h)||isMe(m.a));if(!(my&&my.df&&my.d&&my.d<today()&&my.hg==null&&Date.now()-(p.jat||0)>6*3600e3))continue;out.push(c.j);continue}if(!p){out.push(c.j);continue}
    const open=p.ms.some(m=>(m.hg==null||m.live)&&(!m.d||m.d<=td));const old=Date.now()-(p.at||0)>6*3600e3;const recent=(new Date(td)-new Date(c.d))/864e5<=30;
    if(open&&old&&recent)out.push(c.j)}
  return out}
function liveWin(){const td=today(),now=new Date(),nm=now.getHours()*60+now.getMinutes();const out=[];
  for(const p of (S.league&&S.league.pages)||[]){if(p.j==null||!p.ms)continue;const ms=p.ms.filter(m=>m.d===td&&(m.hg==null||m.live));if(!ms.length)continue;
    const ts=ms.map(m=>m.t).filter(Boolean).map(t=>{const [h,mi]=t.split(':').map(Number);return h*60+mi});const a=ts.length?Math.min(...ts)-5:9*60,z=ts.length?Math.max(...ts)+140:22*60;
    if(nm>=a&&nm<=z)out.push(p.j)}
  return out}
function liveNeeded(){const pages=(S.league&&S.league.pages)||[];return liveWin().filter(j=>{const p=pages.find(p=>p.j===j&&p.ms&&p.ms.length);return Date.now()-((p&&p.jat)||0)>28*60e3})}
function nextNeeded(){const cal=lgCal(),td=today(),pages=(S.league&&S.league.pages)||[];const out=[];if(!cfg().fvfTeam)return out;
  for(const c of cal){const days=(new Date(c.d)-new Date(td))/864e5;if(days<0||days>8)continue;const p=pages.find(p=>p.j===c.j&&p.ms&&p.ms.length);const my=p&&p.ms.find(m=>isMe(m.h)||isMe(m.a));
    if(p&&!my)continue;if(my&&my.hg!=null)continue;const age=Date.now()-((p&&p.jat)||0);
    if(!(my&&my.df&&my.t)?age>6*3600e3:age>36*3600e3)out.push(c.j)}
  return out}
function clNeeded(){const lj=lastPlayedJ();if(!lj||!clURL())return false;const L=S.league||{};if(L.clf===lj)return false;
  const p=(L.pages||[]).find(p=>/NFG_VisClasificacion/i.test(p.u)&&p.st);const pj=p?+((/codjornada=(\d+)/i.exec(p.u)||[])[1]||0):0;return !p||pj<lj||jNeeded().length>0}
function clURL(){const lj=lastPlayedJ();for(const p of (S.league&&S.league.pages)||[])for(const l of p.ln||[])if(/NFG_VisClasificacion/i.test(l.u))return lj?l.u.replace(/(codjornada=)\d+/gi,'$1'+lj):l.u;return null}
const keepLn=ln=>(ln||[]).filter(l=>/NFG_VisClasificacion|NFG_VisCalendario/i.test(l.u)).slice(0,4);
const fz=(x,y)=>{const a=norm(x),b=norm(y);return a===b||(a.length>=4&&b.includes(a))||(b.length>=4&&a.includes(b))};
function upsertJ(pages,pg){if(pg.j!=null){const old=pages.find(p=>p.j===pg.j&&p.ms&&p.ms.length);if(old)for(const m of pg.ms||[]){const o=old.ms.find(o=>fz(o.h,m.h)&&fz(o.a,m.a));if(o){m.h=o.h;m.a=o.a}}}const out=pages.filter(p=>p.u!==pg.u&&!(pg.j!=null&&p.j===pg.j));out.push(pg);return out}
async function startLeague(u){if(!/^https?:\/\/[^\s"'<>]+$/i.test(u)){toast('Pega un enlace que empiece por http.');return}
  const isCal=/NFG_VisCalendario/i.test(u);if(!isCal&&!/[?&]CodJornada=/i.test(u))u+=(u.includes('?')?'&':'?')+'CodJornada=1';
  const grp=x=>(/[?&]CodGrupo=(\d+)/i.exec(x||'')||[])[1]||'';const old=calURL()||lgBase();
  const hasData=((S.league&&S.league.pages)||[]).some(p=>p.ms&&p.ms.length);
  if(old&&grp(old)!==grp(u)&&hasData&&S.newLeague!==u){S.newLeague=u;render();return}
  if(old&&grp(old)!==grp(u))await saveLeague({pages:[],cal:[],sync:null,clf:0,jb:'',calf:''});S.newLeague='';
  if(old&&grp(old)===grp(u)&&hasData){if(/NFG_VisCalendario/i.test(u)&&cfg().fvfCal!==u)await put('cfg',{...S.cfg,fvfCal:u});S.url='';const el=$('#fvfurl');if(el)el.value='';
    if(!jNeeded().length&&!nextNeeded().length&&lgCal().length&&!(calURL()&&calMissing())){render();toast('Esa liga ya la tienes al día. No he hecho ninguna petición.');return}syncLeague(false);return}
  await put('cfg',isCal?{...S.cfg,fvfCal:u,fvfUrl:''}:{...S.cfg,fvfUrl:u});S.url='';const el=$('#fvfurl');if(el)el.value='';syncLeague(false)}
function calMissing(){const L=S.league||{};if(L.calAt)return false;const have=new Set((L.pages||[]).filter(p=>p.j!=null&&p.ms&&p.ms.length).map(p=>p.j));return lgCal().some(c=>!have.has(c.j))}
function calURL(){if(cfg().fvfCal)return cfg().fvfCal;for(const p of (S.league&&S.league.pages)||[])for(const l of p.ln||[])if(/NFG_VisCalendario/i.test(l.u))return l.u;return null}
function teamsKnown(){const s=new Set();for(const p of (S.league&&S.league.pages)||[])for(const m of p.ms||[]){s.add(m.h);s.add(m.a)}return [...s]}
async function syncLeague(auto,full){if(SY.on)return;
  if(!desk||!desk.childProcess){if(!auto)toast('La descarga funciona en la app instalada en tu PC.');return}
  if(auto){const st=await desk.permissions.state('full-access').catch(()=>'');if(st!=='granted')return}else if(!await ensureFull())return;
  let base=lgBase();if(!base&&!calURL()){if(!auto)toast('Pega primero el enlace del calendario o de los resultados de tu grupo.');return}
  const sy0=(S.league&&S.league.sync)||{};if(sy0.until&&sy0.until>Date.now()){if(!auto)toast(`La FVF ha frenado las descargas. Sigo yo sola a las ${hhmm(sy0.until)}.`);armSync();return}
  SY.on=true;SY.stop=false;clearTimeout(SY.timer);let n=0,got=0,viaCal=false;
  const step=t=>{S.busy=t;const el=$('#busy');if(el)el.textContent=t};
  const get=async(u,what)=>{if(n>0){const w=n%4===0?GAP()*3:GAP();const until=Date.now()+w;const tick=setInterval(()=>step(`${what} Siguiente petición en ${Math.max(0,Math.round((until-Date.now())/1000))} s…`),1000);step(`${what} Siguiente petición en ${Math.round(w/1000)} s…`);try{await nap(w)}finally{clearInterval(tick)}if(SY.stop)throw Object.assign(new Error('STOP'),{stop:true})}step(what);n++;return fetchRaw(u,S.how,base)};
  render();
  try{let pages=((S.league&&S.league.pages)||[]).filter(p=>(p.ms&&p.ms.length)||p.st);pages=pages.filter(p=>!/NFG_VisClasificacion/i.test(p.u));let calOK=false;
    if(!calURL()&&!lgCal().length&&base){const r=await get(base,'Leyendo tu jornada…');const pg=parseHTML(r.html,base);if(!pg.cal.length&&!pg.ms.length)throw blk('NOPAGE');
      delete pg.toks;pg.ln=keepLn(pg.ln);if(pg.ms.length&&(pg.j==null||pg.cal.some(c=>c.j===pg.j&&c.d<=today()))){pages=upsertJ(pages,pg);got++}
      await saveLeague({pages,cal:pg.cal});render()}
    const cu=calURL();const needCal=full||!lgCal().length||jNeeded().length>0||!pages.some(p=>p.j!=null&&p.ms.length)||calMissing();
    if(cu&&needCal&&(full||!(S.league&&S.league.calf===cu))){const r=await get(cu,'Leyendo el calendario completo (todas las jornadas en una petición)…');const C=parseCalendarDoc(r.html,cu);const why=calCheck2(C.ms,C.cal,today());
      if(!why){const jl=C.ln.find(l=>/NFG_CmpJornada/i.test(l.u)&&/CodJornada=/i.test(l.u));const jb=lgBase()||(jl?jl.u:'');const td=today();
        for(const c of C.cal){const l=C.ms.filter(m=>m.j===c.j);if(!l.length)continue;const old=pages.find(p=>p.j===c.j&&p.ms&&p.ms.length);
          if(old)for(const m of l){const o=old.ms.find(o=>fz(o.h,m.h)&&fz(o.a,m.a));if(o){for(const k of ['t','c','x'])if(o[k]&&!m[k])m[k]=o[k];if(o.df&&o.d){m.d=o.d;m.df=1}if(m.hg==null&&o.hg!=null){m.hg=o.hg;m.ag=o.ag}}}
          const was=old?JSON.stringify(old.ms.map(m=>[norm(m.h),norm(m.a),m.hg,m.ag])):'';const now=JSON.stringify(l.map(m=>[norm(m.h),norm(m.a),m.hg,m.ag]));
          if(c.d<=td&&was!==now)got++;pages=pages.filter(p=>p.j!==c.j);pages.push({u:jb?jURL(jb,c.j):'cal:'+c.j,t:'Jornada '+c.j,at:Date.now(),...(old&&old.jat?{jat:old.jat}:{}),j:c.j,jmax:null,st:null,ms:l,ln:[]})}
        await saveLeague({pages,cal:C.cal,jb:jl?jl.u:'',calf:'',calAt:Date.now()});calOK=true;viaCal=true;base=lgBase();render()}
      else{await saveDebug('banquillo-calendario.html',r.bytes);await saveLeague({calf:cu});if(!base){const jl=C.ln.find(l=>/NFG_CmpJornada/i.test(l.u)&&/CodJornada=/i.test(l.u));if(jl){await saveLeague({jb:jl.u});base=jl.u}}
        if(!lgCal().length&&C.cal.length)await saveLeague({cal:C.cal})}}
    if(!base&&!calOK)throw new Error('No encuentro la página de resultados de este grupo.');
    const todo=(calOK?[]:jNeeded()).filter(j=>!nextNeeded().includes(j)&&!liveWin().includes(j));
    for(let i=0;i<todo.length;i++){const j=todo[i],u=jURL(base,j);const r=await get(u,`Descargando la jornada ${j} (${i+1} de ${todo.length}).`);const pg=parseHTML(r.html,u);
      if(!pg.ms.length&&!pg.cal.length)throw blk('NOPAGE');if(pg.bad)await saveDebug('banquillo-jornada-'+j+'.html',r.bytes);
      delete pg.toks;pg.ln=keepLn(pg.ln);pg.jat=Date.now();pages=upsertJ(pages,pg);await saveLeague({pages,cal:pg.cal.length?pg.cal:lgCal()});got++;render()}
    // partidos de hoy, en directo
    let goal='';if(base)for(const j of liveNeeded()){try{const u=jURL(base,j);const r=await get(u,`Mirando los partidos de la jornada ${j} en directo.`);const pg=parseHTML(r.html,u);
      if(pg.ms.length){delete pg.toks;pg.ln=keepLn(pg.ln);pg.jat=Date.now();const old=pages.find(p=>p.j===j&&p.ms&&p.ms.length);
        for(const m of pg.ms){const o=old&&old.ms.find(o=>fz(o.h,m.h)&&fz(o.a,m.a));if(o){m.h=o.h;m.a=o.a;if(!m.d)m.d=o.d;if(!m.t&&o.t)m.t=o.t;if(!m.c&&o.c)m.c=o.c}
          if((isMe(m.h)||isMe(m.a))&&m.hg!=null&&(!o||o.hg!==m.hg||o.ag!==m.ag))goal=`${m.live?'En directo':'Final'}: ${m.h} ${m.hg}-${m.ag} ${m.a}`}
        pages=upsertJ(pages,pg);await saveLeague({pages})}}catch(e){if(e.stop||e.block)throw e}}
    // próximas jornadas: día, hora y campo exactos de nuestro partido
    if(base)for(const j of nextNeeded().filter(j=>!liveWin().includes(j))){try{const u=jURL(base,j);const r=await get(u,`Bajando la jornada ${j} para el día, la hora y el campo del partido.`);const pg=parseHTML(r.html,u);
      if(pg.ms.length){delete pg.toks;pg.ln=keepLn(pg.ln);pg.jat=Date.now();const old=pages.find(p=>p.j===j&&p.ms&&p.ms.length);if(old)for(const m of pg.ms){const o=old.ms.find(o=>fz(o.h,m.h)&&fz(o.a,m.a));if(o&&!m.d)m.d=o.d}pages=upsertJ(pages,pg);await saveLeague({pages});got++}}catch(e){if(e.stop||e.block)throw e}}
    await saveLeague({sync:null});const nm=await syncMyMatches();const na=await fillFromActas();
    if(goal)toast(goal);else if(!auto||got||nm||na)toast((got?`Liga al día con ${n} ${n===1?'petición':'peticiones'} a la FVF: ${got} jornada${got>1?'s':''} nueva${got>1?'s':''}${viaCal?' (desde el calendario)':''}.`:n?`Liga al día con ${n} ${n===1?'petición':'peticiones'} a la FVF.`:'Ya tenías todo lo jugado. No he hecho ninguna petición.')+(nm?` ${nm} partido${nm>1?'s':''} actualizado${nm>1?'s':''} en Partidos.`:'')+(na?` ${na} convocatoria${na>1?'s':''} rellenada${na>1?'s':''} con las actas.`:''))}
  catch(e){if(e.stop){if(!SY.quiet)toast('Descarga parada. Lo que ya se había bajado queda guardado.')}
    else if(e.block){const delay=Math.min(120,((sy0.delay||15)*2));const until=e.retry&&e.retry>Date.now()?Math.max(e.retry+20e3,Date.now()+60e3):Date.now()+delay*60e3;await saveLeague({sync:{until,delay,pend:true}});armSync();
      if(!auto)toast(`${e.reason==='limit'?'Banquillo frena un poco para que la FVF no bloquee.':e.reason==='timeout'?'La FVF no responde ahora mismo.':'La FVF ha frenado las descargas.'} Lo bajado queda guardado y sigo yo sola a las ${hhmm(until)}.`)}
    else toast('No se ha podido descargar: '+(e.message||e))}
  finally{SY.on=false;SY.wake=null;SY.quiet=false;S.busy='';render()}}
function armSync(){clearTimeout(SY.timer);const sy=(S.league&&S.league.sync)||{};if(!sy.pend||!sy.until)return;
  SY.timer=setTimeout(()=>syncLeague(true),Math.max(3000,sy.until-Date.now())+Math.random()*60e3)}

/* ---------- jugadores desde el acta ---------- */
async function readActa(){if(!desk||!desk.childProcess){dr.err='Esto funciona en la app instalada en tu PC.';renderDrawer();return}
  if(SY.on){dr.err='Espera a que termine la descarga de la liga.';renderDrawer();return}
  const sy=(S.league&&S.league.sync)||{};if(sy.until&&sy.until>Date.now()){dr.err=`La FVF ha frenado las descargas hasta las ${hhmm(sy.until)}. En Liga FVF puedes pulsar “Seguir ahora”.`;renderDrawer();return}
  const pasted=clean(($('#acta-url')&&$('#acta-url').value)||'');let code=dr.sel;
  if(pasted){const x=/CodActa=(\d+)/i.exec(pasted);if(!x||!/^https?:\/\//i.test(pasted)){dr.err='Ese enlace no es de un acta de la FVF. Tiene que llevar “CodActa=”.';renderDrawer();return}code=x[1]}
  if(!code){dr.err='Elige un partido o pega el enlace del acta.';renderDrawer();return}
  if(!await ensureFull())return;
  const m=pasted?null:(dr.ms||[]).find(z=>mkey(z)===code)||null;const team=m?(isMe(m.h)?m.h:m.a):cfg().fvfTeam;
  if(m&&!m.x){dr.busy='Buscando el acta en la página de la jornada…';dr.err='';renderDrawer();try{m.x=await ensureActaCode(m)}catch(e){m.x=null}if(!m.x){dr.busy='';dr.err='No encuentro el acta de ese partido en la FVF.';renderDrawer();return}code=m.x;await nap(GAP())}else if(m)code=m.x;
  if(m&&!pasted){dr.busy=S.actas['a_'+code]?'':'Descargando y leyendo el acta…';dr.err='';renderDrawer();
    try{const A=await getActa(code,m,lgBase());const list=isMe(m.h)?A.hp:A.ap;if(!list.length)throw new Error('El acta no trae jugadores de tu equipo.');
      const ex=players();dr.list=list.map(p=>{const dup=ex.find(q=>sameP(p,q));return {num:p.num||'',name:p.name,line:p.por?'POR':'',on:!dup,dup:!!dup}});dr.team=team;dr.m=m;dr.step='list';dr.busy='';renderDrawer()}
    catch(e){dr.busy='';dr.err=e.block?'La FVF no ha respondido. Espera un rato y vuelve a probar.':(e.message||String(e));renderDrawer()}
    return}
  const base=lgBase()||'https://www.fvf-bff.eus/pnfg/NPcd/NFG_CmpJornada?cod_primaria=1000120';const prim=(/cod_primaria=(\d+)/i.exec(base)||[])[1]||'1000120';
  const url=pasted||`${new URL(base).origin}/pnfg/NPcd/NFG_CmpPartido?cod_primaria=${prim}&CodActa=${code}&cod_acta=${code}`;
  dr.busy='Descargando el acta…';dr.err='';renderDrawer();
  try{const r=await fetchRaw(url,S.how,base);const lines=actaLines(r.html);let res=actaPlayers(lines,team,m),list=res.list,viaC=false;
    if((list.length<7||res.multi)&&sample){dr.busy='Leyendo el acta con Claude…';renderDrawer();try{const c=await actaClaude(lines,team);if(c.length>=Math.min(7,list.length+1)||res.multi&&c.length){list=c;viaC=true}}catch(e){}}
    if(!list.length||viaC)await saveDebug('banquillo-acta-'+code+'.html',r.bytes);
    if(!list.length){dr.busy='';dr.err=`No encuentro jugadores de ${team} en el acta. He guardado una copia en Descargas (banquillo-acta-${code}.html) para revisarla.`;renderDrawer();return}
    const ex=players();dr.list=list.map(p=>{const dup=ex.find(q=>norm(q.name)===norm(p.name));return {num:p.num||'',name:p.name,line:p.por?'POR':'',on:!dup,dup:!!dup}});
    dr.team=team;dr.m=m;dr.step='list';dr.busy='';renderDrawer()}
  catch(e){dr.busy='';dr.err=e.block?'La FVF no ha respondido. Espera un rato y vuelve a probar.':'No se ha podido descargar el acta: '+(e.message||e);renderDrawer()}}
async function addActaPlayers(){const sel=dr.list.filter(x=>x.on&&clean(x.name));if(!sel.length)return;const b=$('#acta-add');if(b){b.disabled=true;b.textContent='Añadiendo…'}
  let i=0;for(const p of sel){await put(gid('p_'),{num:clean(String(p.num||'')),name:clean(p.name),nick:'',line:p.line||'',pos:'',foot:'',year:'',status:'ok',rt:{},extra:[],notes:'',created:Date.now()+(i++)})}
  closeDrawer();toast(`${sel.length} jugador${sel.length>1?'es':''} añadido${sel.length>1?'s':''} a la plantilla.`)}
function actaInput(e){const t=e.target;if(!dr||dr.type!=='acta'||!t.dataset||!t.dataset.ak)return;const it=dr.list[+t.dataset.i];if(!it)return;
  if(t.dataset.ak==='on'){it.on=t.checked;const k=dr.list.filter(x=>x.on).length;const b=$('#acta-add');if(b){b.disabled=!k;b.textContent=k?`Añadir ${k} jugador${k>1?'es':''}`:'Elige algún jugador'}}
  else if(t.dataset.ak==='line')it.line=t.value;else it[t.dataset.ak]=t.value}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='au-files'&&dr&&dr.type==='actaUp'){for(const f of t.files)dr.items.push({name:f.name,file:f,st:'cola'});t.value='';renderDrawer();runActaUp();return}if(t.dataset&&t.dataset.msort){const [k,d]=t.value.split('|');S.sort[t.dataset.msort]={k,d:+d};S.pg[t.dataset.msort]=0;render();return}if(t.id==='tdate'){S.tday=t.value||today();render();return}if(t.dataset&&t.dataset.why){const s=clone(S.trainings[t.dataset.why]);if(!s)return;s.why={...(s.why||{})};if(t.value)s.why[t.dataset.p]=t.value;else delete s.why[t.dataset.p];if(s.date<=today())s.ok=true;put(t.dataset.why,s);render();return}if(t.dataset&&t.dataset.rf!=null){S.rf={...S.rf,[t.dataset.rf]:t.value};render()}});
document.addEventListener('submit',e=>{if(e.target.id==='gateform'){e.preventDefault();gateSubmit()}});
const toEmail=u=>u.includes('@')?u.trim().toLowerCase():u.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9._-]+/g,'.').replace(/^\.+|\.+$/g,'')+'@usuarios.banquillo.app';
async function gateSubmit(){const u=clean(($('#g-user')||{}).value||''),p=($('#g-pass')||{}).value||'',p2=($('#g-pass2')||{}).value;S.gateUser=u;S.gateMsg='';
  const err=t=>{S.gateErr=t;render();const f=$('#g-pass')||$('#g-user');if(f)f.focus()};const m=S.gateMode;
  if(!SB)return err('Falta la configuración del servidor.');
  try{
  if(m==='pw'){if(p.length<6)return err('La contraseña tiene que tener al menos 6 caracteres.');if(p!==p2)return err('Las dos contraseñas no coinciden.');
    const {error}=await SB.auth.updateUser({password:p});if(error)return err('No se ha podido cambiar: '+error.message);S.gateMode='';S.gateErr='';toast('Contraseña cambiada.');render();return}
  if(m==='forgot'){if(!/@/.test(u))return err('Escribe el correo con el que te registraste. Si entras con un nombre de usuario, pide al administrador que te ponga una contraseña nueva.');
    const {error}=await SB.auth.resetPasswordForEmail(u.trim(),{redirectTo:location.origin});if(error)return err(error.message);S.gateErr='';S.gateMsg='Si el correo existe, te llegará un enlace para poner una contraseña nueva.';render();return}
  if(!u||!p)return err('Escribe tu usuario y tu contraseña.');
  const {error}=await SB.auth.signInWithPassword({email:toEmail(u),password:p});
  if(error)return err(/confirm/i.test(error.message)?'Tienes que confirmar el correo antes de entrar.':'Usuario o contraseña incorrectos.');
  S.gateErr='';S.gateUser='';S.gateMode=''}
  catch(e){err('No hay conexión con el servidor. Prueba otra vez.')}}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.__bip=e;S.canInstall=true;renderSide();if(S.view==='ajustes')render()});
window.addEventListener('appinstalled',()=>{S.canInstall=false;window.__bip=null;renderSide()});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{});
document.addEventListener('input',actaInput);document.addEventListener('change',actaInput);
async function exportData(){const data=JSON.stringify({app:'banquillo',v:1,at:new Date().toISOString(),docs:allDocs()},null,1);
  {const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=`banquillo-${today()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Copia descargada.');return}
  if(desk&&desk.fs){if(!await ensureFull())return;try{const win=(await desk.os.platform())==='win32',sep=win?'\\':'/';const home=await desk.os.homedir();
      const dir=home+sep+'Documents'+sep+'Banquillo';await desk.fs.mkdir(dir,{recursive:true});const d=new Date();
      const f=dir+sep+`banquillo-${today()}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;await desk.fs.writeFile(f,data,'utf8');toast('Copia guardada en Documentos › Banquillo');desk.shell.showItemInFolder(f).catch(()=>{})}
    catch(e){toast('No se ha podido guardar la copia: '+e.message)}return}
  try{await navigator.clipboard.writeText(data);toast('Datos copiados. Pégalos en un archivo .json para guardarlos.')}catch(e){openDrawer({type:'exportText',data})}}

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.tagName==='SELECT'||b.tagName==='INPUT')return;const f=ACT[b.dataset.act];if(f){e.preventDefault();f(b,e)}});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&dr){requestClose();return}
  if(e.key==='/'&&!dr&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){const q=$('.search input');if(q){e.preventDefault();q.focus()}return}
  if(e.key==='Tab'&&dr){const f=$$('.drawer button:not(:disabled),.drawer input,.drawer select,.drawer textarea').filter(x=>x.offsetParent);if(!f.length)return;const a=f[0],z=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr.row')){e.preventDefault();e.target.click()}});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(dr&&(d.pf||d.kv||d.mf||d.lp))dr.dirty=true;
  if(d.q){S.q[d.q]=t.value;S.pg[d.q]=0;render();return}
  if(d.bind){S[d.bind]=t.value;return}
  if(dr&&d.pf){dr.d[d.pf]=t.value;if(d.pf==='name'&&dr.err&&clean(t.value)){dr.err='';const er=$('#pf-name-err');if(er)er.textContent='';t.removeAttribute('aria-invalid')}return}
  if(dr&&d.kv){dr.d.extra[+d.i][d.kv]=t.value;return}
  if(dr&&d.mf){dr.d[d.mf]=t.value;if(d.mf==='rival'&&dr.err&&clean(t.value)){dr.err='';$('#mf-rival-err').textContent='';t.removeAttribute('aria-invalid')}if(d.mf==='dur'){const el=$('#mtot');if(el)el.innerHTML=minTot()}return}
  if(dr&&d.lp){const r=dr.d.lineup[d.lp]||(dr.d.lineup[d.lp]={});const row=$('#lr-'+d.lp);const q=k=>row.querySelector(`[data-k="${k}"]`);
    if(t.type==='checkbox'){r[d.k]=t.checked;
      if(d.k==='t'&&t.checked){r.c=true;q('c').checked=true;if(!num(r.min)){r.min=num(dr.d.dur)||cfg().dur;q('min').value=r.min}}
      if(d.k==='c'&&!t.checked){r.t=false;q('t').checked=false}
      if(d.k==='c'||d.k==='t'){if(!r.t)delete r.xy}const pb=$('#pitchbox');if(pb)pb.innerHTML=pitchFig(dr.d.lineup);if($('#lebox'))leRender()}
    else{r[d.k]=t.value;if(num(t.value)&&!r.c){r.c=true;q('c').checked=true}}
    row.classList.toggle('off',!r.c);const el=$('#mtot');if(el)el.innerHTML=minTot()}});
document.addEventListener('focusout',e=>{const t=e.target;if(!dr)return;
  if(t.id==='pf-name'&&!clean(t.value)&&dr.type==='pform'){dr.err='Escribe el nombre del jugador.';const er=$('#pf-name-err');if(er)er.textContent=dr.err;t.setAttribute('aria-invalid','true')}
  if(t.id==='mf-rival'&&!clean(t.value)&&dr.type==='mform'){dr.err='Escribe contra quién se juega.';const er=$('#mf-rival-err');if(er)er.textContent=dr.err;t.setAttribute('aria-invalid','true')}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
  if(d.f){t.value?S.f[d.f]=t.value:delete S.f[d.f];reG();const n=document.getElementById(t.id);if(n)n.focus();return}
  if(d.cfg){put('cfg',{...S.cfg,[d.cfg]:t.value});render();return}
  if(d.actChange==='fixture'&&dr){const L=leagueData();const fx=L.all.filter(x=>isMe(x.h)||isMe(x.a)).sort(byWhen)[+t.value];if(!fx)return;const home=isMe(fx.h);
    dr.dirty=true;Object.assign(dr.d,{rival:home?fx.a:fx.h,home,type:'liga',j:fx.j??'',date:fx.d||dr.d.date,gf:fx.hg==null?'':(home?fx.hg:fx.ag),ga:fx.hg==null?'':(home?fx.ag:fx.hg)});dr.err='';renderDrawer()}});
$('#pagefiles').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)importFiles(fs)});
$('#impfile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const o=JSON.parse(await f.text());if(!o||typeof o.docs!=='object')throw 0;openDrawer({type:'imp',docs:o.docs})}catch(x){toast('Ese archivo no es una copia de Banquillo.')}});

function goView(v,push=true){if(!NAMES[v])return;S.view=v;S.fopen=false;S.f={};if(push&&location.hash!=='#'+v){try{location.hash=v}catch(e){}}render();window.scrollTo(0,0);rtTrack()}
function requestClose(){if(dr&&dr.dirty&&!dr.discard&&(dr.type==='pform'||dr.type==='mform')){dr.discard=true;dr.confirm=false;renderDrawer();const b=$('.confirm .btn');if(b)b.focus()}else closeDrawer()}
window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(NAMES[v]&&v!==S.view){if(dr)closeDrawer();goView(v,false)}});
window.addEventListener('beforeunload',e=>{if(dr&&dr.dirty){e.preventDefault();e.returnValue=''}});
{const v=location.hash.slice(1);if(NAMES[v])S.view=v}
renderSide();initStore();initDesk();initSample();
(function wait(k){if(S.loaded&&desk&&desk.childProcess){armSync();onOpen();return}if(k<40)setTimeout(()=>wait(k+1),1500)})(0);

matchMedia('(max-width:760px)').addEventListener('change',()=>{if(S.loaded&&!gateOn()){render();if(dr)renderDrawer()}});
let ENS=null;function ensureTrainings(){if(!ENS)ENS=ensureT().finally(()=>{ENS=null});return ENS}
const newSes=d=>{const ps=players().filter(p=>p.status!=='baja');const why={};for(const p of ps)if(p.status==='les')why[p.id]='les';else if(p.status==='enf')why[p.id]='enf';return {date:d,present:ps.filter(p=>!p.status||p.status==='ok'||p.status==='san').map(p=>p.id),why,notes:''}};
async function ensureT(){if(!S.loaded||!SESSION||!players().length)return 0;const days=tdays();if(!days.length)return 0;const td=today();
  let from=cfg().tfrom;if(!from){from=td;await put('cfg',{...S.cfg,tfrom:from,tdays:days})}
  const skip=new Set(cfg().tskip||[]);const have=new Set(sessions().map(s=>s.date));const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const d=new Date(from+'T12:00:00'),end=new Date(td+'T12:00:00');end.setDate(end.getDate()+7);let n=0,future=sessions().some(s=>s.date>td&&!s.off);
  for(;d<=end;d.setDate(d.getDate()+1)){const k=iso(d);if(!days.includes(d.getDay())||skip.has(k)||have.has(k))continue;if(k>td){if(future)break;future=true}
    await put('t_'+k,{...newSes(k),auto:true,ok:false});have.add(k);n++}
  return n}
async function onOpen(){try{const nt=await ensureTrainings();if(nt)render()}catch(e){}try{const na=await fillFromActas();if(na){render();toast(`${na} convocatoria${na>1?'s':''} rellenada${na>1?'s':''} con las actas que ya tenías.`)}}catch(e){}autoTick()}
// Actualización automática: lo que falte en cuanto se puede y el calendario entero cada FULL_H horas.
const FULL_H=6;const AUTO={timer:null,last:0};
function autoNext(){const L=S.league||{};if(!(calURL()||lgBase()))return null;const sy=L.sync||{};if(sy.until&&sy.until>Date.now())return sy.until;
  const lw=liveWin();if(lw.length){const pg=L.pages||[];return Math.max(Date.now(),Math.min(...lw.map(j=>((pg.find(p=>p.j===j&&p.ms&&p.ms.length)||{}).jat||0)+28*60e3)))}
  const need=!lgCal().length||jNeeded().length||nextNeeded().length||calMissing();const full=(L.calAt||0)+FULL_H*3600e3;
  return need?Math.max(Date.now(),AUTO.last+15*60e3):Math.max(full,AUTO.last+15*60e3)}
function autoTick(){clearTimeout(AUTO.timer);if(S.loaded&&SESSION&&!gateOn()&&AUTO.tday!==today()){AUTO.tday=today();ensureTrainings().then(n=>{if(n)render()}).catch(()=>{})}const lw=S.league?liveWin().length:0;AUTO.timer=setTimeout(autoTick,lw?60e3:5*60e3);
  if(!S.loaded||!SESSION||SY.on||gateOn())return;const L=S.league||{};if(!(calURL()||lgBase()))return;
  const sy=L.sync||{};if(sy.until&&sy.until>Date.now()){armSync();return}
  if(liveNeeded().length){AUTO.last=Date.now();syncLeague(true);return}
  if(Date.now()-AUTO.last<15*60e3)return;
  const full=Date.now()-(L.calAt||0)>FULL_H*3600e3&&!!calURL();const need=!lgCal().length||jNeeded().length||nextNeeded().length||calMissing();
  if(!full&&!need)return;AUTO.last=Date.now();syncLeague(true,full)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)autoTick()});
