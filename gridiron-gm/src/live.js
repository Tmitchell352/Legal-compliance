// ---------- LIVE ----------
// The live/coached game viewer. Inlined by build.py inside the UI block (after broadcast.js).
// Flow: tickLive() advances one log entry → startPlay() starts the broadcast scene (BC.play) and schedules
// reveal() at the moment the play's result happens (score bug, text, crowd, banners) → after the scene ends,
// tickLive() runs again. All timing runs on BC's clock, so Pause and the speed button affect everything.
let LV=null;
const buzz=p=>{try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}};
// ---- stadium audio, all synthesized with WebAudio ----
const SND={ctx:null,master:null,nb:null,bed:null,bedG:null,bedF:null,
  on:(()=>{try{return localStorage.getItem('ggm-snd')!=='0'}catch(e){return true}})(),
  init(){try{if(!this.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();
      this.master=c.createGain();this.master.gain.value=.9;const comp=c.createDynamicsCompressor();this.master.connect(comp);comp.connect(c.destination);
      const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;this.nb=b}
    if(this.ctx.state==='suspended')this.ctx.resume()}catch(e){}},
  save(){try{localStorage.setItem('ggm-snd',this.on?'1':'0')}catch(e){}},
  ok(){return this.on&&this.ctx&&this.nb},
  src(){const s=this.ctx.createBufferSource();s.buffer=this.nb;s.loop=true;return s},
  env(node,t0,a,peak,dur){const g=this.ctx.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t0+a);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);node.connect(g);g.connect(this.master);return g},
  bedStart(){if(!this.ok()||this.bed)return;try{const c=this.ctx,s=this.src(),f=c.createBiquadFilter(),sh=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.frequency.value=600;f.Q.value=.45;sh.type='lowshelf';sh.frequency.value=220;sh.gain.value=6;g.gain.value=.0001;
    s.connect(f);f.connect(sh);sh.connect(g);g.connect(this.master);s.start();this.bed=s;this.bedG=g;this.bedF=f;this.level(BC.B.hype)}catch(e){}},
  bedStop(){try{if(this.bed)this.bed.stop()}catch(e){}this.bed=null;this.bedG=null},
  level(h){if(!this.bedG||!this.ctx)return;const t=this.ctx.currentTime;this.bedG.gain.setTargetAtTime(.02+h*.1,t,.7);this.bedF.frequency.setTargetAtTime(480+h*520,t,.7)},
  noise(dur,vol,f,q=.6,f2){if(!this.ok())return;try{const c=this.ctx,t=c.currentTime,s=this.src(),fl=c.createBiquadFilter();fl.type='bandpass';fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;s.connect(fl);this.env(fl,t,Math.min(.3,dur*.2),vol,dur);s.start(t,Math.random());s.stop(t+dur+.05)}catch(e){}},
  tone(type,f,t0,dur,vol,f2){try{const c=this.ctx,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+dur);this.env(o,t0,.01,vol,dur);o.start(t0);o.stop(t0+dur+.05)}catch(e){}},
  cheer(p=1){if(!this.ok())return;this.noise(1.5+p*1.8,.16*p+.06,900,.5);this.noise(1.2+p*1.2,.09*p,1900,.8);const t=this.ctx.currentTime;for(let i=0;i<Math.round(4*p);i++){const t0=t+Math.random()*1.4;this.tone('sine',1300+Math.random()*700,t0,.45,.012,2100+Math.random()*700)}},
  groan(){this.noise(1.7,.12,440,1.4,210)},
  ooh(){this.noise(1.1,.1,360,3,560)},
  horn(){if(!this.ok())return;const c=this.ctx,t=c.currentTime;for(const f of [196,247,294]){try{const o=c.createOscillator(),lp=c.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;lp.type='lowpass';lp.frequency.value=1300;o.connect(lp);this.env(lp,t,.06,.06,1.7);o.start(t);o.stop(t+1.8)}catch(e){}}},
  whistle(){if(!this.ok())return;try{const c=this.ctx,o=c.createOscillator(),l=c.createOscillator(),lg=c.createGain();o.frequency.value=2900;l.frequency.value=28;lg.gain.value=140;l.connect(lg);lg.connect(o.frequency);const t=c.currentTime;this.env(o,t,.01,.05,.42);o.start();l.start();o.stop(t+.45);l.stop(t+.45)}catch(e){}},
  thud(p=1){if(!this.ok())return;const t=this.ctx.currentTime;this.tone('sine',95,t,.22,.3*p,40);this.noise(.12,.1*p,300,1)},
  kick(){if(!this.ok())return;const t=this.ctx.currentTime;this.tone('sine',170,t,.12,.28,70);this.noise(.06,.12,1300,1)},
  hut(){this.noise(.1,.035,700,4)},
  whoosh(){this.noise(.45,.035,1100,.8,3000)},
  // stadium organ: a short rising call-and-response riff for the home offense on big downs
  organ(){if(!this.ok())return;const t=this.ctx.currentTime;[[392,0],[523,.14],[659,.28],[784,.42],[659,.7],[784,.84]].forEach(([f,d],i)=>this.tone('square',f,t+d,i===5?.5:.13,.03))},
  // crowd chant for the home defense: two voices and two claps, twice
  chant(){if(!this.ok())return;const c=this.ctx;for(let r=0;r<2;r++){const t=c.currentTime+r*1.15;
    const v=(t0,d,f)=>{try{const s=this.src(),fl=c.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;fl.Q.value=3;s.connect(fl);this.env(fl,t0,.04,.08,d);s.start(t0,Math.random());s.stop(t0+d+.05)}catch(e){}};
    const cl=t0=>{try{const s=this.src(),fl=c.createBiquadFilter();fl.type='highpass';fl.frequency.value=1500;s.connect(fl);this.env(fl,t0,.003,.1,.09);s.start(t0,Math.random());s.stop(t0+.12)}catch(e){}};
    v(t,.22,520);v(t+.28,.3,430);cl(t+.62);cl(t+.84)}},
  roar(){this.cheer(1)}};
