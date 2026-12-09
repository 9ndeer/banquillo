
/* ---------- pizarra táctica ---------- */
var PITCH={11:{L:105,W:68,pa:[16.5,40.3],ga:[5.5,18.3],spot:11,r:9.15,goal:7.32},8:{L:66,W:45,pa:[13,30],ga:[5,15],spot:9,r:6,goal:6},7:{L:60,W:40,pa:[12,26],ga:[4,12],spot:8,r:6,goal:6}};
var SYS={11:['4-4-2','4-3-3','4-2-3-1','4-1-4-1','3-5-2','3-4-3','5-3-2'],8:['3-3-1','3-2-2','2-3-2','3-1-3','2-4-1'],7:['3-2-1','2-3-1','3-1-2','2-2-2']};
var BCOL=['#ffffff','#ffd400','#ff4d4d','#38b6ff','#111111'];
var TEAMC=['#111111','#ffffff','#d30005','#0b4ea2','#1f8f4e','#ffd400','#6b2fa3','#ff7a00'];
var TOOLS=[['move','Mover'],['run','Carrera'],['pass','Pase'],['drib','Conducción'],['line','Línea'],['rect','Zona'],['ell','Círculo'],['pen','Lápiz'],['text','Texto'],['erase','Borrar']];
var BD={anim:{},raf:0,animT:0,id:null,b:null,tool:'move',col:'#ffffff',sel:null,fi:0,drag:null,tmp:null,hist:[],fut:[],play:null,speed:1,rot:null,half:false,saveT:null,dirty:false};

function bdList(){return Object.entries(S.boards||{}).map(([id,b])=>({id,...b})).sort((a,b)=>(b.at||0)-(a.at||0))}
function bdP(){return PITCH[(BD.b&&BD.b.fmt)||11]||PITCH[11]}
function bdRot(){return BD.rot==null?narrow():BD.rot}
function bdFrame(){const b=BD.b;if(!b)return null;if(BD.fi>=b.frames.length)BD.fi=b.frames.length-1;return b.frames[BD.fi]}
const bR=()=>{const P=bdP();return Math.max(1.25,P.W*.033)};
const bid=()=>Math.random().toString(36).slice(2,8);
const r1=v=>Math.round(v*10)/10;

/* coordenadas: x a lo largo (0 = nuestra portería), y a lo ancho */
function toV(p){const P=bdP();return bdRot()?[p[1],P.L-p[0]]:[p[0],p[1]]}
function toP(v){const P=bdP();return bdRot()?[P.L-v[1],v[0]]:[v[0],v[1]]}
function clampP(p){const P=bdP();return [Math.min(P.L+2,Math.max(-2,p[0])),Math.min(P.W+2,Math.max(-2,p[1]))]}
function svgPt(svg,e){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse());return [q.x,q.y]}

/* sistemas: huecos en el campo para cada línea */
function sysSlots(sys,fmt,rival,spread){const P=PITCH[fmt],ls=String(sys).split('-').map(Number);const out=[{x:spread?.07:.045,y:.5,line:'POR'}];
  const xs=spread?(ls.length===3?[.24,.52,.8]:ls.length===4?[.21,.41,.6,.8]:ls.map((_,i)=>.22+i*.58/Math.max(1,ls.length-1))):ls.length===3?[.17,.3,.43]:ls.length===4?[.16,.26,.355,.445]:ls.map((_,i)=>.17+i*.27/(ls.length-1));const SPAN={1:[.5,.5],2:[.34,.66],3:[.2,.8],4:[.12,.88],5:[.08,.92]};
  ls.forEach((n,i)=>{const line=i===0?'DEF':i===ls.length-1?'DEL':'MED';const sp=SPAN[n]||[.08,.92];for(let k=0;k<n;k++){const y=n===1?.5:sp[0]+(sp[1]-sp[0])*k/(n-1);out.push({x:xs[i],y,line})}});
  return out.map(s=>({line:s.line,p:[r1((rival?1-s.x:s.x)*P.L),r1((rival?1-s.y:s.y)*P.W)]}))}
function bestXI(fmt,sys){const ms=matches('all');const ps=players().filter(p=>!p.status||p.status==='ok').map(p=>({p,min:pstats(p.id,ms).min}));
  const slots=sysSlots(sys,fmt);const used=new Set(),pick=[];
  for(const s of slots){const c=ps.filter(x=>!used.has(x.p.id)&&x.p.line===s.line).sort((a,b)=>b.min-a.min)[0];if(c){used.add(c.p.id);pick.push(c.p.id)}else pick.push(null)}
  for(let i=0;i<pick.length;i++)if(!pick[i]){const c=ps.filter(x=>!used.has(x.p.id)&&(slots[i].line!=='POR'||true)).sort((a,b)=>(a.p.line==='POR')-(b.p.line==='POR')||b.min-a.min)[0];if(c){used.add(c.p.id);pick[i]=c.p.id}}
  return pick}
function lineupXI(m,fmt,sys){const st=players().filter(p=>m.lineup&&m.lineup[p.id]&&m.lineup[p.id].t);const slots=sysSlots(sys,fmt);const used=new Set();const pick=slots.map(()=>null);
  slots.forEach((s,i)=>{const c=st.find(p=>!used.has(p.id)&&p.line===s.line);if(c){used.add(c.id);pick[i]=c.id}});
  slots.forEach((s,i)=>{if(pick[i])return;const c=st.find(p=>!used.has(p.id)&&(s.line==='POR'?true:p.line!=='POR'));if(c){used.add(c.id);pick[i]=c.id}});
  return pick}

/* tablero nuevo */
function bdBlank(name){const fmt=[11,8,7].includes(+cfg().format)?+cfg().format:11;const sys=SYS[fmt][0];
  const b={name,fmt,sys,rsys:'',c1:'#111111',c2:'#d30005',tokens:[],frames:[{p:{},d:[]}],notes:'',at:Date.now()};
  const P=PITCH[fmt];const ball={id:'ball',k:'ball'};b.tokens.push(ball);b.frames[0].p.ball=[r1(P.L/2),r1(P.W/2)];
  BD.b=b;placeMine(bestXI(fmt,sys),sys,true);return BD.b}
function placeMine(pick,sys,silent){const b=BD.b,slots=sysSlots(sys,b.fmt);
  const old=b.tokens.filter(t=>t.k==='me').map(t=>t.id);b.tokens=b.tokens.filter(t=>t.k!=='me');for(const f of b.frames)for(const id of old)delete f.p[id];
  slots.forEach((s,i)=>{const pid=pick[i];const id='m'+bid();b.tokens.push({id,k:'me',pid:pid||null,gk:s.line==='POR',n:pid?'':String(i+1)});for(const f of b.frames)f.p[id]=s.p.slice()});b.sys=sys}
function placeRival(sys){const b=BD.b;const old=b.tokens.filter(t=>t.k==='rv').map(t=>t.id);b.tokens=b.tokens.filter(t=>t.k!=='rv');for(const f of b.frames)for(const id of old)delete f.p[id];
  if(sys)sysSlots(sys,b.fmt,true).forEach((s,i)=>{const id='r'+bid();b.tokens.push({id,k:'rv',n:String(i+1),gk:s.line==='POR'});for(const f of b.frames)f.p[id]=s.p.slice()});b.rsys=sys}

/* cambios con deshacer y guardado */
function bdSnap(){BD.hist.push(JSON.stringify(BD.b));if(BD.hist.length>80)BD.hist.shift();BD.fut=[]}
function bdSave(){if(!BD.b||!BD.id)return;BD.b.at=Date.now();S.boards[BD.id]=BD.b;BD.dirty=true;clearTimeout(BD.saveT);BD.saveT=setTimeout(bdFlush,700);clearTimeout(BD.rtT);BD.rtT=setTimeout(()=>rtSend({k:'full',b:BD.id,board:BD.b}),60)}
function bdFlush(){clearTimeout(BD.saveT);if(BD.dirty&&BD.id&&BD.b){BD.dirty=false;put(BD.id,BD.b)}}
function mut(fn,full){bdSnap();fn();bdSave();full?bdRender():bdDraw()}
function bdOpen(id,remote){bdFlush();BD.anim={};if(id&&!remote)setTimeout(()=>{rtSend({k:'open',b:id});rtTrack()},0);BD.id=id;BD.b=id&&S.boards[id]?clone(S.boards[id]):null;BD.fi=0;BD.sel=null;BD.hist=[];BD.fut=[];BD.play=null;BD.tmp=null}

