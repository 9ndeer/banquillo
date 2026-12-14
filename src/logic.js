/* ---------- guardado en el servidor (Supabase) ---------- */
const WQ={};const DEL={};
let RAW={},SB=null,SESSION=null,CH=null,AS=null;
const uidNow=()=>AS?AS.id:(SESSION&&SESSION.user.id);
const CFG=window.BANQUILLO||{};
function accList(){return []}
function curNs(){return SESSION?'':null}
const phys=id=>id;
function allDocs(){const o={};if(Object.keys(S.cfg).length)o.cfg=S.cfg;if(S.league)o.league=S.league;Object.assign(o,S.players,S.matches,S.trainings,S.actas,S.boards);return o}
function project(){const P={},M={},T={},A={},B={};let C={},L=null;
  if(curNs()!=null)for(const [id,d] of Object.entries(RAW)){if(!d)continue;
    if(id==='cfg')C=d;else if(id==='league')L=d;else if(id.startsWith('p_'))P[id]=d;else if(id.startsWith('m_'))M[id]=d;else if(id.startsWith('t_'))T[id]=d;else if(id.startsWith('a_'))A[id]=d;else if(id.startsWith('b_'))B[id]=d}
  S.boards=B;S.players=P;S.matches=M;S.trainings=T;S.actas=A;S.cfg=C;S.league=L}
function applyDocs(list){RAW={};for(const [id,d] of list)if(d)RAW[id]=d;project()}
function setState(id,d){if(d)RAW[id]=d;else delete RAW[id];
  if(id==='cfg')S.cfg=d||{};else if(id==='league')S.league=d;else if(id.startsWith('a_')){if(d)S.actas[id]=d;else delete S.actas[id]}else if(id.startsWith('b_')){if(d)S.boards[id]=d;else delete S.boards[id]}else{const m=id[0]==='p'?S.players:id[0]==='m'?S.matches:S.trainings;if(d)m[id]=d;else delete m[id]}}
function putRaw(id,data){return put(id,data)}
function put(id,data){if(!SESSION)return Promise.resolve();const d=data===null?null:clone(data);setState(id,d);return persist(id,d)}
function persist(id,d){const uid=uidNow();if(!uid)return Promise.resolve();const key=uid+'|'+id;const q=WQ[key]||(WQ[key]={busy:null,next:undefined});q.next=d===null?DEL:d;if(!q.busy)q.busy=flush(key,uid,id);return q.busy}
async function flush(key,uid,id){const q=WQ[key];
  while(q.next!==undefined){const d=q.next;q.next=undefined;if(!SESSION)break;
    for(let k=0;k<3;k++){const r=d===DEL?await SB.from('docs').delete().eq('user_id',uid).eq('id',id):await SB.from('docs').upsert({user_id:uid,id,data:d,updated_at:new Date().toISOString()});
      if(!r.error){if(S.saveErr){S.saveErr='';renderSide()}break}
      if(k<2){await sleep(600*(k+1));continue}
      S.saveErr=r.error.message||'error';toast('No se ha podido guardar ('+S.saveErr+'). Revisa la conexión.');renderSide()}}
  q.busy=null}
async function loadAll(){const out=[];let from=0;
  for(;;){const {data,error}=await SB.from('docs').select('id,data').eq('user_id',uidNow()).order('id').range(from,from+999);if(error)throw error;out.push(...data.map(r=>[r.id,r.data]));if(data.length<1000)break;from+=1000}
  applyDocs(out)}
// Tiempo real: cambios de la base de datos, quién está conectado y la pizarra en directo, en un canal por cuenta.
const RT={me:Math.random().toString(36).slice(2,10),peers:[],ok:false,t:0};
function presMe(){return {k:RT.me,n:userName(),dev:narrow()?'móvil':'ordenador',v:S.view,b:(typeof BD!=='undefined'&&BD.id)||'',adm:!!AS,at:Date.now()}}
function rtTrack(){if(CH&&RT.ok){clearTimeout(RT.t);RT.t=setTimeout(()=>{if(CH&&RT.ok)CH.track(presMe()).catch(()=>{})},250)}}
function rtSend(payload){if(CH&&RT.ok)CH.send({type:'broadcast',event:'bd',payload}).catch(()=>{})}
function live(){if(CH){SB.removeChannel(CH);CH=null}RT.ok=false;RT.peers=[];const uid=uidNow();
  const open=priv=>{const ch=SB.channel('acc:'+uid,{config:{private:priv,presence:{key:RT.me},broadcast:{self:false}}});
    ch.on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'user_id=eq.'+uid},p=>{
      const id=(p.new&&p.new.id)||(p.old&&p.old.id);if(!id||(WQ[uid+'|'+id]&&WQ[uid+'|'+id].busy)||uid!==uidNow())return;
      if(p.eventType==='DELETE')delete RAW[id];else RAW[id]=p.new.data;project();render()})
    .on('broadcast',{event:'bd'},({payload})=>{if(uid===uidNow()&&typeof bdRemote==='function')bdRemote(payload)})
    .on('presence',{event:'sync'},()=>{const st=ch.presenceState();RT.peers=Object.values(st).flat().filter(x=>x&&x.k&&x.k!==RT.me);renderPeers()})
    .subscribe(st=>{if(CH!==ch)return;if(st==='SUBSCRIBED'){RT.ok=true;ch.track(presMe()).catch(()=>{})}
      else if((st==='CHANNEL_ERROR'||st==='TIMED_OUT')&&priv){RT.ok=false;SB.removeChannel(ch);CH=open(false)}});
    return ch};
  CH=open(true)}
function renderPeers(){const el=$('#peers');if(!el)return;const ps=RT.peers;if(!ps.length){el.innerHTML='';el.hidden=true;return}el.hidden=false;
  const txt=ps.map(p=>`${p.n||'Alguien'}${p.adm?' (admin)':''} en el ${p.dev||'otro equipo'}`).join(', ');
  el.innerHTML=`<i></i><span>${ps.length===1?'1 pantalla más':ps.length+' pantallas más'}</span>`;el.title='Conectado ahora: '+txt;el.setAttribute('aria-label','Conectado ahora: '+txt);
  if(typeof bdPeers==='function')bdPeers()}
async function startSession(){AS=null;S.mode='cloud';S.loaded=false;render();
  try{const {data}=await SB.rpc('is_admin');S.isAdmin=data===true}catch(e){S.isAdmin=false}
  try{await loadAll();S.note=''}catch(e){S.note='No se pueden leer tus datos ahora mismo ('+(e.message||'error')+').'}
  S.loaded=true;live();renderSide();render();if(typeof armSync==='function')armSync()}
async function switchTo(t){if(typeof SY!=='undefined'&&SY.on){SY.quiet=true;SY.stop=true;if(SY.wake)SY.wake();for(let i=0;i<150&&SY.on;i++)await sleep(200)}
  if(dr)closeDrawer();AS=t&&t.id!==SESSION.user.id?t:null;S.loaded=false;S.pg={};S.q={};S.f={};S.rf={};S.tday='';render();
  try{await loadAll();S.note=''}catch(e){S.note='No se pueden leer los datos de esa cuenta ('+(e.message||'error')+').'}
  S.loaded=true;live();renderSide();render();scrollTo(0,0);toast(AS?`Estás en la cuenta de ${AS.name}. Lo que cambies se guarda en su cuenta.`:'Has vuelto a tu equipo.');if(typeof autoTick==='function'){AUTO.last=0;autoTick()}}