const KIND_BAN={td:'TOUCHDOWN',int:'INTERCEPTION',fum:'FUMBLE',fg:'FIELD GOAL',fgx:'NO GOOD',saf:'SAFETY',downs:'STOPPED!',onside:'ONSIDE KICK',blk:'BLOCKED',half:'HALFTIME',final:'FINAL'};
const hashPick=(arr,i)=>arr[((i*2654435761)>>>0)%arr.length];
const spot=(yl,pos,g)=>{const own=pos===0?g.h:g.a,opp=pos===0?g.a:g.h;return yl===50?'midfield':yl<50?ab(own)+' '+yl:ab(opp)+' '+(100-yl)};
const secsOf=e=>{const [m,s]=e.c.split(':').map(Number);return (e.q-1)*900+(900-(m*60+s))};
function pregame(){const g=nextGame();if(!g)return;const u=S.userTid,opp=g.h===u?g.a:g.h;const A=S.teams[g.a],H=S.teams[g.h],oa=teamOvr(g.a),oh=teamOvr(g.h);
  const key=tid=>{const d=depth(tid);const def=[...d.DL,...d.LB,...d.CB,...d.S].filter(p=>!p.inj).sort((a,b)=>b.ovr-a.ovr)[0];return [d.QB[0],d.RB[0],d.WR[0],def].filter(Boolean)};
  const inj=tid=>{const d=depthRaw(tid);return POS.flatMap(pos=>d[pos].slice(0,START[pos]).filter(p=>p.inj))};
  const bar=(n,a,h)=>`<div class="rb" style="grid-template-columns:2.4em 1fr 6em 1fr 2.4em"><b class="num" style="text-align:right">${a}</b><i style="direction:rtl"><b style="width:${clamp((a-40)*2,4,100)}%;background:${A.col}"></b></i><span class="sm" style="text-align:center">${n}</span><i><b style="width:${clamp((h-40)*2,4,100)}%;background:${H.col}"></b></i><b class="num">${h}</b></div>`;
  const stories=storiesFor({gid:g.gid,tids:[g.h,g.a]}).slice(0,4);const ca=coachOf(g.a),ch=coachOf(g.h);const rh=rivalryHeat(g.h,g.a);
  openSheet(g.po?ROUNDN[g.po]:'Week '+(g.wk+1),`<div class="board vs" style="--a:${A.col};--h:${H.col}"><div class="sc"><div class="tm">${logo(g.a)}${esc(A.city)}<span class="sm" style="opacity:.75">${rec(A)}</span></div><div class="mid">AT</div><div class="tm">${logo(g.h)}${esc(H.city)}<span class="sm" style="opacity:.75">${rec(H)}</span></div></div></div>
  <div class="card">${bar('Overall',oa.ovr,oh.ovr)}${bar('Offense',oa.off,oh.off)}${bar('Defense',oa.def,oh.def)}<div class="sm mute" style="margin-top:6px">Coaches: ${esc(ca?ca.name:'—')} vs ${esc(ch?ch.name:'—')}</div></div>
  <div class="card venue"><div class="row"><div class="grow"><b>${esc(stadiumOf(g))}</b><div class="sm mute">Live broadcast · crowd, commentary, replays and play calls</div></div><div class="row" style="gap:6px"><button class="mini" data-act="lsnd" id="lvS" aria-pressed="${SND.on}">${SND.on?'Sound on':'Sound off'}</button><button class="mini" data-act="lrp" id="lvR" aria-pressed="${RPL.on}">${RPL.on?'Replays on':'Replays off'}</button></div></div></div>
  <h3>How do you want to play it?</h3><div class="btns"><button class="go wide" data-act="kick" data-v="4th">Coach it: I make 4th-down and 2-point calls</button><button class="dk wide" data-act="kick" data-v="all">Call every play: offense and defense</button><button class="wide" data-act="kick" data-v="watch">Just watch</button></div>
  <p class="sm mute">You can switch to auto, call a timeout or skip to the final at any point.</p>
  ${stories.length?`<h3>Storylines</h3>${stories.map(storyCard).join('')}`:''}
  <h3>Players to watch</h3><div class="card t"><table>${[g.a,g.h].map(t=>key(t).map(p=>`<tr data-act="pl" data-v="${p.id}"><td>${esc(ab(t))}</td><td>${p.pos} ${esc(p.name)}</td><td class="n sm">${p.st.gp?esc(statLine(p)):''}</td><td class="n">${oc(p.ovr)}</td></tr>`).join('')).join('')}</table></div>
  ${inj(g.a).length+inj(g.h).length?`<h3>Injury report</h3><div class="card sm">${[...inj(g.a),...inj(g.h)].map(p=>`${esc(ab(p.tid))} ${p.pos} ${esc(p.name)} — out (${esc(p.inj.t)})`).join('<br>')}</div>`:''}`)}