/* dibujo del campo (en metros, eje del campo) */
function pitchMarks(P0){const P=P0||bdP(),L=P.L,W=P.W;let s='';const n=12;
  for(let i=0;i<n;i++)s+=`<rect x="${i*L/n}" y="${-4}" width="${L/n+.01}" height="${W+8}" fill="${i%2?'#1b6140':'#1f6b45'}"/>`;
  const ln=`fill="none" stroke="rgba(255,255,255,.85)" stroke-width="${P.L/420}"`;
  s+=`<rect x="0" y="0" width="${L}" height="${W}" ${ln}/><line x1="${L/2}" y1="0" x2="${L/2}" y2="${W}" ${ln}/><circle cx="${L/2}" cy="${W/2}" r="${P.r}" ${ln}/><circle cx="${L/2}" cy="${W/2}" r="${P.L/260}" fill="#fff"/>`;
  for(const T of [0,1]){const x=T?L:0,d=T?-1:1;const pa=P.pa,ga=P.ga;
    s+=`<rect x="${T?L-pa[0]:0}" y="${(W-pa[1])/2}" width="${pa[0]}" height="${pa[1]}" ${ln}/><rect x="${T?L-ga[0]:0}" y="${(W-ga[1])/2}" width="${ga[0]}" height="${ga[1]}" ${ln}/><circle cx="${x+d*P.spot}" cy="${W/2}" r="${P.L/300}" fill="#fff"/>`;
    const a=Math.acos(Math.min(1,(pa[0]-P.spot)/P.r));if(fmtArc(P)){const y1=W/2-P.r*Math.sin(a),y2=W/2+P.r*Math.sin(a),xa=x+d*pa[0];s+=`<path d="M${xa} ${y1}A${P.r} ${P.r} 0 0 ${T?0:1} ${xa} ${y2}" ${ln}/>`}
    s+=`<rect x="${T?L:-1.6}" y="${(W-P.goal)/2}" width="1.6" height="${P.goal}" fill="rgba(255,255,255,.35)" stroke="rgba(255,255,255,.85)" stroke-width="${P.L/600}"/>`}
  return s}
function fmtArc(P){return P.spot<P.pa[0]&&P.r>P.pa[0]-P.spot}

/* dibujos: flechas, zonas, lápiz y texto (en metros) */
function qpts(d,n){const [a,b]=[d.pts[0],d.pts[d.pts.length-1]];const c=d.c||[(a[0]+b[0])/2,(a[1]+b[1])/2];const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;o.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]])}return o}
function wavy(d){const P=bdP();const pts=qpts(d,60);let len=0;const acc=[0];for(let i=1;i<pts.length;i++){len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc.push(len)}
  const amp=P.W*.012,wl=P.W*.05,tail=Math.min(len*.25,P.W*.05);let s='';
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[Math.min(i+1,pts.length-1)],r=pts[Math.max(i-1,0)];let nx=-(q[1]-r[1]),ny=q[0]-r[0];const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
    const k=acc[i]<len-tail?Math.sin(acc[i]/wl*2*Math.PI)*amp:0;s+=(i?'L':'M')+r1x(p[0]+nx*k)+' '+r1x(p[1]+ny*k)}
  return s}
const r1x=v=>Math.round(v*100)/100;
function dPath(d){if(d.t==='pen')return d.pts.map((p,i)=>(i?'L':'M')+r1x(p[0])+' '+r1x(p[1])).join('');
  if(d.t==='drib')return wavy(d);const a=d.pts[0],b=d.pts[d.pts.length-1];return d.c?`M${a[0]} ${a[1]}Q${d.c[0]} ${d.c[1]} ${b[0]} ${b[1]}`:`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`}
function drawingSVG(d,sel,op){const P=bdP(),w=P.W/150;const col=d.col||'#fff',ci=Math.max(0,BCOL.indexOf(col));const o=op!=null?` opacity="${op}"`:'';
  if(d.t==='rect'||d.t==='ell'){const [a,b]=[d.pts[0],d.pts[d.pts.length-1]];const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),ww=Math.abs(a[0]-b[0]),hh=Math.abs(a[1]-b[1]);
    const st=`fill="${col}" fill-opacity=".2" stroke="${col}" stroke-width="${w}" stroke-dasharray="${w*3} ${w*2}"${o}`;
    return `<g data-dw="${d.id}" class="dw${sel?' sel':''}">${d.t==='rect'?`<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="${w*2}" ${st}/>`:`<ellipse cx="${x+ww/2}" cy="${y+hh/2}" rx="${ww/2}" ry="${hh/2}" ${st}/>`}</g>`}
  if(d.t==='text')return '';
  const dash=d.t==='pass'?` stroke-dasharray="${w*3.2} ${w*2.2}"`:'';const head=d.t==='line'||d.t==='pen'?'':` marker-end="url(#ah${ci})"`;
  const path=dPath(d);
  return `<g data-dw="${d.id}" class="dw${sel?' sel':''}"${o}><path d="${path}" fill="none" stroke="transparent" stroke-width="${w*9}" stroke-linecap="round"/><path d="${path}" fill="none" stroke="${col}" stroke-width="${w*(d.t==='pen'?1.1:1.25)}" stroke-linecap="round" stroke-linejoin="round"${dash}${head}/></g>`}
function textSVG(d,sel,op){const R=bR();const [x,y]=toV(d.pts[0]);const o=op!=null?` opacity="${op}"`:'';
  return `<g data-dw="${d.id}" class="dw${sel?' sel':''}"${o}><text x="${x}" y="${y}" class="btx" style="font-size:${R*1.05}px" fill="${d.col||'#fff'}">${esc(d.txt||'')}</text></g>`}

/* fichas (en coordenadas de pantalla para que el texto no gire) */
function tokSVG(t,p,sel){const R=bR();const [x,y]=toV(p);const b=BD.b;const pl=t.pid?S.players[t.pid]:null;
  if(t.k==='ball')return `<g data-tk="${t.id}" class="tk${sel?' sel':''}" transform="translate(${x} ${y})"><circle r="${R*1.2}" fill="transparent"/><circle r="${R*.5}" fill="#fff" stroke="#111" stroke-width="${R*.09}"/><path d="M0 ${-R*.2}l${R*.19} ${R*.14}-${R*.07} ${R*.22}h-${R*.24}l-${R*.07}-${R*.22}z" fill="#111"/>${sel?`<circle r="${R*.85}" class="ring"/>`:''}</g>`;
  if(t.k==='cone')return `<g data-tk="${t.id}" class="tk${sel?' sel':''}" transform="translate(${x} ${y})"><circle r="${R*1.1}" fill="transparent"/><path d="M0 ${-R*.7}L${R*.6} ${R*.5}H${-R*.6}Z" fill="#ff7a00" stroke="#fff" stroke-width="${R*.08}"/>${sel?`<circle r="${R*.95}" class="ring"/>`:''}</g>`;
  const mine=t.k==='me',fill=t.gk?(mine?'#f5c400':'#2b2b2b'):t.k==='nt'?'#ffd400':mine?b.c1:b.c2;const light=/^#(f|e|d)/i.test(fill)&&fill!=='#d30005';const fg=light?'#111':'#fff';
  const num=mine&&pl?String(pl.num||''):String(t.n||'');const lab=mine?(pl?short(pl):''):(t.l||'');
  return `<g data-tk="${t.id}" class="tk${sel?' sel':''}" transform="translate(${x} ${y})"><circle r="${R*1.15}" fill="${fill}" stroke="${light?'#111':'#fff'}" stroke-width="${R*.12}"/><text class="bnum" y="${R*.04}" style="font-size:${R*1.12}px" fill="${fg}">${esc(num||'·')}</text>${lab?`<text class="blab" y="${R*2.15}" style="font-size:${R*.78}px">${esc(lab)}</text>`:''}${sel?`<circle r="${R*1.6}" class="ring"/>`:''}</g>`}

function bdViewBox(){const P=bdP(),m=3,rot=bdRot(),half=BD.half;
  if(!rot)return half?[P.L/2-m,-m,P.L/2+2*m,P.W+2*m]:[-m,-m,P.L+2*m,P.W+2*m];
  return half?[-m,-m,P.W+2*m,P.L/2+2*m]:[-m,-m,P.W+2*m,P.L+2*m]}
function bdSVG(exp,pos,drs,op){const P=bdP(),b=BD.b,vb=bdViewBox(),rot=bdRot();const f=bdFrame();pos=pos||f.p;drs=drs||f.d;
  const tf=rot?`matrix(0,-1,1,0,0,${P.L})`:'';
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" ${exp?`width="${vb[2]*24}" height="${vb[3]*24}"`:'id="bdsvg" role="img" aria-label="Pizarra táctica"'} preserveAspectRatio="xMidYMid meet">`;
  s+=`<defs>${BCOL.map((c,i)=>`<marker id="ah${i}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')}<style>.bnum{font-family:Anton,Impact,'Arial Narrow',sans-serif;text-anchor:middle;dominant-baseline:central}.blab{font-family:Archivo,Arial,sans-serif;font-weight:600;text-anchor:middle;dominant-baseline:central;fill:#fff;paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:.35px}.btx{font-family:Archivo,Arial,sans-serif;font-weight:600;text-anchor:middle;dominant-baseline:central;paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:.3px}.ring{fill:none;stroke:#fff;stroke-width:.35;stroke-dasharray:.9 .6}</style></defs>`;
  s+=`<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#1b6140"/>`;
  s+=`<g transform="${tf}">${pitchMarks()}`;
  for(const d of drs)if(d.t!=='text')s+=drawingSVG(d,!exp&&BD.sel===d.id,op);
  if(!exp)s+=`<g id="bdtmp">${BD.tmp&&BD.tmp.t!=='text'?drawingSVG(BD.tmp,false):''}</g><g id="bdrtmp">${BD.rtmp&&BD.rtmp.t!=='text'?drawingSVG(BD.rtmp,false,.8):''}</g>`;
  if(!exp&&BD.sel){const d=drs.find(x=>x.id===BD.sel);if(d&&['run','pass','drib','line'].includes(d.t)){const a=d.pts[0],z=d.pts[d.pts.length-1];const c=d.c||[(a[0]+z[0])/2,(a[1]+z[1])/2];s+=`<circle data-h="c" cx="${c[0]}" cy="${c[1]}" r="${bR()*.7}" class="hdl"/>`}}
  s+=`</g>`;
  for(const d of drs)if(d.t==='text')s+=textSVG(d,!exp&&BD.sel===d.id,op);
  const order=['cone','rv','nt','me','ball'];
  if(!exp)s+=`<g id="bdfx">${fxSVG()}</g>`;const A=!exp&&!BD.play?BD.anim:null;
  for(const t of [...b.tokens].sort((a,z)=>order.indexOf(a.k)-order.indexOf(z.k)))if(pos[t.id])s+=tokSVG(t,A&&A[t.id]&&A[t.id].fi===BD.fi?A[t.id].cur:pos[t.id],!exp&&BD.sel===t.id);
  return s+`</svg>`}

