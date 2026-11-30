// ===== Gridiron GM engine v2 =====
const R=Math.random;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gauss=(m=0,s=1)=>{let u=0,v=0;while(!u)u=R();while(!v)v=R();return m+s*Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const pickA=a=>a[Math.floor(R()*a.length)];
const wpick=(a,w)=>{let t=w.reduce((s,x)=>s+x,0),r=R()*t;for(let i=0;i<a.length;i++){r-=w[i];if(r<=0)return a[i]}return a[a.length-1]};
const avg=(a,f)=>a.length?a.reduce((s,x)=>s+f(x),0)/a.length:40;
const m2=x=>Math.round(x*100)/100;

const POS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'];
const ROSTER={QB:3,RB:4,WR:6,TE:3,OL:9,DL:9,LB:7,CB:6,S:3,K:1,P:1};
const START={QB:1,RB:1,WR:3,TE:1,OL:5,DL:4,LB:3,CB:3,S:2,K:1,P:1};
const W={QB:{tha:.45,thp:.35,spd:.1,elu:.1},RB:{spd:.35,elu:.35,str:.15,hnd:.15},WR:{spd:.35,rte:.35,hnd:.3},TE:{hnd:.3,rte:.2,rbk:.3,str:.2},OL:{rbk:.45,pbk:.45,str:.1},DL:{prs:.45,rns:.35,str:.2},LB:{tck:.35,rns:.3,pcv:.2,spd:.15},CB:{pcv:.55,spd:.35,tck:.1},S:{pcv:.4,tck:.3,spd:.3},K:{kpw:.5,kac:.5},P:{kpw:.6,kac:.4}};
const RK=['spd','str','elu','hnd','rte','tha','thp','rbk','pbk','prs','rns','tck','pcv','kpw','kac'];
const RNAME={spd:'Speed',str:'Strength',elu:'Elusiveness',hnd:'Hands',rte:'Route running',tha:'Throw accuracy',thp:'Throw power',rbk:'Run blocking',pbk:'Pass blocking',prs:'Pass rush',rns:'Run stopping',tck:'Tackling',pcv:'Pass coverage',kpw:'Kick power',kac:'Kick accuracy'};
let CAP=225;const MINC=.75,MAXC=40,RMAX=53,RMIN=45,DEADLINE=10,FADAYS=30;
const POSM={QB:1.35,RB:.55,WR:.85,TE:.6,OL:.75,DL:.9,LB:.65,CB:.8,S:.65,K:.15,P:.12};
const HT={QB:[75,2],RB:[70,2],WR:[73,2.5],TE:[77,1.5],OL:[77,1.5],DL:[76,2],LB:[74,1.5],CB:[71,1.5],S:[72,1.5],K:[72,2],P:[74,2]};
const WT={QB:222,RB:212,WR:198,TE:252,OL:312,DL:292,LB:240,CB:192,S:206,K:192,P:212};
const NUMS={QB:[1,19],RB:[20,39],WR:[10,19,80,89],TE:[80,89],OL:[60,79],DL:[90,99],LB:[40,59],CB:[20,39],S:[20,49],K:[1,19],P:[1,19]};
const INJ=[['Sprained ankle',1,3,.25],['Hamstring strain',1,4,.2],['Concussion',1,3,.12],['Knee sprain',2,6,.12],['Shoulder separation',2,5,.08],['Broken hand',2,5,.07],['High ankle sprain',3,7,.08],['Torn ACL',20,40,.04],['Broken leg',12,24,.02],['Torn pectoral',10,20,.02]];
const COLL='Alabama,Ohio State,Georgia,LSU,Clemson,Michigan,Texas,USC,Oklahoma,Florida,Florida State,Miami,Penn State,Notre Dame,Oregon,Washington,Auburn,Tennessee,Wisconsin,Iowa,Stanford,UCLA,TCU,Baylor,Texas A&M,Ole Miss,Utah,Boise State,Pittsburgh,Louisville,Kentucky,South Carolina,Arkansas,Missouri,Minnesota,Purdue,Nebraska,North Carolina,Virginia Tech,NC State,Cincinnati,UCF,Memphis,Houston,Toledo,Fresno State,Appalachian State,Jackson State,Grambling,North Dakota State'.split(',');
const STATES='AL,AZ,CA,CO,FL,GA,IL,IN,KY,LA,MD,MI,MN,MS,MO,NC,NJ,NY,OH,OK,PA,SC,TN,TX,VA,WA'.split(',');
const FN='James John Robert Michael David William Richard Joseph Thomas Chris Daniel Matthew Anthony Mark Donald Steven Andrew Josh Kevin Brian Tyrell DeShawn Marcus Jalen Trey Darius Malik Isaiah Caleb Jaylen Cam Elijah Xavier Jordan Tyler Austin Brandon Justin Cody Garrett Kyle Derrick Lamar Terrell Javon Andre Rashad Dante Myles Bryce Colby Hunter Logan Mason Brock Devin Quincy Zion Kendall Reggie Tre Amari Kobe Nate Luke Sam Ben Drew Grant Wes Cole Ty Aiden Micah Jamal Desmond Corey Omar Rico Keon Davante Tavon Ezekiel Bo Rodney Shaun Dwayne Graham Patrick Jake Tanner Chase'.split(' ');
const LN='Smith Johnson Williams Brown Jones Garcia Miller Davis Wilson Anderson Taylor Thomas Moore Jackson Martin Lee Thompson White Harris Clark Lewis Robinson Walker Young Allen King Wright Scott Green Baker Adams Nelson Hill Campbell Mitchell Roberts Carter Phillips Evans Turner Parker Collins Edwards Stewart Morris Murphy Cook Rogers Morgan Cooper Peterson Reed Bailey Bell Howard Ward Cox Richardson Wood Watson Brooks Bennett Gray James Hayes Price Myers Ford Hamilton Graham Sullivan Wallace West Cole Jordan Reynolds Ellis Fisher Henderson Simmons Patterson Bryant Foster Gibson Bishop Holloway Okafor Mbeki Fontenot Thibodeaux Kowalski Lindqvist Nakamura Delgado Batiste Achebe Pruitt Calloway Whitfield Strickland Boudreaux Oyelaran Vance Crenshaw Pettaway Ridley Sutton'.split(' ');
const TEAMS=[
['Boston','Ironsides','BOS','#1d3d7a',4.9],['New York','Empire','NYE','#2b2b2b',19.8],['Philadelphia','Liberty','PHI','#0f6b5c',6.2],['Baltimore','Clippers','BAL','#5b2a86',2.8],
['Washington','Sentinels','WAS','#8a1c2b',6.3],['Pittsburgh','Forge','PIT','#c48a00',2.4],['Cleveland','Riverhawks','CLE','#b84a12',2.1],['Detroit','Motors','DET','#1f6fb2',4.4],
['Atlanta','Firebirds','ATL','#c0262d',6.2],['Miami','Tide','MIA','#0e8fa0',6.1],['Tampa Bay','Cannons','TB','#a32222',3.3],['Charlotte','Monarchs','CHA','#26538c',2.7],
['Nashville','Outlaws','NSH','#3f3f3f',2.1],['New Orleans','Krewe','NO','#7a5a10',1.3],['Jacksonville','Mariners','JAX','#0d6d73',1.7],['Orlando','Comets','ORL','#4b3fa8',2.8],
['Chicago','Blizzard','CHI','#1b2f59',9.4],['Minneapolis','Lumberjacks','MIN','#2d6a2d',3.7],['Milwaukee','Brewmasters','MIL','#9a6a12',1.6],['St. Louis','Stallions','STL','#7d1d1d',2.8],
['Kansas City','Pioneers','KC','#b3261e',2.2],['Dallas','Wranglers','DAL','#23456e',7.9],['Houston','Gushers','HOU','#1a1a1a',7.3],['San Antonio','Missions','SA','#5e6b73',2.6],
['Denver','Peaks','DEN','#c25b12',3],['Phoenix','Scorpions','PHX','#8f2d56',5],['Las Vegas','Jackpots','LV','#8a7300',2.3],['Salt Lake','Summit','SLC','#2f5d8a',1.3],
['Los Angeles','Stars','LA','#3b2c8f',13],['San Diego','Admirals','SD','#0b5f99',3.3],['Seattle','Sasquatch','SEA','#255e3a',4],['Portland','Rainmakers','POR','#4a5a2a',2.5]];
const CONF=['Eastern','Western'],DIV=['North','South','East','West'];
const ROUNDN=['','Wild Card','Divisional','Conference Final','Championship'];
const AWN={mvp:'Most Valuable Player',opoy:'Offensive Player of the Year',dpoy:'Defensive Player of the Year',oroy:'Offensive Rookie of the Year',droy:'Defensive Rookie of the Year',cmvp:'Championship MVP'};
const RECK=[['py','Passing yards'],['ptd','Passing TD'],['ry','Rushing yards'],['rtd','Rushing TD'],['rey','Receiving yards'],['rc','Receptions'],['retd','Receiving TD'],['sk','Sacks'],['in','Interceptions'],['tk','Tackles']];

let S=null,PM=new Map();
const DIFF=['Easy','Normal','Hard','Insane'];
const cfg=()=>S.cfg||(S.cfg={diff:1,cap:225,inj:1});
function applyCfg(){CAP=cfg().cap}
const TRAITS={F:'Fame — wants a big market and hype',L:'Loyalty — prefers to stay put',$:'Money — follows the biggest check',W:'Winning — wants a contender'};
const ovrOf=p=>{let s=0;for(const k in W[p.pos])s+=W[p.pos][k]*p.r[k];return Math.round(s)};
const potOf=p=>p.age>=27?p.ovr:clamp(Math.round(Math.max(p.ovr,p.ovr+(27-p.age)*gauss(2.3,.8))),p.ovr,99);
const emptySt=()=>({gp:0,gs:0,pa:0,pc:0,py:0,ptd:0,pi:0,ra:0,ry:0,rtd:0,tg:0,rc:0,rey:0,retd:0,tk:0,sk:0,in:0,ff:0,fgm:0,fga:0,xpm:0,xpa:0,kr:0,kry:0,krtd:0,pr:0,pry:0,prtd:0,pn:0,pny:0});
const tn=id=>id>=0?S.teams[id].city+' '+S.teams[id].name:id===-1?'Free agent':'Draft prospect';
const offPh=()=>['draft','resign','fa'].includes(S.phase);
const capSeason=()=>offPh()?S.season+1:S.season;
const tx=t=>{S.tx.unshift({s:S.season,ph:S.phase==='regular'?'Wk '+(S.week+1):S.phase,t});if(S.tx.length>400)S.tx.length=400};
const news=(t,user)=>{S.news.unshift({s:S.season,t,u:user?1:0});if(S.news.length>150)S.news.length=150};
function cval(p){const v=p.ovr*.75+(p.age<=26?p.pot:p.ovr)*.25;const x=clamp((v-44)/40,0,1.15);const a=MINC+(MAXC-MINC)*Math.pow(x,2.4)*POSM[p.pos]*(p.age>=31?.8:1);return Math.round(clamp(a,MINC,MAXC)*20)/20}
function genPlayer(pos,age,tal,tid){
  const r={};for(const k of RK)r[k]=clamp(Math.round(gauss(28,10)),5,60);
  if(pos!=='K'&&pos!=='P'){r.spd=clamp(Math.round(gauss(58,9)),30,90);r.str=clamp(Math.round(gauss(58,9)),30,90)}
  for(const k in W[pos])r[k]=clamp(Math.round(tal+gauss(0,7)),20,99);
  if(pos==='OL'||pos==='DL'){r.spd=clamp(r.spd-15,20,80);r.str=clamp(r.str+15,40,99)}
  const nr=NUMS[pos],seg=nr.length>2&&R()<.5?2:0;
  const p={id:S.nextPid++,name:pickA(FN)+' '+pickA(LN),pos,age,born:{y:S.season-age,loc:pickA(STATES)},ht:Math.round(gauss(HT[pos][0],HT[pos][1])),wt:Math.round(gauss(WT[pos],10)),col:pickA(COLL),num:nr[seg]+Math.floor(R()*(nr[seg+1]-nr[seg]+1)),
    r,tid,st:emptySt(),ps:emptySt(),car:[],pcar:[],draft:null,inj:null,aw:[],rh:[],tr:['F','L','$','W'].filter(()=>R()<.3).slice(0,2),potw:0};
  p.ovr=ovrOf(p);p.pot=potOf(p);p.con={amt:cval(p),exp:S.season+Math.floor(R()*4)};p.rh.push({s:S.season,o:p.ovr,p:p.pot});
  PM.set(p.id,p);S.players.push(p);return p;
}
const CFN='Bill Andy Sean Mike John Kyle Matt Pete Dan Ron Tom Kevin Jim Doug Frank Brian Todd Zac Nick Raheem Jerod Dave Mel Lou Barry Chuck'.split(' ');
function genCoach(age){const c={id:S.nextCid=(S.nextCid||1)+1,name:pickA(CFN)+' '+pickA(LN),age:age||Math.round(clamp(gauss(50,7),34,68)),off:Math.round(clamp(gauss(58,12),25,95)),def:Math.round(clamp(gauss(58,12),25,95)),dev:Math.round(clamp(gauss(58,12),25,95)),tid:-1,w:0,l:0,po:0,titles:0,since:S.season,hist:[]};S.coaches.push(c);return c}
const covr=c=>Math.round(c.off*.4+c.def*.4+c.dev*.2);
const coachOf=tid=>S.coaches&&S.coaches.find(c=>c.tid===tid);
function initCoaches(){S.coaches=[];for(const t of S.teams){const c=genCoach();c.tid=t.id}for(let i=0;i<14;i++)genCoach()}
function coachCarousel(){for(const c of S.coaches){if(c.tid>=0){const t=S.teams[c.tid];c.hist.push({s:S.season,tid:c.tid,w:t.w,l:t.l,po:S.po&&S.po.out?S.po.out[t.id]||0:0})}}
  for(const c of [...S.coaches]){c.age++;for(const k of['off','def','dev'])c[k]=Math.round(clamp(c[k]+gauss(c.age<45?1:c.age>60?-1:0,2),20,99));
    if(c.age>=70||(c.tid<0&&c.age>=63&&R()<.3)){if(c.tid>=0&&c.tid!==S.userTid){news(S.teams[c.tid].abv+' coach '+c.name+' retires.');c.tid=-1}if(c.tid<0)S.coaches=S.coaches.filter(x=>x!==c)}}
  for(const t of S.teams){if(t.id===S.userTid)continue;const c=coachOf(t.id);const ten=c?S.season-c.since:9;const prev=t.hist.at(-1);
    const fire=!c||(wpct(t)<.3&&ten>=1)||(wpct(t)<.45&&prev&&prev.w<7&&ten>=2)||(R()<.03);if(fire){if(c){c.tid=-1;news(t.abv+' fire head coach '+c.name+'.');tx(t.abv+' fired coach '+c.name)}hireBest(t.id)}}
  while(S.coaches.filter(c=>c.tid<0).length<12)genCoach()}
function hireBest(tid){const pool=S.coaches.filter(c=>c.tid<0).sort((a,b)=>covr(b)-covr(a)+gauss(0,4));const c=pool[0]||genCoach();c.tid=tid;c.since=S.season+1;tx(S.teams[tid].abv+' hired coach '+c.name);if(tid!==S.userTid)news(S.teams[tid].abv+' hire '+c.name+' as head coach.');return c}
const newPicks=s=>{for(const t of S.teams)for(let rd=1;rd<=7;rd++)S.picks.push({id:S.nextKid++,s,rd,orig:t.id,tid:t.id})};
function newLeague(userTid,opt={}){
  S={v:3,cfg:{diff:opt.diff??1,cap:opt.cap||225,inj:opt.inj??1},offers:[],potw:[],ach:{},watch:[],season:opt.year||2026,start:opt.year||2026,phase:'regular',week:0,teams:[],players:[],games:{},sched:[],userTid,nextPid:1,nextGid:1,nextKid:1,po:null,draft:null,news:[],tx:[],champs:[],picks:[],dead:[],awards:{},rec:{},hist:[],retired:[],feats:[],resign:null,faDays:0,owner:{w:0,p:0,m:0},god:false,fired:false};PM=new Map();applyCfg();
  TEAMS.forEach((t,i)=>S.teams.push({id:i,city:t[0],name:t[1],abv:t[2],col:t[3],pop:t[4],conf:i<16?0:1,div:Math.floor(i/4)%4,w:0,l:0,t:0,pf:0,pa:0,hist:[],titles:0,hype:.5,auto:true,depth:null,
    strat:{pass:i===userTid?50:Math.round(gauss(50,8)),agg:i===userTid?50:Math.round(gauss(50,10))},fin:newFin(),finLast:null}));
  for(const t of S.teams){const tq=gauss(0,2.5);for(const pos of POS)for(let d=0;d<ROSTER[pos];d++){
    const tal=d<START[pos]?gauss(63+tq,7):gauss(50+tq,7);genPlayer(pos,clamp(Math.round(gauss(26.5,3)),21,35),tal,t.id)}}
  // scale payrolls toward cap
  const tot=S.players.reduce((s,p)=>s+p.con.amt,0)/32,f=CAP*.91/tot;for(const p of S.players)p.con.amt=Math.round(clamp(p.con.amt*f,MINC,MAXC)*20)/20;
  for(const t of S.teams){let pr=payroll(t.id);const r=roster(t.id).sort((a,b)=>b.con.amt-a.con.amt);let i=0;while(pr>CAP-3&&i<r.length){const cut=Math.min(r[i].con.amt*.25,pr-CAP+3);r[i].con.amt=m2(r[i].con.amt-cut);pr-=cut;i++}}
  for(let i=0;i<40;i++){const pos=wpick(POS,POS.map(p=>ROSTER[p]));const p=genPlayer(pos,clamp(Math.round(gauss(28,3)),23,34),gauss(47,5),-1);p.con={amt:Math.max(MINC,cval(p)),exp:S.season}}
  newPicks(S.season);newPicks(S.season+1);genClass();initCoaches();
  makeSched();news('New league created. You are the GM of the '+tn(userTid)+'.',1);
}
function newFin(){return {ticket:120,bud:{coach:15,health:15,fac:15,scout:15},rev:{tix:0,merch:0,spons:0,tv:0},exp:{sal:0,coach:0,health:0,fac:0,scout:0},cash:120}}
const roster=tid=>S.players.filter(p=>p.tid===tid);
const payroll=(tid,s=capSeason())=>m2(S.players.reduce((a,p)=>a+(p.tid===tid&&p.con.exp>=s?p.con.amt:0),0)+S.dead.reduce((a,d)=>a+(d.tid===tid&&d.exp>=s?d.amt:0),0));
const capRoom=tid=>m2(CAP-payroll(tid));
const budF=(t,k)=>clamp((t.fin.bud[k]-15)/25,-.4,1);
function depthRaw(tid){const d={};for(const pos of POS)d[pos]=[];for(const p of S.players)if(p.tid===tid)d[p.pos].push(p);
  const t=S.teams[tid];for(const pos of POS){d[pos].sort((a,b)=>b.ovr-a.ovr);if(!t.auto&&t.depth&&t.depth[pos]){const ord=t.depth[pos];d[pos].sort((a,b)=>{const i=ord.indexOf(a.id),j=ord.indexOf(b.id);return (i<0?999:i)-(j<0?999:j)||b.ovr-a.ovr})}}return d}
function depth(tid){const d=depthRaw(tid);for(const pos of POS)d[pos]=[...d[pos].filter(p=>!p.inj),...d[pos].filter(p=>p.inj)];return d}
function fillRoster(tid){const d=depthRaw(tid);for(const pos of POS){const need=Math.max(START[pos]+(pos==='K'||pos==='P'?0:1),1);
  while(d[pos].filter(p=>!p.inj).length<need){const fa=S.players.filter(p=>p.tid===-1&&p.pos===pos&&!p.inj).sort((a,b)=>b.ovr-a.ovr)[0];
    let p;if(fa){p=fa;p.tid=tid;p.con={amt:MINC,exp:capSeason()};}else p=genPlayer(pos,clamp(Math.round(gauss(27,3)),22,33),gauss(45,5),tid),p.con={amt:MINC,exp:capSeason()};
    d[pos].push(p);if(tid===S.userTid)news('Emergency signing: '+pos+' '+p.name+' (min contract).',1);tx(S.teams[tid].abv+' signed '+pos+' '+p.name)}}}
const DUM={ovr:30,pot:30,r:{spd:30,str:30,elu:30,hnd:30,rte:30,tha:30,thp:30,rbk:30,pbk:30,prs:30,rns:30,tck:30,pcv:30,kpw:30,kac:30}};
function teamRt(dp0){const dp={};for(const k of POS)dp[k]=dp0[k]&&dp0[k].length?dp0[k]:[DUM];
  const ol=dp.OL.slice(0,5),dl=dp.DL.slice(0,4),lb=dp.LB.slice(0,3),cb=dp.CB.slice(0,3),s=dp.S.slice(0,2),te=dp.TE[0];
  const qb=dp.QB[0],rb=dp.RB[0],wr=dp.WR.slice(0,3);const pb=avg(ol,p=>p.r.pbk),rbk=avg(ol,p=>p.r.rbk)*.85+te.r.rbk*.15;
  return {pb,rbk,pass:qb.ovr*.5+(avg(wr,p=>p.ovr)*.8+te.ovr*.2)*.3+pb*.2,run:rb.ovr*.5+rbk*.5,prs:avg(dl,p=>p.r.prs)*.8+avg(lb,p=>p.r.spd)*.2,
    cov:avg(cb,p=>p.r.pcv)*.6+avg(s,p=>p.r.pcv)*.25+avg(lb,p=>p.r.pcv)*.15,rdef:avg(dl,p=>p.r.rns)*.5+avg(lb,p=>(p.r.rns+p.r.tck)/2)*.35+avg(s,p=>p.r.tck)*.15};
}
function teamOvr(tid){const dp=depth(tid),rt=teamRt(dp);const off=rt.pass*.6+rt.run*.4,def=rt.prs*.35+rt.cov*.4+rt.rdef*.25;return {ovr:Math.round(off*.5+def*.5),off:Math.round(off),def:Math.round(def)}}
function makeSched(){const ids=S.teams.map(t=>t.id).sort(()=>R()-.5),n=ids.length;S.sched=[];
  for(let r=0;r<17;r++){const wk=[];for(let i=0;i<n/2;i++){let a=ids[i],b=ids[n-1-i];if((r+i)%2)[a,b]=[b,a];const gid=S.nextGid++;S.games[gid]={gid,h:a,a:b,wk:r,s:S.season};wk.push(gid)}S.sched.push(wk);ids.splice(1,0,ids.pop())}}
// ---------- game sim ----------
function makeGame(g,wantLog,ctl){
  fillRoster(g.h);fillRoster(g.a);
  const W8=wxFor(g);g.wx=W8.n;
  const T=[g.h,g.a].map(tid=>{const dp=depth(tid);const krc=[dp.RB[1],dp.WR[3],dp.CB[3],dp.WR[2]].filter(Boolean);
    const rt=teamRt(dp),co=coachOf(tid),ob=co?(co.off-60)/12:0,db=co?(co.def-60)/12:0,hb=tid===g.h&&!g.neutral?1.2:0;rt.pass+=ob+hb;rt.run+=ob+hb;rt.rbk+=ob+hb;rt.pb+=ob/2+hb;rt.prs+=db+hb;rt.cov+=db+hb;rt.rdef+=db+hb;
    return {tid,dp,rt,dco:co?co.def:55,st:S.teams[tid].strat,kr:krc.sort((a,b)=>b.r.spd-a.r.spd)[0]||dp.RB[0],sc:0,qs:[0,0,0,0,0],yds:0,py:0,ry:0,to:0,fd:0,pl:0,pen:0,peny:0,top:0,tos:3}});
  const teamRt0=T.map(t=>teamRt(t.dp));
  const str=T.map(t=>(t.rt.pass*.6+t.rt.run*.4)*.5+(t.rt.prs*.35+t.rt.cov*.4+t.rt.rdef*.25)*.5),prior=(str[0]-str[1])*.6;
  const ps={};const L=p=>ps[p.id]||(ps[p.id]={p,...emptySt()});const sp=[],injs=[];
  const log=[];let pos=R()<.5?0:1;const first=pos;let q=1,clock=900,yl=25,down=1,togo=10;
  let started=false,done=false,finished=false,guard=0,pat=null,choice=null,need=null,goFlag=false,dc=null,toStop=false;
  const ab=i=>S.teams[T[i].tid].abv;
  const sn=p=>p.name.split(' ')[0][0]+'. '+p.name.split(' ').slice(1).join(' ');
  const mm=()=>{const c=Math.max(0,clock);return Math.floor(c/60)+':'+String(c%60).padStart(2,'0')};
  const wpHome=()=>{if(done){return T[0].sc>T[1].sc?1:T[0].sc<T[1].sc?0:.5}const tl=q<=4?(4-q)*900+Math.max(0,clock):Math.max(0,clock)*.6;
    const m=(T[0].sc-T[1].sc)+(pos===0?1:-1)*((yl/100)*4.6-.6)+(prior+1.5*(g.neutral?0:1))*(tl/3600);const sd=13.5*Math.sqrt(tl/3600)+.8;return 1/(1+Math.exp(-1.7*m/sd))};
  const DK=['pc','pa','py','ptd','pi','ra','ry','rtd','rc','rey','retd','tk','sk','in','fgm','fga','kry','pry'];const snap={};
  const deltas=()=>{const d=[];for(const id in ps){const s=ps[id],o=snap[id]||(snap[id]={});for(const k of DK){const v=s[k]||0,ov=o[k]||0;if(v!==ov){d.push([+id,k,v-ov]);o[k]=v}}}return d};
  const say=(t,big,k,y)=>{if(wantLog)log.push({q,c:mm(),pos,yl,down,togo,t,b:big?1:0,k:k||'',y:y??null,s:[T[0].sc,T[1].sc],tos:[T[0].tos,T[1].tos],wp:Math.round(wpHome()*1000)/1000,d:deltas(),...(dc?{dc}:{})})};
  const tick=n=>{n=Math.max(0,Math.round(n));if(toStop&&n>7){n=7;toStop=false}const d=T[1-pos];if(n>12&&d.tos>0&&((q>=4&&clock<210&&d.sc<T[pos].sc)||(q===2&&clock<75&&d.sc<=T[pos].sc+7&&R()<.5))){d.tos--;n=6;say('Timeout, '+S.teams[d.tid].abv+' ('+d.tos+' left)',0,'to')}clock-=n;T[pos].top+=n};
  const hurt=(p,side)=>{if(!p||p.inj||R()>.0024*cfg().inj)return;const it=wpick(INJ,INJ.map(x=>x[3]));const hf=1-budF(S.teams[T[side].tid],'health')*.4;
    const gm=Math.max(1,Math.round((it[1]+R()*(it[2]-it[1]))*hf));p.inj={t:it[0],g:gm+1,n:gm};injs.push(p);
    const pl=T[side].dp[p.pos],i=pl.indexOf(p);if(i>=0&&pl.length>1){pl.splice(i,1);pl.push(p)}{const o=T[side].rt,n=teamRt(T[side].dp);for(const k in n)o[k]=n[k]+(o[k]-teamRt0[side][k]);teamRt0[side]=n}say(p.pos+' '+sn(p)+' is down and being looked at ('+it[0]+')',0,'inj')};
  const scoreP=(t)=>{sp.push({q:Math.min(q,5),c:mm(),tid:T[pos].tid,t,s:[T[0].sc,T[1].sc]})};
  const pts=(i,n)=>{T[i].sc+=n;T[i].qs[Math.min(q,5)-1]+=n};
  const turn=ny=>{pos=1-pos;yl=clamp(ny,1,99);down=1;togo=10};
  const td=(how)=>{pts(pos,6);say('TOUCHDOWN '+ab(pos)+'! '+how,1,'td');pat={how}};
  const doPAT=c=>{const o=T[pos],k=o.dp.K[0],df=o.sc-T[1-pos].sc,how=pat.how;pat=null;
    const two=c?c==='two':(q>=4&&[-2,-5,-10,1,5,-9].includes(df));
    if(two){const ok=R()<.48;if(ok)pts(pos,2);scoreP(how+(ok?' (2-pt good)':' (2-pt failed)'));say(ok?'Two-point conversion is GOOD':'Two-point try fails',ok,'pat')}
    else{const s=L(k);s.xpa++;const xp=R()<.93+(k.r.kac-70)/600-W8.fg/2;if(xp){pts(pos,1);s.xpm++}scoreP(how+(xp?'':' (XP missed)'));say(xp?'Extra point is good':'Extra point is NO GOOD',!xp,'pat')}
    kickoff(1-pos)};
  const kickoff=(recv,free)=>{pos=recv;down=1;togo=10;const k=T[1-recv].dp.K[0];tick(0);
    const kd=T[1-recv].sc-T[recv].sc;if(!free&&q>=4&&clock<170&&kd<0&&kd>=-16){if(R()<.13){pos=1-recv;yl=46;say('ONSIDE KICK recovered by '+S.teams[T[pos].tid].abv+'!',1,'onside');return}yl=54;say('Onside kick recovered by '+S.teams[T[recv].tid].abv,0,'onside');return}
    if(!free&&R()<.56+(k.r.kpw-60)/300){yl=25;say(sn(k)+' kicks into the end zone, touchback',0,'ko');return}
    const kr=T[recv].kr,s=L(kr);s.kr++;const st=Math.round(clamp(gauss(free?20:2,3),-5,12));
    if(R()<.0045+(kr.r.spd-70)/5000){s.kry+=100-st;s.krtd++;yl=100;tick(8);say(sn(kr)+' takes the kick… and he is GONE!',1,'ret',100-st);td(sn(kr)+' kickoff return');return}
    const y=Math.round(clamp(gauss(23+(kr.r.spd-70)/5,7),3,70));yl=clamp(st+y,1,99);s.kry+=yl-st;tick(6);
    if(R()<.006){T[recv].to++;say(sn(kr)+' FUMBLES the kickoff — recovered by '+S.teams[T[1-recv].tid].abv,1,'fum');turn(100-yl);return}say(sn(kr)+' returns the kickoff '+(yl-st)+' yds',yl-st>=40,'ret',yl-st);hurt(kr,recv)};
  const fgPct=()=>{const k=T[pos].dp.K[0],dist=100-yl+17;return clamp(1.06-W8.fg-Math.max(0,dist-25)*.0135+(k.r.kac-70)/250+(dist>45?(k.r.kpw-70)/220:0),.03,.99)};
  const fg=()=>{const o=T[pos],k=o.dp.K[0],dist=100-yl+17;const pr=fgPct();L(k).fga++;tick(5);
    if(R()<pr){L(k).fgm++;pts(pos,3);scoreP(sn(k)+' '+dist+'-yd FG');say(sn(k)+' '+dist+'-yd field goal is GOOD',1,'fg',dist);kickoff(1-pos)}
    else{const bl=R()<.08;say(sn(k)+' '+dist+'-yd field goal '+(bl?'is BLOCKED':(R()<.5?'sails wide right':'hooks wide left')),1,'fgx',dist);turn(100-(yl-7)<20?20:100-(yl-7))}};
  const punt=()=>{const o=T[pos],d=T[1-pos],p=o.dp.P[0];
    if(R()<.008){tick(6);if(R()<.3){pos=1-pos;yl=100;say('PUNT BLOCKED and scooped up for a touchdown!',1,'blk');td('Blocked punt return');return}say('PUNT BLOCKED! '+S.teams[d.tid].abv+' ball',1,'blk');turn(100-yl+5);return}const gross=Math.round(clamp(gauss(45-W8.punt+(p.r.kpw-60)/4,6),25,70)),ny=yl+gross;L(p).pn++;tick(10);
    if(ny>=100){L(p).pny+=100-yl-20;say(sn(p)+' punts into the end zone, touchback',0,'punt');turn(20);return}
    if(R()<.4){L(p).pny+=gross;say(sn(p)+' punts '+gross+' yds, fair catch',0,'punt');turn(100-ny);return}
    const pr=d.kr,s=L(pr);s.pr++;
    if(R()<.006+(pr.r.spd-70)/6000){s.pry+=ny;s.prtd++;L(p).pny+=gross;pos=1-pos;yl=100;say(sn(pr)+' fields the punt and takes it ALL THE WAY!',1,'ret',ny);td(sn(pr)+' punt return');return}
    const ret=Math.round(clamp(gauss(8+(pr.r.spd-70)/6,6),-2,40));s.pry+=ret;L(p).pny+=gross-ret;say(sn(p)+' punts '+gross+' yds, '+sn(pr)+' returns it '+ret,ret>=20,'punt',ret);turn(100-ny+ret);hurt(pr,1-pos)};
  const advance=(y,label,k,hw)=>{const o=T[pos];o.pl++;o.yds+=y;const y0=yl;yl+=y;
    if(yl>=100){const g2=100-y0;say(label+', '+g2+' yds and into the end zone',1,k,g2);td(hw?hw(g2):label);return}
    if(yl<=0){say(label+' — tackled in the end zone. SAFETY',1,'saf',y);pts(1-pos,2);pos=1-pos;scoreP('Safety');pos=1-pos;kickoff(1-pos,true);return}
    const fd=y>=togo,conv=fd&&down>=3;if(fd){down=1;togo=Math.min(10,100-yl);o.fd++}else{down++;togo-=y}
    say(label+(y===0?' for no gain':y<0?' for a loss of '+(-y):' for '+y+' yd'+(y===1?'':'s'))+(conv?' — and that moves the chains!':fd&&y>=10?' — first down':''),y>=25,k,y);
    if(down>4){say('Stopped short — turnover on downs',1,'downs');turn(100-yl)}};
  const tackle=(d,kind)=>{const c=kind==='run'?[...d.dp.DL.slice(0,4),...d.dp.LB.slice(0,3),...d.dp.S.slice(0,2),...d.dp.CB.slice(0,2)]:[...d.dp.CB.slice(0,3),...d.dp.S.slice(0,2),...d.dp.LB.slice(0,3)];
    const w=c.map(p=>(kind==='run'?(p.pos==='LB'?2.2:p.pos==='DL'?1.1:.6):(p.pos==='LB'?1:1.5))*p.r.tck/60);const t=wpick(c,w);L(t).tk++;return t};
  const penalty=()=>{const o=T[pos],d=T[1-pos],r=R();let tm,yd,auto=false,name;
    if(r<.3){tm=o;name='False start';yd=-5}else if(r<.6){tm=o;name='Holding';yd=-10;tick(6)}else if(r<.75){tm=d;name='Offside';yd=5}else if(r<.88){tm=d;name='Pass interference';yd=Math.round(clamp(gauss(14,8),5,40));auto=true;tick(6)}else{tm=d;name='Defensive holding';yd=5;auto=true;tick(6)}
    yd=yd<0?-Math.min(-yd,Math.floor(yl/2)):Math.max(1,Math.min(yd,Math.floor((100-yl)/2)||1));yl+=yd;tm.pen++;tm.peny+=Math.abs(yd);
    const af=yd>0&&(auto||yd>=togo);if(af){down=1;togo=Math.min(10,100-yl)}else togo-=yd;say('FLAG: '+name+' on '+S.teams[tm.tid].abv+', '+Math.abs(yd)+' yds'+(af?', automatic first down':''),0,'pen',yd)};
  const lead=()=>T[pos].sc-T[1-pos].sc;const late=()=>q>=4&&clock<330;
  const RUNW=['up the middle','off right tackle','off left tackle','around the right end','around the left end','behind the left guard','on a draw','on a stretch play'];
  const run=()=>{const o=T[pos],d=T[1-pos];const rb=R()<.66?o.dp.RB[0]:R()<.75?(o.dp.RB[1]||o.dp.RB[0]):o.dp.QB[0];
    const adv=(o.rt.rbk-d.rt.rdef)/9+(rb.r.elu+rb.r.str-120)/45+(dc==='box'?-1.1:dc==='blitz'?-.35:dc==='dime'?1:0);
    let y=Math.round(gauss(4.3+adv*.5,3.5));if(R()<.03+(rb.r.spd-60)/1200+(dc==='blitz'?.025:dc==='box'?.012:0))y+=Math.round(Math.abs(gauss(10,14)));y=Math.max(y,-5);y=Math.min(y,100-yl);
    const s=L(rb);s.ra++;s.ry+=y;o.ry+=y;tick(late()&&lead()<0?20:gauss(37,4));
    if(R()<.01+W8.fum){const f=pickA(d.dp.LB.slice(0,3));L(f).tk++;L(f).ff++;o.to++;say(sn(rb)+' FUMBLES — '+sn(f)+' punches it out and '+S.teams[d.tid].abv+' recovers!',1,'fum');turn(100-(yl+Math.max(0,y)));return}
    let t=null;if(yl+y<100)t=tackle(d,'run');else s.rtd++;advance(y,sn(rb)+' '+(rb.pos==='QB'?'keeps it':'runs')+' '+pickA(RUNW),'run',n=>sn(rb)+' '+n+'-yd run');hurt(rb,T.indexOf(o));hurt(t,T.indexOf(d))};
  const pass=(force)=>{const o=T[pos],d=T[1-pos],qb=o.dp.QB[0],sq=L(qb),oi=T.indexOf(o),di=1-oi;
    if(R()<.052+(d.rt.prs-o.rt.pb)/420+(force==='deep'?.015:0)+(dc==='blitz'?.075:dc==='dime'?-.02:0)){const y=-Math.round(clamp(gauss(7,2),2,13));const dl=wpick(d.dp.DL.slice(0,4),d.dp.DL.slice(0,4).map(p=>p.r.prs));L(dl).sk++;L(dl).tk++;tick(35);o.py+=y;
      if(R()<.12){L(dl).ff++;o.to++;say(sn(dl)+' strip-sacks '+sn(qb)+' — FUMBLE, '+S.teams[d.tid].abv+' ball!',1,'fum');turn(100-(yl+y));return}advance(y,sn(qb)+' is SACKED by '+sn(dl),'sack');hurt(qb,oi);return}
    if(!force&&R()<.045+(qb.r.spd-60)/700+(dc==='blitz'?.02:0)){let y=Math.round(clamp(gauss(5+(qb.r.spd-60)/8,5),-2,60));y=Math.min(y,100-yl);sq.ra++;sq.ry+=y;o.ry+=y;tick(gauss(33,4));if(yl+y>=100)sq.rtd++;else tackle(d,'run');advance(y,sn(qb)+' escapes the pocket and scrambles','run',n=>sn(qb)+' '+n+'-yd run');return}
    const rc=[...o.dp.WR.slice(0,3),o.dp.TE[0],o.dp.RB[0]],rec=wpick(rc,rc.map((p,i)=>[3.2,2.3,1.5,1.8,force==='deep'?.3:1.3][i]*p.ovr/60));
    const deep=force==='deep'?true:force==='short'?false:R()<.17,air=deep?Math.round(gauss(24,7)):0;
    let cp=.695-W8.cp-(deep?W8.deep:0)+(qb.r.tha-65)/320+(rec.r.rte+rec.r.hnd-130)/520-(d.rt.cov-60)/240-(deep?.24:0)+(dc==='blitz'?(deep?.08:.045):dc==='box'?.05:dc==='dime'?(deep?-.1:-.04):0);cp=clamp(cp,.25,.8);
    sq.pa++;const sr=L(rec);sr.tg++;const how=deep?pickA(['deep to','downfield to','up the sideline to','launches it for']):pickA(['short to','over the middle to','on a slant to','in the flat to','underneath to','on a quick out to']);
    if(R()<.022+(d.rt.cov-qb.r.tha)/1600+(deep?.016:0)+(dc==='dime'?.006:dc==='blitz'?.002:0)){const db=wpick([...d.dp.CB.slice(0,3),...d.dp.S.slice(0,2)],[3,2,1,2,2]);L(db).in++;sq.pi++;o.to++;tick(15);
      const spot=100-clamp(yl+(deep?air:8),1,99);if(R()<.04){pos=1-pos;yl=100;say(sn(qb)+' throws '+how.replace(/ to$| for$/,'')+'… INTERCEPTED by '+sn(db)+' and he takes it back for six!',1,'int');td(sn(db)+' INT return');return}
      say(sn(qb)+' throws '+how+' '+sn(rec)+' — INTERCEPTED by '+sn(db)+'!',1,'int');turn(spot+Math.round(Math.abs(gauss(0,10))));return}
    if(R()<cp){let y=deep?air+Math.round(Math.abs(gauss(0,6))):Math.round(Math.abs(gauss(rec.pos==='RB'?5.5:8.6,5)));
      if(!deep&&R()<.06+(rec.r.spd-70)/400+(dc==='blitz'?.07:dc==='dime'?-.03:0))y+=Math.round(Math.abs(gauss(12,12)));y=Math.min(y,100-yl);
      sq.pc++;sq.py+=y;sr.rc++;sr.rey+=y;o.py+=y;tick(late()&&lead()<0?12:gauss(34,5));
      let t=null;if(yl+y>=100){sq.ptd++;sr.retd++}else t=tackle(d,'pass');advance(y,sn(qb)+' '+how+' '+sn(rec)+', caught','pass',n=>sn(qb)+' '+n+'-yd pass to '+sn(rec));hurt(rec,oi);hurt(t,di)}
    else{o.pl++;tick(6);down++;say(sn(qb)+' '+how+' '+sn(rec)+' — '+pickA(['incomplete','falls incomplete','broken up','overthrown','dropped!']),0,'inc');if(down>4){say('Turnover on downs',1,'downs');turn(100-yl)}}};
  const userOff=()=>ctl&&ctl.mode!=='watch'&&T[pos].tid===ctl.user;
  const userDef=()=>ctl&&ctl.mode==='all'&&T[1-pos].tid===ctl.user;
  // AI defensive coordinator: reads down, distance and score like the AI offense does; better coordinators
  // (coach def rating) commit harder to the right counter. Aggressive teams (strat.agg) blitz more.
  const aiDcall=()=>{const d=T[1-pos],df=lead();let pe=togo>=8?.7:togo<=2?.36:.55;if(late()&&df<0)pe=.82;if(late()&&df>0)pe=.25;
    const sk=clamp((d.dco-40)/50,0,1),ag=(d.st.agg-50)/100;
    const w={base:1.6,blitz:Math.max(.05,.3+ag+(down===3&&togo>=4&&togo<=9?.35:0)+(100-yl<=12?.1:0)),box:Math.max(.02,(1-pe)**2*1.8+(100-yl<=3?.6:0)),dime:Math.max(.02,pe**2*1.3+(late()&&df<0?.4:0))};
    const ks=Object.keys(w),ws=ks.map(k=>w[k]**(1+sk*.8));return wpick(ks,ws)};
  const play=()=>{const df=lead(),dist=100-yl+17,st=T[pos].st;
    if(q>=4&&df>0&&down<4&&clock<=120&&T[1-pos].tos===0&&clock<=(4-down)*40||(q>=4&&df>0&&clock<=40&&down<4)){const qb=T[pos].dp.QB[0];L(qb).ra++;L(qb).ry--;T[pos].pl++;yl=Math.max(1,yl-1);down++;togo++;clock-=Math.min(clock,42);say(sn(qb)+' takes a knee',0,'kneel');return}
    if(!userOff()&&(q===2||q>=4)&&clock<=10&&dist<=56&&(q===2||(df>=-3&&df<=0)))return fg();
    let call=null;
    if(userDef()&&down<4){if(!choice){need={type:'dcall',opts:['base','blitz','box','dime']};return 'decide'}dc=['base','blitz','box','dime'].includes(choice)?choice:null;choice=null;need=null}
    if(userOff()){
      if(down===4&&!goFlag){if(!choice){need={type:'4th',dist,fgPct:fgPct(),opts:dist<=62?['go','punt','fg']:['go','punt']};return 'decide'}const c=choice;choice=null;need=null;if(c==='punt')return punt();if(c==='fg')return fg();goFlag=true}
      if(ctl.mode==='all'){if(!choice){need={type:'call',opts:['run','short','deep','auto']};return 'decide'}call=choice;choice=null;need=null}
      goFlag=false}
    if(R()<.06)return penalty();
    if(down===4&&!userOff()){const ag=(st.agg-50)/50;const go=(togo<=1&&yl>=45-ag*10&&yl<=72)||(ag>.3&&togo<=3&&yl>=40&&yl<=75)||(late()&&df<0&&(df>=-16||clock<120))||(togo<=2&&yl>=62&&dist>52)||(q>=5&&dist>55&&togo<=3);
      if(!go){if(dist<=55&&(dist<=50||R()<.5)&&!(late()&&df<-3))return fg();return punt()}}
    if(!userDef()&&!dc)dc=aiDcall();
    if(call==='run')return run();if(call==='short')return pass('short');if(call==='deep')return pass('deep');
    let pp=togo>=8?.7:togo<=2?.36:.55;if(late()&&df<0)pp=.82;if(late()&&df>0)pp=.25;pp+=(T[pos].rt.pass-T[pos].rt.run)/180+(st.pass-50)/220;
    R()<pp?pass():run()};
  const step=()=>{if(done)return 'done';
    if(!started){started=true;say(ab(1-first)+' will kick off to '+ab(first)+(W8.n!=='Clear'?' · '+W8.n.toLowerCase()+' conditions':''),0,'start');kickoff(first);return 'ok'}
    if(pat){if(q>=5){scoreP(pat.how);pat=null;done=true;say('Walk-off touchdown! Final',1,'final');return 'done'}
      if(userOff()&&!choice){need={type:'pat',opts:['kick','two']};return 'decide'}const c=userOff()?choice:null;choice=null;need=null;doPAT(c);return 'ok'}
    if(++guard>800){done=true;return 'done'}
    if(clock<=0){if(q<4){if(q===2)say('Halftime: '+ab(1)+' '+T[1].sc+', '+ab(0)+' '+T[0].sc,1,'half');q++;clock=900;if(q===3){T[0].tos=T[1].tos=3;kickoff(1-first)}else say('End of Q'+(q-1)+'. Teams switch sides',0,'period');return 'ok'}
      if(T[0].sc!==T[1].sc||(q>=5&&!g.po)){done=true;say('Final'+(q>=5?' in overtime':''),1,'final');return 'done'}
      q++;clock=600;say('We are headed to overtime!',1,'period');kickoff(R()<.5?0:1);return 'ok'}
    const r=play();if(r==='decide')return 'decide';dc=null;
    if(q>=5&&T[0].sc!==T[1].sc&&!pat){done=true;say('That ends it in overtime! Final',1,'final');return 'done'}
    return 'ok'};
  const finish=()=>{if(finished)return log;finished=true;
  g.hs=T[0].sc;g.as=T[1].sc;g.qs=[T[0].qs,T[1].qs];g.ot=q>=5;g.done=1;g.sp=sp;
  g.ts=T.map(t=>({yds:t.yds,py:t.py,ry:t.ry,to:t.to,fd:t.fd,pl:t.pl,pen:t.pen,peny:t.peny,top:t.top}));
  const lines=[[],[]];const starters=new Set();for(const t of T)for(const pos of POS)t.dp[pos].slice(0,START[pos]).forEach(p=>starters.add(p.id));
  for(const t of T)for(const pos of POS)for(const p of t.dp[pos])if(!p.inj||injs.includes(p))L(p);
  for(const id in ps){const s=ps[id],p=s.p,side=p.tid===g.h?0:1,tgt=g.po?p.ps:p.st;tgt.gp++;if(starters.has(p.id))tgt.gs++;for(const k in s)if(k!=='p'&&k!=='gp'&&k!=='gs')tgt[k]+=s[k];
    const sc=s.pa*3+s.ra*2+s.tg*2+s.tk+s.sk*4+s.in*5+s.fga*3+s.kr+s.pr+s.pn;if(sc>0){const o={n:p.name,pos:p.pos,id:p.id};for(const k in s)if(k!=='p'&&k!=='gp'&&s[k])o[k]=s[k];lines[side].push(o)}
    const ft=[];if(s.py>=400)ft.push(s.py+' passing yds');if(s.ptd>=5)ft.push(s.ptd+' TD passes');if(s.ry>=180)ft.push(s.ry+' rushing yds');if(s.rey>=180)ft.push(s.rey+' receiving yds');if(s.sk>=3.5)ft.push(s.sk+' sacks');if(s.in>=3)ft.push(s.in+' INTs');if(s.rtd+s.retd>=4)ft.push((s.rtd+s.retd)+' TDs');
    if(ft.length){S.feats.unshift({s:S.season,id:p.id,n:p.name,pos:p.pos,tid:p.tid,opp:side?g.h:g.a,gid:g.gid,t:ft.join(', ')});if(p.tid===S.userTid)news(p.pos+' '+p.name+': '+ft.join(', ')+'.',1)}}
  if(S.feats.length>200)S.feats.length=200;
  g.ln=lines;
  for(const p of injs){if(p.tid===S.userTid)news(p.pos+' '+p.name+' injured: '+p.inj.t+', out ~'+(p.inj.g-1)+' wk'+(p.inj.g>2?'s':'')+'.',1);else if(p.ovr>=74)news(S.teams[p.tid].abv+' '+p.pos+' '+p.name+' injured ('+p.inj.t+').')}
  const h=S.teams[g.h],a=S.teams[g.a];
  if(!g.po){h.pf+=g.hs;h.pa+=g.as;a.pf+=g.as;a.pa+=g.hs;if(g.hs>g.as){h.w++;a.l++}else if(g.as>g.hs){a.w++;h.l++}else{h.t++;a.t++}}
  const hw=g.hs>g.as?1:g.hs<g.as?-1:0;h.hype=clamp(h.hype+.018*hw+(g.po?.03:0),.05,1);a.hype=clamp(a.hype-.018*hw+(g.po?.03:0),.05,1);
  gameMoney(h,true,g.po);gameMoney(a,false,g.po);
  if(!g.po){const ch=coachOf(g.h),ca=coachOf(g.a);if(ch){if(g.hs>g.as)ch.w++;else if(g.hs<g.as)ch.l++}if(ca){if(g.as>g.hs)ca.w++;else if(g.as<g.hs)ca.l++}}
  rivalryNote(g);
  return log};
  const ctx=()=>({ut:ctl?(T[0].tid===ctl.user?0:T[1].tid===ctl.user?1:-1):-1,q,clock:mm(),secs:clock,pos,posTid:T[pos].tid,yl,down,togo,sc:[T[0].sc,T[1].sc],tos:[T[0].tos,T[1].tos],dist:100-yl+17,fgPct:fgPct(),need,done,wp:wpHome()});
  const timeout=()=>{const i=ctl?(T[0].tid===ctl.user?0:T[1].tid===ctl.user?1:-1):-1;if(i<0||done||!started||T[i].tos<=0||clock<=0)return false;T[i].tos--;toStop=true;say('Timeout, '+S.teams[T[i].tid].abv+' ('+T[i].tos+' left)',0,'to');return true};
  return {step,finish,log,choose:c=>{choice=c},ctx,ctl,timeout,setMode:m=>{if(ctl)ctl.mode=m}};
}
function simGame(g,wantLog){const G=makeGame(g,wantLog,null);while(G.step()!=='done');return G.finish()}

const COLD=new Set(['BOS','NYE','PHI','BAL','WAS','PIT','CLE','DET','CHI','MIN','MIL','STL','KC','DEN','SLC','SEA','POR']);
function wxFor(g){const t=S.teams[g.h],late=(g.wk||17)>=11||g.po,cold=COLD.has(TEAMS[t.id][2]),r=R();
  if(cold&&late&&r<.22)return {n:'Snow',cp:.05,deep:.04,fg:.06,fum:.006,punt:3};if(r<.2)return {n:'Rain',cp:.04,deep:.03,fg:.04,fum:.005,punt:2};if(r<.28)return {n:'Windy',cp:.02,deep:.06,fg:.08,fum:0,punt:4};
  return {n:cold&&late?'Cold':'Clear',cp:0,deep:0,fg:cold&&late?.02:0,fum:0,punt:0}}
function gameMoney(t,home,po){const f=t.fin,pf=clamp(1.6-f.ticket/200,.3,1.3);
  const tv=12,merch=(.4+t.pop*.07)*(.5+t.hype),spons=(.6+t.pop*.05)*(.6+t.hype*.6);let tix=0;
  if(home){const att=Math.min(70000,(30000+t.pop*3500)*(.55+t.hype*.7)*pf*(1+budF(t,'fac')*.08));t.lastAtt=Math.round(att);tix=att*f.ticket/1e6*(po?1.5:1)}
  f.rev.tix+=tix;f.rev.merch+=merch;f.rev.spons+=spons;if(!po)f.rev.tv+=tv;
  if(!po){f.exp.sal+=payroll(t.id)/17;for(const k of['coach','health','fac','scout'])f.exp[k]+=f.bud[k]/17}
  f.cash=m2(f.cash+tix+merch+spons+(po?0:tv)-(po?0:payroll(t.id)/17+Object.values(f.bud).reduce((a,b)=>a+b,0)/17))}
const profit=t=>{const f=t.fin;return m2(Object.values(f.rev).reduce((a,b)=>a+b,0)-Object.values(f.exp).reduce((a,b)=>a+b,0))};
// ---------- season flow ----------
const wpct=t=>(t.w+t.t*.5)/Math.max(1,t.w+t.l+t.t);
const rankSort=(a,b)=>wpct(b)-wpct(a)||(b.pf-b.pa)-(a.pf-a.pa)||b.pf-a.pf;
function seeds(conf){const ts=S.teams.filter(t=>t.conf===conf);const winners=[0,1,2,3].map(d=>ts.filter(t=>t.div===d).sort(rankSort)[0]).sort(rankSort);
  const wc=ts.filter(t=>!winners.includes(t)).sort(rankSort).slice(0,3);return [...winners,...wc].map(t=>t.id)}
function heal(){for(const p of S.players)if(p.inj){p.inj.g--;if(p.inj.g<=0){if((p.inj.n||0)>=6&&p.ovr>=65&&p.tid>=0&&S.phase==='regular')story('back-'+p.id,{type:'comeback',pid:p.id,tid:p.tid,heat:6+(p.tid===S.userTid?8:0),title:`${p.name} is back`,body:`The ${p.pos} returns after missing about ${p.inj.n} weeks with a ${p.inj.t.toLowerCase()}.`});p.inj=null}}}
function postWeek(){
  if(S.phase==='regular'){potw(S.sched[S.week]);S.week++;S.offers=(S.offers||[]).filter(o=>S.week-o.wk<3&&o.s===S.season);if(canTrade()){aiOffers(.3);aiAiTrade()}if(S.week===DEADLINE)news('The trade deadline has passed.');if(S.week===13)proBowl();if(S.week>=S.sched.length)startPlayoffs();else genStories()}
  else if(S.phase==='playoffs'){nextRound();if(S.phase==='playoffs')genStories()}}
function playWeek(live){
  let userLog=null,userGid=null,liveG=null;
  const run=gids=>{heal();for(const gid of gids){const g=S.games[gid];if(g.done)continue;const mine=g.h===S.userTid||g.a===S.userTid;
    if(mine&&live){liveG={gid,G:makeGame(g,true,{user:S.userTid,mode:live.mode||'watch'})};continue}
    const lg=simGame(g,mine);if(lg.length){userLog=lg;userGid=gid}}};
  if(S.phase!=='regular'&&S.phase!=='playoffs')return null;
  run(S.phase==='regular'?S.sched[S.week]:S.po.gids);
  if(liveG)return liveG;
  if(userGid)S.lastLog={gid:userGid,log:userLog};
  postWeek();
  return userGid;
}
function finishLive(L){const log=L.G.finish();S.lastLog={gid:L.gid,log};postWeek();return L.gid}
const canTrade=()=>!(S.phase==='playoffs'||(S.phase==='regular'&&S.week>=DEADLINE));
function startPlayoffs(){S.phase='playoffs';const sd=[seeds(0),seeds(1)];const seed={};sd.forEach(a=>a.forEach((t,i)=>seed[t]=i+1));
  S.po={round:1,alive:sd,seed,gids:[],hist:[]};
  news('Regular season over. '+(seed[S.userTid]?'You made the playoffs as the #'+seed[S.userTid]+' seed!':'You missed the playoffs.'),1);schedRound()}
function mkPo(h,a){const gid=S.nextGid++;S.games[gid]={gid,h,a,po:S.po.round,s:S.season};S.po.gids.push(gid);return gid}
function schedRound(){const P=S.po;P.gids=[];
  if(P.round===1)P.alive.forEach(a=>{mkPo(a[1],a[6]);mkPo(a[2],a[5]);mkPo(a[3],a[4])});
  else if(P.round===2)P.alive.forEach(a=>{mkPo(a[0],a[3]);mkPo(a[1],a[2])});
  else if(P.round===3)P.alive.forEach(a=>mkPo(a[0],a[1]));
  else{const[x,y]=[P.alive[0][0],P.alive[1][0]];const fav=rankSort(S.teams[x],S.teams[y])<=0?[x,y]:[y,x];mkPo(fav[0],fav[1])}}
function nextRound(){const P=S.po;const losers=new Set(P.gids.map(g=>{g=S.games[g];return g.hs>g.as?g.a:g.h}));P.hist.push([...P.gids]);
  for(const t of losers)P.out=Object.assign(P.out||{},{[t]:P.round});
  if(P.round===4){const g=S.games[P.gids[0]];const ch=g.hs>g.as?g.h:g.a;S.champs.push({s:S.season,tid:ch});S.teams[ch].titles++;P.out[ch]=5;{const c=coachOf(ch);if(c)c.titles++}
    news(tn(ch)+' win the '+S.season+' championship!',ch===S.userTid);endSeason(g,ch);startDraft();return}
  P.alive=P.alive.map(a=>a.filter(t=>!losers.has(t)).sort((x,y)=>P.seed[x]-P.seed[y]));P.round++;schedRound()}
// ---------- awards, records, owner ----------
const offSc=s=>s.py/25+s.ptd*4-s.pi*2+s.ry/10+s.rtd*6+s.rey/10+s.retd*6+s.rc*.3;
const defSc=s=>s.tk*.8+s.sk*5+s.in*7+s.ff*3;
function endSeason(fin,ch){
  const act=S.players.filter(p=>p.tid>=0),wp=p=>wpct(S.teams[p.tid]);
  const off=act.filter(p=>!['OL','DL','LB','CB','S','K','P'].includes(p.pos)),def=act.filter(p=>['DL','LB','CB','S'].includes(p.pos));
  const best=(a,f)=>a.reduce((b,p)=>f(p)>f(b)?p:b,a[0]);const rook=p=>p.draft&&p.draft.s===S.season-1;
  const A={};const put=(k,p,line)=>{if(!p)return;A[k]={id:p.id,n:p.name,pos:p.pos,tid:p.tid,line};p.aw.push({s:S.season,k})};
  const ln=p=>{const s=p.st;return p.pos==='QB'?`${s.py} yds, ${s.ptd} TD, ${s.pi} INT`:['DL','LB','CB','S'].includes(p.pos)?`${s.tk} tck, ${s.sk} sk, ${s.in} INT`:`${s.ry+s.rey} scrimmage yds, ${s.rtd+s.retd} TD`};
  const mvp=best(off,p=>offSc(p.st)*(.7+wp(p)*.6));put('mvp',mvp,ln(mvp));
  const op=best(off.filter(p=>p!==mvp),p=>offSc(p.st));put('opoy',op,ln(op));
  const dp=best(def,p=>defSc(p.st));put('dpoy',dp,ln(dp));
  const ro=off.filter(rook),rd=def.filter(rook);if(ro.length){const p=best(ro,p=>offSc(p.st));put('oroy',p,ln(p))}if(rd.length){const p=best(rd,p=>defSc(p.st));put('droy',p,ln(p))}
  const cl=fin.ln[fin.h===ch?0:1];if(cl.length){const b=cl.reduce((b,x)=>{const v=(x.py||0)/25+(x.ptd||0)*4+(x.ry||0)/10+(x.rey||0)/10+((x.rtd||0)+(x.retd||0))*6+(x.sk||0)*5+(x.in||0)*7+(x.tk||0)*.8;return v>b.v?{v,x}:b},{v:-1}).x;const p=PM.get(b.id);if(p)put('cmvp',p,'Championship game')}
  const sc=p=>['QB','RB','WR','TE'].includes(p.pos)?offSc(p.st):['DL','LB','CB','S'].includes(p.pos)?defSc(p.st)+p.ovr*.2:p.pos==='K'?p.st.fgm*3-(p.st.fga-p.st.fgm)*2+p.ovr*.1:p.ovr*(p.st.gp/17);
  A.all=[];for(const pos of POS){const ps=act.filter(p=>p.pos===pos).sort((a,b)=>sc(b)-sc(a)).slice(0,START[pos]);for(const p of ps){A.all.push({id:p.id,n:p.name,pos,tid:p.tid});p.aw.push({s:S.season,k:'all'})}}
  {let best=null,bv=-99;for(const t of S.teams){const c=coachOf(t.id);if(!c)continue;const prev=t.hist.at(-1);const v=t.w-(prev?prev.w:8)*.5+wpct(t)*6;if(v>bv){bv=v;best={n:c.name,tid:t.id,line:t.w+'-'+t.l}}}if(best)A.coy=best}
  S.awards[S.season]=A;if(A.mvp)news(A.mvp.n+' ('+S.teams[A.mvp.tid].abv+') wins MVP.',A.mvp.tid===S.userTid);
  for(const [k] of RECK){const L=(S.rec[k]||[]).concat(act.filter(p=>p.st[k]>0).map(p=>({v:p.st[k],id:p.id,n:p.name,s:S.season,tid:p.tid}))).sort((a,b)=>b.v-a.v).slice(0,10);
    if(L.some(x=>x.s===S.season&&x===L[0])&&S.rec[k]&&S.rec[k].length)news('New single-season record: '+L[0].n+', '+L[0].v+' '+RECK.find(r=>r[0]===k)[1].toLowerCase()+'.');S.rec[k]=L}
  const ru=fin.h===ch?fin.a:fin.h,bestT=[...S.teams].sort(rankSort)[0],u=S.teams[S.userTid];
  S.hist.unshift({s:S.season,ch,ru,mvp:A.mvp&&A.mvp.n,best:bestT.id,bestRec:bestT.w+'-'+bestT.l,user:u.w+'-'+u.l+(u.t?'-'+u.t:''),uPo:S.po.out[S.userTid]||0});
  for(const t of S.teams){t.finLast={...t.fin,rev:{...t.fin.rev},exp:{...t.fin.exp},profit:profit(t)}}
  const O=S.owner,r=S.po.out[S.userTid]||0;const nw=(wpct(u)-.5)*2,np=r===5?1:r===4?.7:r===3?.45:r>=1?.15:-.45,nm=clamp(profit(u)/40,-1,1);
  O.w=m2(O.w*.6+nw*.4);O.p=m2(O.p*.6+np*.4);O.m=m2(O.m*.6+nm*.4);
  checkAch();coachCarousel();
  if(S.season-S.start>=2&&O.w+O.p+O.m<-1.1){S.fired=true;news('The owner has fired you. Pick a new team to keep your career going.',1)}
}
function proBowl(){const act=S.players.filter(p=>p.tid>=0&&p.st.gp);const sc=p=>['QB','RB','WR','TE'].includes(p.pos)?offSc(p.st)+p.ovr*.3:['DL','LB','CB','S'].includes(p.pos)?defSc(p.st)+p.ovr*.3:p.ovr;const L=[];
  for(const c of[0,1])for(const pos of POS){act.filter(p=>p.pos===pos&&S.teams[p.tid].conf===c).sort((a,b)=>sc(b)-sc(a)).slice(0,START[pos]+(pos==='K'||pos==='P'?0:1)).forEach(p=>{p.aw.push({s:S.season,k:'pb'});L.push(p)})}
  const mine=L.filter(p=>p.tid===S.userTid);news(S.season+' Pro Bowl rosters announced'+(mine.length?': '+mine.length+' of your players made it ('+mine.slice(0,4).map(p=>p.name).join(', ')+(mine.length>4?'…':'')+').':'.'),mine.length>0);S.pb=S.pb||{};S.pb[S.season]=L.map(p=>p.id)}
function potw(gids){const best={o:null,d:null};for(const gid of gids){const g=S.games[gid];g.ln.forEach((L,side)=>{for(const x of L){const o=(x.py||0)/25+(x.ptd||0)*4-(x.pi||0)*2+(x.ry||0)/10+(x.rey||0)/10+((x.rtd||0)+(x.retd||0))*6,d=(x.tk||0)*.8+(x.sk||0)*5+(x.in||0)*7+(x.ff||0)*3;
    const won=(side?g.as>g.hs:g.hs>g.as)?1.15:1;if(!best.o||o*won>best.o.v)best.o={v:o*won,x,tid:side?g.a:g.h,opp:side?g.h:g.a};if(!best.d||d*won>best.d.v)best.d={v:d*won,x,tid:side?g.a:g.h,opp:side?g.h:g.a}}})}
  const rec={s:S.season,wk:S.week+1};for(const k of['o','d']){const b=best[k];if(!b)continue;const p=PM.get(b.x.id);if(p)p.potw=(p.potw||0)+1;const x=b.x;
    rec[k]={id:x.id,n:x.n,pos:x.pos,tid:b.tid,opp:b.opp,line:k==='o'?(x.pa?`${x.pc||0}/${x.pa}, ${x.py||0} yds, ${x.ptd||0} TD`:`${(x.ry||0)+(x.rey||0)} yds, ${(x.rtd||0)+(x.retd||0)} TD`):`${x.tk||0} tck, ${x.sk||0} sk, ${x.in||0} INT`};
    if(b.tid===S.userTid)news(x.pos+' '+x.n+' named '+(k==='o'?'Offensive':'Defensive')+' Player of the Week.',1)}
  S.potw.unshift(rec);if(S.potw.length>60)S.potw.length=60}
function aiOffers(ch){if(!canTrade()||S.fired||R()>ch||(S.offers||[]).length>=3)return;S.offers=S.offers||[];const u=S.userTid;
  const mineAll=assets(u).map(a=>[a,aVal(a)]).filter(x=>x[1]>=15).sort((a,b)=>b[1]-a[1]).slice(0,18);if(!mineAll.length)return;
  const want=mineAll[Math.floor(Math.pow(R(),1.6)*mineAll.length)][0];const tids=S.teams.map(t=>t.id).filter(t=>t!==u).sort(()=>R()-.5);
  for(const tid of tids.slice(0,6)){const o=blockOffers([want],tid)[0];if(o){S.offers.push({id:Math.floor(R()*1e9),tid,mine:[want],theirs:o.theirs,wk:S.week,s:S.season});news(S.teams[tid].abv+' sent you a trade offer for '+aName(want)+'.',1);return}}}
function aiAiTrade(){if(R()>.13)return;const ts=S.teams.filter(t=>t.id!==S.userTid).sort(()=>R()-.5);const A=ts[0],B=ts[1];
  const pa=roster(A.id).filter(p=>pval(p)>20&&pval(p)<250&&!['QB','K','P'].includes(p.pos)).sort(()=>R()-.5)[0];if(!pa)return;const va=pval(pa);
  const pb=roster(B.id).filter(p=>p.pos!==pa.pos&&!['QB','K','P'].includes(p.pos)&&Math.abs(pval(p)-va)<va*.2).sort(()=>R()-.5)[0];if(!pb)return;
  if(payroll(A.id)-pa.con.amt+pb.con.amt>CAP||payroll(B.id)-pb.con.amt+pa.con.amt>CAP)return;
  pa.tid=B.id;pb.tid=A.id;fillRoster(A.id);fillRoster(B.id);const t=`Trade: ${A.abv} send ${pa.pos} ${pa.name} to ${B.abv} for ${pb.pos} ${pb.name}.`;tx(t);news(t)}
function checkAch(){const u=S.userTid,t=S.teams[u],A=S.ach;const out=S.po.out[u]||0;const got=(k,n)=>{if(!A[k]){A[k]=S.season;news('Achievement unlocked: '+n+'.',1)}};
  if(out===5)got('champ','Champion');if(t.titles>=3)got('dynasty','Dynasty (3 titles)');if(t.w===17)got('perfect','Perfect regular season');if(t.w>=13)got('thirteen','13-win season');
  if(out>=3)got('confinal','Reach a conference final');if(out>=1)got('playoffs','Make the playoffs');
  const prev=t.hist.at(-1);if(prev&&prev.w<=5&&out>=1)got('turn','Worst to playoffs');
  if(out>=1&&[...S.teams].sort((a,b)=>payroll(a.id)-payroll(b.id)).slice(0,8).some(x=>x.id===u))got('money','Moneyball');
  const aw=S.awards[S.season];if(aw.mvp&&aw.mvp.tid===u)got('mvp','Your player wins MVP');
  if(['mvp','opoy','dpoy'].some(k=>aw[k]&&aw[k].tid===u&&PM.get(aw[k].id)?.draft?.tid===u))got('gem','A player you drafted wins a major award');
  if(profit(t)>=50)got('profit','$50M profit in a season');if(S.season-S.start>=9)got('survivor','Ten seasons on the job');
  if(out===5&&t.hist.slice(-3).some(h=>h.w<=4))got('rebuild','Title within 3 years of a 4-win season')}
const ACH={champ:'Champion',dynasty:'Dynasty (3 titles)',perfect:'Perfect regular season',thirteen:'13-win season',confinal:'Reach a conference final',playoffs:'Make the playoffs',turn:'Worst to playoffs (5 or fewer wins the year before)',money:'Moneyball (playoffs with a bottom-8 payroll)',mvp:'Your player wins MVP',gem:'A player you drafted wins a major award',profit:'$50M profit in a season',survivor:'Ten seasons on the job',rebuild:'Title within 3 years of a 4-win season',hof:'Your player makes the Hall of Fame'};
function autoFADay(){const u=S.userTid;if(roster(u).length>=RMAX)return;const d=depthRaw(u);const fa=S.players.filter(p=>p.tid===-1&&!p.inj&&willSign(p,u)).sort((a,b)=>pval(b)-pval(a));
  for(const p of fa.slice(0,40)){const need=d[p.pos].length<ROSTER[p.pos];const ask=askFor(p,u,2);if(!need||(ask>MINC&&payroll(u)+ask>CAP-2))continue;p.tid=u;p.con={amt:ask,exp:capSeason()+1};tx(S.teams[u].abv+' signed '+p.pos+' '+p.name+' ($'+ask+'M)');break}}
function autoStep(){const u=S.userTid;
  if(S.phase==='regular'||S.phase==='playoffs')playWeek();
  else if(S.phase==='draft')simDraftAll();
  else if(S.phase==='resign'){for(const r of [...S.resign].sort((a,b)=>pval(PM.get(b.id))-pval(PM.get(a.id)))){const p=PM.get(r.id);if(r.will&&pval(p)>8&&p.age<33)resignPlayer(r.id,p.age<27?4:2)}startFA()}
  else if(S.phase==='fa'){S.auto=true;advanceDays(S.faDays);S.auto=false}
  else if(S.phase==='preseason'){let r=roster(u);while(r.length>RMAX){const d=depthRaw(u);const c=r.filter(p=>d[p.pos].length>ROSTER[p.pos]).sort((a,b)=>pval(a)-pval(b))[0]||r.sort((a,b)=>pval(a)-pval(b))[0];release(c.id,true);r=roster(u)}aiFill(u,51);S.teams[u].auto=true;startRegular()}}
function playoffOdds(n=400){const str=S.teams.map(t=>{const gp=t.w+t.l+t.t;return teamOvr(t.id).ovr+(gp?(t.pf-t.pa)/gp*.35:0)});
  const rem=[];for(let w=S.week;w<S.sched.length;w++)for(const gid of S.sched[w]){const g=S.games[gid];if(!g.done)rem.push([g.h,g.a])}
  const mk=S.teams.map(()=>0),dv=S.teams.map(()=>0),by=S.teams.map(()=>0);
  for(let i=0;i<n;i++){const w=S.teams.map(t=>t.w+t.t*.5+R()*.01);for(const [h,a] of rem){const p=1/(1+Math.exp(-(str[h]+1.5-str[a])/11));if(R()<p)w[h]++;else w[a]++}
    for(const c of[0,1]){const ts=S.teams.filter(t=>t.conf===c);const win=[0,1,2,3].map(d=>ts.filter(t=>t.div===d).sort((x,y)=>w[y.id]-w[x.id])[0]);win.forEach(t=>{dv[t.id]++;mk[t.id]++});
      win.sort((x,y)=>w[y.id]-w[x.id]);by[win[0].id]++;ts.filter(t=>!win.includes(t)).sort((x,y)=>w[y.id]-w[x.id]).slice(0,3).forEach(t=>mk[t.id]++)}}
  return S.teams.map(t=>({po:mk[t.id]/n,div:dv[t.id]/n,bye:by[t.id]/n}))}
// ---------- storylines ----------
const REC_BASE={py:5400,ptd:50,ry:2000,rtd:24,rey:1900,rc:140,retd:20,sk:22,in:12,tk:180};
const MILES={py:[10000,20000,30000,40000,50000,60000,70000],ptd:[100,200,300,400,500],ry:[5000,10000,15000],rtd:[50,100,150],rey:[5000,10000,15000],retd:[50,100],sk:[50,100,150],in:[25,50],tk:[1000,1500]};
const STATN={py:'passing yards',ptd:'passing TDs',ry:'rushing yards',rtd:'rushing TDs',rey:'receiving yards',rc:'receptions',retd:'receiving TDs',sk:'sacks',in:'interceptions',tk:'tackles'};
const fmtN=n=>Math.round(n).toLocaleString('en-US');
function story(key,o){S.stories=S.stories||[];let s=S.stories.find(x=>x.key===key&&x.s===S.season);
  if(s){const was=s.end;Object.assign(s,o,{upd:S.week,ph:S.phase});if(o.end&&!was&&(s.tid===S.userTid||s.heat>=12))news((s.tid===S.userTid?'Storyline update: ':'')+s.end,s.tid===S.userTid)}
  else{if(o.end)return null;s={key,s:S.season,wk:S.week,upd:S.week,ph:S.phase,heat:5,...o};S.stories.unshift(s);if(s.tid===S.userTid)news('Storyline: '+s.title,1)}
  return s}
const activeStory=key=>(S.stories||[]).find(x=>x.key===key&&x.s===S.season&&!x.end);
function endStory(key,text){const s=activeStory(key);if(s){s.end=text;s.upd=S.week;if(s.tid===S.userTid||s.heat>=12)news((s.tid===S.userTid?'Storyline update: ':'')+text,s.tid===S.userTid)}}
function teamStreak(tid){const G=Object.values(S.games).filter(g=>g.done&&g.s===S.season&&(g.h===tid||g.a===tid)).sort((a,b)=>(a.po||0)-(b.po||0)||a.wk-b.wk);
  const r=g=>{const f=g.h===tid?g.hs:g.as,a=g.h===tid?g.as:g.hs;return f>a?'W':f<a?'L':'T'};let k=null,n=0;for(let i=G.length-1;i>=0;i--){const x=r(G[i]);if(k===null)k=x;if(x!==k)break;n++}return [k,n]}
function rivalryNote(g){S.riv=S.riv||{};const a=Math.min(g.h,g.a),b=Math.max(g.h,g.a),ta=S.teams[a],tb=S.teams[b];if(!(ta.conf===tb.conf&&ta.div===tb.div)&&!g.po)return;
  const k=a+'-'+b,R0=S.riv[k]||(S.riv[k]={m:[],po:[]});const w=g.hs>g.as?g.h:g.as>g.hs?g.a:-1;R0.m.push({s:S.season,w,d:Math.abs(g.hs-g.as)});if(R0.m.length>8)R0.m.shift();if(g.po&&w>=0)R0.po.push({s:S.season,w,r:g.po});}
function rivalryHeat(a,b){const R0=(S.riv||{})[Math.min(a,b)+'-'+Math.max(a,b)];if(!R0)return null;const last=R0.m.slice(-4);const close=last.filter(x=>x.d<=7).length;
  const wa=R0.m.filter(x=>x.w===a).length,wb=R0.m.filter(x=>x.w===b).length;return {close,po:R0.po.slice(-2),wa,wb,n:R0.m.length,last:R0.m.at(-1),first:R0.m[0].s}}
function seasonBase(p,k){return p.st[k]||0}
function genStories(){if(!S.teams)return;S.stories=S.stories||[];const u=S.userTid,wk=S.week,reg=S.phase==='regular';
  try{
  // team streaks, unbeaten / winless
  for(const t of S.teams){const [k,n]=teamStreak(t.id);const me=t.id===u;const key='streak-'+t.id;const cur=activeStory(key);
    if(cur&&(cur.kind!==k||n<cur.n))endStory(key,`${t.city}'s ${cur.n}-game ${cur.kind==='W'?'winning':'losing'} streak is over.`);
    if(n>=(me?3:4)&&k!=='T'&&reg)story(key,{type:'streak',kind:k,n,tid:t.id,heat:(k==='W'?n*1.6:n*1.2)+(me?10:0),title:k==='W'?`${t.city} ${t.name} have won ${n} straight`:`${t.city} ${t.name} have lost ${n} straight`,body:k==='W'?`They're ${rec2(t)} and rolling. ${coachOf(t.id)?coachOf(t.id).name+"'s group":'This group'} has outscored opponents ${t.pf}-${t.pa} on the year.`:`At ${rec2(t)}, the pressure is building in ${t.city}.`});
    const uk='unb-'+t.id;if(reg&&t.l===0&&t.t===0&&t.w>=5)story(uk,{type:'unbeaten',tid:t.id,heat:8+t.w+(me?10:0),title:`${t.city} still unbeaten at ${t.w}-0`,body:`Nobody has figured out the ${t.name} yet. Can anyone stop them?`});else if(activeStory(uk)&&t.l>0)endStory(uk,`${t.city}'s perfect start ends at ${t.w}-0.`);
    const wl='winless-'+t.id;if(reg&&t.w===0&&t.t===0&&t.l>=5)story(wl,{type:'winless',tid:t.id,heat:5+t.l+(me?10:0),title:`${t.city} still searching for a win at 0-${t.l}`,body:`The ${t.name} are the league's last winless team.`});else if(activeStory(wl)&&t.w>0)endStory(wl,`${t.city} finally win one, ending an 0-${t.l} start.`)}
  if(reg&&wk>=5){
    const act=S.players.filter(p=>p.tid>=0&&p.st.gp>=4);
    // record chases
    for(const k of['py','ptd','ry','rey','sk','in']){const R0=(S.rec[k]||[])[0];const rv=R0?R0.v:REC_BASE[k];
      for(const p of act){const v=p.st[k];if(!v)continue;const pace=v/p.st.gp*17,key='rec-'+k+'-'+p.id;
        if(v>rv){story(key,{type:'record',pid:p.id,tid:p.tid,heat:16,title:`${p.name} breaks the single-season ${STATN[k]} record`,body:`${fmtN(v)} and counting — the old mark was ${fmtN(rv)}${R0?` (${R0.n}, ${R0.s})`:''}.`,end:`${p.name} set a new ${STATN[k]} record.`})}
        else if(pace>=rv*(['sk','in'].includes(k)?1.03:.98)&&p.st.gp>=6)story(key,{type:'record',pid:p.id,tid:p.tid,stat:k,rv,heat:10+(p.tid===u?10:0),title:`${p.name} on pace for the ${STATN[k]} record`,body:`${fmtN(v)} through ${p.st.gp} games puts him on pace for ${fmtN(pace)}. The record is ${fmtN(rv)}${R0?`, set by ${R0.n} in ${R0.s}`:''}.`});
        else if(activeStory(key)&&pace<rv*.9)endStory(key,`${p.name}'s ${STATN[k]} record chase has faded.`)}}
    // MVP race
    const off=act.filter(p=>['QB','RB','WR','TE'].includes(p.pos)).map(p=>({p,v:offSc(p.st)*(.7+wpct(S.teams[p.tid])*.6)})).sort((a,b)=>b.v-a.v);
    if(off.length>1){const [a,b]=off,gap=(a.v-b.v)/a.v;story('mvp',{type:'mvp',pid:a.p.id,tid:a.p.tid,heat:9+(a.p.tid===u||b.p.tid===u?8:0),title:gap>.15?`${a.p.name} is running away with the MVP race`:`MVP race: ${a.p.name} vs. ${b.p.name}`,body:`${a.p.pos} ${a.p.name} (${S.teams[a.p.tid].abv}) leads ${b.p.pos} ${b.p.name} (${S.teams[b.p.tid].abv}).${gap<=.05?' It is a coin flip right now.':''}`})}
    // rookies
    const rk=act.filter(p=>p.draft&&p.draft.s===S.season-1);const ro=rk.filter(p=>['QB','RB','WR','TE'].includes(p.pos)).sort((a,b)=>offSc(b.st)-offSc(a.st))[0],rd=rk.filter(p=>['DL','LB','CB','S'].includes(p.pos)).sort((a,b)=>defSc(b.st)-defSc(a.st))[0];
    for(const p of [ro,rd]){if(!p)continue;const big=['QB','RB','WR','TE'].includes(p.pos)?offSc(p.st)>wk*9:defSc(p.st)>wk*5;if(big)story('rook-'+p.id,{type:'rookie',pid:p.id,tid:p.tid,heat:7+(p.tid===u?9:0),title:`Rookie sensation: ${p.name}`,body:`The ${p.draft.rd===1?'first-rounder':'round '+p.draft.rd+' pick'} is putting up ${statLine(p)} for ${S.teams[p.tid].city}.`})}
    // hot seat
    for(const t of S.teams){const c=coachOf(t.id);if(!c)continue;const key='seat-'+t.id;if(wpct(t)<=.3&&S.season-c.since>=1&&t.id!==u)story(key,{type:'hotseat',tid:t.id,heat:6,title:`${c.name} on the hot seat in ${t.city}`,body:`At ${rec2(t)}, year ${S.season-c.since+1} of the ${c.name} era is in trouble.`});else if(activeStory(key)&&wpct(t)>.45)endStory(key,`${c.name} has cooled off his hot seat in ${t.city}.`)}
    const O=S.owner,ut=S.teams[u];if(S.season-S.start>=2&&O.w+O.p+O.m<-.4&&wpct(ut)<.45)story('owner',{type:'owner',tid:u,heat:15,title:`The owner is losing patience`,body:`Your grades are slipping and ${ut.city} is ${rec2(ut)}. Another losing season could cost you your job.`});
  }
  if(reg&&wk===3){for(const p of S.players.filter(p=>p.tid>=0&&p.con.exp===S.season&&p.ovr>=76).sort((a,b)=>b.ovr-a.ovr).slice(0,4).concat(roster(u).filter(p=>p.con.exp===S.season&&p.ovr>=70).slice(0,2)))
    story('cy-'+p.id,{type:'contract',pid:p.id,tid:p.tid,heat:5+(p.tid===u?8:0),title:`${p.name} playing for a new deal`,body:`The ${p.age}-year-old ${p.pos} is in the final year of his contract (${'$'+p.con.amt}M). A big season sets up a big payday.`})}
  // milestones within reach
  for(const p of S.players.filter(p=>p.tid>=0&&p.car.length>=2)){const tot=careerTot(p);for(const k in MILES){const v=tot[k];if(!v)continue;const pg=v/Math.max(1,tot.gp);
    for(const M of MILES[k]){const key='ms-'+p.id+k+M;if(v>=M){if(activeStory(key))story(key,{title:`${p.name} reaches ${fmtN(M)} career ${STATN[k]}`,end:`${p.name} reached ${fmtN(M)} career ${STATN[k]}.`,heat:12});continue}
      if(reg&&M-v<=pg*1.3&&M-v>0)story(key,{type:'milestone',pid:p.id,tid:p.tid,stat:k,m:M,heat:7+(p.tid===u?8:0),title:`${p.name} closing in on ${fmtN(M)} career ${STATN[k]}`,body:`He needs ${fmtN(M-v)} more. He's averaging ${pg.toFixed(1)} a game.`});break}}}
  // next week: revenge + rivalry
  const next=reg&&wk<S.sched.length?S.sched[wk].map(id=>S.games[id]):S.phase==='playoffs'?S.po.gids.map(id=>S.games[id]):[];
  for(const g of next){for(const [me,opp] of [[g.h,g.a],[g.a,g.h]])for(const p of roster(me)){if(p.ovr<68)continue;const prev=[...p.car].reverse().find(c=>c.tid!==me&&c.tid>=0);if(prev&&prev.tid===opp)story('rev-'+p.id+'-'+g.gid,{type:'revenge',pid:p.id,tid:me,gid:g.gid,heat:7+(me===u||opp===u?8:0),title:`Revenge game: ${p.name} faces his old team`,body:`${p.name} spent ${p.car.filter(c=>c.tid===opp).length} season${p.car.filter(c=>c.tid===opp).length>1?'s':''} with ${S.teams[opp].city} before landing in ${S.teams[me].city}.`})}
    const rh=rivalryHeat(g.h,g.a);if(rh&&(rh.close>=2||rh.po.length)){const A=S.teams[g.h],B=S.teams[g.a];const ser=`Series since ${rh.first}: ${A.abv} ${rh.wa}, ${B.abv} ${rh.wb}.`,parts=[];if(rh.close>=2)parts.push(`${rh.close} of their last ${Math.min(4,rh.n)} meetings were one-score games.`);if(rh.po.length)parts.push(`${S.teams[rh.po.at(-1).w].city} knocked the other out of the ${rh.po.at(-1).s} playoffs.`);
      story('riv-'+g.gid,{type:'rivalry',tid:g.h===u?g.h:g.a===u?g.a:g.h,gid:g.gid,heat:8+(g.h===u||g.a===u?9:0),title:`Rivalry: ${B.name} at ${A.name}`,body:parts.join(' ')+' '+ser})}}
  // playoff race
  if(reg&&wk>=12&&wk<17){const o=playoffOdds(250);for(const t of S.teams){const x=o[t.id],me=t.id===u;
    if(x.po>=.999)story('clinch-'+t.id,{type:'clinch',tid:t.id,heat:me?14:4,title:`${t.city} clinch a playoff spot`,body:`At ${rec2(t)}, the ${t.name} are in.${x.div>=.999?' And the division is theirs.':''}`});
    else if(x.po<=.001&&wk<17)story('elim-'+t.id,{type:'elim',tid:t.id,heat:me?13:3,title:`${t.city} eliminated from playoff contention`,body:`At ${rec2(t)}, it's time to look toward the draft.`});
    else if(me)story('race-'+u,{type:'race',tid:u,heat:14,title:`Playoff race: ${Math.round(x.po*100)}% chance for ${t.city}`,body:`${rec2(t)} with ${17-wk} to play. Division odds ${Math.round(x.div*100)}%.`})}
    const worst=[...S.teams].sort((a,b)=>wpct(a)-wpct(b))[0];story('tank',{type:'tank',tid:worst.id,heat:worst.id===u?12:4,title:`${worst.city} lead the race for the No. 1 pick`,body:`At ${rec2(worst)}, the ${worst.name} are in line for the top pick in the ${S.season} draft.`})}
  // playoffs
  if(S.phase==='playoffs'&&S.po){const P=S.po;for(const c of[0,1])for(const t of P.alive[c])if(P.seed[t]>=5&&P.round>=2)story('cind-'+t,{type:'cinderella',tid:t,heat:9+(t===u?8:0),title:`Cinderella: No. ${P.seed[t]} seed ${S.teams[t].city} still alive`,body:`Nobody expected the ${S.teams[t].name} to reach the ${ROUNDN[P.round]}.`});
    if(P.round===4){const g=S.games[P.gids[0]];const met=Object.values(S.games).find(x=>x.done&&!x.po&&x.s===S.season&&((x.h===g.h&&x.a===g.a)||(x.h===g.a&&x.a===g.h)));story('final',{type:'final',tid:g.h===u||g.a===u?u:g.h,gid:g.gid,heat:15,title:`Championship: ${S.teams[g.a].name} vs. ${S.teams[g.h].name}`,body:met?`A rematch of week ${met.wk+1}, when ${S.teams[met.hs>met.as?met.h:met.a].city} won ${Math.max(met.hs,met.as)}-${Math.min(met.hs,met.as)}.`:`They didn't meet in the regular season.`})}}
  }catch(err){console.error('stories',err)}
  S.stories=S.stories.filter(s=>s.s>=S.season-1).slice(0,120)}
function preseasonStories(){const u=S.userTid;
  for(const p of S.players.filter(p=>p.tid>=0&&p.age>=34&&p.ovr>=72).sort((a,b)=>b.ovr-a.ovr).slice(0,3))story('last-'+p.id,{type:'farewell',pid:p.id,tid:p.tid,heat:6+(p.tid===u?8:0),title:`One more run for ${p.name}?`,body:`At ${p.age}, the ${p.pos} is still rated ${p.ovr}. This could be his final season.`});
  for(const p of S.players.filter(p=>p.tid>=0&&p.age<=25&&p.lastDev>=6&&p.ovr>=62).sort((a,b)=>b.lastDev-a.lastDev).slice(0,4))story('brk-'+p.id,{type:'breakout',pid:p.id,tid:p.tid,heat:5+(p.tid===u?9:0),title:`Breakout watch: ${p.name}`,body:`The ${p.age}-year-old ${p.pos} jumped ${p.lastDev} points this offseason to a ${p.ovr} rating.`});
  const ch=S.champs.at(-1);if(ch)story('defend',{type:'defend',tid:ch.tid,heat:6+(ch.tid===u?10:0),title:`Can ${S.teams[ch.tid].city} repeat?`,body:`The defending champions open ${S.season} rated ${teamOvr(ch.tid).ovr}.`});
  for(const t of S.teams){const c=coachOf(t.id);if(c&&c.since===S.season&&t.id!==u)story('newc-'+t.id,{type:'coach',tid:t.id,heat:3,title:`New era in ${t.city}`,body:`${c.name} takes over as head coach (rated ${covr(c)}).`})}
  const rook=roster(u).filter(p=>p.draft&&p.draft.s===S.season-1).sort((a,b)=>b.pot-a.pot)[0];if(rook)story('rk-watch',{type:'rookie',pid:rook.id,tid:u,heat:9,title:`Rookie to watch: ${rook.name}`,body:`Your ${rook.draft.rd===1?'first-round':'round '+rook.draft.rd} pick enters camp rated ${rook.ovr} with ${rook.pot} potential.`})}
const rec2=t=>t.w+'-'+t.l+(t.t?'-'+t.t:'');
function statLine(p){const s=p.st;return p.pos==='QB'?`${fmtN(s.py)} yds and ${s.ptd} TD`:['DL','LB','CB','S'].includes(p.pos)?`${s.tk} tackles, ${s.sk} sacks, ${s.in} INT`:`${fmtN(s.ry+s.rey)} yds and ${s.rtd+s.retd} TD`}

function careerTot(p){const t=emptySt();for(const c of p.car)for(const k in t)t[k]+=c[k]||0;for(const k in t)t[k]+=p.st[k];return t}
// ---------- draft ----------
function pval(p){const b=Math.max(0,p.ovr*.7+p.pot*.3-38);const af=p.age<=26?1:clamp(1-(p.age-26)*.09,.25,1);const inj=p.inj&&p.inj.g>8?.7:1;return Math.round(b*b*af*inj/10)}
function kval(k){const t=S.teams[k.orig];const w=S.phase==='regular'&&S.week<4?.5:wpct(t);return Math.round([0,110,60,38,26,18,13,9][k.rd]*(1.3-w*.6)*(k.s>S.season?.85:1))}
function startDraft(){S.phase='draft';const P=S.po;
  const order=[...S.teams].sort((a,b)=>(P.out[a.id]||0)-(P.out[b.id]||0)||-rankSort(a,b)).map(t=>t.id);
  const slots=[];for(let rd=1;rd<=7;rd++)order.forEach((o,i)=>{const k=S.picks.find(k=>k.s===S.season&&k.rd===rd&&k.orig===o);slots.push({rd,pk:i+1,orig:o,tid:k?k.tid:o})});
  let pool=S.players.filter(p=>p.tid===-2).map(p=>p.id);if(pool.length<230){genClass();pool=S.players.filter(p=>p.tid===-2).map(p=>p.id)}scoutAll();
  S.draft={slots,pick:0,pool,log:[]};aiOffers(.5)}
function genClass(){for(let i=0;i<260;i++){const pos=wpick(POS,POS.map(p=>p==='K'||p==='P'?.6:ROSTER[p]));const p=genPlayer(pos,Math.round(clamp(gauss(21.8,.8),21,24)),gauss(44,8),-2);
    p.pot=clamp(Math.round(p.ovr+gauss(14,7)),p.ovr,99);p.rh=[{s:S.season,o:p.ovr,p:p.pot}];p.con={amt:MINC,exp:S.season};p.dc=S.season;p.noise={o:gauss(0,1),p:gauss(0,1)}}scoutAll()}
function scoutAll(){const sf=clamp(6*(1-budF(S.teams[S.userTid],'scout')*.8),1,10);for(const p of S.players)if(p.tid===-2){p.noise=p.noise||{o:gauss(0,1),p:gauss(0,1)};p.sc={o:clamp(Math.round(p.ovr+p.noise.o*sf),20,99),p:clamp(Math.round(p.pot+p.noise.p*sf*1.3),20,99)}}}
const onClock=()=>S.draft.slots[S.draft.pick];
function syncSlots(){if(!S.draft)return;for(let i=S.draft.pick;i<S.draft.slots.length;i++){const sl=S.draft.slots[i];const k=S.picks.find(k=>k.s===S.season&&k.rd===sl.rd&&k.orig===sl.orig);if(k)sl.tid=k.tid}}
function draftPlayer(pid){const D=S.draft,sl=onClock(),tid=sl.tid,p=PM.get(pid),n=D.pick+1;p.tid=tid;p.draft={s:S.season,rd:sl.rd,pk:sl.pk,tid,ov:n};delete p.sc;delete p.noise;
  S.picks=S.picks.filter(k=>!(k.s===S.season&&k.rd===sl.rd&&k.orig===sl.orig));S.watch=(S.watch||[]).filter(x=>x!==pid);
  p.con={amt:Math.max(MINC,m2(9*Math.exp(-n/20))),exp:S.season+(sl.rd===1?4:3)};
  D.pool=D.pool.filter(x=>x!==pid);D.log.push({n,tid,pid,rd:sl.rd,pk:sl.pk});D.pick++;
  if(tid===S.userTid)news('You drafted '+p.pos+' '+p.name+' (round '+sl.rd+', pick '+sl.pk+').',1);
  if(sl.rd===1&&sl.pk<=3)news(tn(tid)+' take '+p.pos+' '+p.name+' at No. '+n+'.');
  if(D.pick>=D.slots.length)finishDraft()}
function aiPick(){const tid=onClock().tid,d=depthRaw(tid);let best=null,bv=-1e9;
  for(const id of S.draft.pool){const p=PM.get(id);const need=d[p.pos].length<ROSTER[p.pos]?5:0;const v=p.pot*.6+p.ovr*.4+need+gauss(0,3)-(p.pos==='K'||p.pos==='P'?10:0);if(v>bv){bv=v;best=id}}draftPlayer(best)}
function simDraftToUser(){while(S.phase==='draft'&&onClock().tid!==S.userTid)aiPick()}
function simDraftAll(){while(S.phase==='draft')aiPick()}
function finishDraft(){S.picks=S.picks.filter(k=>k.s!==S.season);newPicks(S.season+2);
  for(const id of S.draft.pool){const p=PM.get(id);p.tid=-1;p.con={amt:MINC,exp:S.season+1}}startResign()}
// ---------- re-signing & free agency ----------
const appeal=tid=>{const t=S.teams[tid];return clamp(t.hype*.5+wpct(t)*.5,0,1)};
let RC=null;
function rankCache(){const m=new Map();for(const x of S.players){if(x.tid<0)continue;const k=x.tid*16+POS.indexOf(x.pos);let a=m.get(k);if(!a)m.set(k,a=[]);a.push(x.ovr)}return m}
function mood(p,tid){const t=S.teams[tid];if(!t)return {sc:0,why:[]};const tr=p.tr||[],why=[];let sc=0;
  const wp=t.hist.length&&S.phase!=='regular'?(t.w+t.hist.at(-1).w)/Math.max(1,t.w+t.l+t.hist.at(-1).w+t.hist.at(-1).l):wpct(t);
  const win=(wp-.5)*3*(tr.includes('W')?2:1);sc+=win;if(Math.abs(win)>.3)why.push(win>0?'Likes your winning':'Worried about losing');
  const fame=((t.hype-.5)*2+(t.pop-4)/6)*(tr.includes('F')?2:.6);sc+=fame;if(Math.abs(fame)>.4)why.push(fame>0?'Likes the market and hype':'Small market, low hype');
  if(tid===p.tid){const l=tr.includes('L')?2:.6;sc+=l;why.push(tr.includes('L')?'Loyal to his team':'Comfortable here')}
  let rk=0;if(RC){for(const o of RC.get(tid*16+POS.indexOf(p.pos))||[])if(o>p.ovr)rk++}else for(const x of S.players)if(x.tid===tid&&x.pos===p.pos&&x!==p&&x.ovr>p.ovr)rk++;const playing=rk<START[p.pos]?.6:-.8;sc+=playing;why.push(playing>0?'Expects to start':'Worried about playing time');
  if(tr.includes('$'))why.push('Wants top dollar');
  return {sc:Math.round(sc*10)/10,why}}
const yrsAdj=(p,y)=>p.age<=26?1+(y-2)*.04:1-(y-2)*.03;
function askFor(p,tid,yrs){const m=mood(p,tid).sc;let a=cval(p)*(1.08-clamp(m,-3,3)*.05)*((p.tr||[]).includes('$')?1.12:1);
  if(tid===S.userTid)a*=1+.08*(cfg().diff-1);if(yrs)a*=yrsAdj(p,yrs);return Math.round(clamp(a,MINC,MAXC)*20)/20}
const willSign=(p,tid)=>p.con.amt<=MINC+.01||mood(p,tid).sc>-1.8-(tid===S.userTid?0:1);
function startResign(){S.phase='resign';S.resign=[];
  const exp=S.players.filter(p=>p.tid>=0&&p.con.exp<=S.season).sort((a,b)=>pval(b)-pval(a));
  for(const p of exp){
    if(p.tid===S.userTid){const m=mood(p,p.tid).sc;const will=p.age>=34?R()<.5:m+gauss(0,.8)>-1.2;S.resign.push({id:p.id,ask:askFor(p,p.tid),will})}
    else{const v=pval(p),keep=v>8&&p.age<33&&(v>70||R()<.75);if(keep){p.con={amt:askFor(p,p.tid),exp:S.season+1+Math.floor(R()*4)};
      if(capRoom(p.tid)<0&&v>70){const fit=m2(p.con.amt+capRoom(p.tid));if(fit>=p.con.amt*.7)p.con.amt=fit}
      if(capRoom(p.tid)<0)p.con.exp=S.season}}}
  news('Re-signing period: '+S.resign.length+' of your players have expiring contracts.',1)}
function resignPlayer(id,yrs){const r=S.resign.find(x=>x.id===id),p=PM.get(id);if(!r||!r.will)return 'He wants to test free agency.';
  const amt=Math.round(clamp(r.ask*yrsAdj(p,yrs),MINC,MAXC)*20)/20;if(amt>MINC&&payroll(S.userTid)+amt>CAP)return 'Not enough cap space.';p.con={amt,exp:S.season+yrs};S.resign=S.resign.filter(x=>x.id!==id);tx(S.teams[S.userTid].abv+' re-signed '+p.name+' ($'+r.ask+'M, '+yrs+' yr)');return ''}
function extendPlayer(id,yrs){const p=PM.get(id),u=S.userTid;if(!p||p.tid!==u||S.phase!=='regular'||p.con.exp!==S.season)return 'Only players in the last year of their deal can be extended during the season.';
  if(!willSign(p,u)||mood(p,u).sc<-.5)return p.name+' wants to wait for free agency.';const amt=askFor(p,u,yrs)*1.05;const a=Math.round(clamp(amt,MINC,MAXC)*20)/20;
  if(a>MINC&&payroll(u,S.season+1)+a>CAP)return 'Not enough cap space next season.';p.con={amt:a,exp:S.season+yrs};tx(S.teams[u].abv+' extended '+p.name+' ($'+a+'M, '+yrs+' yr)');news('You extended '+p.pos+' '+p.name+' through '+p.con.exp+'.',1);return ''}
const tagCost=pos=>{const top=S.players.filter(p=>p.tid>=0&&p.pos===pos).map(p=>p.con.amt).sort((a,b)=>b-a).slice(0,5);return Math.round(Math.max(MINC,top.reduce((a,b)=>a+b,0)/Math.max(1,top.length))*20)/20};
function franchiseTag(id){const p=PM.get(id),u=S.userTid;if(S.phase!=='resign')return 'Tags are only used in the re-signing period.';if(S.tagUsed===S.season)return 'You already used your tag this year.';
  const amt=tagCost(p.pos);if(payroll(u)+amt>CAP)return 'Not enough cap space for the tag ($'+amt+'M).';p.con={amt,exp:S.season+1};S.tagUsed=S.season;S.resign=S.resign.filter(x=>x.id!==id);tx(S.teams[u].abv+' franchise-tagged '+p.name+' ($'+amt+'M, 1 yr)');news('You placed the franchise tag on '+p.pos+' '+p.name+'.',1);return ''}
function fireCoach(){const c=coachOf(S.userTid);if(!c)return;c.tid=-1;news('You fired head coach '+c.name+'.',1);tx(S.teams[S.userTid].abv+' fired coach '+c.name)}
function hireCoach(id){const c=S.coaches.find(x=>x.id===id);if(!c||c.tid>=0)return 'Not available.';if(coachOf(S.userTid))return 'Fire your current coach first.';c.tid=S.userTid;c.since=S.phase==='regular'?S.season:S.season+(offPh()?1:0);news('You hired '+c.name+' as head coach.',1);tx(S.teams[S.userTid].abv+' hired coach '+c.name);return ''}
function startFA(){for(const p of S.players)if(p.tid>=0&&p.con.exp<=S.season){const old=p.tid;p.tid=-1;p.prevTid=old;p.con={amt:askFor(p,old),exp:S.season+1};if(pval(p)>60)news(p.pos+' '+p.name+' hits free agency.')}
  S.resign=null;S.phase='fa';S.faDays=FADAYS;news('Free agency is open. '+FADAYS+' days to sign players.',1)}
function signFA(id,yrs){const p=PM.get(id),u=S.userTid;if(p.tid!==-1)return 'No longer available.';if(!willSign(p,u))return p.name+' is not interested in your team right now.';const ask=askFor(p,u,yrs);
  if(roster(u).length>=(offPh()||S.phase==='preseason'?60:RMAX))return 'Roster is full.';if(ask>MINC&&payroll(u)+ask>CAP)return 'Not enough cap space ($'+capRoom(u)+'M room).';
  p.tid=u;p.con={amt:ask,exp:capSeason()+yrs-1};tx(S.teams[u].abv+' signed '+p.pos+' '+p.name+' ($'+ask+'M, '+yrs+' yr)');news('You signed '+p.pos+' '+p.name+'.',1);return ''}
function aiFADay(){RC=rankCache();const fas=S.players.filter(p=>p.tid===-1&&!p.inj).sort((a,b)=>pval(b)-pval(a)).slice(0,60);
  for(const t of S.teams){if(t.id===S.userTid)continue;let n=0;const cnt={};for(const pos of POS){cnt[pos]=(RC.get(t.id*16+POS.indexOf(pos))||[]).length;n+=cnt[pos]}
    if(R()>(n<50?.8:.3)||n>=56)continue;const room=CAP-2-payroll(t.id);
    for(const p of fas){if(p.tid!==-1)continue;const need=cnt[p.pos]<ROSTER[p.pos];if(!need&&(n>=RMAX||R()>=.2))continue;const c=cval(p);if(c>MINC&&c*.8>room)continue;
      if(!willSign(p,t.id))continue;const ask=askFor(p,t.id);if(ask>MINC&&ask>room)continue;
      p.tid=t.id;p.con={amt:ask,exp:capSeason()+Math.floor(R()*3)};(RC.get(t.id*16+POS.indexOf(p.pos))||RC.set(t.id*16+POS.indexOf(p.pos),[]).get(t.id*16+POS.indexOf(p.pos))).push(p.ovr);
      tx(t.abv+' signed '+p.pos+' '+p.name+' ($'+ask+'M)');if(pval(p)>60)news(t.abv+' sign '+p.pos+' '+p.name+'.');break}}RC=null}
function aiFill(tid,target){let n=roster(tid).length;fillRoster(tid);n=roster(tid).length;
  while(n<target){const d=depthRaw(tid);const room=capRoom(tid);RC=RC||rankCache();const fa=S.players.filter(p=>p.tid===-1&&!p.inj&&(cval(p)*.8<=room-2||cval(p)<=MINC)).map(p=>({p,ask:askFor(p,tid),need:d[p.pos].length<ROSTER[p.pos]}))
      .filter(x=>x.ask<=MINC||x.ask<=room-2).sort((a,b)=>(b.need-a.need)||pval(b.p)-pval(a.p))[0];
    let p;if(fa&&(fa.need||!POS.some(pos=>d[pos].length<ROSTER[pos]))){p=fa.p;p.con={amt:fa.ask,exp:capSeason()+Math.floor(R()*2)}}
    else{const pos=POS.find(pos=>d[pos].length<ROSTER[pos])||wpick(POS,POS.map(p=>ROSTER[p]));p=genPlayer(pos,clamp(Math.round(gauss(24,2)),21,30),gauss(46,5),-1);p.con={amt:MINC,exp:capSeason()}}
    p.tid=tid;tx(S.teams[tid].abv+' signed '+p.pos+' '+p.name);n++}RC=null}
function advanceDays(n){for(let i=0;i<n&&S.phase==='fa';i++){aiFADay();if(S.auto)autoFADay();if(S.faDays%10===5)aiOffers(.4);S.faDays--;if(S.faDays<=0)startPreseason()}}
// ---------- preseason ----------
function develop(p,coach){const a=p.age;let b=a<=23?3.5:a<=26?1.6:a<=29?0:a<=31?-1.6:-3.6;b+=gauss(0,2.4)+coach;if(a<=25&&p.pot>p.ovr)b+=(p.pot-p.ovr)/12;
  for(const k in W[p.pos])p.r[k]=clamp(Math.round(p.r[k]+b+gauss(0,2)),5,99);if(a>=29)p.r.spd=clamp(p.r.spd-Math.round(R()*3),20,99);
  const o=p.ovr;p.ovr=ovrOf(p);p.pot=a+1>=27?p.ovr:clamp(Math.max(p.ovr,Math.round(p.pot+(p.ovr-o-b)+gauss(0,2))),p.ovr,99);return p.ovr-o}
function retire(p){const t=careerTot(p);const peak=Math.max(...p.rh.map(r=>r.o),p.ovr);
  const hs=p.rh.reduce((s,r)=>s+Math.max(0,r.o-70),0)+p.aw.filter(a=>a.k==='mvp').length*15+p.aw.filter(a=>a.k==='all').length*5+p.aw.filter(a=>a.k==='pb').length*2+p.aw.filter(a=>['opoy','dpoy'].includes(a.k)).length*6;
  const tot={};for(const k of ['gp','py','ptd','pi','ry','rtd','rc','rey','retd','tk','sk','in','fgm'])tot[k]=t[k];
  const r={id:p.id,name:p.name,pos:p.pos,tid:p.tid,last:S.season,born:p.born.y,col:p.col,seasons:p.car.length,peak,tot,aw:p.aw,hof:hs>=45?S.season:0,draft:p.draft};
  const yrs=p.car.filter(c=>c.tid===p.tid).length;if(p.tid>=0&&r.hof&&yrs>=5){const t=S.teams[p.tid];t.rnums=t.rnums||[];t.rnums.push({num:p.num,n:p.name,s:S.season});news(t.abv+' retire #'+p.num+' for '+p.name+'.',p.tid===S.userTid)}
  if(r.hof&&p.car.some(c=>c.tid===S.userTid)&&!S.ach.hof){S.ach.hof=S.season;news('Achievement unlocked: your player makes the Hall of Fame.',1)}
  S.retired.push(r);if(r.hof)news(p.pos+' '+p.name+' retires and is inducted into the Hall of Fame.',p.tid===S.userTid)}
function startPreseason(){S.phase='preseason';
  for(const t of S.teams){t.hist.push({s:S.season,w:t.w,l:t.l,t:t.t,po:S.po&&S.po.out?S.po.out[t.id]||0:0,pf:t.pf,pa:t.pa});t.w=t.l=t.t=t.pf=t.pa=0;t.fin.rev={tix:0,merch:0,spons:0,tv:0};t.fin.exp={sal:0,coach:0,health:0,fac:0,scout:0};t.hype=m2(t.hype*.8+.1)}
  const cz=o=>{const r={};for(const k in o)if(o[k])r[k]=o[k];return r};for(const p of S.players){if(p.st.gp)p.car.push({s:S.season,tid:p.tid,...cz(p.st)});if(p.ps.gp)p.pcar.push({s:S.season,tid:p.tid,...cz(p.ps)});p.st=emptySt();p.ps=emptySt()}
  S.season++;S.dead=S.dead.filter(d=>d.exp>=S.season);const old=[];
  for(const p of S.players){if(p.tid===-2)continue;p.age++;const co=p.tid>=0?coachOf(p.tid):null;const coach=p.tid>=0?budF(S.teams[p.tid],'coach')+(co?(co.dev-60)/40:0):0;p.lastDev=develop(p,coach);p.rh.push({s:S.season,o:p.ovr,p:p.pot});if(p.inj){p.inj.g-=20;if(p.inj.g<=0)p.inj=null}
    if(p.age>=37||(p.age>=33&&R()<.4)||(p.age>=30&&p.ovr<45&&R()<.5)||(p.tid===-1&&p.age>=29&&R()<.5))old.push(p)}
  const gone=new Set(old);const notable=old.filter(p=>p.ovr>=70).sort((a,b)=>b.ovr-a.ovr).slice(0,3);
  for(const p of old)if(p.car.length>=3||p.ovr>=60)retire(p);
  if(notable.length)news('Retired: '+notable.map(p=>p.pos+' '+p.name).join(', ')+'.');
  S.players=S.players.filter(p=>!gone.has(p));
  const fa=S.players.filter(p=>p.tid===-1).sort((a,b)=>pval(b)-pval(a));const dropFA=new Set(fa.slice(150));S.players=S.players.filter(p=>!dropFA.has(p));
  for(const p of S.players)if(p.tid===-1){p.con={amt:askFor(p,0),exp:S.season}}
  PM=new Map(S.players.map(p=>[p.id,p]));
  for(const t of S.teams){if(t.id===S.userTid)continue;let r=roster(t.id);
    while(r.length>RMAX){const d=depthRaw(t.id);const cands=r.filter(p=>d[p.pos].length>ROSTER[p.pos]).sort((a,b)=>pval(a)-pval(b));const cut=(cands[0]||r.sort((a,b)=>pval(a)-pval(b))[0]);release(cut.id,true);r=roster(t.id)}
    aiFill(t.id,RMAX)}
  for(const gid in S.games)if(S.games[gid].s<S.season)delete S.games[gid];
  S.phase='preseason';S.week=0;S.po=null;S.draft=null;S.lastLog=null;S.feats=S.feats.filter(f=>f.s>=S.season-1);S.offers=[];makeSched();genClass();preseasonStories();
  news('Preseason '+S.season+': ratings updated. Get your roster to '+RMAX+' players before week 1.',1)}
function startRegular(){if(roster(S.userTid).length>RMAX)return 'Cut down to '+RMAX+' players first.';if(!coachOf(S.userTid)){const c=hireBest(S.userTid);c.since=S.season;news('With no head coach in place, the owner hired '+c.name+'.',1)}fillRoster(S.userTid);S.phase='regular';news('The '+S.season+' regular season begins.');return ''}
function release(id,ai){const p=PM.get(id);if(!p||p.tid<0)return;const s=capSeason();if(p.con.amt>MINC&&p.con.exp>=s&&!(p.draft&&p.draft.s===S.season&&offPh()))S.dead.push({tid:p.tid,id,n:p.name,amt:p.con.amt,exp:p.con.exp});
  tx(S.teams[p.tid].abv+' released '+p.pos+' '+p.name);if(!ai)news('You released '+p.pos+' '+p.name+'.',1);p.tid=-1;p.con={amt:askFor(p,0),exp:s};if(S.teams[S.userTid].depth)for(const k in S.teams[S.userTid].depth)S.teams[S.userTid].depth[k]=S.teams[S.userTid].depth[k].filter(x=>x!==id)}
// ---------- trades ----------
// assets: 'p<id>' or 'k<id>'
const aObj=a=>a[0]==='p'?PM.get(+a.slice(1)):S.picks.find(k=>k.id===+a.slice(1));
const aVal=a=>a[0]==='p'?pval(aObj(a)):kval(aObj(a));
const aName=a=>{const o=aObj(a);if(!o)return '?';return a[0]==='p'?o.pos+' '+o.name:o.s+' round '+o.rd+' pick'+(o.orig!==o.tid?' ('+S.teams[o.orig].abv+')':'')};
const assets=tid=>[...roster(tid).map(p=>'p'+p.id),...S.picks.filter(k=>k.tid===tid).map(k=>'k'+k.id)];
function tradeEval(other,mine,theirs){const give=mine.reduce((s,a)=>s+aVal(a),0),get=theirs.reduce((s,a)=>s+aVal(a),0);
  const sal=(arr)=>arr.filter(a=>a[0]==='p').reduce((s,a)=>s+aObj(a).con.amt,0);const dU=sal(theirs)-sal(mine);
  let why='';if(!mine.length||!theirs.length)why='Pick something on both sides.';
  else if(dU>0&&payroll(S.userTid)+dU>CAP)why='You would be over the cap by $'+m2(payroll(S.userTid)+dU-CAP)+'M.';
  else if(dU<0&&payroll(other)-dU>CAP)why=S.teams[other].abv+' would be over the cap.';
  else if(roster(other).length+mine.filter(a=>a[0]==='p').length-theirs.filter(a=>a[0]==='p').length>60)why=S.teams[other].abv+' roster would be too big.';
  const need=Math.round(get*(1.08+.1*(cfg().diff-1))+2-give);return {give,get,ok:!why&&need<=0,need,why}}
function doTrade(other,mine,theirs){const u=S.userTid;for(const a of mine){const o=aObj(a);o.tid=other}for(const a of theirs){const o=aObj(a);o.tid=u}fillRoster(other);syncSlots();S.offers=(S.offers||[]).filter(o=>![...o.mine,...o.theirs].some(a=>mine.includes(a)||theirs.includes(a)));
  const t='Trade: '+S.teams[u].abv+' send '+mine.map(aName).join(', ')+' to '+S.teams[other].abv+' for '+theirs.map(aName).join(', ')+'.';tx(t);news(t,1)}
function balance(other,mine,theirs){const ev=tradeEval(other,mine,theirs);if(ev.need<=0)return mine;const pool=assets(S.userTid).filter(a=>!mine.includes(a)).map(a=>[a,aVal(a)]).filter(x=>x[1]>0).sort((a,b)=>a[1]-b[1]);
  let need=ev.need,out=[...mine];for(let i=0;i<3&&need>0;i++){const one=pool.find(x=>x[1]>=need&&!out.includes(x[0]));const pk=one||pool.filter(x=>!out.includes(x[0])).pop();if(!pk)break;out.push(pk[0]);need-=pk[1]}
  return need<=0?out:null}
function blockOffers(mine,only){const give=mine.reduce((s,a)=>s+aVal(a),0);const target=(give-2)/(1.08+.1*(cfg().diff-1));const offers=[];
  for(const t of S.teams){if(t.id===S.userTid||(only!==undefined&&t.id!==only))continue;const pool=assets(t.id).map(a=>[a,aVal(a)]).filter(x=>x[1]>0&&x[1]<=target).sort((a,b)=>b[1]-a[1]);
    let sum=0,pick=[];for(const [a,v] of pool){if(pick.length>=3)break;if(sum+v<=target&&R()<.7){pick.push(a);sum+=v}}
    if(pick.length&&sum>=target*.55){const ev=tradeEval(t.id,mine,pick);if(ev.ok)offers.push({tid:t.id,theirs:pick,v:sum})}}
  return offers.sort((a,b)=>b.v-a.v).slice(0,6)}
if(typeof module!=='undefined')module.exports={makeGame,finishLive,genStories,extendPlayer,franchiseTag,coachOf,hireCoach,fireCoach,initCoaches,autoStep,playoffOdds,mood,askFor,aiOffers,genClass,get S(){return S},newLeague,playWeek,simGame,teamOvr,simDraftAll,depth,seeds,startResign,startFA,advanceDays,startRegular,payroll,roster,tradeEval,blockOffers,assets,pval,signFA};