function storiesFor(o){const L=(S.stories||[]).filter(s=>s.s===S.season&&!s.end);return L.filter(s=>(o.gid!==undefined&&s.gid===o.gid)||(o.tids&&!s.gid&&o.tids.includes(s.tid))||(o.pid!==undefined&&s.pid===o.pid)||(o.tid!==undefined&&s.tid===o.tid&&!s.gid)).sort((a,b)=>b.heat-a.heat)}
const STYPE={streak:'Streak',unbeaten:'Unbeaten',winless:'Winless',record:'Record chase',mvp:'MVP race',rookie:'Rookie',hotseat:'Hot seat',owner:'Front office',contract:'Contract year',revenge:'Revenge game',rivalry:'Rivalry',comeback:'Comeback',milestone:'Milestone',clinch:'Clinched',elim:'Eliminated',race:'Playoff race',tank:'Draft race',cinderella:'Cinderella',final:'Championship',farewell:'Farewell tour',breakout:'Breakout',defend:'Title defense',coach:'New coach'};
const storyCard=s=>`<div class="card story" ${s.pid?`data-act="pl" data-v="${s.pid}"`:s.tid>=0?`data-act="team" data-v="${s.tid}"`:''}><div class="row"><span class="pill">${esc(STYPE[s.type]||s.type||'')}</span>${s.tid>=0?logo(s.tid,'s'):''}<span class="grow"></span><span class="sm mute">${s.ph==='regular'?'Wk '+(s.upd+1):s.s}</span></div><div style="margin-top:6px;font-weight:700">${esc(s.end?s.title:s.title)}</div><div class="sm ${s.end?'':'mute'}" style="margin-top:2px">${esc(s.end||s.body||'')}</div></div>`;
const STADIUM=['Stadium','Field','Coliseum','Memorial Stadium','Bowl','Park'];
const stadiumOf=g=>{const H=S.teams[g.h];let h=0;for(const c of H.city+H.name)h=(h*31+c.charCodeAt(0))>>>0;return H.city+' '+STADIUM[h%STADIUM.length]};
const tempOf=g=>{const w=g.wx||'Clear';let h=0;for(const c of String(g.gid))h=(h*31+c.charCodeAt(0))>>>0;const r=h%12;return w==='Snow'?22+r:w==='Cold'?30+r:w==='Rain'?46+r:w==='Windy'?44+r:58+r+(g.wk!=null&&g.wk<6?10:0)};
// which team a result favours: 0 = home, 1 = away (log pos is 0 for home possession)
function benefit(e){const k=e.k,t=e.t||'';
  if(k==='td'||k==='fg'||k==='ret'||k==='onside')return {s:e.pos,p:k==='td'?1:k==='ret'?.7:k==='onside'?.9:.5};
  if(k==='int')return {s:/for six/.test(t)?e.pos:1-e.pos,p:.9};
  if(k==='fum'||k==='downs'||k==='saf'||k==='fgx')return {s:1-e.pos,p:k==='fgx'?.6:.85};
  if(k==='blk')return {s:/touchdown/.test(t)?e.pos:1-e.pos,p:.9};
  if(k==='sack')return {s:1-e.pos,p:.5};
  if(k==='pat'&&/Two-point conversion is GOOD/.test(t))return {s:e.pos,p:.6};
  if((k==='run'||k==='pass')&&(e.y||0)>=15)return {s:e.pos,p:.55+Math.min(.3,(e.y-15)/60)};
  if((k==='run'||k==='pass'||k==='inc')&&e.down===1&&false)return null;
  if(k==='inc'&&e.down>=4)return {s:1-e.pos,p:.5};
  return null}
function liveOpen(gid,log,G){const g=S.games[gid];if(LV)BC.stop();
  LV={gid,g,log,G,i:-1,accd:-1,speed:1,paused:false,acc:{},tab:'plays',gDone:!G,finalized:!G,replay:!G,base:{},wp:[],used:{},awaiting:false,lastSc:null};
  const A=S.teams[g.a],H=S.teams[g.h];
  openSheet(ab(g.a)+' at '+ab(g.h),`<div class="bc" id="bcWrap"><div id="bcCv"></div>
     <div class="tvtop"><span class="livedot">${G?'LIVE':'REPLAY'}</span><span id="lvTag"></span><span class="grow"></span>${g.wx&&g.wx!=='Clear'?`<span class="tvwx">${esc(g.wx)}</span>`:''}</div>
     <div id="lvBan" class="ban"></div><div id="lvCard"></div><div id="lvL3"></div><div id="lvBug"></div><div id="lvRp"></div><div id="lvWipe" aria-hidden="true"></div></div>
   <div id="lvPlay" class="lvplay"></div><div id="lvDec"></div>
   <div class="lvctl"><button class="mini" data-act="lpause" id="lvP">Pause</button><button class="mini" data-act="lspeed" id="spd">1×</button><button class="mini" data-act="lsnd" id="lvS" aria-pressed="${SND.on}">${SND.on?'Sound on':'Sound off'}</button>${G?`<button class="mini" data-act="lto" id="lvTO">Timeout</button>`:''}<button class="mini go" data-act="lskip">Skip to final</button></div>
   <div id="lvWP"></div><div id="lvDrive" class="sm mute" style="margin:6px 2px"></div>
   <div class="seg" id="lvTabs"></div><div id="lvTab"></div>`);
  $('#sheet').classList.add('live');
  for(const s of (S.stories||[]).filter(s=>s.s===S.season&&!s.end&&s.pid&&(s.type==='record'||s.type==='milestone'))){const p=PM.get(s.pid);if(!p)continue;const st={...p.st},car=careerTot(p);if(g.done)for(const e of log)for(const [pid,k,v] of e.d||[])if(pid===p.id){st[k]=(st[k]||0)-v;car[k]=(car[k]||0)-v}LV.base[p.id]={st,car}}
  BC.mount($('#bcCv'),g);SND.init();SND.bedStart();
  $('#lvBug').innerHTML=bugHTML({q:1,c:'15:00',s:[0,0],tos:[3,3],k:'start',pos:-1},false);
  tickLive()}
function acc(e,sign=1){for(const [pid,k,v] of e.d||[]){const o=LV.acc[pid]||(LV.acc[pid]={});o[k]=(o[k]||0)+v*sign}}
function liveStatsHTML(){const g=LV.g,rows=[];for(const side of [g.a,g.h]){const L=Object.entries(LV.acc).map(([id,s])=>({p:PM.get(+id),s})).filter(x=>x.p&&x.p.tid===side);
  const top=(f,fmt)=>{const x=L.filter(x=>f(x.s)>0).sort((a,b)=>f(b.s)-f(a.s))[0];return x?`<tr data-act="pl" data-v="${x.p.id}"><td>${esc(x.p.name)}</td><td class="n sm">${fmt(x.s)}</td></tr>`:''};
  const sum=k=>L.reduce((a,x)=>a+(x.s[k]||0),0);
  rows.push(`<h3>${esc(S.teams[side].city)}</h3><div class="card t"><table><tr><td class="sm mute">Team</td><td class="n sm">${sum('py')} pass yds · ${sum('ry')} rush yds</td></tr>${top(s=>s.pa||0,s=>`${s.pc||0}/${s.pa}, ${s.py||0} yds, ${s.ptd||0} TD${s.pi?', '+s.pi+' INT':''}`)}${top(s=>s.ry||0,s=>`${s.ra||0} car, ${s.ry} yds${s.rtd?', '+s.rtd+' TD':''}`)}${top(s=>s.rey||0,s=>`${s.rc||0} rec, ${s.rey} yds${s.retd?', '+s.retd+' TD':''}`)}${top(s=>(s.tk||0)+(s.sk||0)*3+(s.in||0)*5,s=>`${s.tk||0} tck${s.sk?', '+s.sk+' sk':''}${s.in?', '+s.in+' INT':''}`)}</table></div>`)}return rows.join('')}
