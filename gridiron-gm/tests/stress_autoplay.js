const E=require(require('path').join(__dirname,'../src/engine.js'));
for(let L=0;L<6;L++){E.newLeague(L*5%32,{diff:L%4});const S=E.S;let steps=0,last='',same=0;
 while(S.season<2036){const k=S.season+S.phase+S.week+S.faDays;E.autoStep();steps++;const k2=S.season+S.phase+S.week+S.faDays;
  if(k===k2){same++;if(same>3){console.log('STUCK league',L,S.season,S.phase,'roster',E.roster(S.userTid).length);break}}else same=0;if(S.fired){S.fired=false}}
 console.log('league',L,'reached',S.season,S.phase,'steps',steps)}
