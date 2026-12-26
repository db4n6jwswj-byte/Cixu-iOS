'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const m=require('../src/model');
const {effectiveDue,dayStart}=require('../src/dailyPolicy');
const {reviewAgenda}=require('../src/reviewAgenda');
const zone=(tz)=>{process.env.TZ=tz;};

test('daily concentrated availability follows destination calendar day without changing FSRS timestamps',()=>{
 const prior=process.env.TZ;
 try{
  for(const [origin,destination] of [['America/New_York','Asia/Shanghai'],['Asia/Shanghai','America/New_York']]){
   zone(origin);
   const answeredAt=new Date(2026,11,25,9).getTime();let state=m.initialState(answeredAt);
   const id=state.cards[0].id;state=m.reduce(state,{type:'rate',id,grade:1},answeredAt);
   const schedule=state.cards[0].schedule;assert.equal(schedule.dueDay,'2026-12-26');
   const raw=structuredClone(schedule),events=structuredClone(state.events);
   // Warm the due cache in the initial zone, then change zones without a state mutation.
   m.daily(state,new Date(2026,11,25,10).getTime());
   zone(destination);
   const morning=new Date(2026,11,26,9).getTime();
   assert.ok(m.queue(state,'review','',morning).some(c=>c.id===id));
   assert.equal(m.daily(state,morning).due,1);
   assert.equal(effectiveDue(schedule),dayStart('2026-12-26'));
   assert.equal(reviewAgenda(state,morning).ready,1);
   assert.deepEqual(schedule,raw);assert.deepEqual(state.events,events);
   // Old 2.17 backups stored an absolute midnight, but no civil day key.
   const old={...state,cards:state.cards.map(c=>c.id!==id?c:{...c,schedule:Object.fromEntries(Object.entries(c.schedule).filter(([key])=>key!=='dueDay'))})};
   assert.ok(m.queue(old,'review','',morning).some(c=>c.id===id));
  }
 }finally{if(prior===undefined)delete process.env.TZ;else zone(prior);}
});

test('DST uses calendar days, explicit early review stays available immediately and survives backup',()=>{
 const prior=process.env.TZ;try{
  zone('America/New_York');const start=new Date(2027,2,13,11).getTime();let state=m.initialState(start),id=state.cards[0].id;
  state=m.reduce(state,{type:'rate',id,grade:1},start);
  assert.equal(state.cards[0].schedule.dueDay,'2027-03-14');
  assert.equal(m.daily(state,start+3600000).due,0);
  state=m.reduce(state,{type:'due',id},start+3600000);
  assert.equal(state.cards[0].schedule.earlyReview,true);assert.equal(m.daily(state,start+3600000).due,1);
  const restored=m.hydrate(JSON.parse(JSON.stringify(state)));assert.equal(m.daily(restored,start+3600000).due,1);
  assert.equal(restored.cards[0].schedule.fsrsDue,state.cards[0].schedule.fsrsDue);
 }finally{if(prior===undefined)delete process.env.TZ;else zone(prior);}
});


test('a valid civil date skipped in the destination timezone remains importable',()=>{
 const prior=process.env.TZ;try{
  zone('UTC');const then=new Date(2011,11,29,9).getTime();const s=m.initialState(then);const state=m.reduce(s,{type:'rate',id:s.cards[0].id,grade:1},then);
  assert.equal(state.cards[0].schedule.dueDay,'2011-12-30');
  zone('Pacific/Apia');const restored=m.hydrate(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.cards[0].schedule.dueDay,'2011-12-30');
  assert.ok(Number.isFinite(effectiveDue(restored.cards[0].schedule)));
 }finally{if(prior===undefined)delete process.env.TZ;else zone(prior);}
});

test('clock moved backwards never fabricates a new grade or familiar timestamp',()=>{
 const future=new Date(2027,0,3,9).getTime(),now=future-864e5;
 let state=m.initialState(now),id=state.cards[0].id;
 state=m.reduce(state,{type:'rate',id,grade:1},future);
 state=m.reduce(state,{type:'priority',id,value:true},now);
 const previous=JSON.stringify(state);
 assert.throws(()=>m.reduce(state,{type:'rate',id,grade:3},now),e=>e.code==='CLOCK_BEFORE_REVIEW');
 assert.throws(()=>m.reduce(state,{type:'familiar',id,value:true,learning:true},now),e=>e.code==='CLOCK_BEFORE_REVIEW');
 assert.equal(JSON.stringify(state),previous);
 assert.ok(!m.queue(state,'review','',now).some(c=>c.id===id));assert.equal(m.daily(state,now).due,0);
 assert.ok(m.queue(state,'review','',future).some(c=>c.id===id));
 const next=m.reduce(state,{type:'rate',id,grade:4},future+864e5);
 assert.equal(next.events.at(-1).time,future+864e5);assert.equal(next.events.length,2);
});