/* vista */
function bdIcon(k){const P={move:'<path d="M6 3l12 7-5 1.5L10.5 17z"/>',run:'<path d="M4 19L18 6"/><path d="M11 5h8v8"/>',pass:'<path d="M4 19L18 6" stroke-dasharray="3 3"/><path d="M11 5h8v8"/>',drib:'<path d="M3 17c2-3 4 1 6-2s4 1 6-2 2-2 3-3"/><path d="M13 6h6v6"/>',line:'<path d="M4 19L20 5"/>',rect:'<rect x="4" y="6" width="16" height="12" rx="2" stroke-dasharray="3 2"/>',ell:'<ellipse cx="12" cy="12" rx="8.5" ry="6" stroke-dasharray="3 2"/>',pen:'<path d="M4 20l4-1 10-10-3-3L5 16z"/>',text:'<path d="M5 6h14M12 6v13M9 19h6"/>',erase:'<path d="M8 20h12M4 15l9-9 6 6-7 7H8z"/>',undo:'<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12"/>',redo:'<path d="M15 7l5 5-5 5"/><path d="M20 12H10a6 6 0 0 0 0 12"/>',prev:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',stop:'<rect x="6" y="6" width="12" height="12" fill="currentColor"/>',full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',img:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 5 5 3-3 5 5"/>',rot:'<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>'};
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]||''}</svg>`}
function bdCtx(){const b=BD.b,f=bdFrame();if(!BD.sel)return `<span class="meta">${BD.tool==='move'?'Arrastra las fichas. Toca una ficha o un dibujo para editarlo.':BD.tool==='erase'?'Toca una ficha o un dibujo para quitarlo.':BD.tool==='text'?'Toca el campo donde quieras el texto.':'Arrastra sobre el campo para dibujar.'}</span>`;
  const t=b.tokens.find(x=>x.id===BD.sel);
  if(t){let h='';if(t.k==='me'){const on=new Set(b.tokens.filter(x=>x.k==='me'&&x.pid).map(x=>x.pid));h+=`<label class="vh" for="bd-swap">Jugador</label><select id="bd-swap" data-bd="swap"><option value="">Sin jugador${t.n?' (número '+esc(t.n)+')':''}</option>${players().filter(p=>p.status!=='baja').map(p=>`<option value="${p.id}" ${t.pid===p.id?'selected':''} ${on.has(p.id)&&t.pid!==p.id?'disabled':''}>${esc((p.num?p.num+'. ':'')+(p.nick||p.name))}</option>`).join('')}</select>`}
    else if(t.k==='rv'||t.k==='nt')h+=`<label class="vh" for="bd-num">Número</label><input type="text" id="bd-num" data-bd="num" value="${esc(t.n||'')}" maxlength="3" placeholder="Nº" style="width:64px"><label class="vh" for="bd-lab">Nombre</label><input type="text" id="bd-lab" data-bd="lab" value="${esc(t.l||'')}" maxlength="14" placeholder="Nombre (opcional)" style="width:150px">`;
    if(t.k==='me'||t.k==='rv')h+=`<button class="btn sm ${t.gk?'pri':''}" data-act="bdGk" aria-pressed="${!!t.gk}">Portero</button>`;
    return h+`<button class="btn sm dang" data-act="bdDel">Quitar</button>`}
  const d=f.d.find(x=>x.id===BD.sel);if(d)return `${d.t==='text'?`<label class="vh" for="bd-txt">Texto</label><input type="text" id="bd-txt" data-bd="txt" value="${esc(d.txt||'')}" maxlength="40" style="width:180px">`:''}<div class="bsw">${BCOL.map(c=>`<button class="sw ${d.col===c?'on':''}" style="--c:${c}" data-act="bdCol" data-v="${c}" aria-label="Color"></button>`).join('')}</div>${['run','pass','drib','line'].includes(d.t)?`<span class="meta">Arrastra el punto para curvar.</span>${d.c?'<button class="btn sm" data-act="bdStraight">Recta</button>':''}`:''}<button class="btn sm dang" data-act="bdDel">Quitar</button>`;
  return ''}
function bdBench(){const b=BD.b;const on=new Set(b.tokens.filter(t=>t.k==='me'&&t.pid).map(t=>t.pid));const ps=players().filter(p=>p.status!=='baja'&&!on.has(p.id));
  if(!players().length)return `<p class="meta">Mete jugadores en Plantilla para usarlos aquí.</p>`;
  if(!ps.length)return `<p class="meta">Todos tus jugadores están en el campo.</p>`;
  return `<div class="bench">${ps.map(p=>`<button class="bpl ${p.status&&p.status!=='ok'?'off':''}" data-act="bdAddP" data-id="${p.id}" title="${esc(STATUS[p.status||'ok'])}"><b>${esc(p.num||'·')}</b>${esc(p.nick||p.name)}</button>`).join('')}</div>`}
function bdRender(){const root=$('#bdroot');if(!root)return;root.dataset.on='1';
  const list=bdList();if(BD.id&&!S.boards[BD.id])bdOpen(null);if(!BD.id&&list.length)bdOpen(list[0].id);
  if(!BD.b){root.innerHTML=`<div class="frame"><div class="empty">${ic('pizarra',40)}<h3>Tu primera pizarra</h3><p>Sale con tu once más habitual colocado en el sistema que elijas. Luego mueves fichas, dibujas carreras y pases, y montas la jugada por pasos.</p><button class="btn pri" data-act="bdNew">Crear pizarra</button></div></div>`;return}
  const b=BD.b,fmtO=[[11,'Fútbol 11'],[8,'Fútbol 8'],[7,'Fútbol 7']];const ms=matches('all').filter(m=>Object.values(m.lineup||{}).some(r=>r.t));
  root.innerHTML=`<div class="bdtop"><label class="vh" for="bd-pick">Pizarra</label><select id="bd-pick" data-bd="pick">${list.map(x=>`<option value="${x.id}" ${x.id===BD.id?'selected':''}>${esc(x.name||'Sin nombre')}</option>`).join('')}</select><button class="btn sm" data-act="bdNew">Nueva</button><button class="btn sm" data-act="bdDup">Duplicar</button><button class="btn sm dang" data-act="bdDelBoard">Borrar</button><span class="bdlive" id="bdlive" hidden></span></div>
  <div class="bdgrid"><div class="bdmain">
    <div class="tools" role="toolbar" aria-label="Herramientas">${TOOLS.map(([k,l])=>`<button class="tl" data-act="bdTool" data-v="${k}" aria-pressed="${BD.tool===k}" title="${l}">${bdIcon(k)}<span>${l}</span></button>`).join('')}<span class="tsep"></span><div class="bsw">${BCOL.map(c=>`<button class="sw ${BD.col===c?'on':''}" style="--c:${c}" data-act="bdPen" data-v="${c}" aria-label="Color de dibujo"></button>`).join('')}</div><button class="tl" data-act="bdUndo" title="Deshacer (Ctrl+Z)" ${BD.hist.length?'':'disabled'}>${bdIcon('undo')}<span>Deshacer</span></button><button class="tl" data-act="bdRedo" title="Rehacer" ${BD.fut.length?'':'disabled'}>${bdIcon('redo')}<span>Rehacer</span></button></div>
    <div class="bctx" id="bdctx">${bdCtx()}</div>
    <div class="stage" id="bdstage"><div class="svgbox" id="bdbox">${bdSVG()}</div><div class="pres"><button class="ib" data-act="bdPrev" aria-label="Paso anterior">${bdIcon('prev')}</button><button class="ib" data-act="bdPlay" aria-label="Reproducir">${bdIcon('play')}</button><button class="ib" data-act="bdNext" aria-label="Paso siguiente">${bdIcon('next')}</button><span id="bdpf" class="pf"></span><button class="btn sm" data-act="bdFull">Salir</button></div></div>
    <div class="frames"><button class="ib" data-act="bdPlay" aria-label="${BD.play?'Parar':'Reproducir la jugada'}" ${b.frames.length<2?'disabled':''}>${bdIcon(BD.play?'stop':'play')}</button>${b.frames.map((_,i)=>`<button class="fr ${i===BD.fi?'on':''}" data-act="bdFrame" data-v="${i}" aria-label="Paso ${i+1}">${i+1}</button>`).join('')}<button class="btn sm" data-act="bdAddFrame">+ Paso</button>${b.frames.length>1?'<button class="btn sm ghost" data-act="bdDelFrame">Quitar paso</button>':''}<label class="vh" for="bd-spd">Velocidad</label><select id="bd-spd" data-bd="spd" class="spd">${[[.5,'Lento'],[1,'Normal'],[2,'Rápido']].map(([v,l])=>`<option value="${v}" ${BD.speed===v?'selected':''}>${l}</option>`).join('')}</select><span class="fsp"></span><button class="ib" data-act="bdRot" title="Girar el campo" aria-label="Girar el campo">${bdIcon('rot')}</button><button class="btn sm ${BD.half?'pri':''}" data-act="bdHalf" aria-pressed="${BD.half}">Medio campo</button><button class="ib" data-act="bdFull" title="Presentar a pantalla completa" aria-label="Presentar">${bdIcon('full')}</button><button class="ib" data-act="bdPng" title="Descargar imagen" aria-label="Descargar imagen">${bdIcon('img')}</button></div>
    <div class="adds"><span class="lbl">Añadir</span><button class="btn sm" data-act="bdAdd" data-v="rv"><i class="dot" style="background:${b.c2}"></i>Rival</button><button class="btn sm" data-act="bdAdd" data-v="nt"><i class="dot" style="background:#ffd400"></i>Comodín</button><button class="btn sm" data-act="bdAdd" data-v="ball"><i class="dot" style="background:#fff;box-shadow:inset 0 0 0 2px #111"></i>Balón</button><button class="btn sm" data-act="bdAdd" data-v="cone"><i class="dot tri"></i>Cono</button></div>
  </div><aside class="bdside">
    <section><h3 class="sub">Pizarra</h3><div class="field"><label for="bd-name">Nombre</label><input type="text" id="bd-name" data-bd="name" value="${esc(b.name||'')}" maxlength="60"></div>
      <div class="field"><label for="bd-fmt">Modalidad</label><select id="bd-fmt" data-bd="fmt">${fmtO.map(([v,l])=>`<option value="${v}" ${b.fmt===v?'selected':''}>${l}</option>`).join('')}</select></div></section>
    <section><h3 class="sub">Mi equipo</h3><div class="field"><label for="bd-sys">Sistema</label><select id="bd-sys" data-bd="sys">${SYS[b.fmt].map(x=>`<option ${b.sys===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="field"><label for="bd-from">Jugadores</label><select id="bd-from" data-bd="from"><option value="">Mi once más habitual</option>${ms.slice(0,30).map(m=>`<option value="${m.id}">Titulares contra ${esc(m.rival)}${m.j?' (J'+esc(m.j)+')':''}</option>`).join('')}<option value="__none">Sin nombres, solo números</option></select></div>
      <button class="btn sm pri" data-act="bdPlace">Colocar mi equipo</button>
      <div class="field" style="margin-top:14px"><span class="lbl">Color</span><div class="bsw">${TEAMC.map(c=>`<button class="sw ${b.c1===c?'on':''}" style="--c:${c}" data-act="bdTeamC" data-v="${c}" aria-label="Color de mi equipo"></button>`).join('')}</div></div></section>
    <section><h3 class="sub">Rival</h3><div class="field"><label for="bd-rsys">Sistema del rival</label><select id="bd-rsys" data-bd="rsys"><option value="">Sin rival</option>${SYS[b.fmt].map(x=>`<option ${b.rsys===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="field"><span class="lbl">Color</span><div class="bsw">${TEAMC.map(c=>`<button class="sw ${b.c2===c?'on':''}" style="--c:${c}" data-act="bdRivC" data-v="${c}" aria-label="Color del rival"></button>`).join('')}</div></div></section>
    <section><h3 class="sub">Banquillo</h3><p class="meta" style="margin-bottom:8px">Toca un jugador para sacarlo al campo. Para cambiar a uno que ya está, tócalo en el campo y elige otro.</p>${bdBench()}</section>
    <section><h3 class="sub">Notas</h3><label class="vh" for="bd-notes">Notas de la pizarra</label><textarea id="bd-notes" data-bd="notes" placeholder="Qué se trabaja, consignas…">${esc(b.notes||'')}</textarea></section>
  </aside></div>`;
  fixInputs(root);const pf=$('#bdpf');if(pf)pf.textContent=`Paso ${BD.fi+1} de ${b.frames.length}`;bdPeers()}
function bdDraw(){const box=$('#bdbox');if(!box){bdRender();return}box.innerHTML=bdSVG();const pf=$('#bdpf');if(pf&&BD.b)pf.textContent=`Paso ${BD.fi+1} de ${BD.b.frames.length}`;const c=$('#bdctx');if(c&&!(document.activeElement&&c.contains(document.activeElement)))c.innerHTML=bdCtx();
  const u=$('[data-act=bdUndo]'),r=$('[data-act=bdRedo]');if(u)u.disabled=!BD.hist.length;if(r)r.disabled=!BD.fut.length}
function bdMount(){const root=$('#bdroot');if(!root)return;if(root.dataset.on&&(BD.drag||bdPres()))return;if(!S.boards)S.boards={};
  if(BD.id&&S.boards[BD.id]&&!BD.dirty&&!BD.drag&&!BD.play&&JSON.stringify(S.boards[BD.id])!==JSON.stringify(BD.b)){BD.b=clone(S.boards[BD.id])}
  bdRender()}

/* puntero */
function bdDown(e){const svg=e.target.closest('#bdsvg');if(!svg||BD.play||!BD.b)return;e.preventDefault();const f=bdFrame(),b=BD.b;
  const v=svgPt(svg,e),p=toP(v);const tk=e.target.closest('[data-tk]'),dw=e.target.closest('[data-dw]'),hd=e.target.closest('[data-h]');
  svg.setPointerCapture(e.pointerId);
  if(BD.tool==='erase'){if(tk)mut(()=>delTok(tk.dataset.tk),true);else if(dw)mut(()=>{f.d=f.d.filter(d=>d.id!==dw.dataset.dw)});return}
  if(hd&&BD.sel){bdSnap();BD.drag={k:'h',moved:false};return}
  if(BD.tool==='move'){if(tk){const id=tk.dataset.tk;const q=f.p[id];bdSnap();BD.drag={k:'t',id,off:[q[0]-p[0],q[1]-p[1]],moved:false,was:BD.sel};BD.sel=id;bdDraw();return}
    if(dw){const id=dw.dataset.dw;bdSnap();BD.drag={k:'d',id,last:p,moved:false};BD.sel=id;bdDraw();return}
    if(BD.sel){BD.sel=null;bdDraw()}return}
  if(BD.tool==='text'){openDrawer({type:'bdText',p:clampP(p)});return}
  BD.sel=null;BD.tmp={id:'d'+bid(),t:BD.tool,col:BD.col,pts:[clampP(p),clampP(p)]};BD.drag={k:'n'};bdDraw()}
function bdMove(e){if(!BD.drag)return;const svg=$('#bdsvg');if(!svg)return;const p=toP(svgPt(svg,e)),f=bdFrame(),D=BD.drag;
  const now=performance.now(),go=now-(BD.rtAt||0)>33;if(go)BD.rtAt=now;
  if(D.k==='t'){const q=clampP([r1x(p[0]+D.off[0]),r1x(p[1]+D.off[1])]);const o=f.p[D.id]||q;if(Math.abs(q[0]-o[0])+Math.abs(q[1]-o[1])<.02)return;f.p[D.id]=q;D.moved=true;setTokPos(D.id,q);if(go)rtSend({k:'pos',b:BD.id,fi:BD.fi,id:D.id,p:q,n:userName()})}
  else if(D.k==='d'){const d=f.d.find(x=>x.id===D.id);if(!d)return;const dx=p[0]-D.last[0],dy=p[1]-D.last[1];if(Math.abs(dx)+Math.abs(dy)<.05)return;D.last=p;d.pts=d.pts.map(q=>[r1x(q[0]+dx),r1x(q[1]+dy)]);if(d.c)d.c=[r1x(d.c[0]+dx),r1x(d.c[1]+dy)];D.moved=true;bdDraw()}
  else if(D.k==='h'){const d=f.d.find(x=>x.id===BD.sel);if(!d)return;const a=d.pts[0],z=d.pts[d.pts.length-1];d.c=[r1x(2*p[0]-(a[0]+z[0])/2),r1x(2*p[1]-(a[1]+z[1])/2)];D.moved=true;bdDraw()}
  else if(D.k==='n'&&BD.tmp){const q=clampP(p);if(BD.tmp.t==='pen'){const l=BD.tmp.pts[BD.tmp.pts.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>.6)BD.tmp.pts.push([r1x(q[0]),r1x(q[1])])}else BD.tmp.pts[1]=[r1x(q[0]),r1x(q[1])];const g=$('#bdtmp');if(g)g.innerHTML=drawingSVG(BD.tmp,false);else bdDraw();if(go)rtSend({k:'tmp',b:BD.id,fi:BD.fi,d:BD.tmp})}}
function bdUp(){const D=BD.drag;if(!D)return;BD.drag=null;if(D.k==='n')rtSend({k:'tmp',b:BD.id,fi:BD.fi,d:null});if(D.k==='t'&&D.moved)rtSend({k:'pos',b:BD.id,fi:BD.fi,id:D.id,p:bdFrame().p[D.id],n:userName(),end:1});
  if(D.k==='n'){const d=BD.tmp;BD.tmp=null;if(d){const a=d.pts[0],z=d.pts[d.pts.length-1];const len=d.t==='pen'?d.pts.length:Math.hypot(a[0]-z[0],a[1]-z[1]);if(len>(d.t==='pen'?3:1.2)){mut(()=>{if(d.t==='pen')d.pts.push(z);else d.pts=[a,z];bdFrame().d.push(d)});BD.sel=['run','pass','drib','line'].includes(d.t)?d.id:null;bdDraw()}else bdDraw()}return}
  if(!D.moved){BD.hist.pop();bdDraw();return}
  bdSave();bdDraw()}
function delTok(id){const b=BD.b;b.tokens=b.tokens.filter(t=>t.id!==id);for(const f of b.frames)delete f.p[id];if(BD.sel===id)BD.sel=null}
function freeSpot(k){const P=bdP(),f=bdFrame();const taken=Object.values(f.p);const R=bR()*2.6;
  const base=k==='rv'?[P.L*.62,P.W*.5]:k==='ball'?[P.L/2,P.W/2]:k==='cone'?[P.L*.5,P.W*.3]:[P.L*.38,P.W*.5];
  for(let i=0;i<60;i++){const a=i*2.4,rr=i?R*Math.sqrt(i)*.8:0;const q=clampP([r1(base[0]+Math.cos(a)*rr),r1(base[1]+Math.sin(a)*rr)]);if(!taken.some(t=>Math.hypot(t[0]-q[0],t[1]-q[1])<R))return q}return base}

/* reproducir */
function bdPres(){const st=$('#bdstage');return !!(st&&(document.fullscreenElement===st||st.classList.contains('fake')))}
function bdUI(){if(bdPres())bdDraw();else bdRender()}
function bdPlay(remote){const b=BD.b;if(!b)return;if(BD.play){cancelAnimationFrame(BD.play.raf);BD.play=null;if(!remote)rtSend({k:'play',b:BD.id,on:false});bdUI();return}if(b.frames.length<2)return;
  if(!remote)rtSend({k:'play',b:BD.id,on:true,speed:BD.speed});BD.sel=null;BD.play={i:0,t0:performance.now(),raf:0};BD.fi=0;bdUI();
  const dur=()=>1500/BD.speed;const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  const step=now=>{const P=BD.play;if(!P)return;const box=$('#bdbox');if(!box){BD.play=null;return}let t=(now-P.t0)/dur();
    if(t>=1){P.i++;P.t0=now;t=0;if(P.i>=b.frames.length-1){BD.play=null;BD.fi=b.frames.length-1;bdUI();return}}
    const A=b.frames[P.i].p,Z=b.frames[P.i+1].p,e=ease(Math.min(1,t)),pos={};
    for(const id of new Set([...Object.keys(A),...Object.keys(Z)])){const a=A[id]||Z[id],z=Z[id]||A[id];pos[id]=[a[0]+(z[0]-a[0])*e,a[1]+(z[1]-a[1])*e]}
    box.innerHTML=bdSVG(false,pos,b.frames[P.i].d,Math.max(0,1-t*1.4).toFixed(2));const pf=$('#bdpf');if(pf)pf.textContent=`Paso ${P.i+1} → ${P.i+2} de ${b.frames.length}`;P.raf=requestAnimationFrame(step)};
  BD.play.raf=requestAnimationFrame(step)}

/* imagen */
async function bdPng(){const svg=bdSVG(true);const vb=bdViewBox();const w=Math.round(vb[2]*24),h=Math.round(vb[3]*24);
  const img=new Image();const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  try{await new Promise((ok,ko)=>{img.onload=ok;img.onerror=ko;img.src=url});const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(BD.b.name||'pizarra').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+(BD.b.frames.length>1?'-paso'+(BD.fi+1):'')+'.png';document.body.appendChild(a);a.click();a.remove();toast('Imagen descargada.')}
  catch(e){toast('No se ha podido crear la imagen.')}finally{URL.revokeObjectURL(url)}}

function bdRemote(m){if(!m||!m.k)return;
  if(m.k==='full'){if(!m.b||!m.board)return;RAW[m.b]=m.board;S.boards[m.b]=m.board;
    if(BD.id===m.b){if(BD.drag||BD.play)return;BD.b=clone(m.board);BD.dirty=false;BD.fi=Math.min(BD.fi,BD.b.frames.length-1);if(BD.sel&&!BD.b.tokens.some(t=>t.id===BD.sel)&&!bdFrame().d.some(d=>d.id===BD.sel))BD.sel=null;if(S.view==='pizarra')(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.bdside')?bdDraw():bdUI())}
    else if(S.view==='pizarra'&&!BD.drag&&!bdPres()){const o=$(`#bd-pick option[value="${m.b}"]`);if(!o)bdRender()}return}
  if(S.view!=='pizarra')return;
  if(m.k==='open'){if(bdPres()&&m.b!==BD.id&&S.boards[m.b]){bdOpen(m.b,true);bdDraw()}return}
  if(m.b!==BD.id||!BD.b)return;
  if(m.k==='pos'){if(BD.drag&&BD.drag.id===m.id)return;const f=BD.b.frames[m.fi];if(!f||!m.p)return;const prev=f.p[m.id];f.p[m.id]=m.p;if(m.fi!==BD.fi||BD.play)return;
    const a=BD.anim[m.id];if(a&&!a.tw){a.tgt=m.p;a.last=performance.now();a.end=!!m.end;a.n=m.n||a.n}else BD.anim[m.id]={fi:m.fi,cur:(a&&a.cur)||prev||m.p,tgt:m.p,last:performance.now(),end:!!m.end,n:m.n||'',trail:[]};bdAnimGo()}
  else if(m.k==='tmp'){BD.rtmp=m.d&&m.fi===BD.fi?m.d:null;if(BD.play)return;const g=$('#bdrtmp');if(g)g.innerHTML=BD.rtmp&&BD.rtmp.t!=='text'?drawingSVG(BD.rtmp,false,.8):'';else bdDraw()}
  else if(m.k==='fi'){if(BD.play)return;const old=bdFrame()?clone(bdFrame().p):null;BD.fi=Math.max(0,Math.min(m.fi,BD.b.frames.length-1));BD.sel=null;bdUI();if(old)bdTween(old)}
  else if(m.k==='play'){if(m.on){if(BD.play)bdPlay(true);BD.speed=m.speed||BD.speed;bdPlay(true)}else if(BD.play)bdPlay(true)}}
function setTokPos(id,p){const g=document.querySelector(`#bdsvg [data-tk="${id}"]`);if(!g)return;const [x,y]=toV(p);g.setAttribute('transform',`translate(${r1x(x)} ${r1x(y)})`)}
function fxSVG(){const A=BD.anim||{};const R=bR();let s='';
  for(const [id,a] of Object.entries(A)){if(a.tw||a.fi!==BD.fi)continue;const op=a.fade!=null?a.fade:1;if(op<=0)continue;
    if(a.trail.length>1){const pts=a.trail.map(q=>toV(q).map(r1x).join(',')).join(' ');s+=`<polyline points="${pts}" fill="none" stroke="#ffd400" stroke-opacity="${(.55*op).toFixed(2)}" stroke-width="${R*.32}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${R*.5} ${R*.45}"/>`}
    const [x,y]=toV(a.cur);s+=`<circle cx="${r1x(x)}" cy="${r1x(y)}" r="${R*1.75}" fill="#ffd400" fill-opacity="${(.18*op).toFixed(2)}" stroke="#ffd400" stroke-opacity="${(.95*op).toFixed(2)}" stroke-width="${R*.16}"/>`;
    if(a.n)s+=`<text x="${r1x(x)}" y="${r1x(y-R*2.35)}" class="btx" style="font-size:${R*.75}px" fill="#ffd400" opacity="${op.toFixed(2)}">${esc(a.n)}</text>`}
  return s}
function bdAnimGo(){if(!BD.raf){BD.animT=0;BD.raf=requestAnimationFrame(bdAnimStep)}}
function bdAnimStep(now){const A=BD.anim;const dt=Math.min(64,BD.animT?now-BD.animT:16);BD.animT=now;let alive=false;
  for(const id of Object.keys(A)){const a=A[id];if(a.fi!==BD.fi){delete A[id];continue}
    if(a.tw){const t=Math.min(1,(now-a.t0)/a.dur),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;a.cur=[a.from[0]+(a.tgt[0]-a.from[0])*e,a.from[1]+(a.tgt[1]-a.from[1])*e];setTokPos(id,a.cur);if(t>=1)delete A[id];else alive=true;continue}
    const k=1-Math.exp(-dt/55);a.cur=[a.cur[0]+(a.tgt[0]-a.cur[0])*k,a.cur[1]+(a.tgt[1]-a.cur[1])*k];setTokPos(id,a.cur);
    const l=a.trail[a.trail.length-1];if(!l||Math.hypot(l[0]-a.cur[0],l[1]-a.cur[1])>.5){a.trail.push(a.cur.slice());if(a.trail.length>18)a.trail.shift()}
    const near=Math.hypot(a.tgt[0]-a.cur[0],a.tgt[1]-a.cur[1])<.03,idle=now-a.last;
    if(near&&(a.end?idle>250:idle>1500)){a.fade=a.fade==null?1:a.fade-dt/350;if(a.fade<=0){delete A[id];continue}}else a.fade=null;
    alive=true}
  const fx=$('#bdfx');if(fx)fx.innerHTML=fxSVG();
  if(alive)BD.raf=requestAnimationFrame(bdAnimStep);else{BD.raf=0;BD.animT=0}}
function bdTween(old){if(!BD.b||BD.play)return;const f=bdFrame(),now=performance.now();let n=0;
  for(const [id,q] of Object.entries(f.p)){const o=old[id];if(!o||(Math.abs(o[0]-q[0])+Math.abs(o[1]-q[1])<.05))continue;BD.anim[id]={tw:1,fi:BD.fi,from:o,cur:o,tgt:q,t0:now,dur:450};setTokPos(id,o);n++}
  if(n)bdAnimGo()}
function bdPeers(){const el=$('#bdlive');if(!el)return;const n=RT.peers.filter(p=>p.v==='pizarra'&&p.b===BD.id).length;el.hidden=!n;el.innerHTML=n?`<i></i>En directo en ${n+1} pantallas`:''}
var BACT={
bdNew:()=>{bdFlush();const n=bdList().length+1;const id=gid('b_');const b=bdBlank('Pizarra '+n);BD.id=id;S.boards[id]=b;BD.fi=0;BD.sel=null;BD.hist=[];BD.fut=[];put(id,b);rtSend({k:'full',b:id,board:b});setTimeout(()=>{rtSend({k:'open',b:id});rtTrack()},0);bdRender();toast('Pizarra creada con tu once más habitual.')},
bdDup:()=>{bdFlush();const id=gid('b_');const b={...clone(BD.b),name:(BD.b.name||'Pizarra')+' (copia)',at:Date.now()};S.boards[id]=b;put(id,b);rtSend({k:'full',b:id,board:b});bdOpen(id);bdRender();toast('Pizarra duplicada.')},
bdDelBoard:()=>openDrawer({type:'bdDel'}),
bdDelGo:()=>{const id=BD.id;closeDrawer();bdOpen(null);delete S.boards[id];put(id,null);bdRender();toast('Pizarra borrada.')},
bdTool:b=>{BD.tool=b.dataset.v;BD.sel=null;$$('.tools .tl[data-v]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===BD.tool)));bdDraw()},
bdPen:b=>{BD.col=b.dataset.v;$$('.tools .sw').forEach(x=>x.classList.toggle('on',x.dataset.v===BD.col));if(BD.tool==='move'||BD.tool==='erase')ACT.bdTool({dataset:{v:'run'}})},
bdCol:b=>{const d=bdFrame().d.find(x=>x.id===BD.sel);if(d)mut(()=>{d.col=b.dataset.v})},
bdStraight:()=>{const d=bdFrame().d.find(x=>x.id===BD.sel);if(d)mut(()=>{delete d.c})},
bdDel:()=>{if(!BD.sel)return;const f=bdFrame();if(BD.b.tokens.some(t=>t.id===BD.sel))mut(()=>delTok(BD.sel),true);else mut(()=>{f.d=f.d.filter(d=>d.id!==BD.sel);BD.sel=null})},
bdGk:()=>{const t=BD.b.tokens.find(x=>x.id===BD.sel);if(t)mut(()=>{t.gk=!t.gk})},
bdUndo:()=>{if(!BD.hist.length)return;BD.fut.push(JSON.stringify(BD.b));BD.b=JSON.parse(BD.hist.pop());BD.sel=null;bdSave();bdRender()},
bdRedo:()=>{if(!BD.fut.length)return;BD.hist.push(JSON.stringify(BD.b));BD.b=JSON.parse(BD.fut.pop());BD.sel=null;bdSave();bdRender()},
bdFrame:b=>{if(BD.play)return;const old=clone(bdFrame().p);BD.fi=+b.dataset.v;BD.sel=null;rtSend({k:'fi',b:BD.id,fi:BD.fi});bdUI();bdTween(old)},
bdPrev:()=>{if(BD.play||!BD.b||BD.fi<=0)return;const old=clone(bdFrame().p);BD.fi--;BD.sel=null;rtSend({k:'fi',b:BD.id,fi:BD.fi});bdUI();bdTween(old)},
bdNext:()=>{if(BD.play||!BD.b||BD.fi>=BD.b.frames.length-1)return;const old=clone(bdFrame().p);BD.fi++;BD.sel=null;rtSend({k:'fi',b:BD.id,fi:BD.fi});bdUI();bdTween(old)},
bdAddFrame:()=>{if(BD.play)return;mut(()=>{const f=bdFrame();BD.b.frames.splice(BD.fi+1,0,{p:clone(f.p),d:[]});BD.fi++;BD.sel=null},true);setTimeout(()=>rtSend({k:'fi',b:BD.id,fi:BD.fi}),120)},
bdDelFrame:()=>{if(BD.b.frames.length<2)return;mut(()=>{BD.b.frames.splice(BD.fi,1);BD.fi=Math.max(0,BD.fi-1);BD.sel=null},true);setTimeout(()=>rtSend({k:'fi',b:BD.id,fi:BD.fi}),120)},
bdPlay:()=>bdPlay(),
bdRot:()=>{BD.rot=!bdRot();bdRender()},
bdHalf:()=>{BD.half=!BD.half;bdRender()},
bdFull:()=>{const st=$('#bdstage');if(!st)return;if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return}
  if(st.requestFullscreen)st.requestFullscreen().catch(()=>{st.classList.toggle('fake')});else st.classList.toggle('fake')},
bdPng:()=>bdPng(),
bdAdd:b=>{const k=b.dataset.v;mut(()=>{const B=BD.b;const id=k[0]+bid();const n=k==='rv'?String(B.tokens.filter(t=>t.k==='rv').length+1):k==='nt'?'C':'';B.tokens.push({id,k,n});const q=freeSpot(k);for(const f of B.frames)f.p[id]=q.slice();BD.sel=id},true)},
bdAddP:b=>{const pid=b.dataset.id;mut(()=>{const B=BD.b;const free=B.tokens.find(t=>t.k==='me'&&!t.pid);if(free){free.pid=pid;BD.sel=free.id;return}const id='m'+bid();B.tokens.push({id,k:'me',pid,gk:(S.players[pid]||{}).line==='POR'});const q=freeSpot('me');for(const f of B.frames)f.p[id]=q.slice();BD.sel=id},true)},
bdPlace:()=>{const v=($('#bd-from')||{}).value||'';const B=BD.b;mut(()=>{const pick=v==='__none'?sysSlots(B.sys,B.fmt).map(()=>null):v?lineupXI(S.matches[v]||{},B.fmt,B.sys):bestXI(B.fmt,B.sys);placeMine(pick,B.sys);BD.sel=null},true);toast('Equipo colocado en '+B.sys+'.')},
bdTeamC:b=>mut(()=>{BD.b.c1=b.dataset.v},true),
bdFromMatch:b=>{const m=S.matches[b.dataset.id];if(!m)return;bdFlush();const id=gid('b_');const B=bdBlank(`${m.rival||'Partido'}${m.j?' (J'+m.j+')':''}`);const fmt=B.fmt;
  const sys=m.sys&&/^\d(-\d){1,3}$/.test(m.sys)?m.sys:B.sys;placeMine(lineupXI(m,fmt,sys),sys);const lu=m.lineup||{};
  for(const t of B.tokens)if(t.k==='me'&&t.pid&&lu[t.pid]&&Array.isArray(lu[t.pid].xy))for(const f of B.frames)f.p[t.id]=lu[t.pid].xy.slice();
  BD.id=id;S.boards[id]=B;BD.fi=0;BD.sel=null;BD.hist=[];BD.fut=[];put(id,B);closeDrawer();goView('pizarra');toast('Alineación llevada a la pizarra.')},
bdRivC:b=>mut(()=>{BD.b.c2=b.dataset.v},true)};

DRAWERS.bdText=()=>({t:'Texto en la pizarra',b:`<div class="field"><label for="bt-t">Texto</label><input type="text" id="bt-t" maxlength="40"></div><div class="bsw">${BCOL.map(c=>`<button type="button" class="sw ${BD.col===c?'on':''}" style="--c:${c}" data-act="bdPen" data-v="${c}" aria-label="Color"></button>`).join('')}</div>`,f:`<div class="acts"><button class="btn pri" data-act="bdTextOk">Poner texto</button><button class="btn" data-act="close">Cancelar</button></div>`});
DRAWERS.bdDel=()=>({t:'Borrar pizarra',b:`<p>Se borra “${esc(BD.b&&BD.b.name||'')}” con todos sus pasos y dibujos. No se puede deshacer.</p>`,f:`<div class="confirm" role="alert"><span>¿Borrar esta pizarra?</span><div class="acts"><button class="btn dangf" data-act="bdDelGo">Borrar pizarra</button><button class="btn" data-act="close">Cancelar</button></div></div>`});
BACT.bdTextOk=()=>{const t=$('#bt-t').value.trim();const p=dr.p;closeDrawer();if(!t)return;mut(()=>{const d={id:'d'+bid(),t:'text',col:BD.col,txt:t,pts:[p]};bdFrame().d.push(d);BD.sel=d.id})};
Object.assign(ACT,BACT);

document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#bdsvg'))bdDown(e)});
document.addEventListener('pointermove',e=>{if(BD.drag)bdMove(e)});
document.addEventListener('pointerup',bdUp);document.addEventListener('pointercancel',bdUp);
document.addEventListener('input',e=>{const t=e.target,k=t.dataset&&t.dataset.bd;if(!k||!BD.b)return;const B=BD.b;
  if(k==='name'){B.name=t.value;bdSave();const o=$(`#bd-pick option[value="${BD.id}"]`);if(o)o.textContent=t.value||'Sin nombre'}
  else if(k==='notes'){B.notes=t.value;bdSave()}
  else if(k==='num'||k==='lab'||k==='txt'){const x=k==='txt'?bdFrame().d.find(d=>d.id===BD.sel):B.tokens.find(q=>q.id===BD.sel);if(!x)return;if(!t.dataset.snap){bdSnap();t.dataset.snap='1'}x[k==='num'?'n':k==='lab'?'l':'txt']=t.value;bdSave();const box=$('#bdbox');if(box)box.innerHTML=bdSVG()}});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.bd;if(!k||!BD.b)return;const B=BD.b;
  if(k==='pick'){bdOpen(t.value);bdRender();bdPeers()}
  else if(k==='spd')BD.speed=+t.value;
  else if(k==='swap'){const x=B.tokens.find(q=>q.id===BD.sel);if(x)mut(()=>{x.pid=t.value||null;if(x.pid)x.gk=(S.players[x.pid]||{}).line==='POR'||x.gk},true)}
  else if(k==='sys'){mut(()=>{const pick=sysSlots(t.value,B.fmt).map(()=>null);const mine=B.tokens.filter(q=>q.k==='me');const slots=sysSlots(t.value,B.fmt);const byLine=l=>mine.filter(q=>q.pid&&(S.players[q.pid]||{}).line===l);const used=new Set();
      slots.forEach((s,i)=>{const c=byLine(s.line).find(q=>!used.has(q.pid));if(c){used.add(c.pid);pick[i]=c.pid}});slots.forEach((s,i)=>{if(pick[i])return;const c=mine.find(q=>q.pid&&!used.has(q.pid));if(c){used.add(c.pid);pick[i]=c.pid}});placeMine(pick,t.value)},true)}
  else if(k==='rsys')mut(()=>placeRival(t.value),true)
  else if(k==='fmt'){const f=+t.value;if(f===B.fmt)return;mut(()=>{const P0=PITCH[B.fmt],P1=PITCH[f];for(const fr of B.frames)for(const id in fr.p)fr.p[id]=[r1(fr.p[id][0]*P1.L/P0.L),r1(fr.p[id][1]*P1.W/P0.W)];for(const fr of B.frames)for(const d of fr.d){d.pts=d.pts.map(q=>[r1x(q[0]*P1.L/P0.L),r1x(q[1]*P1.W/P0.W)]);if(d.c)d.c=[r1x(d.c[0]*P1.L/P0.L),r1x(d.c[1]*P1.W/P0.W)]}
      B.fmt=f;if(!SYS[f].includes(B.sys)){B.sys=SYS[f][0];placeMine(bestXI(f,B.sys),B.sys)}if(B.rsys&&!SYS[f].includes(B.rsys))placeRival(SYS[f][0])},true)}});
document.addEventListener('keydown',e=>{if(S.view!=='pizarra'||dr||!BD.b)return;const tag=document.activeElement&&document.activeElement.tagName;if(/INPUT|TEXTAREA|SELECT/.test(tag))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?ACT.bdRedo():ACT.bdUndo()}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();ACT.bdRedo()}
  else if((e.key==='Delete'||e.key==='Backspace')&&BD.sel){e.preventDefault();ACT.bdDel()}
  else if(e.key==='Escape'&&BD.sel){BD.sel=null;bdDraw()}
  else if(bdPres()&&(e.key==='ArrowRight'||e.key==='PageDown')){e.preventDefault();ACT.bdNext()}else if(bdPres()&&(e.key==='ArrowLeft'||e.key==='PageUp')){e.preventDefault();ACT.bdPrev()}else if(bdPres()&&e.key===' '){e.preventDefault();bdPlay()}});
