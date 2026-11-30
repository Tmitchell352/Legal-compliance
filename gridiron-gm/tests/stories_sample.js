// Prints a sample of storylines after 3 auto seasons + 14 weeks.
const E=require(require('path').join(__dirname,'../src/engine.js'));E.newLeague(10);const S=E.S;
for(let y=0;y<3;y++){const s0=S.season;while(S.season===s0||S.phase!=='regular')E.autoStep()}
for(let i=0;i<14;i++)E.playWeek();
const st=S.stories.filter(s=>s.s===S.season);const by={};st.forEach(s=>by[s.type]=(by[s.type]||0)+1);console.log(JSON.stringify(by));
st.sort((a,b)=>b.heat-a.heat).slice(0,15).forEach(s=>console.log((s.end?'[ended] ':'')+s.title,'—',s.end||s.body));
