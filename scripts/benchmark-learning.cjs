'use strict';
// Synthetic fixture only: no imported words or actual user study history.
const {performance}=require('node:perf_hooks');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const Module=require('node:module');
const revision=process.argv[2];
function implementation(){
  if(!revision)return require('../src/model');
  if(!/^[a-f0-9]{7,40}$/i.test(revision))throw new Error('Provide a hexadecimal git commit, or omit it for working tree.');
  const filename=path.resolve(__dirname,'../src/model.js');
  const old=new Module(filename,module);
  old.filename=filename;
  old.paths=Module._nodeModulePaths(path.dirname(filename));
  old._compile(execFileSync('git',['show',revision+':src/model.js'],{cwd:path.join(__dirname,'..'),encoding:'utf8'}),filename);
  return old.exports;
}
const m=implementation();
const stamp=new Date(2026,0,1,12).getTime();
const day=864e5;
const {localDayKey}=require('../src/dailyPolicy');
function fixture(){
  const card={id:'template',word:'synthetic',meaning:'synthetic',phonetic:'',example:'',deck:'bench',created:stamp,schedule:null};
  const settings={goal:100,groupSize:10,retention:.9,ratingMode:'simple'};
  let seed={revision:1,cards:[card],events:[],settings,homeDeck:'bench'};
  for(let i=0;i<100;i++)seed=m.reduce(seed,{type:'rate',id:card.id,grade:i%4+1},stamp+i*day);
  const cards=[],events=[];
  for(let c=0;c<1000;c++){
    const id='active-'+String(c).padStart(4,'0');
    const deck=c%2?'bench':'other';
    const offset=c%30*day;
    function moved(s){return s?{...s,due:s.due+offset,lastReview:s.lastReview+offset,fsrsDue:s.fsrsDue+offset,...(s.dueDay?{dueDay:localDayKey(s.due+offset)}:{})}:null;}
    cards.push({...seed.cards[0],id,deck,word:id,schedule:moved(seed.cards[0].schedule)});
    for(let i=0;i<seed.events.length;i++){
      const e=seed.events[i];
      events.push({...e,id:id+'-'+String(i).padStart(3,'0'),cardId:id,time:e.time+offset,before:moved(e.before)});
    }
  }
  for(let i=0;i<300;i++) cards.push({...card,id:'new-'+i,word:'new-'+i,deck:i%2?'bench':'other'});
  events.sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));
  return {state:{revision:1,cards,events,settings,homeDeck:'bench'},now:stamp+130*day};
}
function median(values){values.sort((a,b)=>a-b);return values[Math.floor(values.length/2)];}
function measure(fn,iterations=1){
  const runs=[];
  for(let i=0;i<7;i++){
    const start=performance.now();
    for(let n=0;n<iterations;n++)fn(n);
    runs.push((performance.now()-start)/iterations);
  }
  return Number(median(runs).toFixed(4));
}
if(require.main===module){
  const {state,now}=fixture();
  const one=state.cards[4];
  let started=performance.now();const first=m.daily(state,now);const coldDailyMs=performance.now()-started;
  started=performance.now();const latest=m.getLatest(state,one.id);const coldLatestMs=performance.now()-started;
  started=performance.now();m.history(state);const coldHistoryMs=performance.now()-started;
  const result={engine:process.version,implementation:revision||'working tree',events:state.events.length,cards:state.cards.length,
    coldDailyMs:+coldDailyMs.toFixed(3),coldLatestMs:+coldLatestMs.toFixed(3),coldHistoryMs:+coldHistoryMs.toFixed(3),dailyMs:measure(()=>m.daily(state,now),8),
    learnQueueMs:measure(()=>m.queue(state,'learn','bench',now),8),
    reviewQueueMs:measure(()=>m.queue(state,'review','bench',now),8),
    latestMs:measure(i=>m.getLatest(state,state.cards[(i*79)%1000].id),300),
    previewMs:measure(i=>m.preview(state,state.cards[(i*79)%1000],now),30),
    historyMs:measure(()=>m.history(state),2),
    rateMs:measure(()=>m.reduce(state,{type:'rate',id:one.id,grade:3},now),5),
    rateAndDailyMs:measure(()=>m.daily(m.reduce(state,{type:'rate',id:one.id,grade:3},now),now),5),
    correctionMs:measure(()=>m.reduce(state,{type:'regrade',id:one.id,eventId:latest.id,grade:1},now),5),
    check:{learn:first.learn,due:first.due,count:first.count}};
  console.log(JSON.stringify(result,null,2));
}
module.exports={fixture};