document.addEventListener('fullscreenchange',()=>{const st=$('#bdstage');if(st)st.classList.toggle('isfull',!!document.fullscreenElement);if(!document.fullscreenElement&&S.view==='pizarra')bdRender()});
window.addEventListener('beforeunload',bdFlush);

/* ---------- alineación arrastrable en el partido ---------- */
var LE={sel:null,drag:null};
function leFmt(){const f=+cfg().format;return [11,8,7].includes(f)?f:11}
function leP(){return PITCH[leFmt()]}
function leRot(){return narrow()}
function leV(p){const P=leP();return leRot()?[p[1],P.L-p[0]]:[p[0],p[1]]}
function leInv(v){const P=leP();return leRot()?[P.L-v[1],v[0]]:[v[0],v[1]]}
function leR(){return Math.max(1.4,leP().W*.036)}
function leTit(){const lu=dr.d.lineup;return players().filter(p=>lu[p.id]&&lu[p.id].t)}
function leSys(){const fmt=leFmt();if(dr.d.sys&&/^\d(-\d){1,3}$/.test(dr.d.sys))return dr.d.sys;const st=leTit();const c={DEF:0,MED:0,DEL:0};let gk=0,x=0;for(const p of st){if(p.line==='POR')gk++;else if(c[p.line]!=null)c[p.line]++;else x++}
  const out=st.length-Math.min(gk,1);if(st.length>=fmt-1&&c.DEF&&c.DEL&&c.DEF+c.MED+x+c.DEL===out)return `${c.DEF}-${c.MED+x}-${c.DEL}`;return SYS[fmt][0]}