// ---- commentary: play-by-play text is the log line; this adds the colour analyst ----
function comm(e,i){const L=LV,p=L.log[i-1];const g=L.g;const out=[];const y=e.y;
  const pickU=(key,arr)=>{const used=L.used[key]||(L.used[key]=new Set());if(used.size>=arr.length)used.clear();let j=((i*2654435761)>>>0)%arr.length;for(let n=0;n<arr.length&&used.has(j);n++)j=(j+1)%arr.length;used.add(j);return arr[j]};
  const C={td:['The crowd is on its feet!','What a moment. That is how you finish a drive.','Six points, and the sideline erupts.','You could feel that one coming.','Put it on the highlight reel.','Paydirt!'],
    int:['Huge turnover! The defense was waiting for that one.','He never saw the defender. Costly mistake.','That changes the feel of this game in a hurry.','Read it all the way. Great jump on the ball.'],
    fum:['Ball is out! Somebody has to protect the football there.','Turnover! The defense smelled blood.','Ball security, ball security. That one hurts.'],
    sack:['Got him! The pocket collapsed in a hurry.','Nowhere to go with it. Big win up front for the defense.','Drive-killer. He held it a beat too long.'],
    fg:['Right down the middle.','Points on the board. Not a touchdown, but it counts.','Ice in his veins.'],fgx:['Oh no. You have to make those.','That will haunt them if this stays close.'],
    downs:['They rolled the dice and came up empty. Huge stop.','Defense stands tall!','What a goal-line stand of a moment.'],
    longrun:['He found a crease and he was GONE.','Hit the hole and turned on the jets.','Broke one tackle, then another — what a run.','The offensive line opened up a highway.'],
    longpass:['Dropped it right in the bucket.','What a throw, what a catch!','Beat his man by a step and it was perfect.','Threaded the needle.'],
    stuff:['Stuffed at the line.','Nothing there. The front seven won that rep.','Met in the backfield.'],
    pen:['That is a drive-killer.','Costly flag.','The officials want a word.'],blk:['GOT A HAND ON IT!'],onside:['The kicking team comes up with it — unbelievable!']};
  if(e.k==='td')out.push(pickU('td',C.td));else if(C[e.k]&&e.k!=='pen')out.push(pickU(e.k,C[e.k]));
  else if(e.k==='run'&&y>=20)out.push(pickU('lr',C.longrun));else if(e.k==='pass'&&y>=25)out.push(pickU('lp',C.longpass));else if(e.k==='run'&&y!==null&&y<=0)out.push(pickU('st',C.stuff));else if(e.k==='pen'&&y<0)out.push(pickU('pen',C.pen));
  // defensive play-call outcomes
  if(e.dc){const dc=e.dc;if(dc==='blitz'&&e.k==='sack')out.unshift('They sent the house — and got home!');else if(dc==='blitz'&&(e.k==='pass'||e.k==='run')&&y>=15)out.unshift('Brought the blitz and got burned.');
    else if(dc==='dime'&&(e.k==='inc'||e.k==='int'))out.unshift('Nobody open. That coverage was airtight.');else if(dc==='box'&&e.k==='run'&&y<=1)out.unshift('Eight in the box and nowhere to go.');else if(dc==='box'&&e.k==='pass'&&y>=15)out.unshift('They loaded the box and he made them pay through the air.')}
  if(p&&p.s){const ld=s=>Math.sign(s[0]-s[1]);if(ld(p.s)!==ld(e.s)&&e.s[0]!==e.s[1]&&p.s[0]!==p.s[1])out.push('And that is a lead change!');else if(e.s[0]===e.s[1]&&p.s[0]!==p.s[1])out.push('We are all tied up.')}
  if(p&&p.pos===e.pos&&p.down===4&&['run','pass'].includes(e.k)&&e.down===1)out.unshift('They went for it on fourth down — and got it!');
  else if(p&&p.pos===e.pos&&p.down===3&&p.togo>=8&&['run','pass'].includes(e.k)&&e.down===1&&e.k!=='td')out.push('Third and long, and they move the sticks!');
  if(p&&p.pos===e.pos&&100-p.yl>20&&100-e.yl<=20&&100-e.yl>0&&['run','pass'].includes(e.k))out.push('And now they are in the red zone.');
  if(p&&((p.q===2||p.q===4)&&p.q===e.q&&secsOf(p)<(p.q*900-120)&&secsOf(e)>=(e.q*900-120)))out.push('Two-minute warning.');
  // unanswered points
  if(['td','fg','saf'].includes(e.k)&&p&&p.s){let n=0;const sc=e.s[0]!==p.s[0]?0:1;for(let j=i;j>0;j--){const a=L.log[j],b=L.log[j-1];if(!b.s)break;if(a.s[1-sc]!==b.s[1-sc])break;n+=a.s[sc]-b.s[sc]}if(n>=14)out.push(`That is ${n} unanswered for ${ab(sc===0?g.h:g.a)}.`)}
  // in-game player milestones
  for(const [pid,k,v] of e.d||[]){if(v<=0)continue;const pl=PM.get(pid);if(!pl)continue;const now=L.acc[pid]?.[k]||0,was=now-v;
    if(k==='py'&&was<300&&now>=300)out.push(`${pl.name} has gone over 300 yards passing.`);
    if(k==='ry'&&was<100&&now>=100)out.push(`Century mark for ${pl.name} — over 100 on the ground.`);
    if(k==='rey'&&was<100&&now>=100)out.push(`${pl.name} is over 100 receiving yards today.`);
    if(k==='ptd'&&now>=2&&e.k!=='pat')out.push(`That is touchdown pass number ${now} for ${pl.name}.`);
    if(k==='sk'&&now>=2&&was<now)out.push(`${pl.name} has ${now} sacks in this one.`);
    for(const s of (S.stories||[]).filter(s=>s.pid===pid&&s.s===S.season&&!s.end&&s.stat===k)){
      if(s.type==='record'){const tot=(L.base[pid]?.st?.[k]||0)+now;const left=s.rv-tot;out.push(left>0?`${pl.name} is now at ${fmtN(tot)} ${STATN[k]} — ${fmtN(left)} shy of the record.`:`${pl.name} has the single-season ${STATN[k]} record! ${fmtN(tot)} and counting.`)}
      if(s.type==='milestone'){const tot=(L.base[pid]?.car?.[k]||0)+now;if(tot>=s.m&&!L['ms'+s.key]){L['ms'+s.key]=1;out.unshift(`MILESTONE: that gives ${pl.name} ${fmtN(s.m)} career ${STATN[k]}!`)}}}}
  return out.slice(0,2).join(' ')}
