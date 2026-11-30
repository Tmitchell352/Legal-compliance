const E=require(require('path').join(__dirname,'../src/engine.js'));
E.newLeague(10);
const pay=E.S.teams.map(t=>E.payroll(t.id));console.log('payroll min/avg/max',Math.min(...pay),(pay.reduce((a,b)=>a+b)/32).toFixed(1),Math.max(...pay));
let t0=Date.now();
for(let s=0;s<6;s++){
 let tot={pts:0,g:0,inj:0};
 while(E.S.phase==='regular'||E.S.phase==='playoffs')E.playWeek();
 for(const g of Object.values(E.S.games))if(g.done&&g.s===E.S.season&&!g.po){tot.g++;tot.pts+=g.hs+g.as}
 const A=E.S.awards[E.S.season];
 console.log(E.S.season,'ppg',(tot.pts/tot.g/2).toFixed(1),'MVP',A.mvp.pos,A.mvp.line,'DPOY',A.dpoy.line,'champ',E.S.champs.at(-1).tid,'inj now',E.S.players.filter(p=>p.inj).length,'feats',E.S.feats.length);
 E.simDraftAll();
 if(E.S.phase!=='resign')throw 'phase '+E.S.phase;
 E.startFA();E.advanceDays(30);
 const u=E.S.userTid;let r=E.roster(u);while(r.length>53){r.sort((a,b)=>E.pval(a)-E.pval(b));const p=r[0];p.tid=-1;r=E.roster(u)}
 const err=E.startRegular();if(err)throw err;
 const sizes=E.S.teams.map(t=>E.roster(t.id).length);const pay=E.S.teams.map(t=>E.payroll(t.id));
 console.log('  roster',Math.min(...sizes),Math.max(...sizes),'payroll',Math.min(...pay).toFixed(0),Math.max(...pay).toFixed(0),'FA',E.S.players.filter(p=>p.tid===-1).length,'players',E.S.players.length,'retired',E.S.retired.length,'hof',E.S.retired.filter(r=>r.hof).length,'size KB',Math.round(JSON.stringify(E.S).length/1024),'cash',E.S.teams[u].finLast.profit);
}
console.log('time',Date.now()-t0);
const offers=E.blockOffers(['p'+E.roster(10).sort((a,b)=>b.ovr-a.ovr)[0].id]);console.log('offers',offers.length);
console.log(E.S.news.slice(0,8).map(n=>n.t).join('\n'));
const S=E.S;const pay2=S.teams.map(t=>E.payroll(t.id));const i=pay2.indexOf(Math.max(...pay2));
console.log('team',i,'user',S.userTid,E.roster(i).length);const r=E.roster(i).sort((a,b)=>b.con.amt-a.con.amt).slice(0,8).map(p=>p.pos+p.ovr+' $'+p.con.amt+' exp'+p.con.exp+' age'+p.age);console.log(r);
console.log('dead',S.dead.filter(d=>d.tid===i).reduce((a,d)=>a+d.amt,0));
console.log('user size',E.roster(S.userTid).length);