function userName(){const u=SESSION&&SESSION.user;if(!u)return '';const m=u.user_metadata||{};return m.usuario||String(u.email||'').replace(/@usuarios\.banquillo\.app$/,'')}
function saveLocal(){}function loadLocal(){}
async function initStore(){
  if(!window.supabase||!CFG.supabaseUrl||!CFG.supabaseKey){S.note='Falta la configuración del servidor (config.js).';S.loaded=true;render();return}
  SB=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  SB.auth.onAuthStateChange((ev,s)=>{const was=SESSION&&SESSION.user.id;SESSION=s;
    if(ev==='PASSWORD_RECOVERY'){S.gateMode='pw';render()}
    if(!s){AS=null;S.isAdmin=false;S.adm=null;RAW={};project();if(CH){SB.removeChannel(CH);CH=null}S.loaded=true;renderSide();render();return}
    if(s.user.id!==was)setTimeout(startSession,0)});
  const {data}=await SB.auth.getSession();if(!data.session){S.loaded=true;renderSide();render()}}

/* ---------- datos derivados ---------- */
const players=()=>Object.entries(S.players).map(([id,p])=>({id,...p})).sort((a,b)=>(num(a.num)||999)-(num(b.num)||999)||String(a.name).localeCompare(String(b.name)));
function matches(f){let ms=Object.entries(S.matches).map(([id,m])=>({id,...m})).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  if(f==='liga')ms=ms.filter(m=>m.type==='liga');if(f==='last5')ms=ms.slice(0,5);return ms}
const sessions=()=>Object.entries(S.trainings).map(([id,t])=>({id,...t})).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const hasScore=m=>m.gf!=null&&m.ga!=null&&m.gf!==''&&m.ga!=='';
const res=m=>!hasScore(m)?'':+m.gf>+m.ga?'G':+m.gf<+m.ga?'P':'E';
const mdur=m=>num(m.dur)||cfg().dur;
function pstats(pid,ms){let conv=0,pj=0,tit=0,min=0,g=0,a=0,ta=0,tr=0,vs=0,vn=0;const possible=ms.reduce((s,m)=>s+mdur(m),0);
  for(const m of ms){const r=m.lineup&&m.lineup[pid];if(!r||!r.c)continue;conv++;const mn=num(r.min);if(mn>0)pj++;if(r.t)tit++;min+=mn;g+=num(r.g);a+=num(r.a);ta+=num(r.ya);tr+=num(r.ra);if(num(r.v)){vs+=num(r.v);vn++}}
  return {conv,pj,tit,min,g,a,ta,tr,val:vn?vs/vn:null,possible,p:pct(min,possible)}}
// Entrenos: cuentan los que ya han pasado, con la lista pasada y que no se suspendieron
const sesCount=s=>!s.off&&s.date<=today()&&s.ok!==false;
const sesPending=s=>!s.off&&s.date<=today()&&s.ok===false;
const TDAYS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const tdays=()=>Array.isArray(cfg().tdays)?cfg().tdays:[1,3,5];
const sanOf=(s,pid)=>(s.san||{})[pid]||null;
function attend(pid){const ss=sessions().filter(sesCount);const c=ss.filter(s=>(s.present||[]).includes(pid)).length;return {c,n:ss.length,p:pct(c,ss.length)}}
const posLabel=p=>[LINES[p.line]||'',p.pos].filter(Boolean).join(' · ')||'Sin posición';
const pname=id=>{const p=S.players[id];return p?(p.nick||p.name):'Jugador eliminado'};

/* ---------- liga ---------- */
function leagueData(){const pages=(S.league&&S.league.pages)||[];if(!pages.length)return null;const map=new Map();
  for(const pg of pages)for(const m of pg.ms||[]){const b=norm(m.h)+'|'+norm(m.a);let k=m.j!=null?m.j+'#'+b:b;
    if(m.j==null){for(const kk of map.keys())if(kk===b||kk.endsWith('#'+b)){k=kk;break}}else if(map.has(b)){map.set(k,map.get(b));map.delete(b)}
    const ex=map.get(k);
    if(!ex||(ex.hg==null&&m.hg!=null))map.set(k,{...m,j:m.j??(ex&&ex.j)??null,d:m.d||(ex&&ex.d)||null});
    else{if(ex.j==null&&m.j!=null)ex.j=m.j;if(!ex.d&&m.d)ex.d=m.d}}
  const all=[...map.values()];const played=all.filter(m=>m.hg!=null).sort(byWhen);
  let official=null,oj=-1;for(const p of pages)if(p.st){const pj=p.j||0;if(!official||pj>oj||(pj===oj&&p.st.r.length>official.r.length)){official=p.st;oj=pj}}
  return {all,played,pending:all.filter(m=>m.hg==null).sort(byWhen),table:computeTable(played),official}}
function byWhen(a,b){const ka=a.d||'',kb=b.d||'';if(ka&&kb&&ka!==kb)return ka.localeCompare(kb);return (a.j??99)-(b.j??99)}
function computeTable(ms){const T={};const get=n=>T[norm(n)]||(T[norm(n)]={name:n,pj:0,g:0,e:0,p:0,gf:0,gc:0,pts:0,hw:0,hd:0,hl:0,aw:0,ad:0,al:0,res:[]});
  for(const m of ms){const h=get(m.h),a=get(m.a);h.pj++;a.pj++;h.gf+=m.hg;h.gc+=m.ag;a.gf+=m.ag;a.gc+=m.hg;
    if(m.hg>m.ag){h.g++;h.pts+=3;a.p++;h.hw++;a.al++;h.res.push('G');a.res.push('P')}
    else if(m.hg<m.ag){a.g++;a.pts+=3;h.p++;a.aw++;h.hl++;h.res.push('P');a.res.push('G')}
    else{h.e++;a.e++;h.pts++;a.pts++;h.hd++;a.ad++;h.res.push('E');a.res.push('E')}}
  return Object.values(T).sort((x,y)=>y.pts-x.pts||(y.gf-y.gc)-(x.gf-x.gc)||y.gf-x.gf||x.name.localeCompare(y.name))}
const form=arr=>`<span class="fm" aria-label="Últimos resultados">${arr.slice(-5).map(r=>`<i class="${r}" title="${r==='G'?'Ganado':r==='E'?'Empatado':'Perdido'}">${r}</i>`).join('')}</span>`;