function leFree(){const P=leP(),lu=dr.d.lineup;const taken=leTit().map(p=>lu[p.id].xy).filter(Boolean);const R=leR()*2.6;
  for(let i=0;i<80;i++){const a=i*2.4,rr=i?R*Math.sqrt(i)*.8:0;const q=[r1(P.L*.3+Math.cos(a)*rr),r1(P.W*.5+Math.sin(a)*rr)];if(q[0]>1&&q[0]<P.L/2&&q[1]>1&&q[1]<P.W-1&&!taken.some(t=>Math.hypot(t[0]-q[0],t[1]-q[1])<R))return q}return [P.L*.3,P.W*.5]}
function leLayout(force){const lu=dr.d.lineup,fmt=leFmt();const st=leTit();if(force)for(const p of st)delete lu[p.id].xy;
  const slots=sysSlots(leSys(),fmt,false,true);const taken=st.filter(p=>lu[p.id].xy).map(p=>lu[p.id].xy);const free=slots.filter(s=>!taken.some(q=>Math.hypot(q[0]-s.p[0],q[1]-s.p[1])<4));
  const order=[...st].sort((a,b)=>(a.line==='POR'?0:1)-(b.line==='POR'?0:1));
  for(const p of order){if(lu[p.id].xy)continue;let i=free.findIndex(s=>s.line===p.line);if(i<0)i=free.findIndex(s=>p.line==='POR'?true:s.line!=='POR');const s=i>=0?free.splice(i,1)[0]:null;lu[p.id].xy=s?s.p.slice():leFree()}}
