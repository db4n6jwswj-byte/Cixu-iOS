'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const Module=require('node:module');
const m=require('../src/model');
const {scheduler,engineState}=require('../src/learningSchedule');
const {startRound,mark}=require('../src/round');
const {saveSessions}=require('../src/studyPlan');
const now=new Date(2027,0,2,9).getTime(),birth=new Date(2026,0,1,9).getTime();
function legacy(){
  let s=m.initialState(birth),events=[];
  const days=[0,1,4,11,25];
  const cards=s.cards.map((card,i)=>{
    if(i>1)return card;
    let before=null;
    for(let j=0;j<days.length;j++){
      const time=birth+days[j]*864e5;
      events.push({id:`old-${i}-${j}`,cardId:card.id,time,grade:3,first:j===0,before});
      before={kind:'steps',level:j,due:j===4?null:birth+days[j+1]*864e5,reps:j+1,lastReview:time};
    }
    return {...card,schedule:before,graduatedAt:before.lastReview};
  });
  s=m.hydrate({...s,cards,events});
  return m.reduce(s,{type:'familiar',id:cards[1].id,value:true},now);
}
test('genuine completed legacy grades are replayed, retain events and familiar marks, resume spaced reviews',()=>{
  const old=legacy(),next=m.reduce(old,{type:'migrateLegacyGraduations'},now);
  assert.equal(next.revision,old.revision+1);assert.equal(next.events,old.events);
  const first=next.cards[0],familiar=next.cards[1];
  assert.equal(first.graduatedAt,undefined);assert.equal(first.schedule.kind,'fsrs');
  const expected=old.events.filter(e=>e.cardId===first.id).reduce((mem,e)=>scheduler.review(mem,e.grade,e.time,.9),null);
  assert.deepEqual(engineState(first.schedule),expected);
  assert.equal(familiar.familiar,true);assert.equal(familiar.familiarMark,old.cards[1].familiarMark);
  assert.ok(m.queue(next,'review','',now).some(c=>c.id===first.id));
  assert.ok(!m.queue(next,'review','',now).some(c=>c.id===familiar.id));
  assert.ok(m.queue(m.reduce(next,{type:'familiar',id:familiar.id,value:false},now),'review','',now).some(c=>c.id===familiar.id));
  assert.equal(m.reduce(next,{type:'migrateLegacyGraduations'},now),next);
  assert.deepEqual(m.hydrate(JSON.parse(JSON.stringify(next))),next);
  const restored=m.reduce(m.initialState(now),{type:'restore',backup:m.backupOf(old)},now);
  assert.equal(restored.cards.find(c=>c.id===first.id).schedule.kind,'fsrs');
  assert.deepEqual(restored.events,old.events);
  const missing={...old,events:[]};assert.equal(m.reduce(missing,{type:'migrateLegacyGraduations'},now),missing);
});

