// League-wide per-team-game averages over 3 seasons. Targets (NFL-ish): ~21-23 pts, ~220-240 pass yds, ~110-120 rush yds, ~1.3 TO.
const E=require(require('path').join(__dirname,'../src/engine.js'));E.newLeague(10);const S=E.S;
const t={pts:0,py:0,ry:0,to:0,pl:0,pen:0,g:0};
for(let y=0;y<3;y++){while(S.phase==='regular')E.playWeek();
  for(const g of Object.values(S.games))if(g.done&&!g.po&&g.s===S.season){t.g+=2;t.pts+=g.hs+g.as;for(const x of g.ts){t.py+=x.py;t.ry+=x.ry;t.to+=x.to;t.pl+=x.pl;t.pen+=x.pen}}
  const s0=S.season;while(S.season===s0||S.phase!=='regular')E.autoStep()}
for(const k of ['pts','py','ry','to','pl','pen'])console.log(k.padEnd(4),(t[k]/t.g).toFixed(2));
