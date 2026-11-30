const E=require(require('path').join(__dirname,'../src/engine.js'));E.newLeague(10);const S=E.S;
for(let y=0;y<5;y++){const T={};const t=(k,f)=>{const a=Date.now();f();T[k]=(T[k]||0)+Date.now()-a};
 t('season',()=>{while(S.phase==='regular'||S.phase==='playoffs')E.playWeek()});
 t('draft',()=>E.simDraftAll());t('fa30',()=>{E.startFA();E.advanceDays(30)});
 t('pre',()=>{E.autoStep()});console.log(S.season,JSON.stringify(T),'players',S.players.length,'FA',S.players.filter(p=>p.tid===-1).length)}