test('cold start saves original graduation rows and updates existing active cursor in one SQLite transaction',async()=>{
  const db=new DatabaseSync(':memory:');
  const bridge={execAsync:async sql=>db.exec(sql),getFirstAsync:async sql=>db.prepare(sql).get(),getAllAsync:async sql=>db.prepare(sql).all(),runAsync:async(sql,args=[])=>db.prepare(sql).run(...args),withExclusiveTransactionAsync:async fn=>{db.exec('BEGIN EXCLUSIVE');try{await fn(bridge);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}};
  const load=Module._load;Module._load=function(name,parent,main){if(name==='expo-sqlite')return {openDatabaseAsync:async()=>bridge};if(name==='./db'&&parent.filename.endsWith('storage.js'))return require('../src/db.native');return load(name,parent,main);};
  let adapter,storage;try{adapter=require('../src/db.native');storage=require('../src/storage');}finally{Module._load=load;}
  await adapter.open();let old=legacy();
  const round=startRound(old,'learn',old.homeDeck,now),id=round.items[0].id;
  old=m.reduce(old,{type:'rate',id,grade:3},now);
  const pending=mark(round,old,3);
  await adapter.write(bridge,null,old);
  const original=db.prepare('SELECT id,body FROM cards WHERE id=?').get(old.cards[0].id);
  db.exec("CREATE TRIGGER reject_grad BEFORE INSERT ON learner_session BEGIN SELECT RAISE(ABORT,'cursor rejected'); END");
  await assert.rejects(storage.loadWorkspace(saveSessions([pending]),now),/cursor rejected/);
  assert.deepEqual(db.prepare('SELECT id,body FROM cards WHERE id=?').get(original.id),original);
  assert.equal(db.prepare('SELECT count(*) AS n FROM migration_backup_grad_2171').get().n,0);
  db.exec('DROP TRIGGER reject_grad');
  const loaded=await storage.loadWorkspace(saveSessions([pending]),now);
  assert.equal(loaded.state.events.length,old.events.length);
  assert.equal(loaded.state.revision,old.revision+1);
  assert.equal(loaded.sessions[0].pending.eventId,pending.pending.eventId);
  assert.equal(loaded.sessions[0].revision,loaded.state.revision);
  assert.deepEqual(db.prepare('SELECT id,body FROM migration_backup_grad_2171 WHERE id=?').get(original.id),original);
  assert.equal(db.prepare('SELECT count(*) AS n FROM migration_backup_grad_2171').get().n,2);
  const again=await storage.loadWorkspace(null,now);assert.equal(again.state.revision,loaded.state.revision);assert.equal(again.generation,loaded.generation);
  assert.equal(again.sessions[0].pending.eventId,pending.pending.eventId);db.close();
});


test('an extreme but historically valid legacy date does not brick startup or invent a schedule',()=>{
  const state=legacy(),id=state.cards[0].id,shift=8.64e15-state.cards[0].schedule.lastReview;
  const move=s=>s?{...s,lastReview:s.lastReview+shift,due:s.due==null?null:s.due+shift}:null;
  const shifted=m.hydrate({...state,cards:state.cards.map(c=>c.id===id?{...c,graduatedAt:c.graduatedAt+shift,schedule:move(c.schedule)}:c),events:state.events.map(e=>e.cardId===id?{...e,time:e.time+shift,before:move(e.before)}:e)});
  const next=m.reduce(shifted,{type:'migrateLegacyGraduations'},now);
  assert.deepEqual(next.cards.find(c=>c.id===id),shifted.cards.find(c=>c.id===id));
  assert.equal(next.events,shifted.events);
  assert.equal(next.cards[1].schedule.kind,'fsrs');
});


test('undoing yesterday’s answer refits the active group to today’s lower quota and roundtrip',()=>{
 const {beginSession,refreshSessions,loadSessions}=require('../src/studyPlan');
 const {afterAction,undoCurrent}=require('../src/workspaceSessions');
 const {next}=require('../src/round');
 const day1=new Date(2026,11,24,9).getTime(),day2=new Date(2026,11,25,9).getTime();
 let state=m.reduce(m.initialState(day1),{type:'settings',settings:{goal:5,groupSize:5}},day1),groups=beginSession(state,[],'learn',day1);
 for(let i=0;i<2;i++){
  const round=groups[0],id=round.items[round.position].id;
  state=m.reduce(state,{type:'rate',id,grade:3},day1+i);groups=[next(mark(round,state,3))];
 }
 const settings={type:'settings',settings:{goal:1}};state=m.reduce(state,settings,day2);groups=refreshSessions(groups,state,settings,day2);
 const before=state,last=groups[0].answers.at(-1),action={type:'undo',id:last.id,eventId:last.eventId};
 state=m.reduce(state,action,day2);groups=afterAction(groups,before,state,action,true,undoCurrent,day2);
 assert.equal(groups[0].position,1);assert.equal(groups[0].total,2);assert.equal(groups[0].items[groups[0].position].id,last.id);
 assert.deepEqual(loadSessions(m.hydrate(JSON.parse(JSON.stringify(state))),JSON.parse(saveSessions(groups)),day2),groups);
 assert.equal(groups[0].items.length-groups[0].position,m.daily(state,day2).learn);
});

test('unpinning an unseen future review trims only that future task while preserving the active pending answer',()=>{
 const {beginSession,loadSessions}=require('../src/studyPlan');const {afterAction,rateCurrent}=require('../src/workspaceSessions');
 const today=new Date(2026,11,25,10).getTime();let state=m.initialState(today),[a,b]=state.cards;
 for(const id of [a.id,b.id])state=m.reduce(state,{type:'rate',id,grade:3},today);
 state=m.reduce(state,{type:'priority',id:b.id,value:true},today+1);
 state=m.reduce(state,{type:'priority',id:a.id,value:true},today+2);
 let groups=beginSession(state,[],'review',today+3);assert.deepEqual(groups[0].items.map(i=>i.id),[a.id,b.id]);
 const action={type:'rate',id:a.id,grade:3},before=state;state=m.reduce(state,action,today+3);
 groups=afterAction(groups,before,state,action,true,(round,s)=>rateCurrent(round,s,3),today+3);
 const pending=groups[0].pending.eventId,unpin={type:'priority',id:b.id,value:false},rated=state;
 state=m.reduce(state,unpin,today+4);groups=afterAction(groups,rated,state,unpin,true,undefined,today+4);
 assert.equal(groups[0].total,1);assert.equal(groups[0].pending.eventId,pending);
 assert.deepEqual(loadSessions(state,JSON.parse(saveSessions(groups)),today+4),groups);
});