/* lectura de páginas */
const BLK=/^(TD|TH|DIV|P|LI|H[1-6]|DT|DD|CAPTION|SECTION|ARTICLE|HEADER|FOOTER|TABLE|TBODY|THEAD|TFOOT|TR|BODY|UL|OL|FORM|CENTER|MAIN|NAV|ASIDE|FIELDSET|LEGEND)$/;
const BR='\u0001';
const SC=/^(\d{1,2})\s*[-–]\s*(\d{1,2})$/,NUM=/^\d{1,2}$/,TIME=/^\d{1,2}[:h.]\d{2}(\s?h)?$/i;
const INL=/^(.*?[A-Za-zÀ-ÿ.)].*?)\s+(\d{1,2})\s*[-–]\s*(\d{1,2})\s+([A-Za-zÀ-ÿ0-9].*)$/;
const PEND=/^(vs\.?|-|–)$/i;
const JRE=/jornada\s*:?\s*(\d{1,2})\b/i,DRE=/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/;
const BAD=/^(jornada|grupo|resultado|equipo|local|visitante|fecha|hora|campo|clasificaci|pos\b|pts|puntos|vs\b|aplazad|descans|suspendid|ver |inicio|volver|imprimir)/i;
function teamOk(s){return !!s&&s.length>=2&&s.length<=60&&/[A-Za-zÀ-ÿ]/.test(s)&&!BAD.test(s)&&!DRE.test(s)&&!/\([A-Z]{0,3}\)\s*$/.test(s)&&!/^\d+[.,]?\d*$/.test(s)}
const ONLYDT=/^(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}|\d{1,2}[:h.]\d{2}(\s?h)?|[-–])$/i;
const skipTok=s=>!s||ONLYDT.test(s)||s.length<2;
function nextTeam(t,from){for(let k=from;k<from+5&&k<t.length;k++){if(teamOk(t[k]))return k;if(!skipTok(t[k]))return -1}return -1}
function dateIn(t,a,b){for(let k=a;k<b;k++){const dd=DRE.exec(t[k]||'');if(dd)return dd[3]+'-'+pad(dd[2])+'-'+pad(dd[1])}return null}
const NFGD=[2,5,9,4,1,0,8,6,3,7,1,3,5,7,9,0,2,4,6,8,0,2,4,6,8,1,3,5,7,9,7,5,2,0,9,6,3,8,4,1];
function deobfuscate(d){let D=NFGD;const scripts=[...d.querySelectorAll('script')];
  for(const sc of scripts){const tx=sc.textContent;if(/ntype/.test(tx)){const m=/\[((?:\d+\s*,\s*){19,}\d+)\]/.exec(tx);if(m){D=m[1].split(',').map(Number);break}}}
  for(const sc of scripts)for(const m of sc.textContent.matchAll(/ntype\(\s*["']([^"']+)["']\s*,\s*(\d+)\s*,\s*(\d+)/g)){const el=d.getElementById(m[1]);const v=D[(+m[3])*10+(+m[2])];if(el&&v!=null)el.textContent=String(v)}
  const cssTxt=v=>v.replace(/\\([0-9a-f]{1,6})\s?/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/\\(.)/g,'$1');
  for(const st of d.querySelectorAll('style'))for(const m of st.textContent.matchAll(/#([\w-]+)\s*:{1,2}(?:after|before)\s*\{([^}]*)\}/g)){const body=m[2];const c=/content\s*:\s*["']([^"']*)["']/.exec(body);if(!c||/display\s*:\s*none|visibility\s*:\s*hidden/i.test(body))continue;const el=d.getElementById(m[1]);if(el)el.textContent=cssTxt(c[1])}
  for(const st of d.querySelectorAll('style')){const tx=st.textContent;
    for(const m of tx.matchAll(/(\.[A-Za-z_][\w-]*)\s*:{1,2}(?:after|before)\s*\{([^}]*)\}/g)){const c=/content\s*:\s*["']([^"']*)["']/.exec(m[2]);if(!c||/display\s*:\s*none/i.test(m[2]))continue;try{d.querySelectorAll(m[1]).forEach(e=>{e.textContent=cssTxt(c[1])})}catch(x){}}
    for(const m of tx.matchAll(/(?:^|[}\s,])([.#][A-Za-z_][\w-]*)\s*\{[^}]*?(?:display\s*:\s*none|visibility\s*:\s*hidden)/gi)){try{d.querySelectorAll(m[1]).forEach(e=>e.remove())}catch(x){}}}
  d.querySelectorAll('[style]').forEach(e=>{if(/display\s*:\s*none|visibility\s*:\s*hidden/i.test(e.getAttribute('style')||''))e.remove()});
  d.querySelectorAll('[hidden],[aria-hidden="true"]:not(i.fa)').forEach(e=>{if(!/^I$/.test(e.tagName))e.remove()});
  d.querySelectorAll('i[class*="fa-"],span[class*="fa-"]').forEach(e=>{if(!clean(e.textContent)){const m=/(?:^|\s)fa-(\d)(?=\s|$)/.exec(e.getAttribute('class')||'');if(m)e.textContent=m[1]}});d.querySelectorAll('script,style,noscript').forEach(e=>e.remove())}
function nfgMatches(d,pj){const out=[];let bad=0;
  for(const tr of d.querySelectorAll('tr')){const L=tr.querySelector(':scope > td.td_widget .font_widgetL h4'),V=tr.querySelector(':scope > td.td_widget .font_widgetV h4');if(!L||!V)continue;
    const h=clean(L.textContent),a=clean(V.textContent);if(!h||!a)continue;
    const mid=[...tr.children].find(td=>!td.classList.contains('td_widget'));let hg=null,ag=null,dd=null;
    if(mid){const sh=mid.querySelector('h4');const tx=sh?clean(sh.textContent):'';const m=/^(\d{1,2})\s*[-–]\s*(\d{1,2})$/.exec(tx);
      if(m){hg=+m[1];ag=+m[2]}else if(/\d/.test(tx)&&!TIME.test(tx))bad++;
      for(const e of mid.querySelectorAll('.horario,span')){const x=DRE.exec(e.textContent||'');if(x){dd=x[3]+'-'+pad(x[2])+'-'+pad(x[1]);break}}}
    const o={j:pj??null,d:dd,h,a,hg,ag};if(dd)o.df=1;if(mid&&hg!=null&&mid.querySelector('.wid2_resultado_enjuego'))o.live=1;
    if(mid){for(const e of mid.querySelectorAll('.horario')){const x=/^(\d{1,2}):(\d{2})$/.exec(clean(e.textContent||''));if(x){o.t=pad(x[1])+':'+x[2];break}}
      const ac=mid.querySelector('a[href*="CodActa="],a[href*="codacta="]');const xm=ac&&/CodActa=(\d+)/i.exec(ac.getAttribute('href')||'');if(xm)o.x=xm[1]}
    const nx=tr.nextElementSibling,ca=nx&&nx.querySelector('a[href*="NFG_VisCampos"]');if(ca){const cn=clean(ca.textContent||'');if(cn)o.c=cn.slice(0,60)}
    out.push(o)}
  return {ms:out,bad}}
function matchesFromTokens(t,pj){const out=[];let j=null,ji=-99,d=null,di=-99;
  for(let i=0;i<t.length;i++){const s=t[i];const jm=JRE.exec(s);if(jm){j=+jm[1];ji=i}
    const dm=DRE.exec(s);if(dm){d=dm[3]+'-'+pad(dm[2])+'-'+pad(dm[1]);di=i}
    const cx={j:i-ji<=6?j:(pj??null),d:i-di<=6?d:null};
    if(!cx.d){for(let k=i+1;k<=i+5&&k<t.length;k++){const dd=DRE.exec(t[k]);if(dd){cx.d=dd[3]+'-'+pad(dd[2])+'-'+pad(dd[1]);break}}}
    let m=SC.exec(s);
    if(m&&teamOk(t[i-1])){const k=nextTeam(t,i+1);if(k>0){const dd=dateIn(t,i+1,k);out.push({...cx,d:cx.d||dd,h:t[i-1],a:t[k],hg:+m[1],ag:+m[2]});i=k;continue}}
    if(ONLYDT.test(s)&&teamOk(t[i-1])&&(cx.j!=null||pj!=null)){const k=nextTeam(t,i);if(k>0){const dd=dateIn(t,i,k);out.push({...cx,d:dd||cx.d,h:t[i-1],a:t[k],hg:null,ag:null});i=k;continue}}
    if(NUM.test(s)&&NUM.test(t[i+1]||'')&&teamOk(t[i-1])&&teamOk(t[i+2])){out.push({...cx,h:t[i-1],a:t[i+2],hg:+s,ag:+t[i+1]});i+=2;continue}
    if((PEND.test(s)||TIME.test(s))&&teamOk(t[i-1])&&teamOk(t[i+1])&&(cx.j!=null||cx.d)){out.push({...cx,h:t[i-1],a:t[i+1],hg:null,ag:null});i++;continue}
    if(!jm&&!dm){m=INL.exec(s);if(m&&teamOk(m[1].trim())&&teamOk(m[4].trim()))out.push({...cx,h:m[1].trim(),a:m[4].trim(),hg:+m[2],ag:+m[3]})}}
  return out}
const clean=s=>s.replace(/[\s\u00a0]+/g,' ').trim();
function tokensFromDoc(d){const out=[];let last=null,buf='';const push=()=>{if(buf)for(const x of buf.split(BR)){const c=clean(x);if(c)out.push(c)}buf=''};
  const w=d.createTreeWalker(d.body||d.documentElement,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){let b=n.parentElement;while(b&&!BLK.test(b.tagName))b=b.parentElement;if(b!==last){push();last=b}buf+=' '+n.nodeValue}
  push();return out}
function isStHead(r){return r.some(c=>/^equipos?$/i.test(c))&&r.some(c=>/^(pts|puntos|ptos|ptos)\.?$/i.test(c))}
function stGuess(rows){const ti=r=>r.findIndex(c=>/[A-Za-zÀ-ÿ]{3}/.test(c));const ok=r=>{const i=ti(r);return i>=0&&i<=3&&r.slice(i+1).filter(c=>/^[-+]?\d+$/.test(c)).length>=4};
  const body=rows.filter(ok);if(body.length<4)return null;const n=Math.max(...body.map(r=>r.length));const f=rows.indexOf(body[0]);const hr=f>0?rows[f-1]:null;
  const h=hr&&hr.length>=n-1&&hr.filter(c=>/[A-Za-zÀ-ÿ]/.test(c)).length>=3?hr.slice(0,n):Array.from({length:n},(_,i)=>i===ti(body[0])?'Equipo':i===0?'Pos':'');
  return {h,r:body.map(r=>r.slice(0,n))}}
function stFromRows(rows){const hi=rows.findIndex(isStHead);if(hi<0)return null;const h=rows[hi];
  const body=[];for(const r of rows.slice(hi+1)){if(r.length<h.length-1||!r.some(c=>/[A-Za-zÀ-ÿ]/.test(c))){if(body.length)break;continue}body.push(r.slice(0,h.length))}
  return body.length>=2?{h,r:body}:null}
function standingsFromDoc(d){let best=null;
  for(const tb of d.querySelectorAll('table')){const rows=[...tb.rows].map(r=>[...r.cells].map(c=>clean(c.textContent)));const st=stFromRows(rows)||stGuess(rows);
    if(st&&(!best||st.r.length>best.r.length))best=st}
  return best}
const jOf=u=>{const m=/[?&]CodJornada=(\d+)/i.exec(u||'');return m?+m[1]:null};
const jURL=(u,n)=>u.replace(/([?&]CodJornada=)\d+/i,'$1'+n);
function parseHTML(html,url){const d=new DOMParser().parseFromString(html,'text/html');
  const title=clean((d.querySelector('h1,h2,h3,h4')||d.querySelector('title')||{}).textContent||'');
  const ln=[],seen=new Set([url]);
  d.querySelectorAll('a[href],iframe[src],frame[src]').forEach(a=>{let u;try{u=new URL(a.getAttribute('href')||a.getAttribute('src'),url).href}catch(e){return}
    if(!/^https?:/i.test(u)||seen.has(u))return;const x=clean(a.textContent||'')||(a.tagName==='A'?'':'Marco de la página');
    if(!/clasific|resultado|calendar|jornada|goleador|equipo|grupo|complet|partido|sailkapen/i.test(u+' '+x))return;seen.add(u);ln.push({u,x:x.slice(0,90)})});
  let pj=jOf(url);if(pj==null){const hj=d.querySelector('h3.jornada,.jornada');const m=hj&&/(\d{1,2})/.exec(hj.textContent||'');if(m)pj=+m[1]}let jmax=0;
  const cal=[];d.querySelectorAll('select').forEach(sel=>{if(/jornada/i.test((sel.getAttribute('name')||'')+(sel.id||'')))for(const o of sel.querySelectorAll('option')){const v=parseInt(o.getAttribute('value'),10);if(v>jmax&&v<60)jmax=v;const m=/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/.exec(o.textContent||'');if(v>0&&v<60&&m&&!cal.some(c=>c.j===v))cal.push({j:v,d:m[3]+'-'+pad(m[2])+'-'+pad(m[1])})}});cal.sort((a,b)=>a.j-b.j);
  deobfuscate(d);const st=standingsFromDoc(d);const nfg=nfgMatches(d,pj);
  d.querySelectorAll('script,style,noscript,select,option,head,iframe').forEach(n=>n.remove());
  d.querySelectorAll('br').forEach(b=>b.replaceWith(BR));
  const toks=tokensFromDoc(d);
  const ms=nfg.ms.length?nfg.ms:matchesFromTokens(toks,pj);
  return {u:url,t:((title||url).slice(0,110))+(pj&&!JRE.test(title)?', jornada '+pj:''),at:Date.now(),j:pj,jmax:jmax||null,cal,st,ms,bad:nfg.bad,ln:ln.slice(0,80),toks}}
/* actas */
function docLines(root){const out=[];let line='';const flush=()=>{const t=clean(line);if(t)out.push(t);line=''};
  const walk=n=>{if(n.nodeType===3){line+=n.nodeValue;return}if(n.nodeType!==1)return;const tg=n.tagName;
    if(/^(SCRIPT|STYLE|NOSCRIPT|SELECT|HEAD|IFRAME)$/.test(tg))return;if(tg==='BR'){flush();return}
    if(tg==='TR'&&!n.querySelector('tr')){flush();const cs=[...n.children].map(c=>clean(c.textContent||'')).filter(Boolean);if(cs.length)out.push(cs.join(' | '));return}
    const b=BLK.test(tg);if(b)flush();for(const c of n.childNodes)walk(c);if(b)flush()};
  walk(root);flush();return out}
function actaLines(html){const d=new DOMParser().parseFromString(html,'text/html');deobfuscate(d);return docLines(d.body||d.documentElement)}
const PART=new Set(['de','del','la','las','los','y','e','da','van','von','el']);
function nameNice(s){s=clean(String(s||'')).replace(/\((?:c|p|cap|por|pt|portero|capit[aá]n)\)|\*+/gi,'').replace(/\s+/g,' ').trim();
  let n=s;const k=s.indexOf(',');if(k>0)n=s.slice(k+1).trim()+' '+s.slice(0,k).trim();
  if(n!==n.toUpperCase()&&n!==n.toLowerCase())return n;
  return n.toLowerCase().split(' ').map((w,i)=>i&&PART.has(w)?w:w.replace(/(^|[-'’])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase())).join(' ')}
const NAMEISH=s=>/^[A-Za-zÁÉÍÓÚÜÑÇÀÈÒáéíóúüñçàèò'’ .,()*-]{4,70}$/.test(s)&&clean(s.replace(/[(),*]/g,' ')).split(' ').filter(w=>w.length>1).length>=2&&!/entrenador|delegad|[aá]rbitr|epailea|auxiliar|t[eé]cnico|suplentes|titulares|jugadores|alineaci/i.test(s);
function actaPlayers(lines,team,m){const nt=norm(team),rival=m?(norm(m.h)===nt?m.a:m.h):'',nr=norm(rival);const side=m&&norm(m.a)===nt?1:0;
  let ctx=null,multi=false;const out=[];
  for(const ln of lines){const n=norm(ln);
    if(ln.length<100){const hm=!!nt&&n.includes(nt),hr=!!nr&&n.includes(nr);if(hm&&!hr)ctx='me';else if(hr&&!hm)ctx='r';else if(hm&&hr)ctx='both'}
    const cells=ln.split(' | ');const pairs=[];
    for(let i=0;i<cells.length;i++)if(/^\d{1,2}$/.test(cells[i])){const nm=cells[i+1];if(nm&&NAMEISH(nm)){pairs.push({num:cells[i],name:nm});i++}}
    if(!pairs.length){const one=/^(\d{1,2})\s*[-.)]?\s+(.{4,70})$/.exec(ln);if(one&&NAMEISH(one[2]))pairs.push({num:one[1],name:one[2]})}
    if(!pairs.length)continue;let p=null;
    if(pairs.length>1){multi=true;if(ctx==='both'||ctx===null)p=pairs[side]||null;else if(ctx==='me')p=pairs[0]}
    else if(ctx==='me')p=pairs[0];
    if(p)out.push({num:p.num,name:nameNice(p.name),por:/portero|\(p\)|\(pt\)/i.test(p.name+' '+ln)})}
  const seen=new Set();return {multi,list:out.filter(x=>{const k=norm(x.name);if(seen.has(k))return false;seen.add(k);return true})}}
async function actaClaude(lines,team){let k=lines.findIndex(l=>norm(l).includes(norm(team)));let txt=lines.slice(Math.max(0,k-30)).join('\n');if(txt.length>24000)txt=txt.slice(0,24000);
  const p=`Este es el texto de un acta de partido de la web de la Federación Vizcaína de Fútbol. Las celdas de una misma fila de tabla van separadas por " | ".\n\nSaca los jugadores (titulares y suplentes) del equipo "${team}". Para cada uno, su dorsal y su nombre tal como aparece en el acta. Pon por=true solo si figura como portero.\nNo incluyas entrenadores, delegados, auxiliares ni árbitros, ni jugadores del otro equipo. No inventes nada.\n\nResponde SOLO con este JSON: {"players":[{"num":"7","name":"APELLIDO APELLIDO, NOMBRE","por":false}]}. Si un dorsal no aparece pon null. Si no hay jugadores de ese equipo responde {"players":[]}.\n\nTEXTO DEL ACTA:\n${txt}`;
  const t=await askClaude(p);const j=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));
  const seen=new Set();return (j.players||[]).filter(x=>x&&x.name&&NAMEISH(String(x.name))).map(x=>({num:x.num!=null&&/^\d{1,2}$/.test(String(x.num).trim())?String(x.num).trim():'',name:nameNice(x.name),por:!!x.por})).filter(x=>{const k=norm(x.name);if(seen.has(k))return false;seen.add(k);return true})}
function actaNorm(A){const pl=a=>(Array.isArray(a)?a:[]).filter(x=>x&&x.name&&NAMEISH(String(x.name))).map(x=>{const o={num:x.num!=null&&/^\d{1,2}$/.test(String(x.num).trim())?String(x.num).trim():'',name:nameNice(x.name)};if(x.tit===true)o.tit=true;if(x.tit===false)o.tit=false;if(x.por)o.por=true;return o});
  const ev=(a,f)=>(Array.isArray(a)?a:[]).filter(x=>x&&(x.side==='h'||x.side==='a')).map(x=>{const o={side:x.side,num:x.num!=null?String(x.num).trim().slice(0,2):'',name:x.name?nameNice(x.name):''};const mi=parseInt(x.min,10);if(mi>=0&&mi<200)o.min=mi;return f(o,x)});
  return {hp:pl(A.h&&A.h.players),ap:pl(A.a&&A.a.players),goals:ev(A.goals,(o,x)=>{if(x.own)o.own=true;if(x.pen)o.pen=true;return o}),cards:ev(A.cards,(o,x)=>{o.c=/r|roja/i.test(String(x.c||''))?'R':'A';return o}),subs:ev(A.subs,(o,x)=>{o.out=String(x.out||'').slice(0,2);o.in=String(x.in||'').slice(0,2);return o}).filter(s=>s.out||s.in),ref:clean(String(A.ref||'')).slice(0,80)}}
async function actaFull(lines,m){const nh=norm(m.h),na=norm(m.a);let k=lines.findIndex(l=>{const n=norm(l);return n.includes(nh)||n.includes(na)});let txt=lines.slice(Math.max(0,k-20)).join('\n');if(txt.length>26000)txt=txt.slice(0,26000);
  const p=`Este es el texto de un acta de partido de la web de la Federación Vizcaína de Fútbol. Las celdas de una misma fila de tabla van separadas por " | ".\nLocal: "${m.h}". Visitante: "${m.a}".\n\nSaca SOLO lo que aparezca en el acta, sin inventar nada:\n- Jugadores de cada equipo con dorsal, nombre tal cual, tit=true si es titular y false si es suplente (null si no se sabe) y por=true si es portero.\n- Goles con minuto, equipo (side "h" local o "a" visitante), dorsal y nombre del goleador; own=true si es en propia puerta, pen=true si es de penalti.\n- Tarjetas con minuto, equipo, dorsal, nombre y c "A" amarilla o "R" roja.\n- Cambios con minuto, equipo, dorsal que sale (out) y dorsal que entra (in).\n- Árbitro (ref).\nNo incluyas entrenadores ni delegados como jugadores.\n\nResponde SOLO con este JSON:\n{"h":{"players":[{"num":"1","name":"APELLIDOS, NOMBRE","tit":true,"por":true}]},"a":{"players":[]},"goals":[{"min":12,"side":"h","num":"9","name":"...","own":false,"pen":false}],"cards":[{"min":40,"side":"a","num":"5","name":"...","c":"A"}],"subs":[{"min":35,"side":"h","out":"7","in":"14"}],"ref":"..."}\nSi algo no aparece, deja su lista vacía.\n\nTEXTO DEL ACTA:\n${txt}`;
  const t=await askClaude(p);return actaNorm(JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)))}
async function getActa(code,m,base){const id='a_'+code;if(S.actas[id])return S.actas[id];
  const prim=(/cod_primaria=(\d+)/i.exec(base||'')||[])[1]||'1000120';const origin=base?new URL(base).origin:'https://www.fvf-bff.eus';
  const url=`${origin}/pnfg/NPcd/NFG_CmpPartido?cod_primaria=${prim}&CodActa=${code}&cod_acta=${code}`;
  const first=!Object.keys(S.actas).length;const r=await fetchRaw(url,S.how,base);const lines=actaLines(r.html);let A=null,src='lectura';
  if(sample){try{A=await actaFull(lines,m);src='claude'}catch(e){A=null}}
  if(!A||(!A.hp.length&&!A.ap.length)){A={hp:actaPlayers(lines,m.h,m).list,ap:actaPlayers(lines,m.a,m).list,goals:[],cards:[],subs:[],ref:''};src='lectura'}
  if(first||(!A.hp.length&&!A.ap.length))await saveDebug('banquillo-acta-'+code+'.html',r.bytes);
  if(!A.hp.length&&!A.ap.length)throw Object.assign(new Error('El acta no trae jugadores que la app sepa leer. He guardado una copia en Descargas (banquillo-acta-'+code+'.html).'),{noplayers:true});
  const doc={x:code,at:Date.now(),h:m.h,a:m.a,j:m.j??null,src,...A};await put(id,doc);setTimeout(()=>fillFromActas().then(n=>{if(n)render()}),0);return doc}
function sameP(p,q){const a=norm(p.name),b=norm(q.name);if(a&&a===b)return true;if(!p.num||String(p.num)!==String(q.num))return false;const wa=a.split(' ').filter(w=>w.length>2),wb=new Set(b.split(' ').filter(w=>w.length>2));return wa.some(w=>wb.has(w))}
function lineupFromActa(A,home,dur){const mine=home?A.hp:A.ap,side=home?'h':'a';const ps=players();const lu={},miss=[];const pid=new Map();
  for(const ap of mine){const p=ps.find(q=>sameP(ap,q));if(!p){miss.push(ap);continue}pid.set(ap.num||ap.name,p.id);const o={c:true};if(ap.tit)o.t=true;lu[p.id]=o}
  const byNum=n=>{const ap=mine.find(x=>x.num&&x.num===String(n));return ap?pid.get(ap.num):null};const byEv=e=>byNum(e.num)||(e.name?(ps.find(q=>norm(q.name)===norm(e.name))||{}).id:null);
  for(const g of A.goals||[])if(g.side===side&&!g.own){const id=byEv(g);if(id&&lu[id])lu[id].g=(lu[id].g||0)+1}
  for(const c of A.cards||[])if(c.side===side){const id=byEv(c);if(id&&lu[id]){if(c.c==='R')lu[id].ra=1;else lu[id].ya=(lu[id].ya||0)+1}}
  const subs=(A.subs||[]).filter(s=>s.side===side);const knowsT=mine.some(x=>x.tit!=null);
  if(knowsT&&dur){for(const [id,o] of Object.entries(lu)){const ap=mine.find(x=>pid.get(x.num||x.name)===id);const out=subs.find(s=>s.out&&ap&&s.out===ap.num),inn=subs.find(s=>s.in&&ap&&s.in===ap.num);
      const from=o.t?0:(inn&&inn.min!=null?inn.min:null),to=out&&out.min!=null?out.min:dur;if(from!=null)o.min=Math.max(0,Math.min(dur,to)-from)}}
  return {lu,miss}}
function authCheck(){}function loginAs(){}function isAdmin(){return false}function logoutAcc(){if(SB)SB.auth.signOut()}
/* calendario completo en una sola página */
function calRows(root){const out=[];const walk=n=>{if(n.nodeType!==1)return;const tg=n.tagName;if(/^(SCRIPT|STYLE|NOSCRIPT|SELECT|HEAD|IFRAME)$/.test(tg))return;
    if(tg==='TR'&&!n.querySelector('tr')){const cs=[...n.children].map(c=>clean(c.textContent||'')).filter(Boolean);const ax=[...n.querySelectorAll('a[href*="CodActa="],a[href*="codacta="]')].map(a=>(/CodActa=(\d+)/i.exec(a.getAttribute('href')||'')||[])[1]).filter(Boolean);if(cs.length)out.push({t:cs.join(' | '),ax});return}
    if(!n.querySelector('tr')){const t=clean(n.textContent||'');if(t&&t.length<160&&(BLK.test(tg)||/^(SPAN|STRONG|B)$/.test(tg))){out.push({t,ax:[]});return}}
    for(const c of n.children)walk(c)};walk(root);return out}
function parseCalendar(html,teams){const d=new DOMParser().parseFromString(html,'text/html');deobfuscate(d);const rows=calRows(d.body||d.documentElement);
  const T=[...new Set(teams)].map(t=>({t,n:norm(t)})).sort((a,b)=>b.n.length-a.n.length);let cur=[];const ms=[];
  const teamOf=c=>{const n=norm(c);if(!n)return null;const x=T.find(x=>n===x.n)||T.find(x=>n.includes(x.n)&&n.length-x.n.length<=6);return x?x.t:null};
  for(const r of rows){const js=[...r.t.matchAll(/(?:jornada|jardunaldia)\s*(\d{1,2})|(\d{1,2})\s*[ºª.]?\s*(?:jornada|jardunaldia)/gi)].map(m=>+(m[1]||m[2]));
    const cells=r.t.split(' | ');const tix=[];cells.forEach((c,i)=>{if(teamOf(c))tix.push(i)});
    if(js.length&&tix.length<2){cur=js;continue}
    if(tix.length<2||tix.length%2||!cur.length)continue;
    for(let k=0;k<tix.length;k+=2){const hi=tix[k],ai=tix[k+1];const mid=cells.slice(hi+1,ai).join(' ');const sc=/(?:^|\s)(\d{1,2})\s*[-–]\s*(\d{1,2})(?:\s|$)/.exec(mid);const dd=DRE.exec(mid);
      const j=cur[Math.min(k/2,cur.length-1)];ms.push({j,d:dd?dd[3]+'-'+pad(dd[2])+'-'+pad(dd[1]):null,h:teamOf(cells[hi]),a:teamOf(cells[ai]),hg:sc?+sc[1]:null,ag:sc?+sc[2]:null,...(r.ax[k/2]?{x:r.ax[k/2]}:{})})}}
  return ms}
function parseCalendarDoc(html,url){const d=new DOMParser().parseFromString(html,'text/html');
  const ln=[];d.querySelectorAll('a[href]').forEach(a=>{let u;try{u=new URL(a.getAttribute('href'),url).href}catch(e){return}if(/NFG_CmpJornada|NFG_VisClasificacion|NFG_CMP_Goleadores/i.test(u)&&!ln.some(l=>l.u===u))ln.push({u,x:clean(a.textContent||'').slice(0,60)})});
  const title=clean((d.querySelector('h4.la_roja_regular_titulo1,h4')||{}).textContent||'');
  deobfuscate(d);const cal=[],ms=[];
  for(const tb of d.querySelectorAll('table')){const th=tb.querySelector('thead th,th');if(!th)continue;const ht=clean(th.textContent||'');const jm=/(?:jornada|jardunaldia)\s*(\d{1,3})/i.exec(ht);if(!jm)continue;
    const j=+jm[1];const dm=DRE.exec(ht);const jd=dm?dm[3]+'-'+pad(dm[2])+'-'+pad(dm[1]):null;if(jd&&!cal.some(c=>c.j===j))cal.push({j,d:jd});
    for(const tr of tb.querySelectorAll('tbody tr')){const td=[...tr.children].filter(c=>c.tagName==='TD');if(td.length<3)continue;
      const h=clean(td[0].textContent||''),a=clean(td[td.length-1].textContent||'');if(!h||!a||/^\d+$/.test(h))continue;
      const mid=td.slice(1,-1);let hg=null,ag=null;const st=mid.flatMap(x=>[...x.querySelectorAll('strong,b')]).map(s=>clean(s.textContent||''));
      if(st.length>=2&&/^\d{1,2}$/.test(st[0])&&/^\d{1,2}$/.test(st[1])){hg=+st[0];ag=+st[1]}
      else{const t=mid.map(x=>clean(x.textContent||'')).join(' ');const m=/^(\d{1,2})\s*[-–]?\s*(\d{1,2})$/.exec(t);if(m){hg=+m[1];ag=+m[2]}}
      const ax=(tr.querySelector('a[href*="CodActa="],a[href*="codacta="]')||{getAttribute:()=>''}).getAttribute('href');const xm=/CodActa=(\d+)/i.exec(ax||'');
      const o={j,d:jd,h,a,hg,ag};if(xm)o.x=xm[1];ms.push(o)}}
  cal.sort((a,b)=>a.j-b.j);return {cal,ms,ln,title}}
function calCheck2(ms,cal,td){const teams=new Set(ms.flatMap(m=>[norm(m.h),norm(m.a)]));const per=Math.floor(teams.size/2);if(per<2)return 'no he encontrado partidos';
  const by=new Map();for(const m of ms){if(!by.has(m.j))by.set(m.j,[]);by.get(m.j).push(m)}
  for(const [j,l] of by){const s=new Set();for(const m of l)for(const x of [norm(m.h),norm(m.a)]){if(s.has(x))return 'equipo repetido en la jornada '+j;s.add(x)}if(l.length>per)return 'demasiados partidos en la jornada '+j}
  const played=cal.filter(c=>c.d&&c.d<td);if(!played.length)return '';const withRes=played.filter(c=>(by.get(c.j)||[]).some(m=>m.hg!=null)).length;
  if(withRes<Math.ceil(played.length*0.8))return 'casi no hay resultados en las jornadas jugadas';return ''}
function calCheck(ms,teams,played,ref){const nt=new Set(teams.map(norm)).size;const per=Math.floor(nt/2);const by=new Map();for(const m of ms){if(!by.has(m.j))by.set(m.j,[]);by.get(m.j).push(m)}
  for(const [j,l] of by){const seen=new Set();for(const m of l){for(const x of [norm(m.h),norm(m.a)]){if(seen.has(x))return 'equipo repetido en la jornada '+j;seen.add(x)}}if(l.length>per)return 'demasiados partidos en la jornada '+j}
  for(const j of played){const l=by.get(j)||[];if(l.length!==per)return 'faltan partidos en la jornada '+j;if(l.filter(m=>m.hg!=null).length<per-1)return 'faltan resultados en la jornada '+j}
  if(ref&&ref.ms.length){const l=by.get(ref.j)||[];for(const m of ref.ms){const c=l.find(x=>norm(x.h)===norm(m.h)&&norm(x.a)===norm(m.a));if(!c)return 'no cuadra con la jornada '+ref.j;if(m.hg!=null&&(c.hg!==m.hg||c.ag!==m.ag))return 'resultado distinto en la jornada '+ref.j}}
  return ''}
/* informe de rival */
function actaFor(m){const c=Object.values(S.actas).filter(a=>a&&((m.x&&a.x===m.x)||(a.j!=null&&a.j===m.j&&norm(a.h)===norm(m.h)&&norm(a.a)===norm(m.a))));if(m.x&&S.actas['a_'+m.x])c.push(S.actas['a_'+m.x]);return c.sort((a,b)=>(b.at||0)-(a.at||0))[0]||null}
function scout(t){const L=leagueData();if(!L)return null;const nt=norm(t),T=L.table,n=T.length;const row=T.find(x=>norm(x.name)===nt);
  const ms=L.played.filter(m=>norm(m.h)===nt||norm(m.a)===nt).sort((a,b)=>(a.j??0)-(b.j??0));const top=new Set(T.slice(0,Math.ceil(n/2)).map(x=>norm(x.name)));
  const R={t,row,pos:row?T.indexOf(row)+1:null,ms,n:ms.length,acts:0,need:[],pl:new Map(),gf:[],ga:[],cards:{A:0,R:0},subs:0,vsTop:{g:0,e:0,p:0,gf:0,gc:0},vsBot:{g:0,e:0,p:0,gf:0,gc:0},cs:0,ns:0,pen:0,own:0};
  const dur=num(cfg().dur)||70;const B=m=>Math.min(Math.floor((m??0)/10),Math.floor((dur-1)/10));
  for(const m of ms){const home=norm(m.h)===nt,f=home?m.hg:m.ag,c=home?m.ag:m.hg,opp=home?m.a:m.h;const k=top.has(norm(opp))?R.vsTop:R.vsBot;
    k.gf+=f;k.gc+=c;f>c?k.g++:f===c?k.e++:k.p++;if(!c)R.cs++;if(!f)R.ns++;
    const A=actaFor(m);if(!A){if(m.x||m.j!=null)R.need.push(m);continue}R.acts++;const side=norm(A.h)===nt?'h':'a';const list=side==='h'?A.hp:A.ap;
    const P=p=>{const k2=norm(p.name)||('#'+p.num);if(!R.pl.has(k2))R.pl.set(k2,{num:p.num,name:p.name,conv:0,tit:0,sup:0,g:0,pen:0,ya:0,ra:0,inn:0,out:0});return R.pl.get(k2)};
    for(const p of list){const o=P(p);o.conv++;if(p.num)o.num=p.num;if(p.tit===true)o.tit++;if(p.tit===false)o.sup++}
    const byNum=e=>{const p=list.find(x=>e.num&&x.num===String(e.num))||list.find(x=>e.name&&norm(x.name)===norm(e.name));return p?P(p):(e.name?P({name:e.name,num:e.num}):null)};
    for(const g of A.goals||[]){const ours=(g.side===side)!==!!g.own;if(ours){R.gf.push(B(g.min));if(g.side===side&&!g.own){const o=byNum(g);if(o){o.g++;if(g.pen){o.pen++;R.pen++}}}}else{R.ga.push(B(g.min));if(g.own&&g.side===side)R.own++}}
    for(const c of A.cards||[])if(c.side===side){R.cards[c.c==='R'?'R':'A']++;const o=byNum(c);if(o)c.c==='R'?o.ra++:o.ya++}
    for(const s of A.subs||[])if(s.side===side){R.subs++;const a=list.find(x=>x.num===s.out),b2=list.find(x=>x.num===s.in);if(a)P(a).out++;if(b2)P(b2).inn++}}
  R.players=[...R.pl.values()];R.scorers=R.players.filter(p=>p.g).sort((a,b)=>b.g-a.g);R.carded=R.players.filter(p=>p.ya||p.ra).sort((a,b)=>(b.ra*3+b.ya)-(a.ra*3+a.ya));
  const knowT=R.players.some(p=>p.tit||p.sup);R.knowT=knowT;
  R.xi=knowT?R.players.filter(p=>p.tit>=Math.max(1,Math.ceil(R.acts*0.6))).sort((a,b)=>b.tit-a.tit):R.players.filter(p=>p.conv>=Math.max(1,Math.ceil(R.acts*0.6))).sort((a,b)=>b.conv-a.conv);
  R.bench=knowT?R.players.filter(p=>p.sup>=Math.max(1,Math.ceil(R.acts*0.5))&&p.tit<p.sup).sort((a,b)=>b.sup-a.sup):[];
  R.nb=Math.ceil(dur/10);return R}
const scoutTxt=R=>{const r=R.row;const pl=p=>`${p.num?p.num+' ':''}${p.name}`;const bk=a=>{const c=Array(R.nb).fill(0);a.forEach(i=>c[i]++);return c.map((v,i)=>`${i*10}-${i*10+10}':${v}`).join(' ')};
  return [`Equipo: ${R.t}. ${R.pos?R.pos+'º de '+leagueData().table.length:''}${r?`, ${r.pts} pts, ${r.g}-${r.e}-${r.p}, GF ${r.gf} GC ${r.gc}, en casa ${r.hw}-${r.hd}-${r.hl}, fuera ${r.aw}-${r.ad}-${r.al}, forma ${r.res.slice(-5).join('')}`:''}.`,
    `Partidos: ${R.ms.map(m=>`J${m.j??'?'} ${m.h} ${m.hg}-${m.ag} ${m.a}`).join('; ')}.`,
    `Contra la mitad de arriba: ${R.vsTop.g}-${R.vsTop.e}-${R.vsTop.p} (${R.vsTop.gf}-${R.vsTop.gc}). Contra la mitad de abajo: ${R.vsBot.g}-${R.vsBot.e}-${R.vsBot.p} (${R.vsBot.gf}-${R.vsBot.gc}). Porterías a cero: ${R.cs}. Partidos sin marcar: ${R.ns}.`,
    R.acts?`Datos de ${R.acts} actas de ${R.n}. Goles a favor por tramo: ${bk(R.gf)}. Goles en contra por tramo: ${bk(R.ga)}. Penaltis marcados: ${R.pen}. Tarjetas: ${R.cards.A} amarillas, ${R.cards.R} rojas. Cambios: ${R.subs}.`:'No hay actas descargadas.',
    R.scorers.length?`Goleadores: ${R.scorers.map(p=>pl(p)+' '+p.g+(p.pen?' ('+p.pen+' de penalti)':'')).join('; ')}.`:'',
    R.xi.length?`${R.knowT?'Titulares fijos':'Convocados fijos'}: ${R.xi.map(p=>pl(p)+' ('+(R.knowT?p.tit:p.conv)+'/'+R.acts+')').join('; ')}.`:'',
    R.bench.length?`Suplentes fijos: ${R.bench.map(p=>pl(p)+' ('+p.sup+'/'+R.acts+', entra '+p.inn+' veces)').join('; ')}.`:'',
    R.carded.length?`Amonestados: ${R.carded.map(p=>pl(p)+' '+p.ya+'A'+(p.ra?' '+p.ra+'R':'')).join('; ')}.`:''].filter(Boolean).join('\n')};
function parseSaved(html,name){const m=/saved from url=\(\d+\)(https?:\/\/[^\s>]+)/i.exec(html.slice(0,600));const u=m?m[1].replace(/&amp;/g,'&'):'archivo:'+name;return parseHTML(html,u)}
function parseText(text){const lines=text.split(/\r?\n/);const toks=lines.flatMap(l=>l.split('\t')).map(clean).filter(Boolean);
  const st=stFromRows(lines.map(l=>l.split('\t').map(clean)).filter(r=>r.some(Boolean)));
  return {u:'pegado:'+Date.now(),t:'Texto pegado · '+new Date().toLocaleDateString('es-ES'),at:Date.now(),st,ms:matchesFromTokens(toks),ln:[],toks}}
function decode(b,ct){let cs=(/charset=([\w-]+)/i.exec(ct||'')||[])[1];
  if(!cs){const head=new TextDecoder('windows-1252').decode(b.slice(0,4096));cs=(/<meta[^>]+charset=["']?([\w-]+)/i.exec(head)||[])[1]}
  cs=(cs||'').toLowerCase();if(cs&&cs!=='utf-8'&&cs!=='utf8'){try{return new TextDecoder(cs).decode(b)}catch(e){}}
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){return new TextDecoder('windows-1252').decode(b)}}

/* ---------- servidor propio: FVF y Claude por /api ---------- */
async function api(path,body){const t=SESSION&&SESSION.access_token;
  const r=await fetch(path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(t?{authorization:'Bearer '+t}:{})},body:body?JSON.stringify(body):undefined});
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok){const e=new Error((j&&j.error)||('El servidor respondió '+r.status));if(j&&j.block)e.block=true;if(j&&j.retry)e.retry=j.retry;if(j&&j.reason)e.reason=j.reason;if(r.status===429&&j&&j.code)e.code=j.code;throw e}return j}
async function ensureFull(){return !!SESSION}
const blk=m=>Object.assign(new Error(m),{block:true});
const hhmm=t=>new Date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
async function fetchPage(url){const r=await fetchRaw(url);return r.html}
async function fetchRaw(url,how,ref){let j;for(let k=0;;k++){try{j=await api('/api/fvf',{url,ref});break}catch(e){if(e.reason==='busy'&&k<4){await sleep(Math.min(30e3,Math.max(2e3,(e.retry||0)-Date.now()+500)));continue}if(e.block)throw e;if(/Failed to fetch|NetworkError/i.test(e.message))throw blk('NET');throw e}}
  if(!j||!j.html)throw blk('EMPTY');return {html:j.html,code:String(j.code||200),ct:'text/html',bytes:new TextEncoder().encode(j.html),cached:!!j.cached}}
async function saveDebug(name){console.warn('Banquillo: página que no se ha podido leer:',name);return null}
async function initDesk(){desk={web:true,childProcess:{},permissions:{state:async()=>SESSION?'granted':'prompt'}};S.desk='web'}
async function initSample(){try{const j=await fetch('/api/claude').then(r=>r.json());if(j&&j.enabled)sample=async(p,o)=>({text:(await api('/api/claude',{prompt:p,task:o&&o.task,files:o&&o.files})).text})}catch(e){sample=null}if(sample&&S.view==='liga')render()}
async function askClaude(prompt,o){const r=await sample(prompt,o||{});return (r&&r.text)||''}