function leSVG(){const P=leP(),rot=leRot(),m=2.5,R=leR();const vb=rot?[-m,-m,P.W+2*m,P.L+2*m]:[-m,-m,P.L+2*m,P.W+2*m];const lu=dr.d.lineup;
  let s=`<svg id="lesvg" viewBox="${vb.join(' ')}" role="img" aria-label="Alineación: arrastra a los jugadores" preserveAspectRatio="xMidYMid meet"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#1b6140"/><g transform="${rot?`matrix(0,-1,1,0,0,${P.L})`:''}">${pitchMarks(P)}</g>`;
  for(const p of leTit()){const xy=lu[p.id].xy;if(!xy)continue;const [x,y]=leV(xy);const gk=p.line==='POR';const sel=LE.sel===p.id;
    s+=`<g data-le="${p.id}" class="tk${sel?' sel':''}" transform="translate(${r1x(x)} ${r1x(y)})"><circle r="${R*1.25}" fill="${gk?'#f5c400':'#111'}" stroke="${gk?'#111':'#fff'}" stroke-width="${R*.12}"/><text class="bnum" y="${R*.04}" style="font-size:${R*1.15}px" fill="${gk?'#111':'#fff'}">${esc(p.num||'·')}</text><text class="blab" y="${R*2.2}" style="font-size:${R*.8}px">${esc(short(p))}</text>${sel?`<circle r="${R*1.75}" fill="none" stroke="#ffd400" stroke-width="${R*.18}"/>`:''}</g>`}
  return s+`<style>#lesvg .bnum{font-family:Anton,Impact,'Arial Narrow',sans-serif;text-anchor:middle;dominant-baseline:central}#lesvg .blab{font-family:Archivo,Arial,sans-serif;font-weight:600;text-anchor:middle;dominant-baseline:central;fill:#fff;paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:.35px}</style></svg>`}
