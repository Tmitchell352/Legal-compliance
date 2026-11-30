// ---------- BROADCAST: sideline-camera field renderer for live games ----------
// Inlined by build.py inside the UI block (so it shares S, LV, esc, ab, depth, …).
// World coordinates are in yards: X runs 0..100 goal line to goal line (left end zone -10..0 is the
// home end zone, right 100..110 the away one), Z runs 0 (near sideline) .. 53.3 (far sideline), Y is height.
// Home offense (pos 0) attacks toward X=0; away offense (pos 1) attacks toward X=100.
// Each log entry becomes a scene: waypoint tracks for 22 players and the ball, plus timed events.
// Scene time runs on BC.clock, which only advances while the live game is unpaused (× speed).
const BC=(()=>{
const FW=53.3,MID=FW/2,HASH=[23.6,29.7];
const OFFR=['QB','RB','WR1','WR2','WR3','TE','LT','LG','C','RG','RT'];
const DEFR=['DE1','DT1','DT2','DE2','LB1','LB2','LB3','CB1','CB2','S1','S2'];
const rnd=(a,b)=>a+Math.random()*(b-a);
const clampZ=z=>Math.max(1.2,Math.min(FW-1.2,z));
const Xof=(yl,pos)=>pos===0?100-yl:yl;
const dirOf=pos=>pos===0?-1:1;
const sn=p=>p&&p.name?p.name.split(' ')[0][0]+'. '+p.name.split(' ').slice(1).join(' '):'';
const reduce=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const hexRgb=h=>{h=String(h||'#777').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0;return [(n>>16)&255,(n>>8)&255,n&255]};
const lum=h=>{const [r,g,b]=hexRgb(h);return (r*.299+g*.587+b*.114)/255};
const shade=(h,f)=>{const [r,g,b]=hexRgb(h);const m=v=>Math.round(Math.max(0,Math.min(255,f<0?v*(1+f):v+(255-v)*f)));return `rgb(${m(r)},${m(g)},${m(b)})`};
const hashN=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};

const B={cv:null,cx:null,W:0,H:0,dpr:1,raf:0,last:0,clock:0,wall:0,q:[],
  camX:50,camT:50,zoom:1,zoomT:1,shake:0,sc:null,act:[[],[]],ballP:{x:50,z:MID,h:0},parts:[],crowd:[],hype:.25,hypeT:.25,
  rp:null,lastPlay:null,rc:{x:50,z:MID,ix:0},_tS:0,wx:'Clear',night:false,g:null,col:[],uni:[],ribbon:'',ribbonCol:null,ribbonT:0,flashes:[],flagP:null,glow:null,wxP:[],ballZ:MID,lastPos:0,ro:null};

// ---- uniforms: home wears its colour, away wears white with colour trim (real broadcast look) ----
function uniforms(g){const H=S.teams[g.h],A=S.teams[g.a];
  const home={jer:H.col,num:lum(H.col)>.6?'#111':'#fff',hel:shade(H.col,-.25),pant:'#e9e9e4',trim:'#fff'};
  const away={jer:'#f4f4f0',num:A.col,hel:A.col,pant:lum(A.col)>.7?shade(A.col,-.4):A.col,trim:A.col};
  return [home,away]}
function unitFor(tid,kind){const d=depth(tid);const pk=(a,i)=>(a&&a[i])||null;
  if(kind==='off')return [pk(d.QB,0),pk(d.RB,0),pk(d.WR,0),pk(d.WR,1),pk(d.WR,2),pk(d.TE,0),pk(d.OL,0),pk(d.OL,1),pk(d.OL,2),pk(d.OL,3),pk(d.OL,4)];
  return [pk(d.DL,0),pk(d.DL,1),pk(d.DL,2),pk(d.DL,3),pk(d.LB,0),pk(d.LB,1),pk(d.LB,2),pk(d.CB,0),pk(d.CB,1),pk(d.S,0),pk(d.S,1)]}

function mount(host,g){stop();B.g=g;B.prevPlayPos=null;B.clock=0;B.q=[];B.sc=null;B.lastPlay=null;B.parts=[];B.flashes=[];B.flagP=null;B.glow=null;B.shake=0;
  B.wx=g.wx||'Clear';const hn=hashN(g.gid);B.night=!!g.po||hn%3===0||B.wx==='Snow';
  B.col=[S.teams[g.h].col,S.teams[g.a].col];B.uni=uniforms(g);B.ribbon=(S.teams[g.h].city+' '+S.teams[g.h].name).toUpperCase();B.ribbonCol=null;
  host.innerHTML='';const cv=document.createElement('canvas');cv.addEventListener('pointerdown',pickAt);cv.setAttribute('role','img');cv.setAttribute('aria-label','Animated field view of the live game');host.appendChild(cv);B.cv=cv;B.cx=cv.getContext('2d');
  // crowd on the far stands: world points (x, row) with team-heavy colours
  B.crowd=[];const pal=[B.col[0],B.col[0],B.col[0],'#f2f2f2',shade(B.col[0],-.4),'#2a2f3a',B.col[1]];
  for(let x=-34;x<=134;x+=.62)for(let r=0;r<14;r++){if(Math.random()<.12)continue;B.crowd.push({x:x+rnd(-.25,.25),r:r+rnd(0,.4),c:pal[(Math.random()*pal.length)|0],ph:rnd(0,6.28),sp:rnd(5,9)})}
  // weather particles in screen space
  B.wxP=[];const n=B.wx==='Snow'?160:B.wx==='Rain'?140:B.wx==='Windy'?26:0;for(let i=0;i<n;i++)B.wxP.push({x:Math.random(),y:Math.random(),s:rnd(.6,1.4)});
  // players
  B.act=[0,1].map(side=>Array.from({length:11},(_,i)=>({side,i,role:'',num:0,pid:-1,name:'',x:50,z:MID,tr:null,down:null,jump:null,face:1,step:0,lx:50,lz:MID})));
  B.camX=B.camT=50;B.zoom=B.zoomT=.8;resize();B.wall=performance.now();B.last=B.wall;B.raf=requestAnimationFrame(loop)}
function stop(){if(B.raf)cancelAnimationFrame(B.raf);B.raf=0;B.q=[];B.rp=null}
function resize(){if(!B.cv)return;const w=B.cv.parentElement.clientWidth||360,h=Math.round(Math.max(230,Math.min(560,w*.68)));B.dpr=Math.min(2,window.devicePixelRatio||1);
  if(B.W!==w||B.H!==h){B.W=w;B.H=h;B.cv.width=Math.round(w*B.dpr);B.cv.height=Math.round(h*B.dpr);B.cv.style.width=w+'px';B.cv.style.height=h+'px'}}

// ---- timing ----
function after(sec,fn){B.q.push({at:B.clock+sec,fn})}
function clearQ(){B.q=[]}
function loop(ts){if(!B.raf)return;const dtR=Math.min(.05,(ts-B.last)/1000);B.last=ts;
  const run=LV&&!LV.paused,sp=LV?LV.speed:1,dt=run?dtR*sp:0;B.clock+=dt;
  if(run){const due=B.q.filter(x=>x.at<=B.clock);if(due.length){B.q=B.q.filter(x=>x.at>B.clock);for(const x of due)try{x.fn()}catch(e){console.error(e)}}}
  if(!B.raf)return;
  if(B.rp&&B.clock>=B.rp.endAt)endReplay(true);
  if(B.sc&&!B.rp){const st=B.clock-B.sc.t0;for(const ev of B.sc.ev)if(!ev.done&&st>=ev.t){ev.done=true;try{ev.fn()}catch(e){console.error(e)}}}
  update(dt,dtR);try{draw(dtR)}catch(e){console.error(e)}
  B.raf=requestAnimationFrame(loop)}

// ---- track helpers ----
const posAt=(a,t)=>{const tr=a.tr;if(!tr||!tr.length)return [a.x,a.z];if(t<=tr[0][0])return [tr[0][1],tr[0][2]];
  for(let i=1;i<tr.length;i++){const b=tr[i];if(t<=b[0]){const p=tr[i-1],u=(t-p[0])/Math.max(1e-6,b[0]-p[0]),e=b[3]?u*u*(3-2*u):u;return [p[1]+(b[1]-p[1])*e,p[2]+(b[2]-p[2])*e]}}
  const l=tr[tr.length-1];return [l[1],l[2]]};
const ballAt=(sc,t)=>{const sg=sc&&sc.ball;if(!sg||!sg.length)return B.ballP;let s=sg[0];for(const x of sg){if(t>=x.t0)s=x}
  if(s.hold){const [x,z]=posAt(s.hold,t);return {x:x+(s.hold.face||1)*.25,z:z-.2,h:s.h??1.15,held:s.hold}}
  if(s.fly){const [x0,z0,h0,x1,z1,h1,pk]=s.fly,u=Math.max(0,Math.min(1,(t-s.t0)/Math.max(.01,s.t1-s.t0)));return {x:x0+(x1-x0)*u,z:z0+(z1-z0)*u,h:h0+(h1-h0)*u+4*pk*u*(1-u),spin:u}}
  return {x:s.at[0],z:s.at[1],h:s.at[2]||0}};

// ---- formations: a = yards downfield from the LOS (toward the defense), b = z ----
function offForm(X0,dir,bz,kind){const o={};const at=(r,a,z)=>o[r]=[X0+dir*a,clampZ(z)];
  if(kind==='kneel'){at('QB',-1.2,bz);at('RB',-5,bz)}else{at('QB',-4.2,bz);at('RB',-6.6,bz+.4)}
  at('WR1',-1,Math.min(9,bz-12));at('WR2',-1,Math.max(FW-9,bz+12));at('WR3',-1.4,bz-7.5);at('TE',-1,bz+4.1);
  ['LT','LG','C','RG','RT'].forEach((r,i)=>at(r,-.75,bz+(i-2)*1.3));return o}
function defForm(X0,dir,bz,dc,off){const o={};const at=(r,a,z)=>o[r]=[X0+dir*a,clampZ(z)];
  const lb=dc==='blitz'?2.2:dc==='dime'?7:dc==='box'?3.4:4.8;const sd=dc==='dime'?15:dc==='box'?9:12.5;
  at('DE1',1,bz-3.9);at('DT1',1,bz-1.2);at('DT2',1,bz+1.2);at('DE2',1,bz+3.9);at('LB1',lb,bz-4.6);at('LB2',lb+.4,bz);at('LB3',lb,bz+4.6);
  at('CB1',6.5,off.WR1[1]);at('CB2',6.5,off.WR2[1]);at('S1',sd,dc==='box'?bz-5:bz-8.5);at('S2',sd,dc==='box'?off.WR3[1]:bz+8.5);return o}

// assign roles / numbers to each side for the possession
function cast(pos,special){const g=B.g;for(const side of [0,1]){const tid=side===0?g.h:g.a,kind=side===pos?'off':'def';const unit=unitFor(tid,kind),roles=kind==='off'?OFFR:DEFR;
  B.act[side].forEach((a,i)=>{const p=unit[i];a.role=roles[i];a.pid=p?p.id:-1;a.name=sn(p);a.full=p?p.name:'';a.pos=p?p.pos:(kind==='off'?'OL':'DL');a.num=p&&p.num!=null?p.num:(10+((tid*7+i*13)%80));a.down=null;a.jump=null})}
  if(special){const d=depth(pos===0?g.h:g.a),k=special==='P'?d.P&&d.P[0]:d.K&&d.K[0];const a=B.act[pos].find(x=>x.role==='RB');if(a&&k){a.pid=k.id;a.name=sn(k);a.full=k.name;a.pos=special;a.num=k.num??3}}}
const R_=(side,role)=>B.act[side].find(a=>a.role===role);
const byPid=pid=>{for(const s of B.act)for(const a of s)if(a.pid===pid)return a;return null};
const byName=(txt,side)=>{if(!txt)return null;const L=side==null?[...B.act[0],...B.act[1]]:B.act[side];let best=null;for(const a of L)if(a.name&&txt.includes(a.name)&&(!best||a.name.length>best.name.length))best=a;return best};
const deltaPid=(e,k)=>{for(const d of e.d||[])if(d[1]===k&&d[2]>0)return d[0];return null};

// ---- scene construction ----
function newScene(e,dur){return {e,t0:B.clock,dur,tRes:dur*.8,ev:[],ball:[],cam:null,zoom:1.14}}
function ev(sc,t,fn){sc.ev.push({t,fn,done:false})}
function jogTo(a,t0,t1,x,z){const [cx,cz]=[a.x,a.z];a.tr=[[0,cx,cz],[t0,cx,cz],[t1,x,z,1]];a.down=null;a.jump=null}
function setForm(sc,form,tA,tB){for(const s of B.act)for(const a of s){const f=form[a.side]&&form[a.side][a.role];if(f)jogTo(a,tA,tB,f[0],f[1]);else jogTo(a,tA,tB,a.x,a.z)}}
const addW=(a,t,x,z,ease)=>{a.tr=a.tr||[[0,a.x,a.z]];const l=a.tr[a.tr.length-1];if(t<l[0])t=l[0]+.01;a.tr.push([t,x,clampZ(z),ease?1:0])};
const lastW=a=>{const l=a.tr[a.tr.length-1];return [l[1],l[2]]};
// general pursuit: everyone on `side` drifts toward point (x,z) by time t, with spread
function pursue(side,t0,t,x,z,spread,skip){for(const a of B.act[side]){if(skip&&skip.includes(a))continue;const [ax,az]=posAt(a,t0);const k=.55+Math.random()*.4;const tx=ax+(x-ax)*k+rnd(-spread,spread),tz=az+(z-az)*k+rnd(-spread,spread);addW(a,t0,ax,az);addW(a,t,tx,tz)}}
function blockUp(off,X0,dir,t0,t1,push){for(const a of B.act[off]){if(!/^(LT|LG|C|RG|RT|TE)$/.test(a.role))continue;const [ax,az]=posAt(a,t0);addW(a,t0,ax,az);addW(a,t1,ax+dir*push+rnd(-.3,.3),az+rnd(-.4,.4))}}

function build(e,prev){const g=B.g,k=e.k||'';
  const pos=e.pos;const dir=dirOf(pos);
  let startYl=(prev&&prev.pos===pos&&prev.q!==undefined)?prev.yl:(e.y!=null&&['run','pass','sack','saf'].includes(k)?e.yl-e.y:e.yl);
  if(prev&&['pat','td'].includes(prev.k)&&!['ko','ret','onside'].includes(k))startYl=e.yl-(e.y||0);
  const X0=Xof(startYl,pos);const bz=Math.max(HASH[0],Math.min(HASH[1],B.ballZ));
  const t=e.t||'';const fast=LV&&LV.speed>=4;const tA=0,tB=fast?.25:.7,tS=tB+(fast?.1:.3);B._tS=tS;B._tB=tB;
  const kickoffK=k==='ko'||k==='onside'||(k==='ret'&&/kick/i.test(t))||(k==='fum'&&/kickoff/i.test(t));
  // non-play entries
  if(['start','half','final','period'].includes(k)){const sc=newScene(e,k==='start'?3.2:2.6);sc.tRes=k==='start'?.2:.4;
    if(k==='start'){B.camX=-4;sc.cam=t2=>-4+Math.min(1,t2/2.8)*54;sc.zoom=.62}else{sc.cam=()=>50;sc.zoom=.62}
    for(const s of B.act)for(const a of s)jogTo(a,0,1.6,a.side===0?rnd(58,72):rnd(28,42),rnd(4,FW-4));
    if(k==='start'){B.act.forEach((s,side)=>s.forEach(a=>{a.x=side===0?rnd(60,75):rnd(25,40);a.z=rnd(3,FW-3);a.tr=null}))}
    sc.ball=[{t0:0,at:[50,MID,0]}];return sc}
  if(['to','inj','downs'].includes(k)||(k==='pen'&&false)){const sc=newScene(e,k==='downs'?1.4:1.1);sc.tRes=.15;for(const s of B.act)for(const a of s){a.tr=[[0,a.x,a.z],[1,a.x+rnd(-.6,.6),a.z+rnd(-.6,.6),1]]}
    if(k==='inj'){const v=byName(t);if(v){v.down=0}}sc.ball=[{t0:0,at:[B.ballP.x,B.ballP.z,0]}];const cx=[...B.act[0],...B.act[1]].reduce((m,a)=>m+a.x,0)/22;sc.cam=()=>cx;return sc}
  if(k==='td'){const sc=newScene(e,2.6);sc.tRes=.05;const sx=pos===0?-5:105;const sc0=byName(t)||R_(pos,'RB');
    for(const a of B.act[pos]){const tx=sx+rnd(-3,3),tz=(sc0?sc0.z:MID)+rnd(-5,5);a.tr=[[0,a.x,a.z],[1.2,(a.x+tx)/2,(a.z+tz)/2,1],[2.4,tx,tz]];a.jump=.2+Math.random()*.6;a.down=null}
    for(const a of B.act[1-pos]){a.tr=[[0,a.x,a.z],[2,a.x-dir*2,a.z]];a.down=null}
    sc.ball=[{t0:0,at:[sx,MID,0]}];sc.cam=()=>pos===0?-2:102;sc.zoom=1.05;
    ev(sc,0,()=>{celebrate(pos===0?g.h:g.a,pos)});return sc}
  if(k==='pat'&&!/Two-point|2-pt|Two/.test(t)){return kickScene(e,pos,dir,Xof(85,pos),bz,/GOOD|good/.test(t)&&!/NO GOOD/.test(t),'pat',tB,tS)}
  if(k==='fg'||k==='fgx')return kickScene(e,pos,dir,X0,bz,k==='fg',/BLOCKED/.test(t)?'blk':'fg',tB,tS);
  if(kickoffK)return kickoffScene(e,tB,tS);
  if(k==='punt'||(k==='ret'&&/punt/i.test(t))||(k==='blk'&&/PUNT/.test(t)))return puntScene(e,pos,dir,X0,bz,tB,tS);
  // scrimmage plays
  cast(pos);const dc=e.dc||null;
  const of=offForm(X0,dir,bz,k==='kneel'?'kneel':''),df=defForm(X0,dir,bz,dc,of);const form={[pos]:of,[1-pos]:df};
  const sc=newScene(e,2);setForm(sc,form,tA,tB);
  const QB=R_(pos,'QB'),RB=R_(pos,'RB');sc.ball=[{t0:0,at:[X0,bz,0]},{t0:tS,hold:QB}];
  sc.cam=tt=>tt<tS?X0+dir*6:null;
  ev(sc,tS,()=>{SND.hut()});
  if(k==='pen'){sc.dur=tS+1.4;sc.tRes=tS+.5;const yd=e.y||0;
    // flag flies in, players stop and walk back
    ev(sc,tS+.2,()=>{B.flagP={x:X0+dir*rnd(-2,3),z:bz+rnd(-6,6),t:0}});
    for(const s of B.act)for(const a of s){const [x,z]=lastW(a);addW(a,tS+.4,x+dir*rnd(-.8,1.2),z+rnd(-.5,.5))}return sc}
  if(k==='kneel'){sc.dur=tS+1.2;sc.tRes=tS+.5;addW(QB,tS+.3,X0-dir*1.6,bz);QB.down=tS+.35;sc.ball.push({t0:tS,hold:QB,h:.5});return sc}
  const y=e.y||0;let X1=X0+dir*y;if(k==='saf')X1=pos===0?101:-1;
  const isTD=e.yl>=100||/end zone$|into the end zone/.test(t);if(isTD)X1=pos===0?-4:104;
  if(k==='sack'||(k==='fum'&&/sack/i.test(t))||(k==='saf'&&/SACKED/.test(t))){
    const sk=byPid(deltaPid(e,'sk'))||byName(t.split('SACKED by')[1]||t.split('strip-sacks')[0],1-pos)||R_(1-pos,'DE1');const tH=tS+rnd(1,1.5);
    addW(QB,tS+.6,X0-dir*6.5,bz);addW(QB,tH,X1,bz+rnd(-1.5,1.5));QB.down=tH+.05;blockUp(pos,X0,dir,tS,tS+.8,-1.6);
    for(const a of B.act[1-pos]){const [ax,az]=lastW(a);if(a===sk){addW(a,tS,ax,az);addW(a,tH,X1-dir*.2,bz+rnd(-1,1))}else if(/^(DE|DT)/.test(a.role)){addW(a,tS,ax,az);addW(a,tH+.2,X0-dir*rnd(2,5),az+(bz-az)*.4)}else{addW(a,tS,ax,az);addW(a,tH,ax+dir*rnd(1,4),az)}}
    for(const r of ['WR1','WR2','WR3','TE','RB']){const a=R_(pos,r),[ax,az]=lastW(a);addW(a,tS,ax,az);addW(a,tH,ax+dir*rnd(4,10),az+rnd(-3,3))}
    sk.down=tH+.1;sc.ball.push({t0:tS,hold:QB});if(sk.side!==pos)sc.hero={a:sk,t:tH,lab:k==='fum'?'STRIP SACK':'SACK'};
    if(k==='fum'){const rec=R_(1-pos,'DT1');sc.ball.push({t0:tH+.05,fly:[X1,bz,1,X1+dir*rnd(-3,3),bz+rnd(-3,3),0,.7],t1:tH+.6});addW(rec,tH+.7,X1+dir*rnd(-3,3),bz);rec.down=tH+.75;sc.ball.push({t0:tH+.75,hold:rec,h:.3})}
    sc.tRes=tH+.05;sc.dur=tH+1.1;ev(sc,tH,()=>{hit(1.3);SND.thud(1)});return sc}
  const passK=k==='pass'||k==='inc'||k==='int'||(k==='saf'&&/pass/.test(t))||(k==='td'&&false);
  const scramble=/scrambles|keeps it/.test(t);
  if(passK&&!scramble){
    const recPid=deltaPid(e,'rc');let rec=(recPid!=null&&byPid(recPid))||byName((t.split(' to ')[1]||'').split(/,| —/)[0],pos);
    const wrs=['WR1','WR2','WR3','TE','RB'].map(r=>R_(pos,r));if(!rec||rec.side!==pos)rec=wrs[(Math.random()*3)|0];
    const deep=/deep to|downfield to|up the sideline|launches it/.test(t);
    let air=k==='pass'?(deep?Math.max(12,y-rnd(0,6)):Math.max(1,Math.min(y,rnd(3,9)))):(deep?rnd(22,38):rnd(5,12));
    if(isTD&&k==='pass')air=Math.min(air,Math.abs(X1-X0)-1);
    const tT=tS+(deep?1.35:.95)+rnd(0,.25),tC=tT+.3+air*.028;
    const [rx,rz]=lastW(rec);const cz=clampZ(deep?rz+(rz<MID?2:-2):rz+(MID-rz)*rnd(.2,.6));const CX=X0+dir*air;
    addW(QB,tS+.55,X0-dir*6.6,bz+rnd(-.6,.6));addW(QB,tC+.3,X0-dir*6.2,bz);
    blockUp(pos,X0,dir,tS,tS+.9,-1.4);
    // routes
    for(const w of wrs){const [wx,wz]=lastW(w);addW(w,tS,wx,wz);if(w===rec){addW(w,tS+.55,X0+dir*Math.min(air,5),wz);addW(w,tC,CX,cz)}else if(w.role==='RB'){addW(w,tS+.9,X0-dir*2,wz+rnd(-3,3));addW(w,tC+.4,X0+dir*rnd(1,4),wz+rnd(-6,6))}else{addW(w,tS+.6,X0+dir*rnd(4,7),wz);addW(w,tC+.3,X0+dir*rnd(8,18),wz+rnd(-5,5))}}
    // defense: rush and coverage
    const blitz=e.dc==='blitz';
    for(const a of B.act[1-pos]){const [ax,az]=lastW(a);addW(a,tS,ax,az);
      if(/^(DE|DT)/.test(a.role)||(blitz&&/^LB/.test(a.role)))addW(a,tT+.2,X0-dir*rnd(2.5,5.5),az+(bz-az)*.5);
      else if(/^CB/.test(a.role)){const m=(a.role==='CB1'?R_(pos,'WR1'):R_(pos,'WR2'));const near=m===rec;addW(a,tC,near?CX+dir*1.2:posAt(m,tC)[0]+dir*1.5,near?cz+rnd(-1,1):posAt(m,tC)[1])}
      else if(/^S/.test(a.role))addW(a,tC+.2,CX+dir*rnd(1,5),cz+rnd(-6,6));
      else addW(a,tC,X0+dir*rnd(4,8),az+rnd(-3,3))}
    sc.ball.push({t0:tS,hold:QB});
    sc.ball.push({t0:tT,t1:tC,fly:[X0-dir*6.4,bz,2,CX,cz,1.3,1.2+air*.16]});
    ev(sc,tT,()=>SND.whoosh());
    if(k==='pass'||k==='saf'){const yac=Math.abs(X1-CX);const tE=tC+Math.max(.35,yac*.085);addW(rec,tE,X1,clampZ(cz+rnd(-3,3)));sc.ball.push({t0:tC,hold:rec});
      if(!isTD){const tkP=byPid(deltaPid(e,'tk'));if(tkP)sc.hero={a:tkP,t:tC+Math.max(.35,Math.abs(X1-CX)*.085),lab:'TACKLE'};const tk=tkP||R_(1-pos,'S1');addW(tk,tE,X1+dir*.6,posAt(rec,tE)[1]+.3);tk.down=tE+.05;rec.down=tE+.05;ev(sc,tE,()=>{hit(y>=15?1.1:.6);SND.thud(y>=15?1:.6)})}
      else{rec.jump=tE+.1;for(const a of B.act[1-pos])addW(a,tE+.2,X1-dir*rnd(3,9),posAt(a,tC)[1]+rnd(-4,4))}
      pursue(1-pos,tC,tE,X1,cz,3,[byPid(deltaPid(e,'tk'))]);sc.tRes=tE;sc.dur=tE+.9}
    else if(k==='inc'){if(/broken up/.test(t)){let nb=null,nd=1e9;for(const a of B.act[1-pos]){const [x,z]=posAt(a,tC);const d=Math.hypot(x-CX,z-cz);if(d<nd){nd=d;nb=a}}if(nb)sc.hero={a:nb,t:tC,lab:'PASS BREAKUP'}}sc.ball.push({t0:tC,t1:tC+.35,fly:[CX,cz,1.3,CX+dir*2.5,cz+rnd(-1.5,1.5),0,.2]});sc.ball.push({t0:tC+.35,at:[CX+dir*2.5,cz,0]});rec.down=tC+.08;sc.tRes=tC+.1;sc.dur=tC+1}
    else if(k==='int'){const pk=byName(t.split('INTERCEPTED by')[1]||'',1-pos)||R_(1-pos,'S1');addW(pk,tC,CX,cz);const six=/for six/.test(t);const RX=six?(pos===0?104:-4):CX-dir*rnd(6,16);
      const tE=tC+Math.max(.6,Math.abs(RX-CX)*.085);addW(pk,tE,RX,clampZ(cz+rnd(-6,6)));sc.ball.push({t0:tC,hold:pk});rec.tr.push([tE,RX+dir*2,cz]);
      for(const a of B.act[pos])if(a!==rec)addW(a,tE,RX+dir*rnd(1,6),posAt(a,tC)[1]*.5+cz*.5);if(!six)pk.down=tE+.05;else pk.jump=tE+.1;sc.hero={a:pk,t:tC,lab:'INTERCEPTION'};sc.tRes=tC+.05;sc.dur=tE+.8;ev(sc,tC,()=>hit(.7))}
    return sc}
  // run (incl. scramble, safety, fumble on a run)
  const car=scramble?QB:(byName(t,pos)||RB);const lane=rnd(-3,3);const tH=scramble?tS+1.2:tS+.38;
  if(!scramble){addW(car,tH,X0-dir*3.2,bz+lane*.3);addW(QB,tH,X0-dir*3.4,bz);addW(QB,tH+.6,X0-dir*5.2,bz-lane)}else{addW(QB,tS+.6,X0-dir*6.4,bz);addW(QB,tH,X0-dir*5,bz+lane*2)}
  const t2=tH+.35;addW(car,t2,X0+dir*.2,bz+lane);const runY=Math.abs(X1-X0);const tE=t2+Math.max(.45,runY*.085);const zE=clampZ(bz+lane+rnd(-5,5)*(runY>10?1.6:.5));addW(car,tE,X1,zE);
  blockUp(pos,X0,dir,tS,tS+.7,1.4);
  for(const r of ['WR1','WR2','WR3']){const a=R_(pos,r),[ax,az]=lastW(a);addW(a,tS,ax,az);addW(a,tE,ax+dir*rnd(4,10),az+(zE-az)*.3)}
  const tk=byPid(deltaPid(e,'tk'));
  if(k==='fum'){const fN=byName((t.split(' — ')[1]||''),1-pos);const f=fN||R_(1-pos,'LB2');if(fN)sc.hero={a:fN,t:tE,lab:'FORCED FUMBLE'};addW(f,tE,X1+dir*.5,zE);sc.ball.push({t0:0,at:[X0,bz,0]},{t0:tS,hold:QB},{t0:tH,hold:car},{t0:tE,t1:tE+.5,fly:[X1,zE,1,X1+dir*rnd(1,3),zE+rnd(-2,2),0,.6]});const rc=R_(1-pos,'DT2');addW(rc,tE+.6,X1+dir*rnd(1,3),zE);rc.down=tE+.65;sc.ball.push({t0:tE+.65,hold:rc,h:.3});car.down=tE+.05;sc.ball.shift();ev(sc,tE,()=>{hit(1);SND.thud(1)})}
  else{sc.ball.push({t0:tH,hold:car});
    if(!isTD){const tkA=tk||R_(1-pos,'LB2');if(tk&&tk.side!==pos)sc.hero={a:tk,t:tE,lab:y<=0?'STOP':'TACKLE'};addW(tkA,tE,X1+dir*.7,zE+rnd(-.4,.4));tkA.down=tE+.08;car.down=tE+.06;ev(sc,tE,()=>{const p=y<=0?1:y>=12?.9:.55;hit(p);SND.thud(p)})}else car.jump=tE+.1}
  pursue(1-pos,tS,tE,X1+dir*(isTD?-6:0),zE,isTD?6:2.5,tk?[tk]:[byName((t.split(' — ')[1]||''),1-pos)].filter(Boolean));
  sc.tRes=tE;sc.dur=tE+.85;return sc}

function kickScene(e,pos,dir,X0,bz,good,kind,tB,tS){cast(pos,'K');const of=offForm(X0,dir,bz,'');const df=defForm(X0,dir,bz,'box',of);
  const K=R_(pos,'RB'),H=R_(pos,'QB');of.QB=[X0-dir*7,bz];of.RB=[X0-dir*9.6,bz-1.6];of.WR1=[X0-dir*1,bz-3.9];of.WR2=[X0-dir*1,bz+3.9];of.WR3=[X0-dir*1.2,bz-5.2];of.TE=[X0-dir*1.2,bz+5.2];
  df.CB1=[X0+dir*1,bz-5.2];df.CB2=[X0+dir*1,bz+5.2];df.S1=[X0+dir*8,bz-3];df.S2=[X0+dir*8,bz+3];
  const sc=newScene(e,2.8);setForm(sc,{[pos]:of,[1-pos]:df},0,tB);const goalX=pos===0?-10:110;
  addW(K,tS+.45,X0-dir*7.6,bz-.4);H.down=tS+.3;
  for(const a of B.act[1-pos])if(/^(DE|DT|LB)/.test(a.role)){const [x,z]=lastW(a);addW(a,tS,x,z);addW(a,tS+.7,X0-dir*rnd(1,3),z+(bz-z)*.3)}
  const tK=tS+.5,dist=Math.abs(goalX-X0),tF=tK+.6+dist*.03;
  sc.ball=[{t0:0,at:[X0,bz,0]},{t0:tS,t1:tS+.25,fly:[X0,bz,.4,X0-dir*7,bz,.2,.1]},{t0:tS+.25,at:[X0-dir*7,bz,.15]}];
  if(kind==='blk'){sc.ball.push({t0:tK,t1:tK+.5,fly:[X0-dir*7,bz,.2,X0-dir*rnd(1,4),bz+rnd(-3,3),0,1]});sc.tRes=tK+.1;sc.dur=tK+1.4;ev(sc,tK,()=>{SND.kick();hit(.8)})}
  else{const miss=!good;const z1=miss?MID+(Math.random()<.5?-1:1)*rnd(4.2,6.5):MID+rnd(-1.2,1.2);const h1=miss&&Math.random()<.25?2:5.2+dist*.05;
    sc.ball.push({t0:tK,t1:tF,fly:[X0-dir*7,bz,.2,goalX+dir*2,z1,h1,3+dist*.12]});sc.ball.push({t0:tF,at:[goalX+dir*3,z1,0]});
    sc.tRes=tF-.05;sc.dur=tF+.9;ev(sc,tK,()=>SND.kick());sc.cam=tt=>tt<tK?X0:Math.min(108,Math.max(-8,X0+(goalX-X0)*Math.min(1,(tt-tK)/(tF-tK))));sc.zoom=.85}
  return sc}

function kickoffScene(e,tB,tS){const g=B.g,t=e.t||'';const rp=e.pos;const kp=1-rp;const kdir=dirOf(kp);cast(kp,'K');
  // kicking team at its own 35, receiving team spread back
  const KX=Xof(35,kp);const sc=newScene(e,3.6);const onside=e.k==='onside';
  const form={[kp]:{},[rp]:{}};B.act[kp].forEach((a,i)=>{form[kp][a.role]=a.role==='RB'?[KX-kdir*7,MID]:[KX-kdir*1,4+i*(FW-8)/10]});
  const rGoal=Xof(0,rp);// receiving team's own goal line
  B.act[rp].forEach((a,i)=>{const row=i<5?0:i<9?1:2;const depthY=row===0?(onside?12:30):row===1?(onside?18:20):3;const n=row===0?5:row===1?4:2,j=row===0?i:row===1?i-5:i-9;form[rp][a.role]=[rGoal+kdir*0+(-kdir)*(-depthY),5+(j+.5)*(FW-10)/n]});
  setForm(sc,form,0,tB);const K=R_(kp,'RB');addW(K,tS+.5,KX-kdir*.6,MID);const tK=tS+.55;
  const ret=B.act[rp].slice(9).find(Boolean)||B.act[rp][9];const [rx0,rz0]=form[rp][ret.role];
  if(onside){const LX=KX+kdir*rnd(10,13);const rec=/recovered by/.test(t)&&/!/.test(t)?R_(kp,'WR1'):R_(rp,'LB1')||B.act[rp][0];
    sc.ball=[{t0:0,at:[KX,MID,0]},{t0:tK,t1:tK+.9,fly:[KX,MID,.2,LX,MID+rnd(-4,4),0,1.2]}];
    for(const a of [...B.act[kp],...B.act[rp]]){const [x,z]=lastW(a);addW(a,tK,x,z);addW(a,tK+1.1,LX+rnd(-2.5,2.5),z+(MID-z)*.6+rnd(-2,2))}
    const recA=B.act[kp].includes(rec)?rec:B.act[rp][1];addW(recA,tK+1,LX,MID);recA.down=tK+1.05;sc.ball.push({t0:tK+.95,hold:recA,h:.3});
    sc.tRes=tK+1;sc.dur=tK+2;ev(sc,tK,()=>SND.kick());ev(sc,tK+1,()=>hit(1));return sc}
  const tb=/touchback/.test(t);const LX=tb?rGoal-kdir*rnd(-1,6)*-1+(-kdir)*0:rGoal+(-kdir)*(-rnd(1,4));
  const landX=tb?rGoal+kdir*rnd(3,8)*-1*-1:rGoal-kdir*rnd(-1,3);
  const tL=tK+2.2;addW(ret,tK+.2,rx0,rz0);addW(ret,tL,landX,MID+rnd(-3,3));
  sc.ball=[{t0:0,at:[KX,MID,0]},{t0:tK,t1:tL,fly:[KX,MID,.3,landX,posAt(ret,tL)[1],1.2,9]}];
  ev(sc,tK,()=>SND.kick());sc.cam=tt=>tt<tK?KX:KX+(landX-KX)*Math.min(1,(tt-tK)/(tL-tK));sc.zoom=.72;
  const cover=(tEnd,x,z)=>{for(const a of B.act[kp]){if(a===K)continue;const [ax,az]=lastW(a);addW(a,tK,ax,az);addW(a,tEnd,ax+(x-ax)*rnd(.6,.95),az+(z-az)*rnd(.3,.7))}addW(K,tEnd,KX+kdir*rnd(15,25),MID)};
  if(tb){ret.down=null;addW(ret,tL+.6,landX,MID);cover(tL+.6,rGoal-kdir*-20,MID);sc.ball.push({t0:tL,hold:ret});sc.tRes=tL;sc.dur=tL+.9;
    for(const a of B.act[rp])if(a!==ret){const [x,z]=lastW(a);addW(a,tL,x-kdir*-rnd(2,5),z)}return sc}
  const X1=/GONE|ALL THE WAY/.test(t)||e.k==='ret'&&e.y>=90?Xof(100,rp)+dirOf(rp)*4:Xof(e.yl,rp);const tE=tL+Math.max(.7,Math.abs(X1-landX)*.085);const zE=clampZ(MID+rnd(-12,12));
  sc.ball.push({t0:tL,hold:ret});addW(ret,(tL+tE)/2,(landX+X1)/2,(MID+zE)/2+rnd(-4,4));addW(ret,tE,X1,zE);
  cover(tE,X1,zE);for(const a of B.act[rp])if(a!==ret){const [x,z]=lastW(a);addW(a,tL,x,z);addW(a,tE,x+(X1-x)*.7,z+(zE-z)*.4)}
  const td=e.k==='ret'&&/GONE|ALL THE WAY/.test(t);if(!td){const tk=B.act[kp][4];addW(tk,tE,X1-dirOf(rp)*-.7,zE);tk.down=tE+.05;ret.down=tE+.05;ev(sc,tE,()=>{hit(.8);SND.thud(.8)})}else ret.jump=tE+.1;
  if(e.k==='fum'){ret.down=tE;const rc=B.act[kp][2];addW(rc,tE+.5,X1,zE+1);rc.down=tE+.55;sc.ball.push({t0:tE,t1:tE+.45,fly:[X1,zE,1,X1,zE+1,0,.5]},{t0:tE+.5,hold:rc,h:.3})}
  sc.cam=tt=>tt<tK?KX:tt<tL?KX+(landX-KX)*Math.min(1,(tt-tK)/(tL-tK)):null;sc.tRes=tE;sc.dur=tE+.9;return sc}

function puntScene(e,pos,dir,X0,bz,tB,tS){const t=e.t||'';cast(pos,'P');const of=offForm(X0,dir,bz,''),df=defForm(X0,dir,bz,'base',of);
  const P=R_(pos,'RB');of.RB=[X0-dir*14,bz];of.QB=[X0-dir*5,bz+1];df.S2=[X0+dir*40,bz];df.S1=[X0+dir*12,bz-6];
  const sc=newScene(e,4);setForm(sc,{[pos]:of,[1-pos]:df},0,tB);const pr=R_(1-pos,'S2');
  if(e.k==='blk'){sc.ball=[{t0:0,at:[X0,bz,0]},{t0:tS,t1:tS+.45,fly:[X0,bz,.4,X0-dir*14,bz,1,.3]},{t0:tS+.7,t1:tS+1.2,fly:[X0-dir*13,bz,.8,X0-dir*rnd(8,12),bz+rnd(-4,4),0,1.2]}];
    for(const a of B.act[1-pos])if(/^(DE|DT|LB)/.test(a.role)){const [x,z]=lastW(a);addW(a,tS,x,z);addW(a,tS+.7,X0-dir*rnd(10,13),bz+rnd(-2,2))}
    const sco=/touchdown/.test(t);const rec=R_(1-pos,'LB2');addW(rec,tS+1.3,X0-dir*10,bz);if(sco){addW(rec,tS+2.4,pos===0?104:-4,bz)}sc.ball.push({t0:tS+1.3,hold:rec});sc.tRes=tS+.75;sc.dur=tS+(sco?3:2);ev(sc,tS+.7,()=>{SND.kick();hit(1)});return sc}
  const gross=+(t.match(/punts (\d+)/)||[])[1]||(e.k==='ret'?45:42);const LX=Math.max(-8,Math.min(108,X0+dir*gross));
  const tK=tS+.75,tL=tK+1.4+gross*.02;sc.ball=[{t0:0,at:[X0,bz,0]},{t0:tS,t1:tS+.45,fly:[X0,bz,.4,X0-dir*14,bz,1,.3]},{t0:tS+.45,hold:P},{t0:tK,t1:tL,fly:[X0-dir*13.4,bz,1,LX,bz+rnd(-6,6),1.2,8+gross*.06]}];
  ev(sc,tK,()=>SND.kick());addW(P,tK,X0-dir*13.2,bz);
  for(const a of B.act[pos])if(a!==P){const [x,z]=lastW(a);addW(a,tS+.4,x,z);addW(a,tL,LX-dir*rnd(1,8),z+(bz-z)*.5)}
  for(const a of B.act[1-pos])if(a!==pr){const [x,z]=lastW(a);addW(a,tS+.4,x,z);addW(a,tL,x+dir*rnd(6,20),z)}
  const lz=sc.ball[3].fly[4];addW(pr,tL,LX,lz);sc.cam=tt=>tt<tK?X0+dir*4:X0+(LX-X0)*Math.min(1,(tt-tK)/(tL-tK));sc.zoom=.75;
  const ret=+(t.match(/returns it (-?\d+)/)||[])[1]||0;const allway=/ALL THE WAY/.test(t);
  if(/touchback|fair catch/.test(t)){if(/touchback/.test(t)){sc.ball.push({t0:tL,at:[LX,lz,0]})}else{sc.ball.push({t0:tL,hold:pr});ev(sc,tL-.4,()=>{pr.jump=null})}sc.tRes=tL;sc.dur=tL+.9;return sc}
  const RX=allway?(pos===0?104:-4):LX-dir*ret;const tE=tL+Math.max(.5,Math.abs(RX-LX)*.085);sc.ball.push({t0:tL,hold:pr});addW(pr,tE,RX,clampZ(lz+rnd(-8,8)));
  if(!allway){pr.down=tE+.05;const tk=B.act[pos][2];addW(tk,tE,RX+dir*.6,posAt(pr,tE)[1]);tk.down=tE+.05;ev(sc,tE,()=>{hit(.7);SND.thud(.7)})}else pr.jump=tE+.1;
  sc.cam=tt=>tt<tK?X0+dir*4:tt<tL?X0+(LX-X0)*Math.min(1,(tt-tK)/(tL-tK)):null;sc.tRes=tE;sc.dur=tE+.9;return sc}

// ---- effects ----
function hit(p){if(reduce())return;B.shake=Math.max(B.shake,6*p)}
function celebrate(tid,pos){if(reduce())return;const c=S.teams[tid].col;const cols=[c,'#ffffff',shade(c,.45),'#ffd23f'];
  for(let i=0;i<150;i++)B.parts.push({k:'cf',x:Math.random()*B.W,y:-rnd(0,B.H*.6),vx:rnd(-30,30),vy:rnd(60,160),r:rnd(0,6.28),vr:rnd(-8,8),c:cols[i%cols.length],life:rnd(2.5,4.2),w:rnd(4,8)});
  for(let f=0;f<3;f++)setTimeout(()=>firework(cols),f*420);B.glow={side:pos,t:0,c};B.ribbonCol=c;B.ribbonT=3.5;for(let i=0;i<40;i++)B.flashes.push({x:Math.random(),r:Math.random(),t:rnd(0,1.4)})}
function firework(cols){const x=rnd(.15,.85)*B.W,y=rnd(.08,.25)*B.H,c=cols[(Math.random()*cols.length)|0];for(let i=0;i<46;i++){const a=i/46*6.283,v=rnd(70,140);B.parts.push({k:'fw',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c,life:rnd(.9,1.5),t:0})}}
// scene time: the live scene's clock, or the replayed scene's slowed clock
const curSc=()=>B.rp?B.rp.sc:B.sc;
const sceneT=()=>B.rp?B.rp.from+(B.clock-B.rp.start)*B.rp.rate:(B.sc?B.clock-B.sc.t0:0);
function update(dt,dtR){B.camX+=(B.camT-B.camX)*(1-Math.exp(-dtR*3.2));B.zoom+=(B.zoomT-B.zoom)*(1-Math.exp(-dtR*2.2));B.shake*=Math.exp(-dtR*7);
  B.hype+=(B.hypeT-B.hype)*(1-Math.exp(-dtR*1.6));if(B.ribbonT>0)B.ribbonT-=dtR;else B.ribbonCol=null;
  if(B.glow){B.glow.t+=dtR;if(B.glow.t>3)B.glow=null}if(B.flagP)B.flagP.t+=dt;
  for(const p of B.parts){p.life-=dtR;p.x+=p.vx*dtR;p.y+=p.vy*dtR;if(p.k==='fw'){p.vy+=60*dtR;p.vx*=.985}else{p.r+=p.vr*dtR;p.vx+=Math.sin(p.y/30)*4*dtR}}B.parts=B.parts.filter(p=>p.life>0&&p.y<B.H+20);
  for(const f of B.flashes)f.t-=dtR;B.flashes=B.flashes.filter(f=>f.t>-.12);
  const sc=curSc();if(sc){const t=sceneT();for(const s of B.act)for(const a of s){const [x,z]=posAt(a,t);const dx=x-a.x;if(Math.abs(dx)>.012)a.face=dx>0?1:-1;a.step+=Math.hypot(dx,z-a.z)*1.6;a.x=x;a.z=z}
    const b=ballAt(sc,t);B.ballP=b;
    if(B.rp){const k=1-Math.exp(-dtR*4*Math.max(.3,B.rp.rate));B.rc.x+=(b.x-B.rc.x)*k;B.rc.z+=(b.z-B.rc.z)*k}
    else{const ct=sc.cam&&sc.cam(t);B.camT=ct!=null?ct:b.x;B.zoomT=sc.zoom||.95}}
  B.camT=Math.max(-6,Math.min(106,B.camT))}

// ---- projection ----
// Live: camera on the near sideline, raised, tracking the ball along X (tuned framing, zoom = 2D scale about an anchor).
// Replay: a free camera (position, yaw, pitch) — sky cam behind the play, end-zone cam, or a tight low sideline cam.
let CAM={px:50,py:22,pz:-60,cyw:1,syw:0,cp:Math.cos(.06),sp:Math.sin(.06),F:600,ox:0,oy:0,z:1,ax:0,ay:0,sx:0,sy:0,live:true};
function setCam(){const s=B.shake,W=B.W,H=B.H;CAM.sx=s?rnd(-s,s):0;CAM.sy=s?rnd(-s,s):0;
  if(!B.rp){Object.assign(CAM,{live:true,px:B.camX,py:22,pz:-60,cyw:1,syw:0,cp:Math.cos(.06),sp:Math.sin(.06),F:W*2.31,ox:W/2,oy:-H*.09,z:B.zoom,ax:W/2,ay:H*.66});return}
  const r=B.rp,rc=B.rc,d=r.dir;let px,py,pz,yaw,pitch,F=W*1.05;
  if(r.angle==='ez'){px=r.goal+d*3;py=13;pz=MID+(rc.z-MID)*.35;yaw=-d*Math.PI/2;pitch=.34;F=W*1.25}
  else if(r.angle==='tight'){px=rc.x;py=5.5;pz=rc.z-15;yaw=0;pitch=.24;F=W*1.15}
  else{px=rc.x-d*14;py=13;pz=MID+(rc.z-MID)*.6;yaw=d*Math.PI/2;pitch=.5}
  const prog=Math.min(1,(B.clock-r.start)/Math.max(.1,r.endAt-r.start));
  Object.assign(CAM,{live:false,px,py,pz,cyw:Math.cos(yaw),syw:Math.sin(yaw),cp:Math.cos(pitch),sp:Math.sin(pitch),F,ox:W/2,oy:H*.46,z:1+prog*.12,ax:W/2,ay:H*.5})}
// world → camera space [right, up, depth]
function C(x,y,z){const dx=x-CAM.px,dy=y-CAM.py,dz=z-CAM.pz;const rx=dx*CAM.cyw-dz*CAM.syw,rz=dx*CAM.syw+dz*CAM.cyw;return [rx,dy*CAM.cp+rz*CAM.sp,-dy*CAM.sp+rz*CAM.cp]}
function Sc(v){const k=CAM.F/Math.max(.5,v[2]);return [CAM.ax+(CAM.ox+v[0]*k-CAM.ax)*CAM.z+CAM.sx,CAM.ay+(CAM.oy-v[1]*k-CAM.ay)*CAM.z+CAM.sy,k*CAM.z,v[2]]}
function P(x,y,z){return Sc(C(x,y,z))}
const NEAR=1;
// polygons and lines are clipped against the near plane so free cameras can stand inside the stadium
function clipPoly(vs){const out=[];for(let i=0;i<vs.length;i++){const a=vs[i],b=vs[(i+1)%vs.length],ia=a[2]>=NEAR,ib=b[2]>=NEAR;if(ia)out.push(a);if(ia!==ib){const u=(NEAR-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,NEAR])}}return out}
function poly(pts,fill){const c=B.cx;let vs=pts.map(p=>C(p[0],p[1],p[2]));if(vs.some(v=>v[2]<NEAR))vs=clipPoly(vs);if(vs.length<3)return;c.beginPath();vs.forEach((v,i)=>{const p=Sc(v);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.closePath();c.fillStyle=fill;c.fill()}
function line(a,b,st,w){const c=B.cx;let p=C(...a),q=C(...b);if(p[2]<NEAR&&q[2]<NEAR)return;if(p[2]<NEAR||q[2]<NEAR){const u=(NEAR-p[2])/(q[2]-p[2]);const m=[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,NEAR];if(p[2]<NEAR)p=m;else q=m}
  const P1=Sc(p),P2=Sc(q);c.beginPath();c.moveTo(P1[0],P1[1]);c.lineTo(P2[0],P2[1]);c.strokeStyle=st;c.lineWidth=CAM.live?w:Math.max(1,w*Math.min(2.2,(P1[2]+P2[2])/30));c.stroke()}

function draw(dtR){resize();const c=B.cx,W=B.W,H=B.H;c.setTransform(B.dpr,0,0,B.dpr,0,0);setCam();
  const night=B.night,g=B.g,live=CAM.live;
  // sky / stadium bowl
  const sky=c.createLinearGradient(0,0,0,H*.5);if(night){sky.addColorStop(0,'#03060c');sky.addColorStop(1,'#101a2c')}else{sky.addColorStop(0,'#5a8fc8');sky.addColorStop(1,'#c4d9ea')}
  c.fillStyle=sky;c.fillRect(0,0,W,H);
  const span=live?(W/2)/(CAM.F*CAM.z)*130+20:90,x0=live?Math.floor(CAM.px-span):-44,x1=live?Math.ceil(CAM.px+span):144;
  // stands: the far side always; the near side and both ends only from replay cameras
  const stand=night?'#0d121b':'#2b3341',deck=night?'#171e2b':'#46505f';
  if(!live){poly([[-16,0,-6],[116,0,-6],[144,26,-34],[-44,26,-34]],stand);poly([[-16,0,-6],[-16,0,59],[-44,26,86],[-44,26,-34]],stand);poly([[116,0,-6],[116,0,59],[144,26,86],[144,26,-34]],stand)}
  poly([[x0,0,58],[x1,0,58],[x1,26,86],[x0,26,86]],stand);
  poly([[x0,26,86],[x1,26,86],[x1,34,88],[x0,34,88]],deck);
  const hy=B.hype;const tnow=performance.now()/1000;
  for(const p of B.crowd){if(p.x<x0||p.x>x1)continue;const zz=59+p.r*1.9,yy=1+p.r*1.75;const bounce=hy>.45?Math.max(0,Math.sin(tnow*p.sp+p.ph))*(hy-.4)*.9:0;const q=P(p.x,yy+bounce,zz);if(q[3]<NEAR||q[1]<-4||q[1]>H||q[0]<-4||q[0]>W+4)continue;const s=Math.max(1,q[2]*.42);c.fillStyle=p.c;c.fillRect(q[0]-s/2,q[1]-s,s,s*1.15)}
  if(live){
    for(const f of B.flashes){if(f.t>0)continue;const xx=CAM.px+(f.x-.5)*span*1.6,q=P(xx,1+f.r*24,59+f.r*26);c.fillStyle='rgba(255,255,255,.95)';c.beginPath();c.arc(q[0],q[1],2.6,0,6.3);c.fill()}
    if(night){for(const lx of [-20,30,70,120]){const q=P(lx,40,92);if(q[0]<-200||q[0]>W+200)continue;const rg=c.createRadialGradient(q[0],q[1],2,q[0],q[1],90);rg.addColorStop(0,'rgba(255,250,225,.9)');rg.addColorStop(.15,'rgba(255,245,210,.35)');rg.addColorStop(1,'rgba(255,245,210,0)');c.fillStyle=rg;c.fillRect(q[0]-90,q[1]-90,180,180)}}}
  // ribbon board along the front of the far stands
  {const rc=B.ribbonCol;const fl=rc&&Math.sin(tnow*10)>0;poly([[x0,0,57.6],[x1,0,57.6],[x1,1.25,57.8],[x0,1.25,57.8]],rc?(fl?rc:'#111'):'#0b0f14');
    if(live){const q=P(CAM.px,.62,57.7);c.font=`800 ${Math.max(8,q[2]*.95)}px "Barlow Condensed",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=rc?'#fff':'#ffb21c';
    const txt=rc?'TOUCHDOWN  •  TOUCHDOWN  •  TOUCHDOWN':B.ribbon+'  •  '+(B.wx!=='Clear'?B.wx.toUpperCase()+'  •  ':'')+'GRIDIRON GM';const off=((tnow*40)%(q[2]*60));for(let k=-2;k<=2;k++)c.fillText(txt,q[0]-off+k*q[2]*60,q[1])}}
  // turf apron + field
  poly([[Math.max(x0,-16),0,live?-30:-6],[Math.min(x1,116),0,live?-30:-6],[Math.min(x1,116),0,57.5],[Math.max(x0,-16),0,57.5]],night?'#145a2e':'#1c7139');
  for(let x=-10;x<110;x+=5){if(x+5<x0||x>x1)continue;poly([[x,0,0],[x+5,0,0],[x+5,0,FW],[x,0,FW]],(Math.floor((x+10)/5)%2)?(night?'#1b7a3c':'#23853f'):(night?'#177035':'#1f7a39'))}
  // end zones
  const ez=(xa,xb,tid)=>{poly([[xa,0,0],[xb,0,0],[xb,0,FW],[xa,0,FW]],shade(S.teams[tid].col,-.15));if(!live)return;const q=P((xa+xb)/2,0,MID);const q2=P((xa+xb)/2,0,MID+1);const sy=Math.max(.15,Math.abs(q[1]-q2[1])/Math.max(1,q[2]));
    c.save();c.translate(q[0],q[1]);c.scale(1,sy*1.6);c.rotate(xa<0?-Math.PI/2:Math.PI/2);c.font=`800 ${q[2]*4.2}px "Barlow Condensed",sans-serif`;c.fillStyle='rgba(255,255,255,.85)';c.textAlign='center';c.textBaseline='middle';c.fillText(S.teams[tid].name.toUpperCase(),0,0);c.restore()};
  ez(-10,0,g.h);ez(100,110,g.a);
  if(B.glow){const a=.35*Math.abs(Math.sin(B.glow.t*6))*(1-B.glow.t/3);const xs=B.glow.side===0?[-10,0]:[100,110];poly([[xs[0],0,0],[xs[1],0,0],[xs[1],0,FW],[xs[0],0,FW]],`rgba(255,255,255,${a})`)}
  // midfield logo: a projected disc (correct from any camera), lettering only on the live camera
  {const ring=(r,f)=>poly(Array.from({length:32},(_,i)=>[50+Math.cos(i/32*6.283)*r,.005,MID+Math.sin(i/32*6.283)*r]),f);ring(5.6,'rgba(255,255,255,.85)');ring(5.1,shade(S.teams[g.h].col,-.05));
    if(live){const q=P(50,0,MID),q2=P(50,0,MID+1);const sy=Math.max(.15,Math.abs(q[1]-q2[1])/Math.max(1,q[2]));c.save();c.translate(q[0],q[1]);c.scale(1,sy);c.font=`800 ${q[2]*3.6}px "Barlow Condensed",sans-serif`;c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(S.teams[g.h].abv,0,q[2]*.2);c.restore()}}
  // lines
  c.lineCap='round';
  for(let x=0;x<=100;x+=5){if(x<x0||x>x1)continue;line([x,0,0],[x,0,FW],'rgba(255,255,255,.85)',x%50===0?2.6:x%10===0?2:1.4)}
  line([-10,0,0],[110,0,0],'#fff',3);line([-10,0,FW],[110,0,FW],'#fff',2);line([-10,0,0],[-10,0,FW],'#fff',2);line([110,0,0],[110,0,FW],'#fff',2);
  for(let x=1;x<100;x++){if(x%5===0||x<x0||x>x1)continue;for(const hz of [.6,HASH[0],HASH[1],FW-.6]){line([x,0,hz-.35],[x,0,hz+.35],'rgba(255,255,255,.7)',1)}}
  if(live)for(let x=10;x<=90;x+=10){if(x<x0-5||x>x1+5)continue;const n=x>50?100-x:x;for(const [zz,flip] of [[8.5,false],[FW-8.5,true]]){const q=P(x,0,zz),q2=P(x,0,zz+1);const sy=Math.max(.12,Math.abs(q[1]-q2[1])/Math.max(1,q[2]));c.save();c.translate(q[0],q[1]);c.scale(1,sy);if(flip)c.rotate(Math.PI);c.font=`700 ${q[2]*2.2}px "Barlow Condensed",sans-serif`;c.fillStyle='rgba(255,255,255,.88)';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),0,0);c.restore()}}
  // TV lines: line of scrimmage + first down (the replayed snap keeps its own lines)
  const ov=B.rp?B.rp.sc.ov:B.ov;
  if(ov&&ov.los!=null){line([ov.los,.02,0],[ov.los,.02,FW],'rgba(70,150,255,.95)',3);if(ov.fd!=null&&ov.fd>-1&&ov.fd<101)line([ov.fd,.02,0],[ov.fd,.02,FW],'rgba(255,214,0,.95)',3.4);
    if(ov.rz&&!B.rp){const gx=ov.dir<0?[-10,0]:[100,110];poly([[gx[0],.01,0],[gx[1],.01,0],[gx[1],.01,FW],[gx[0],.01,FW]],`rgba(255,80,40,${.12+.08*Math.sin(tnow*4)})`)}}
  const post=gx=>{const col='#ffd400',w=2.6;line([gx,0,MID],[gx,3.3,MID],col,w);line([gx,3.3,MID-3.08],[gx,3.3,MID+3.08],col,w);line([gx,3.3,MID-3.08],[gx,9.5,MID-3.08],col,w);line([gx,3.3,MID+3.08],[gx,9.5,MID+3.08],col,w)};
  // players, sorted far → near by camera depth
  const all=[...B.act[0],...B.act[1]].filter(a=>a.role).map(a=>[a,C(a.x,0,a.z)[2]]).filter(x=>x[1]>NEAR+.5).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);const st=sceneT();const bl=B.ballP;
  for(const a of all){const q=P(a.x,0,a.z);c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(q[0]+q[2]*.15,q[1],q[2]*.55,q[2]*.18,0,0,6.283);c.fill()}
  if(bl&&bl.h>.4){const q=P(bl.x,0,bl.z);if(q[3]>NEAR){c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(q[0],q[1],q[2]*.3,q[2]*.1,0,0,6.283);c.fill()}}
  if(!live||x0<-10)post(-10);if(!live||x1>110)post(110);
  const csc=curSc(),carrier=bl&&bl.held&&csc&&st>(csc.tS||0)?bl.held:null;
  // replay telestrator: the ball's path drawn on the turf
  if(B.rp&&csc){const pts=[];for(let t=Math.max(B.rp.from,(csc.tS||0));t<=st;t+=.06){const b=ballAt(csc,t);pts.push(C(b.x,.03,b.z))}
    if(pts.length>1){c.strokeStyle='#ffd23f';c.lineWidth=4;c.lineJoin='round';c.setLineDash([]);c.globalAlpha=.9;c.beginPath();let on=false;for(const v of pts){if(v[2]<NEAR){on=false;continue}const q=Sc(v);on?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);on=true}c.stroke();c.globalAlpha=1}}
  const hero=csc&&csc.hero&&st>=csc.hero.t?csc.hero:null;
  if(hero){const q=P(hero.a.x,0,hero.a.z),pu=1+.12*Math.sin(performance.now()/120),rr2=q[2]*1.15*pu;c.strokeStyle='#ffd23f';c.lineWidth=Math.max(2.5,q[2]*.2);c.beginPath();c.ellipse(q[0],q[1],rr2,rr2*.34,0,0,6.283);c.stroke()}
  // ball carrier: a team-coloured ring on the turf
  if(carrier){const q=P(carrier.x,0,carrier.z),rr=q[2]*1.05;c.strokeStyle=B.col[carrier.side];c.lineWidth=Math.max(2,q[2]*.18);c.beginPath();c.ellipse(q[0],q[1],rr,rr*.34,0,0,6.283);c.stroke();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=Math.max(1,q[2]*.07);c.stroke()}
  for(const a of all)drawPlayer(a,st);
  {const place=[];if(B.sel&&performance.now()>B.sel.until)B.sel=null;if(B.sel)tag(B.sel.a,true,place);
   if(hero&&hero.a.name&&!(B.sel&&B.sel.a===hero.a))tag(hero.a,false,place,hero.lab);
   if(carrier&&carrier.name&&carrier!==(hero&&hero.a)&&!(B.sel&&B.sel.a===carrier))tag(carrier,false,place)}
  // ball in the air: a short fading trail behind it
  if(bl&&!bl.held&&bl.h>.3&&csc){c.lineCap='round';for(let k=1;k<=6;k++){const b=ballAt(csc,st-k*.035),b2=ballAt(csc,st-(k-1)*.035);const p1=P(b.x,b.h+.15,b.z),p2=P(b2.x,b2.h+.15,b2.z);if(p1[3]<NEAR||p2[3]<NEAR)continue;c.strokeStyle=`rgba(255,255,255,${.5-k*.07})`;c.lineWidth=Math.max(1,p2[2]*.22*(1-k/8));c.beginPath();c.moveTo(p1[0],p1[1]);c.lineTo(p2[0],p2[1]);c.stroke()}}
  if(bl&&C(bl.x,bl.h,bl.z)[2]>NEAR)drawBall(bl);
  // ball carrier name tag
  if(B.flagP&&!B.rp){const f=B.flagP,u=Math.min(1,f.t/.5);const q=P(f.x,(1-u)*3+u*.05+4*u*(1-u),f.z);c.fillStyle='#ffd21a';c.save();c.translate(q[0],q[1]);c.rotate(f.t*12*(1-u));c.fillRect(-q[2]*.3,-q[2]*.2,q[2]*.6,q[2]*.4);c.restore()}
  // weather
  if(B.wxP.length){c.save();for(const p of B.wxP){if(B.wx==='Snow'){p.y+=dtR*.06*p.s;p.x+=dtR*(.02+Math.sin(tnow+p.s*9)*.01);c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.arc(p.x*W,p.y*H,1.1+p.s,0,6.283);c.fill()}
    else if(B.wx==='Rain'){p.y+=dtR*1.4*p.s;p.x+=dtR*.18;c.strokeStyle='rgba(200,220,255,.45)';c.lineWidth=1;c.beginPath();c.moveTo(p.x*W,p.y*H);c.lineTo(p.x*W-4,p.y*H-14*p.s);c.stroke()}
    else{p.x+=dtR*.5*p.s;p.y+=dtR*.03*Math.sin(tnow+p.s*7);c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1;c.beginPath();c.moveTo(p.x*W,p.y*H);c.lineTo(p.x*W-30*p.s,p.y*H);c.stroke()}
    if(p.y>1.02){p.y=-.02;p.x=Math.random()}if(p.x>1.05)p.x=-.05}c.restore()}
  for(const p of B.parts){c.globalAlpha=Math.max(0,Math.min(1,p.life));c.fillStyle=p.c;if(p.k==='cf'){c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillRect(-p.w/2,-p.w/4,p.w,p.w/2);c.restore()}else{c.beginPath();c.arc(p.x,p.y,2,0,6.283);c.fill()}}c.globalAlpha=1;
  // replay look: slight desaturating wash and film-style letterbox
  if(!B.rp&&B.sc&&B.sc.cut){const ct=B.clock-B.sc.t0;if(ct<.38){c.fillStyle=`rgba(5,9,13,${1-ct/.38})`;c.fillRect(0,0,W,H)}}
  if(B.rp){c.fillStyle='rgba(20,30,45,.12)';c.fillRect(0,0,W,H);c.fillStyle='rgba(0,0,0,.85)';c.fillRect(0,0,W,H*.06);c.fillRect(0,H*.94,W,H*.06)}
  const vg=c.createRadialGradient(W/2,H*.55,H*.35,W/2,H*.55,W*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,night||B.rp?'rgba(0,0,0,.5)':'rgba(0,0,0,.25)');c.fillStyle=vg;c.fillRect(0,0,W,H)}

// ---- who's who: build and gear by position, and per-player looks from the player id ----
// w/h = body width/height multipliers; mask = facemask cage bars; extras are drawn in drawPlayer.
const GEAR={QB:{w:1,h:1,mask:2,band:1,towel:1},RB:{w:1.02,h:.97,mask:2,glove:1,towel:1},WR:{w:.9,h:1.04,mask:2,glove:1,sleeve:1,towel:1},
  TE:{w:1.12,h:1.04,mask:3,glove:1},OL:{w:1.38,h:1.04,mask:3,tape:1,sleeve:1},DL:{w:1.32,h:1.03,mask:3,tape:1,roll:1},
  LB:{w:1.14,h:1,mask:3,glove:1,roll:1},CB:{w:.9,h:.98,mask:2,glove:1,sleeve:1},S:{w:.95,h:1,mask:2,glove:1},K:{w:.86,h:.94,mask:1,kshoe:1},P:{w:.88,h:.97,mask:1,kshoe:1}};
const SKIN=['#f2cba8','#dba67f','#b98059','#8d5b3a','#62402a','#4a2f1f'];
const looks=a=>{const h=hashN('p'+a.pid+a.num);return {skin:SKIN[h%SKIN.length],visor:(h>>3)%4===0?((h>>5)%2?'rgba(20,20,30,.85)':'rgba(255,190,40,.8)'):null,sleeveC:(h>>7)%3,cleat:(h>>9)%3}};
function pickAt(ev){const r=B.cv.getBoundingClientRect(),mx=ev.clientX-r.left,my=ev.clientY-r.top;let best=null,bd=40;
  for(const a of [...B.act[0],...B.act[1]]){if(!a.role||!a.name)continue;const q=P(a.x,1.2,a.z);if(q[3]<NEAR)continue;const d=Math.hypot(q[0]-mx,q[1]-my);if(d<bd){bd=d;best=a}}
  B.sel=best?{a:best,until:performance.now()+3500}:null}
// name label above a player: number in team colour, name, position
// name label: number chip in team colour + name (+ position when big). `place` lists rects already drawn so labels
// never overlap; a label tries above the helmet, then below the feet, and is skipped if both spots are taken.
// name label under a player: number chip in team colour + name (+ position when big); `pre` adds a gold chip
// (SACK, TACKLE, INTERCEPTION…). `place` lists rects already drawn so labels never overlap.
function tag(a,big,place,pre){const c=B.cx;const top=P(a.x,4.1,a.z),foot=P(a.x,-.35,a.z);if(top[3]<NEAR)return;const fs=big?13:11;c.font=`700 ${fs}px Inter,sans-serif`;
  const label=big?`${a.full||a.name}  ·  ${a.pos||''}`:a.name;
  c.font=`800 ${fs}px Inter,sans-serif`;const pw=pre?c.measureText(pre).width+10:0;c.font=`700 ${fs}px Inter,sans-serif`;
  const nw=c.measureText(String(a.num)).width+8,tw=c.measureText(label).width+10,W=pw+nw+tw,Hh=fs+8;
  const spots=[[foot[0]-W/2,foot[1]+3],[top[0]-W/2,top[1]-Hh],[foot[0]-W/2,foot[1]+Hh+6]];let x,y;
  for(const [sx,sy] of spots){const r=[sx-2,sy-2,W+4,Hh+4];if(sy<B.H*.17||sy+Hh>B.H-2)continue;if(!place||!place.some(q=>r[0]<q[0]+q[2]&&q[0]<r[0]+r[2]&&r[1]<q[1]+q[3]&&q[1]<r[1]+r[3])){x=sx;y=sy;if(place)place.push(r);break}}
  if(x==null){if(!big&&!pre)return;[x,y]=spots[0]}
  x=Math.max(4,Math.min(B.W-W-4,x));
  if(pre){c.fillStyle='#ffd23f';c.beginPath();if(c.roundRect)c.roundRect(x,y,pw+4,Hh,[5,0,0,5]);else c.rect(x,y,pw+4,Hh);c.fill();c.font=`800 ${fs}px Inter,sans-serif`;c.fillStyle='#111';c.textAlign='left';c.textBaseline='middle';c.fillText(pre,x+5,y+Hh/2);c.font=`700 ${fs}px Inter,sans-serif`}
  const xn=x+pw;c.fillStyle=B.col[a.side];c.beginPath();if(c.roundRect)c.roundRect(xn,y,nw+4,Hh,pre?0:[5,0,0,5]);else c.rect(xn,y,nw+4,Hh);c.fill();
  c.fillStyle='rgba(8,12,18,.88)';c.beginPath();if(c.roundRect)c.roundRect(xn+nw,y,tw,Hh,[0,5,5,0]);else c.rect(xn+nw,y,tw,Hh);c.fill();
  c.textBaseline='middle';c.textAlign='center';c.fillStyle='#fff';c.fillText(String(a.num),xn+nw/2+2,y+Hh/2);c.textAlign='left';c.fillText(label,xn+nw+5,y+Hh/2)}
// Cartoon player: big helmet, shoulder pads, swinging arms and legs, dark outline so every figure reads at a glance.
function rr(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)}
function drawPlayer(a,st){const c=B.cx,u=B.uni[a.side],G=GEAR[a.pos]||GEAR.LB,L=looks(a);const ft=P(a.x,0,a.z),hd=P(a.x,2.9*G.h,a.z);const h=ft[1]-hd[1];const w0=Math.max(3.5,ft[2]*1.2),w=w0*G.w;if(ft[0]<-60||ft[0]>B.W+60||h<=2)return;
  const f2=P(a.x+a.face,0,a.z);const face=f2[0]>=ft[0]?1:-1;
  let fall=0;if(a.down!=null&&st>=a.down)fall=Math.min(1,(st-a.down)/.22);
  let jy=0;if(a.jump!=null&&st>=a.jump)jy=Math.abs(Math.sin((st-a.jump)*7))*h*.25;
  const ol=Math.max(1,w0*.07),ink='rgba(10,14,20,.85)';const team=B.col[a.side];
  const sleeveCol=L.sleeveC===0?'#15181d':L.sleeveC===1?'#f4f4f0':team;const gloveCol=G.glove?(a.side===0?team:'#f4f4f0'):G.tape?'#f4f4f0':L.skin;
  c.save();c.translate(ft[0],ft[1]-jy);if(fall)c.rotate(face*1.45*fall*fall);c.lineWidth=ol;c.strokeStyle=ink;c.lineJoin='round';
  const sw=fall?0:Math.sin(a.step),leg=sw*w0*.2,arm=-sw*w0*.22;
  // legs, socks and cleats (kickers wear one white kicking shoe)
  [[-1,leg],[1,-leg]].forEach(([dx,o],k)=>{rr(c,dx*w*.07-w*.14+o,-h*.44,w*.28,h*.42,w*.1);c.fillStyle=u.pant;c.fill();c.stroke();c.fillStyle=u.trim===u.pant?'#15181d':u.trim;c.fillRect(dx*w*.07-w*.14+o,-h*.16,w*.28,h*.06);
    rr(c,dx*w*.07-w*.16+o+face*w0*.03,-h*.06,w*.34,h*.07,w*.05);c.fillStyle=G.kshoe&&k===1?'#f4f4f0':['#15181d','#f4f4f0',team][L.cleat];c.fill();c.stroke()});
  // towel tucked at the waist
  if(G.towel){c.fillStyle='#f4f4f0';c.fillRect(face*w*.12-w*.06,-h*.45,w*.12,h*.14)}
  // arms: jersey sleeve, forearm (skin or compression sleeve), hand (skin, glove or tape), QB play-call wristband
  const armP=sd=>{const ax=sd*w*.38+arm*sd;rr(c,ax-w0*.1,-h*.74,w0*.2,h*.16,w0*.1);c.fillStyle=u.jer;c.fill();c.stroke();
    rr(c,ax-w0*.085,-h*.6,w0*.17,h*.16,w0*.08);c.fillStyle=G.sleeve?sleeveCol:L.skin;c.fill();c.stroke();
    if(G.band&&sd===face){c.fillStyle='#f4f4f0';c.fillRect(ax-w0*.09,-h*.5,w0*.18,h*.05)}
    c.beginPath();c.arc(ax,-h*.42,w0*.11,0,6.283);c.fillStyle=gloveCol;c.fill();c.stroke()};
  armP(-face);
  // torso with shoulder pads (linemen are wider), neck roll for some defenders
  c.beginPath();c.moveTo(-w*.52,-h*.74);c.quadraticCurveTo(-w*.56,-h*.87,-w*.32,-h*.87);c.lineTo(w*.32,-h*.87);c.quadraticCurveTo(w*.56,-h*.87,w*.52,-h*.74);c.lineTo(w*.36,-h*.42);c.lineTo(-w*.36,-h*.42);c.closePath();c.fillStyle=u.jer;c.fill();c.stroke();
  c.fillStyle=u.trim;c.fillRect(-w*.36,-h*.49,w*.72,h*.04);
  if(w0>7){c.fillStyle=u.num;c.font=`900 ${Math.round(h*.23)}px "Barlow Condensed",Inter,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=Math.max(1,w0*.06);c.strokeStyle=u.num==='#fff'||u.num==='#ffffff'?'rgba(0,0,0,.35)':'rgba(255,255,255,.6)';c.strokeText(String(a.num),0,-h*.63);c.fillText(String(a.num),0,-h*.63);c.lineWidth=ol;c.strokeStyle=ink}
  if(G.roll){rr(c,-w0*.3,-h*.9,w0*.6,h*.05,w0*.05);c.fillStyle='#2a2f38';c.fill()}
  armP(face);
  // helmet: shell, stripe, ear hole, cage by position (kickers one bar, linemen a full cage), optional tinted visor
  const hr=w0*.36,hy=-h*.87-hr*.78;c.beginPath();c.arc(0,hy,hr,0,6.283);c.fillStyle=u.hel;c.fill();c.stroke();
  c.fillStyle='rgba(255,255,255,.75)';c.fillRect(-hr*.12-face*hr*.15,hy-hr,hr*.24,hr*.95);
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.arc(-face*hr*.15,hy+hr*.1,hr*.16,0,6.283);c.fill();
  c.fillStyle=L.skin;c.beginPath();c.arc(face*hr*.62,hy+hr*.2,hr*.36,0,6.283);c.fill();
  if(L.visor&&G.mask<3){c.fillStyle=L.visor;c.beginPath();c.ellipse(face*hr*.8,hy-hr*.05,hr*.22,hr*.3,0,0,6.283);c.fill()}
  c.strokeStyle='#d9dee4';c.lineWidth=Math.max(1,w0*.07);c.beginPath();c.moveTo(face*hr*.55,hy-hr*.15);c.lineTo(face*hr*1.18,hy-hr*.05);c.lineTo(face*hr*1.1,hy+hr*.55);c.lineTo(face*hr*.45,hy+hr*.62);
  if(G.mask>=2){c.moveTo(face*hr*.5,hy+hr*.25);c.lineTo(face*hr*1.15,hy+hr*.25)}if(G.mask>=3){c.moveTo(face*hr*.85,hy-hr*.1);c.lineTo(face*hr*.8,hy+hr*.6)}c.stroke();
  c.restore()}
function drawBall(b){if(!b)return;const c=B.cx,q=P(b.x,b.h+.15,b.z);const s=Math.max(2.2,q[2]*.32);c.save();c.translate(q[0],q[1]);if(b.spin!=null)c.rotate(-.5+b.spin*1);c.fillStyle='#7b3a12';c.beginPath();c.ellipse(0,0,s,s*.62,0,0,6.283);c.fill();c.strokeStyle='#fff';c.lineWidth=Math.max(.8,s*.15);c.beginPath();c.moveTo(-s*.4,0);c.lineTo(s*.4,0);c.stroke();c.restore()}

// ---- instant replay ----
// Every play scene keeps a snapshot of its actors' tracks, so it can be re-run later from another camera.
const ACTF=['tr','down','jump','role','num','pid','name','full','pos'];
const snapActors=()=>[...B.act[0],...B.act[1]].map(a=>[a,...ACTF.map(k=>a[k])]);
const applySnap=sn=>{for(const r of sn){const a=r[0];ACTF.forEach((k,i)=>a[k]=r[i+1])}};
function replay(angle,sc,cb){sc=sc||B.lastPlay;if(!sc||!sc.snap||B.rp)return 0;
  const from=Math.max(0,(sc.tS||0)-.45),to=Math.min(sc.dur,(sc.tRes||sc.dur)+.7);if(to-from<.4)return 0;
  const rate=Math.max(.42,(to-from)/7);
  const b0=ballAt(sc,from),b1=ballAt(sc,to);let dir=Math.sign(b1.x-b0.x)||sc.dir||1;
  const goal=dir>0?110:-10;
  const cur=snapActors();applySnap(sc.snap);
  B.rp={sc,angle:angle||'sky',from,rate,start:B.clock,endAt:B.clock+(to-from)/rate,dir,goal,cur,cb,curBall:B.ballP};
  B.rc.x=b0.x;B.rc.z=b0.z;B.shake=0;
  return (to-from)/rate}
function endReplay(fire){const r=B.rp;if(!r)return;B.rp=null;applySnap(r.cur);
  const sc=B.sc;if(sc){const t=sc.dur;for(const s of B.act)for(const a of s){const [x,z]=posAt(a,t);a.x=x;a.z=z}B.ballP=ballAt(sc,t)}else B.ballP=r.curBall;
  if(fire&&r.cb)try{r.cb()}catch(e){console.error(e)}}

// ---- motion rules: nobody teleports ----
// 1) Between plays, players jog to the new formation at a believable pace; the pre-snap phase stretches to allow it.
// 2) If the reset is too big to jog (possession change, kickoff, long gain) the broadcast cuts to a fresh shot instead.
// 3) After that, every non-ball-carrier is speed-capped, so pursuit and coverage never zip across the field.
const JOG=7.5,RUN=10.2,CUTD=11;
function shiftScene(sc,tB,ex){for(const s of B.act)for(const a of s){if(!a.tr)continue;for(const w of a.tr)if(w[0]>=tB-1e-6)w[0]+=ex}
  for(const g of sc.ball){if(g.t0>=tB-1e-6){g.t0+=ex;if(g.t1!=null)g.t1+=ex}}for(const v of sc.ev)if(v.t>=tB-1e-6)v.t+=ex;
  for(const a of [...B.act[0],...B.act[1]]){if(a.down!=null&&a.down>=tB)a.down+=ex;if(a.jump!=null&&a.jump>=tB)a.jump+=ex}
  sc.tS=(sc.tS||tB)+ex;sc.tRes+=ex;sc.dur+=ex;const f=sc.cam;if(f)sc.cam=t=>f(t<=tB+ex?t*tB/(tB+ex):t-ex)}
function settleMotion(sc,isPlay,posChanged){const tB=B._tB||.7;const L=[...B.act[0],...B.act[1]].filter(a=>a.tr&&a.tr.length>=3&&a.tr[1][0]===0);
  if(isPlay&&L.length){let mx=0;for(const a of L){const f=a.tr[2];mx=Math.max(mx,Math.hypot(f[1]-a.tr[0][1],f[2]-a.tr[0][2]))}
    if(posChanged||mx>CUTD){// cut: everyone is already set when the shot opens
      for(const a of L){const f=a.tr[2];a.tr[0][1]=a.tr[1][1]=f[1];a.tr[0][2]=a.tr[1][2]=f[2];a.x=f[1];a.z=f[2]}
      sc.cut=true;const b=ballAt(sc,tB);const ct=sc.cam&&sc.cam(0);B.camX=B.camT=Math.max(-6,Math.min(106,ct!=null?ct:b.x));B.zoom=B.zoomT=sc.zoom||1}
    else if(mx/tB>JOG&&!(LV&&LV.speed>=4))shiftScene(sc,tB,mx/JOG-tB)}
  const hold=new Set(sc.ball.filter(g=>g.hold).map(g=>g.hold));
  for(const s of B.act)for(const a of s){if(hold.has(a)||!a.tr)continue;const tr=a.tr;
    for(let i=1;i<tr.length;i++){const p=tr[i-1],q=tr[i],dt=q[0]-p[0];if(dt<=0){q[1]=p[1];q[2]=p[2];continue}
      const dx=q[1]-p[1],dz=q[2]-p[2],d=Math.hypot(dx,dz),vm=(q[3]?JOG*1.25:RUN)*dt;if(d>vm){const k=vm/d;q[1]=p[1]+dx*k;q[2]=p[2]+dz*k}}}}

// ---- public API ----
const NOPLAY=['start','half','final','period','to','inj','downs','td'];
function play(e,prev){if(!B.cv)return {dur:0,tRes:0};let sc;if(B.rp)endReplay(false);
  try{sc=build(e,prev)}catch(err){console.error(err);sc=null}
  if(!sc){sc=newScene(e,1);sc.tRes=.1;sc.ball=[{t0:0,at:[B.ballP.x,B.ballP.z,0]}];for(const s of B.act)for(const a of s)a.tr=null}
  {const isPlay=!NOPLAY.includes(e.k);const pc=isPlay&&B.prevPlayPos!=null&&B.prevPlayPos!==e.pos;try{settleMotion(sc,isPlay,pc)}catch(err){console.error(err)}if(isPlay)B.prevPlayPos=e.pos}
  sc.t0=B.clock;B.sc=sc;B.flagP=null;
  // TV overlay lines for this snap (pre-snap state)
  const live=!['start','half','final','period','td','pat','ko','ret','onside','to','inj'].includes(e.k);
  if(prev&&live&&prev.q!==undefined&&prev.pos===e.pos){const los=Xof(prev.yl,prev.pos),dir=dirOf(prev.pos);B.ov={los,fd:prev.togo<100-prev.yl?Xof(prev.yl+prev.togo,prev.pos):null,dir,rz:100-prev.yl<=20}}else B.ov=null;
  if(!NOPLAY.includes(e.k)){sc.tS=sc.tS||B._tS;sc.dir=dirOf(e.pos);sc.ov=B.ov;sc.snap=snapActors();B.lastPlay=sc}
  return {dur:sc.dur,tRes:sc.tRes}}
function settle(e){// called when the scene result is revealed: where the next snap will be
  if(!e)return;const b=B.ballP;if(b&&b.z&&!B.rp)B.ballZ=b.z;B.lastPos=e.pos}
function snapTo(e){if(!B.cv||!e)return;if(B.rp){B.rp.cb=null;endReplay(false)}B.sc=null;B.ov=null;const X=Xof(Math.min(99,Math.max(1,e.yl)),e.pos);B.ballP={x:X,z:MID,h:0};B.camT=X;for(const s of B.act)for(const a of s){a.tr=null;a.down=null;a.jump=null}}
function setHype(h){B.hypeT=Math.max(.1,Math.min(1,h))}
function boost(h){B.hype=Math.min(1,B.hype+h)}
if(typeof window!=='undefined')window.__BC=B;
return {mount,stop,play,after,clearQ,settle,snapTo,setHype,boost,replay,endReplay:()=>endReplay(true),get replaying(){return !!B.rp},get lastPlay(){return B.lastPlay},celebrate:(tid,pos)=>celebrate(tid,pos),get clock(){return B.clock},get B(){return B}}})();
