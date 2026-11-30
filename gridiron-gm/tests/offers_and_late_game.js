const E=require(require('path').join(__dirname,'../src/engine.js'));E.newLeague(10);const S=E.S;let offers=0,seen=new Set();
for(let i=0;i<17;i++){E.playWeek();for(const o of S.offers)if(!seen.has(o.id)){seen.add(o.id);offers++}}
console.log('offers made',offers,'ai trades',S.tx.filter(t=>t.t.startsWith('Trade:')).length);
let kn=0,on=0,to=0,bp=0;for(let i=0;i<60;i++){const g=S.games[S.sched[i%17][i%16]];const lg=E.simGame(g,true);kn+=lg.filter(l=>l.t.includes('kneels')).length;on+=lg.filter(l=>/onside/i.test(l.t)).length;to+=lg.filter(l=>l.t.startsWith('Timeout')).length;bp+=lg.filter(l=>l.t.includes('BLOCKED')).length}
console.log('per 60 games kneels',kn,'onside',on,'timeouts',to,'blocked',bp);