function leHTML(){if(!dr||!dr.d)return '';leLayout();const lu=dr.d.lineup,fmt=leFmt();const st=leTit();const ps=players();
  const bench=ps.filter(p=>lu[p.id]&&lu[p.id].c&&!lu[p.id].t),out=ps.filter(p=>!(lu[p.id]&&lu[p.id].c)&&p.status!=='baja');const sys=leSys();
  const chip=(p,cls,act)=>`<button type="button" class="bpl ${cls}" ${act?`data-act="${act}" data-id="${p.id}"`:`data-lechip="${p.id}"`} title="${esc(p.nick||p.name)}${p.status&&p.status!=='ok'?' ('+esc(STATUS[p.status])+')':''}"><b>${esc(p.num||'·')}</b>${esc(short(p))}${p.status&&p.status!=='ok'?` <span class="st ${p.status}"><span class="vh">${STATUS[p.status]}</span></span>`:''}</button>`;
  return `<div class="lehead"><div><h3>Alineación</h3><p class="sec">${st.length} de ${fmt} titulares${st.length>fmt?' <b class="warn">(sobran '+(st.length-fmt)+')</b>':''} · ${st.length+bench.length} convocados</p></div><div class="acts"><label class="vh" for="le-sys">Sistema</label><select id="le-sys" data-le-sys>${[...new Set([sys,...SYS[fmt]])].map(x=>`<option ${x===sys?'selected':''}>${x}</option>`).join('')}</select><button type="button" class="btn sm" data-act="leAuto">Colocar en el sistema</button></div></div>
  <div class="lestage">${leSVG()}</div>
  <p class="meta lehint">${LE.sel?'Toca otro jugador del campo para cambiarlos de sitio, o uno del banquillo para hacer el cambio.':'Arrastra a los jugadores por el campo. Saca uno del banquillo arrastrándolo al campo (o tócalo). Para mandar a uno al banquillo, arrástralo fuera del campo.'}</p>
  <div class="lebench" id="lebench"><span class="lbl">Banquillo</span>${bench.length?`<div class="bench">${bench.map(p=>chip(p,'')).join('')}</div>`:'<p class="meta">Nadie en el banquillo.</p>'}</div>
  ${out.length?`<div class="lebench"><span class="lbl">Sin convocar</span><div class="bench">${out.map(p=>chip(p,'off','leConv')).join('')}</div></div>`:''}`}
