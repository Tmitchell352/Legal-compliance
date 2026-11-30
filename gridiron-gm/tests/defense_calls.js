// Defensive play calls in coached games: each call should shift the opponent's numbers in the expected direction.
// Also checks that user timeouts are accepted and decrement. Prints per-call opponent averages.
const E=require(require('path').join(__dirname,'../src/engine.js'));E.newLeague(10);const S=E.S;
const games=Object.values(S.games).filter(g=>!g.done);
const res={};
for(const call of ['base','blitz','box','dime']){const r=res[call]={g:0,sk:0,pa:0,pc:0,py:0,ry:0,ra:0,int:0,pts:0};
  for(let n=0;n<160;n++){const g0=games[n%games.length];const g={...g0,gid:'t'+call+n,done:0};const user=g.h;
    const G=E.makeGame(g,true,{user,mode:'all'});let guard=0,tUsed=0;
    while(guard++<3000){const st=G.step();if(st==='done')break;if(st==='decide'){const need=G.ctx().need;G.choose(need.type==='dcall'?call:need.type==='call'?'auto':need.type==='pat'?'kick':'punt')}
      if(tUsed<1&&G.ctx().q===2&&G.timeout())tUsed++}
    if(tUsed!==1)throw new Error('timeout not accepted');
    for(const e of G.log){if(e.pos!==1)continue;if(e.k==='sack')r.sk++}
    for(const e of G.log)for(const [pid,k,v] of e.d||[]){const p=S.players.find(x=>x.id===pid);if(!p||p.tid!==g.a)continue;if(k==='pa')r.pa+=v;if(k==='pc')r.pc+=v;if(k==='py')r.py+=v;if(k==='ry')r.ry+=v;if(k==='ra')r.ra+=v;if(k==='pi')r.int+=v}
    r.g++}}
console.log('call   sacks/g  cmp%   ypa   ypc   int/g');
for(const [k,r] of Object.entries(res))console.log(k.padEnd(6),(r.sk/r.g).toFixed(2).padStart(7),(100*r.pc/r.pa).toFixed(1).padStart(6),(r.py/r.pa).toFixed(2).padStart(6),(r.ry/r.ra).toFixed(2).padStart(6),(r.int/r.g).toFixed(2).padStart(6));
// AI coordinators: call mix in AI-vs-AI games, and the share of dime on long yardage vs short yardage.
{const c={},by={long:{},short:{}};let n=0;
  for(const g0 of games.slice(0,64)){const G=E.makeGame({...g0,gid:'ai'+n++,done:0},true,null);while(G.step()!=='done');let prev=null;
    for(const e of G.log){if(e.dc){c[e.dc]=(c[e.dc]||0)+1;if(prev&&prev.pos===e.pos){const b=prev.togo>=8?by.long:prev.togo<=2?by.short:null;if(b)b[e.dc]=(b[e.dc]||0)+1}}prev=e}}
  const pct=(o,k)=>{const t=Object.values(o).reduce((a,b)=>a+b,0)||1;return (100*(o[k]||0)/t).toFixed(1)+'%'};
  console.log('AI mix   ',['base','blitz','box','dime'].map(k=>k+' '+pct(c,k)).join('  '));
  console.log('3rd/long ','dime '+pct(by.long,'dime'),' box '+pct(by.long,'box'));
  console.log('short yd ','dime '+pct(by.short,'dime'),' box '+pct(by.short,'box'));
  if(!(parseFloat(pct(by.long,'dime'))>parseFloat(pct(by.short,'dime'))&&parseFloat(pct(by.short,'box'))>parseFloat(pct(by.long,'box'))))console.log('FAIL: AI calls do not follow down and distance')}