// ---- TV score bug ----
function bugHTML(e,fin){const g=LV.g,A=S.teams[g.a],H=S.teams[g.h],s=e.s||[0,0];const poss=e.pos===0?g.h:e.pos===1?g.a:-1;
  const dots=n=>[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('');const dd=['','1st','2nd','3rd','4th'][e.down]||'';
  const showDD=!fin&&dd&&!['half','final','start','ko','td','pat','period'].includes(e.k);
  const old=LV.lastSc||[s[0],s[1]];LV.lastSc=[s[0],s[1]];
  const tm=(t,sc,tos,has,chg)=>`<div class="tb${has?' has':''}" style="--c:${t.col}"><span class="tabv">${esc(t.abv)}</span><span class="tpts${chg?' pop':''}">${sc}</span><span class="tos">${dots(tos)}</span></div>`;
  return `<div class="tvbug">${tm(A,s[1],e.tos?e.tos[1]:3,poss===g.a&&!fin,old[1]!==s[1])}${tm(H,s[0],e.tos?e.tos[0]:3,poss===g.h&&!fin,old[0]!==s[0])}
    <div class="tclk">${fin?'FINAL'+(g.ot||e.q>4?'/OT':''):e.k==='half'?'HALF':(e.q>4?'OT':'Q'+e.q)+' '+esc(e.c)}</div>${showDD?`<div class="tdd${e.down>=3?' hot':''}">${dd} &amp; ${e.togo>=100-e.yl?'Goal':e.togo}</div>`:''}</div>`}
function banner(e){const t=KIND_BAN[e.k];if(!t)return;const el=$('#lvBan');if(!el)return;const g=LV.g;
  const ben=['int','fum','downs','blk'].includes(e.k)?(e.pos===0?g.a:g.h):e.k==='saf'?(e.pos===0?g.a:g.h):e.k==='final'?(g.hs>g.as?g.h:g.a):e.k==='onside'?null:(e.pos===0?g.h:g.a);
  const b2=e.k==='int'&&/for six/.test(e.t)?(e.pos===0?g.h:g.a):ben;
  el.innerHTML=`<div style="background:${b2!=null&&b2>=0?S.teams[b2].col:'#071a10'}">${t}</div>`;el.classList.remove('on');void el.offsetWidth;el.classList.add('on')}
function lowerThird(e){const pid=['ptd','py','rtd','ry','retd','rey','sk','in','fgm','krtd','prtd'].map(k=>(e.d||[]).find(d=>d[1]===k&&d[2]>0)).find(Boolean);if(!pid)return;
  const big=e.k==='td'||e.k==='sack'||e.k==='int'||e.k==='fg'||(e.y||0)>=15||(e.d||[]).some(d=>/td$/.test(d[1]));if(!big)return;
  const id=pid[0],p=PM.get(id),s=LV.acc[id]||{};if(!p)return;let line='';
  if(s.pa)line=`${s.pc||0}/${s.pa} · ${s.py||0} YDS · ${s.ptd||0} TD${s.pi?' · '+s.pi+' INT':''}`;else if(s.ra)line=`${s.ra} CAR · ${s.ry||0} YDS${s.rtd?' · '+s.rtd+' TD':''}`;else if(s.rc)line=`${s.rc} REC · ${s.rey||0} YDS${s.retd?' · '+s.retd+' TD':''}`;
  else if(s.sk||s.in)line=`${s.tk||0} TCK${s.sk?' · '+s.sk+' SACK'+(s.sk>1?'S':''):''}${s.in?' · '+s.in+' INT':''}`;else if(s.fga)line=`${s.fgm||0}/${s.fga} FG`;else return;
  const el=$('#lvL3');if(!el)return;el.innerHTML=`<div class="l3" style="--c:${S.teams[p.tid].col}"><b>#${p.num??''}</b><span><b>${esc(p.name.toUpperCase())}</b><small>${p.pos} · ${esc(S.teams[p.tid].abv)} · ${line}</small></span></div>`;el.classList.add('on');
  const L=LV;BC.after(3.4,()=>{if(LV===L)el.classList.remove('on')})}
function card(html,sec){const el=$('#lvCard');if(!el)return;el.innerHTML=`<div class="tvcard">${html}</div>`;el.classList.add('on');const L=LV;BC.after(sec,()=>{if(LV===L)el.classList.remove('on')})}
function teamTot(side){const g=LV.g,tid=side?g.a:g.h;let py=0,ry=0;for(const [id,s] of Object.entries(LV.acc)){const p=PM.get(+id);if(p&&p.tid===tid){py+=s.py||0;ry+=s.ry||0}}
  let to=0;for(const e of LV.log.slice(0,LV.i+1))if((e.k==='int'&&!/for six/.test(e.t)&&e.pos===side)||(e.k==='int'&&/for six/.test(e.t)&&e.pos!==side)||(e.k==='fum'&&e.pos===side))to++;return {py,ry,to}}
function setTag(){const L=LV,e=L.log[L.i];const el=$('#lvTag');if(!el||!e)return;const t=[];if(e.dc&&e.pos===(L.g.h===S.userTid?1:0))t.push('DEF · '+({base:'BASE',blitz:'BLITZ',box:'STACK THE BOX',dime:'DIME'}[e.dc]));
  if(e.k==='pen')t.push('FLAG');else if(e.q!==undefined&&100-e.yl<=20&&100-e.yl>0&&!['td','pat','ko','final','half'].includes(e.k))t.push('RED ZONE');el.innerHTML=t.map(x=>`<span class="ttag${x==='FLAG'?' flag':''}">${x}</span>`).join('')}
function crowd(e){const L=LV,g=L.g,wp=e.wp??.5;const close=1-Math.min(1,Math.abs(wp-.5)*2.2);let h=.18+close*.25+(e.q>=4?.15:0)+(e.q>4?.1:0)+(e.down>=3?.1:0)+(100-e.yl<=20?.08:0);BC.setHype(h);SND.level(h)}
// shown at the moment the play's result happens
function reveal(quiet){const L=LV;if(!L)return;const e=L.log[L.i];if(!e)return;const g=L.g;const fin=L.gDone&&L.i>=L.log.length-1&&L.finalized;
  while(L.accd<L.i){L.accd++;acc(L.log[L.accd])}
  if(L.i===0||(L.log[L.i-1]&&L.log[L.i-1].pos!==e.pos)||['ko','ret','td','fg','pat','start'].includes(e.k)){if(!['td','pat','fg'].includes(e.k))L.driveStart={yl:e.yl,pos:e.pos,i:L.i,secs:secsOf(e)}}
  const A=S.teams[g.a],H=S.teams[g.h];
  $('#lvBug').innerHTML=bugHTML(e,fin);setTag();BC.settle(e);
  if(!quiet){if(e.b&&e.k!=='half'||e.k==='final')banner(e);
    const c=comm(e,L.i);$('#lvPlay').innerHTML=`<div class="pt ${e.b?'big':''}">${esc(e.t)}</div>${c?`<div class="cm"><span class="mic" aria-hidden="true"></span>${esc(c)}</div>`:''}`;
    lowerThird(e);crowd(e);
    const bn=benefit(e);if(bn){const home=bn.s===0;BC.boost(home?bn.p*.6:0);if(home){SND.cheer(bn.p);if(e.k==='td')SND.horn()}else{if(bn.p>=.8){SND.groan();BC.setHype(.12);SND.level(.08)}else SND.ooh()}
      const mine=(bn.s===0?g.h:g.a)===S.userTid;if(bn.p>=.8)buzz(mine?[40,40,90]:[25])}
    if(['half','final','period','to','pen','inj'].includes(e.k))SND.whistle();
    if(e.k==='start'){card(`<small>${g.po?esc(ROUNDN[g.po]):'Week '+(g.wk+1)} · ${esc(stadiumOf(g))}</small><b>${esc(A.city)} ${esc(A.name)}<i>at</i>${esc(H.city)} ${esc(H.name)}</b><small>${esc(g.wx||'Clear')}, ${tempOf(g)}°F · ${BC.B.night?'Under the lights':'Afternoon kickoff'}</small>`,3.2);SND.organ()}
    if(e.k==='half'||e.k==='period'&&e.q===3){const a=teamTot(1),h=teamTot(0);card(`<small>${e.k==='half'?'Halftime':'End of quarter'}</small><table><tr><th></th><th>${esc(A.abv)}</th><th>${esc(H.abv)}</th></tr><tr><td>Pass yds</td><td>${a.py}</td><td>${h.py}</td></tr><tr><td>Rush yds</td><td>${a.ry}</td><td>${h.ry}</td></tr><tr><td>Turnovers</td><td>${a.to}</td><td>${h.to}</td></tr></table>`,3.4)}}
  // win probability + momentum
  L.wp[L.i]=e.wp;const wp=e.wp??.5,ha=Math.round(wp*100);const pts=L.wp.map((w,j)=>w==null?null:[Math.min(1,secsOf(L.log[j])/3600),w]).filter(Boolean);
  let mom=0,n=0;for(let j=L.i;j>0&&n<8;j--){if(L.wp[j]==null||L.wp[j-1]==null)continue;mom+=(L.wp[j]-L.wp[j-1])*(1-n/10);n++}mom=Math.max(-1,Math.min(1,mom*4));
  $('#lvWP').innerHTML=`<div class="wpbar"><span style="width:${100-ha}%;background:${A.col}">${100-ha>=12?esc(A.abv)+' '+(100-ha)+'%':''}</span><span style="width:${ha}%;background:${H.col}">${ha>=12?esc(H.abv)+' '+ha+'%':''}</span></div>
   <svg viewBox="0 0 300 60" class="wpc" preserveAspectRatio="none" aria-label="Win probability"><line x1="0" y1="30" x2="300" y2="30" stroke="var(--line)" stroke-width="1"/><polyline fill="none" stroke="var(--pylon)" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${pts.map(([x,w])=>(x*300).toFixed(1)+','+(60-w*60).toFixed(1)).join(' ')}"/></svg><div class="sm mute" style="display:flex;justify-content:space-between"><span>${esc(A.abv)} win probability ↓</span><span>↑ ${esc(H.abv)}</span></div>
   <div class="mom" aria-label="Momentum"><span class="sm mute">${esc(A.abv)}</span><div class="mtr"><i style="${mom<0?`right:50%;width:${-mom*50}%;background:${A.col}`:`left:50%;width:${mom*50}%;background:${H.col}`}"></i></div><span class="sm mute">${esc(H.abv)}</span><b class="sm">Momentum</b></div>`;
  const ds=L.driveStart;if(ds&&!fin&&ds.pos===e.pos){const n2=L.log.slice(ds.i,L.i+1).filter(x=>['run','pass','inc','sack','kneel'].includes(x.k)).length;const yd=e.yl-ds.yl;const t=Math.max(0,secsOf(e)-ds.secs);$('#lvDrive').textContent=`${ab(e.pos===0?g.h:g.a)} drive: ${n2} play${n2===1?'':'s'}, ${yd} yds, ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`}else $('#lvDrive').textContent='';
  if(!quiet||fin)renderTab()}
function renderTab(){const L=LV;if(!L)return;const fin=L.gDone&&L.i>=L.log.length-1&&L.finalized;const tabs=[['plays','Plays'],['stats','Stats'],...(fin?[['box','Box score']]:[])];
  $('#lvTabs').innerHTML=tabs.map(([k,n])=>`<button class="${L.tab===k?'on':''}" data-act="ltab" data-v="${k}">${n}</button>`).join('');
  let h='';if(L.tab==='stats')h=liveStatsHTML();else if(L.tab==='box'&&fin)h=boxHTML(L.g);
  else{const g=L.g;let last=null;h='<div class="card feed">'+L.log.slice(0,L.i+1).map((x,j)=>({x,j})).reverse().slice(0,60).map(({x})=>{let sep='';if(last!==null&&x.q!==last)sep=`<div class="qsep">${last>4?'Overtime':'Q'+last}</div>`;last=x.q;return `<div class="${x.b?'big':''} ${['td','fg','saf','pat'].includes(x.k)?'score':''}"><span class="mute">${x.q>4?'OT':'Q'+x.q} ${x.c} · ${esc(ab(x.pos===0?g.h:g.a))}</span> ${esc(x.t)}</div>`+sep}).join('')+'</div>'}
  if(fin&&L.tab==='plays'){const pg=potg(L.g);h=`<div class="card"><div style="font-weight:700">${esc(recap(L.g))}</div>${pg?`<div class="sm" style="margin-top:6px" data-act="pl" data-v="${pg.x.id}">Player of the game: <b>${esc(pg.x.n)}</b></div>`:''}</div>`+drives(L.log,L.g)+h}
  $('#lvTab').innerHTML=h}
// pause after a play so the result can be read (in scene seconds, so it scales with speed)
function extraFor(e){if(!e)return .2;if(e.k==='final')return 0;if(e.k==='td'||e.k==='int'||e.k==='fum'||e.k==='half')return 1.1;if(e.b)return .6;if(['to','period','pat','ko'].includes(e.k))return .1;return .3}
function startPlay(){const L=LV,e=L.log[L.i],prev=L.log[L.i-1];const r=BC.play(e,prev);const idx=L.i;
  // pre-snap atmosphere on big downs
  if(prev&&prev.pos===e.pos&&prev.down>=3&&['run','pass','inc','sack','fum','int','saf'].includes(e.k)){BC.boost(.25);if(prev.pos===1)SND.chant();else if(Math.random()<.35)SND.organ()}
  BC.after(r.tRes,()=>{if(LV===L&&L.i===idx)reveal()});return r}
const DEC_ICON={
  run:'<path d="M20 44V14M20 14l-6 8M20 14l6 8"/><circle cx="20" cy="50" r="3"/>',
  short:'<path d="M14 46V30q0-8 10-10l10-2"/><path d="M34 18l-6-3M34 18l-4 5"/><circle cx="14" cy="50" r="3"/>',
  deep:'<path d="M12 48Q20 6 38 8"/><path d="M38 8l-8-1M38 8l-4 7"/><circle cx="12" cy="52" r="3"/>',
  auto:'<rect x="11" y="10" width="26" height="36" rx="3"/><path d="M17 22h14M17 30h14M17 38h9"/>',
  go:'<path d="M8 40h32M30 30l10 10-10 10"/><path d="M8 18h10M8 24h6"/>',
  punt:'<path d="M8 46Q24-2 42 40"/><path d="M42 40l-2-8M42 40l-8-3"/>',
  fg:'<path d="M24 50V30M12 30h24M12 30V8M36 30V8"/>',
  kick:'<path d="M24 50V30M12 30h24M12 30V8M36 30V8"/>',
  two:'<path d="M8 32h22M22 24l8 8-8 8"/><rect x="32" y="16" width="10" height="32" rx="2"/>',
  base:'<path d="M10 20l6 6M16 20l-6 6M21 20l6 6M27 20l-6 6M32 20l6 6M38 20l-6 6"/><path d="M15 38l6 6M21 38l-6 6M27 38l6 6M33 38l-6 6"/>',
  blitz:'<path d="M12 10l6 6M18 10l-6 6M30 10l6 6M36 10l-6 6"/><path d="M15 18l5 22M33 18l-5 22M20 40l-4-3M20 40l2-5M28 40l4-3M28 40l-2-5"/>',
  box:'<path d="M8 30l5 5M13 30l-5 5M16 30l5 5M21 30l-5 5M24 30l5 5M29 30l-5 5M32 30l5 5M37 30l-5 5"/><path d="M14 40l5 5M19 40l-5 5M28 40l5 5M33 40l-5 5"/>',
  dime:'<path d="M8 10l5 5M13 10l-5 5M35 10l5 5M40 10l-5 5M21 6l5 5M26 6l-5 5"/><path d="M14 36l5 5M19 36l-5 5M29 36l5 5M34 36l-5 5"/>'};
const decBtn=(v,label,sub,cls='')=>`<button class="pcard ${cls}" data-act="dec" data-v="${v}"><svg viewBox="0 0 48 56" aria-hidden="true">${DEC_ICON[v]||''}</svg><b>${label}</b>${sub?`<small>${sub}</small>`:''}</button>`;
function showDecision(){const L=LV,c=L.G.ctx(),n=c.need,g=L.g;if(!n)return;const me=c.posTid,mine=me===S.userTid,trail=(c.ut===0?c.sc[0]-c.sc[1]:c.sc[1]-c.sc[0]);const sit=`${['','1st','2nd','3rd','4th'][c.down]} & ${c.togo>=100-c.yl?'Goal':c.togo} at the ${spot(c.yl,c.pos,g)} · ${c.q>4?'OT':'Q'+c.q} ${c.clock} · ${trail>0?'up '+trail:trail<0?'down '+(-trail):'tied'}`;
  let opts='',rec='',head='';
  if(n.type==='4th'){const fg=Math.round(c.fgPct*100);const late=c.q>=4&&c.secs<300;const go=(c.togo<=1&&c.yl>=40)||(c.togo<=3&&c.yl>=55&&c.dist>45)||(late&&trail<0)||(c.togo<=2&&c.yl>=70);
    rec=go?'go for it':c.dist<=52&&fg>=55?'kick the field goal':'punt';head='Fourth down — your call';
    opts=decBtn('go','Go for it','Keep the offense out there','go')+decBtn('punt','Punt','Flip the field')+(n.opts.includes('fg')?decBtn('fg','Field goal',`${c.dist} yds · ${fg}%`,'dk'):'')}
  else if(n.type==='pat'){const two=c.q>=4&&[-2,-5,-10,1,5,-9].includes(trail);rec=two?'go for two':'kick it';head='Touchdown! Extra point or two?';opts=decBtn('kick','Kick the PAT','~94%','dk')+decBtn('two','Go for two','~48%','go')}
  else if(n.type==='dcall'){rec=c.togo>=8?'dime':c.togo<=2?'stack the box':c.down===3?'blitz':'base';head='Defense — call the coverage';
    opts=decBtn('base','Base','Balanced, no extra risk')+decBtn('blitz','Blitz','More sacks · burned if it fails','go')+decBtn('box','Stack the box','Stops the run · softer deep','dk')+decBtn('dime','Dime coverage','Takes away passes · run lanes open','dk')}
  else{rec=c.togo>=8?'throw it':c.togo<=2?'run it':'either';head='Offense — call the play';opts=decBtn('run','Run','Pound it','dk')+decBtn('short','Short pass','Quick, safe throw','dk')+decBtn('deep','Deep shot','Big play, more risk','go')+decBtn('auto','Coordinator','Let him call it')}
  $('#lvDec').innerHTML=`<div class="card dec"><div class="dech"><span class="dpill">${n.type==='dcall'?'DEFENSE':n.type==='call'?'OFFENSE':n.type==='pat'?'TRY':'4TH DOWN'}</span><span class="sm mute">${head}</span></div><div style="font-weight:700;margin:6px 0 10px">${esc(sit)}</div><div class="plays">${opts}</div><div class="row" style="margin-top:10px"><span class="sm mute grow">Analytics lean: <b>${rec}</b></span><button class="mini" data-act="lauto">Let the coaches handle the rest</button></div></div>`;
  $('#lvDec').scrollIntoView({block:'nearest',behavior:'smooth'})}
function tickLive(){const L=LV;if(!L)return;L.awaiting=false;
  if(L.i<L.log.length-1){L.i++;const r=startPlay();BC.after(r.dur+extraFor(L.log[L.i]),()=>{if(LV===L)afterPlay()});return}
  if(L.G&&!L.gDone){let r,n=0;const before=L.log.length;do{r=L.G.step()}while(r==='ok'&&L.log.length===before&&n++<60);
    if(r==='done')L.gDone=true;if(L.log.length>before){tickLive();return}
    if(r==='decide'){L.awaiting=true;showDecision();return}}
  if(L.gDone&&!L.finalized)endLive()}
// ---- instant replay: after a big play the broadcast cuts to a slow-motion replay from another camera ----
const RPL={on:(()=>{try{return localStorage.getItem('ggm-rp')!=='0'}catch(e){return true}})(),save(){try{localStorage.setItem('ggm-rp',this.on?'1':'0')}catch(e){}}};
function replayFor(L){const e=L.log[L.i],prev=L.log[L.i-1],next=L.log[L.i+1],lp=BC.lastPlay;if(!e||!lp)return null;const k=e.k,t=e.t||'';
  if(k==='td')return lp.e===prev?{angle:prev&&(prev.k==='ret'||prev.k==='blk'||prev.k==='int')?'tight':'ez',title:'Touchdown replay'}:null;
  if(lp.e!==e&&!(k==='downs'&&lp.e===prev))return null;
  if(next&&next.k==='td')return null; // the touchdown gets the replay
  if(k==='int')return {angle:'sky',title:'Interception'};
  if(k==='fum')return {angle:'tight',title:'Fumble'};
  if(k==='downs')return {angle:'tight',title:'The stop'};
  if(k==='blk'||(k==='fgx'&&/BLOCKED/.test(t)))return {angle:'tight',title:'Blocked kick'};
  if(k==='saf')return {angle:'tight',title:'Safety'};
  if(k==='onside'&&/!/.test(t))return {angle:'tight',title:'Onside recovery'};
  if(k==='sack'&&prev&&prev.pos===e.pos&&prev.down>=3)return {angle:'tight',title:'Sack'};
  if(k==='fg'&&(e.y||0)>=50)return {angle:'sky',title:'From '+e.y+' yards'};
  if((k==='run'||k==='pass')&&(e.y||0)>=25)return {angle:'sky',title:'Big play'};
  if(k==='ret'&&(e.y||0)>=40)return {angle:'tight',title:'Big return'};
  return null}
function afterPlay(){const L=LV;if(!L)return;
  const rp=RPL.on&&L.speed<4&&!L.noRp?replayFor(L):null;
  if(rp){const done=()=>{if(LV!==L)return;rpUI(false);tickLive()};const dur=BC.replay(rp.angle,null,done);
    if(dur>0){rpUI(true,rp.title,rp.angle);SND.level(.12);SND.whoosh();return}}
  tickLive()}
function rpUI(on,title,angle){const el=$('#lvRp');if(!el)return;const w=$('#lvWipe');if(w){w.classList.remove('go');void w.offsetWidth;w.classList.add('go')}
  if(on){el.innerHTML=`<button class="rpbadge" data-act="lrpskip" aria-label="Skip replay"><span class="rpdot"></span><b>REPLAY</b><span>${esc(title||'')}</span><small>${{ez:'End zone cam',sky:'Sky cam',tight:'Field cam'}[angle]||''} · tap to skip</small></button>`;el.classList.add('on')}
  else{el.classList.remove('on')}}
function endLive(){const L=LV;if(!L||L.finalized)return;L.finalized=true;const ph=S.phase;finishLive({gid:L.gid,G:L.G});save();S._recapPh=ph;L.tab='plays';reveal(true);$('#lvDec').innerHTML='';$('.lvctl').innerHTML=`<button class="go wide" data-act="close">Done</button>`;
  const g=L.g;if(g.hs>g.as){SND.cheer(1);SND.horn()}else SND.groan();if((g.hs>g.as?g.h:g.a)===S.userTid)BC.celebrate(S.userTid,g.hs>g.as?0:1)}
function simOutLive(){const L=LV;if(!L||!L.G||L.finalized)return;L.G.setMode('watch');while(L.G.step()!=='done');L.gDone=true}
function startLive(gid,log){liveOpen(gid,log,null);LV.paused=false}
function liveTimeout(){const L=LV;if(!L||!L.G||L.finalized||L.gDone)return;if(!L.G.timeout()){toast('No timeouts left.');return}SND.whistle();toast('Timeout called.');
  if(L.awaiting){L.i=L.log.length-1;startPlay()}}