function leRender(){const box=$('#lebox');if(box)box.innerHTML=leHTML()}
function leRow(pid){const r=dr.d.lineup[pid]||{};const row=$('#lr-'+pid);if(!row)return;const q=k=>row.querySelector(`[data-k="${k}"]`);
  q('c').checked=!!r.c;q('t').checked=!!r.t;const mi=q('min');if(mi&&r.min!=null&&String(mi.value)!==String(r.min))mi.value=r.min;row.classList.toggle('off',!r.c);const el=$('#mtot');if(el)el.innerHTML=minTot()}
function leChanged(...pids){dr.dirty=true;for(const p of pids)if(p)leRow(p);leRender()}
function leStart(pid,xy){const r=dr.d.lineup[pid]||(dr.d.lineup[pid]={});r.c=true;r.t=true;if(!num(r.min))r.min=num(dr.d.dur)||cfg().dur;r.xy=xy?xy.slice():null;if(!r.xy){delete r.xy;leLayout()}}
function leBench(pid){const r=dr.d.lineup[pid];if(!r)return;r.t=false;delete r.xy;if(num(r.min)===(num(dr.d.dur)||cfg().dur))r.min=''}
function leAt(v){const lu=dr.d.lineup,R=leR();let best=null,bd=R*1.6;for(const p of leTit()){const xy=lu[p.id].xy;if(!xy)continue;const [x,y]=leV(xy);const d=Math.hypot(x-v[0],y-v[1]);if(d<bd){bd=d;best=p.id}}return best}
function leInPitch(e){const svg=$('#lesvg');if(!svg)return false;const r=svg.getBoundingClientRect();return e.clientX>=r.left-6&&e.clientX<=r.right+6&&e.clientY>=r.top-6&&e.clientY<=r.bottom+6}
function leDown(e){const tok=e.target.closest&&e.target.closest('#lesvg [data-le]'),chip=e.target.closest&&e.target.closest('[data-lechip]');if(!tok&&!chip)return;
  if(tok)e.preventDefault();LE.drag={k:tok?'tok':'chip',pid:(tok||chip).dataset[tok?'le':'lechip'],x0:e.clientX,y0:e.clientY,moved:false,el:tok||chip};}
function leMove(e){const D=LE.drag;if(!D)return;if(!D.moved){if(Math.hypot(e.clientX-D.x0,e.clientY-D.y0)<7)return;D.moved=true;
    if(D.k==='chip'){const g=D.el.cloneNode(true);g.classList.add('leghost');g.removeAttribute('data-lechip');document.body.appendChild(g);D.ghost=g;D.el.classList.add('dragging')}}
  e.preventDefault();
  if(D.k==='tok'){const svg=$('#lesvg');const g=svg&&svg.querySelector(`[data-le="${D.pid}"]`);if(!g)return;const v=svgPt(svg,e);g.setAttribute('transform',`translate(${r1x(v[0])} ${r1x(v[1])})`);g.classList.toggle('out',!leInPitch(e)||e.clientY>svg.getBoundingClientRect().bottom-2)}
  else if(D.ghost){D.ghost.style.left=e.clientX+'px';D.ghost.style.top=e.clientY+'px';const svg=$('#lesvg');if(svg)svg.classList.toggle('drop',leInPitch(e))}}
function leUp(e){const D=LE.drag;if(!D)return;LE.drag=null;if(D.ghost)D.ghost.remove();if(D.el)D.el.classList.remove('dragging');const svg=$('#lesvg');if(svg)svg.classList.remove('drop');const lu=dr&&dr.d&&dr.d.lineup;if(!lu)return;
  if(D.k==='tok'){
    if(!D.moved){if(LE.sel&&LE.sel!==D.pid){const a=lu[LE.sel],b=lu[D.pid];[a.xy,b.xy]=[b.xy,a.xy];LE.sel=null;leChanged()}else{LE.sel=LE.sel===D.pid?null:D.pid;leRender()}return}
    if(!svg)return;if(!leInPitch(e)){leBench(D.pid);LE.sel=null;leChanged(D.pid);return}
    const P=leP();const q=leInv(svgPt(svg,e));lu[D.pid].xy=[r1(Math.min(P.L,Math.max(0,q[0]))),r1(Math.min(P.W,Math.max(0,q[1])))];leChanged();return}
  // ficha del banquillo
  if(!D.moved){if(LE.sel){const out=LE.sel,xy=lu[out]&&lu[out].xy;leBench(out);leStart(D.pid,xy);LE.sel=null;leChanged(out,D.pid);toast(`Cambio: entra ${short(S.players[D.pid])}, sale ${short(S.players[out])}.`)}else{leStart(D.pid);leChanged(D.pid)}return}
  if(!svg||!leInPitch(e))return;const v=svgPt(svg,e),hit=leAt(v);const P=leP();const q=leInv(v);const xy=[r1(Math.min(P.L,Math.max(0,q[0]))),r1(Math.min(P.W,Math.max(0,q[1])))];
  if(hit){const hx=lu[hit].xy;leBench(hit);leStart(D.pid,hx);LE.sel=null;leChanged(hit,D.pid);toast(`Cambio: entra ${short(S.players[D.pid])}, sale ${short(S.players[hit])}.`)}else{leStart(D.pid,xy);leChanged(D.pid)}}
Object.assign(ACT,{
leAuto:()=>{if(!dr||!dr.d)return;dr.d.sys=$('#le-sys')?$('#le-sys').value:dr.d.sys;leLayout(true);LE.sel=null;leChanged()},
leConv:b=>{const pid=b.dataset.id;const r=dr.d.lineup[pid]||(dr.d.lineup[pid]={});r.c=true;leChanged(pid)}});
document.addEventListener('pointerdown',e=>{if(dr&&dr.type==='mform'&&e.target.closest&&e.target.closest('#lebox'))leDown(e)});
document.addEventListener('pointermove',e=>{if(LE.drag)leMove(e)},{passive:false});
document.addEventListener('pointerup',e=>{if(LE.drag)leUp(e)});document.addEventListener('pointercancel',()=>{if(LE.drag){if(LE.drag.ghost)LE.drag.ghost.remove();LE.drag=null;leRender()}});
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-le-sys]')&&dr&&dr.d){dr.d.sys=e.target.value;leLayout(true);LE.sel=null;leChanged()}});
