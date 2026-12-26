'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const m=require('../src/model');
const book=require('../src/readingBook');
const {isNotebookWord}=require('../src/exampleWords');
const {fixture}=require('../scripts/benchmark-learning.cjs');
const index=require('../src/learningIndex');
const {effectiveDue}=require('../src/dailyPolicy');
// Independent reference: the linear selectors at 9812b25, not the new index.
const dayKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function oldDaily(s,now,days=7){
  const totals=new Map();
  const record=(time,first)=>{
    if(time>now)return;
    const key=dayKey(new Date(time));
    if(!totals.has(key))totals.set(key,{learn:0,review:0});
    totals.get(key)[first?'learn':'review']++;
  };
  s.events.forEach(e=>record(e.time,e.first));
  let fresh=0,due=0;
  for(const c of s.cards){
    if(c.familiar){
      if(c.familiarLearnedAt!=null)record(c.familiarLearnedAt,true);
      if(c.familiarReviewedAt!=null)record(c.familiarReviewedAt,false);
    }
    if(m.status(c)==='new')fresh++;
    if(m.status(c)==='learning'&&m.readyForReview(c,now))due++;
  }
  const d=new Date(now);d.setHours(12,0,0,0);
  const count=totals.get(dayKey(d))||{learn:0,review:0};
  let streak=0;
  if(!totals.has(dayKey(d)))d.setDate(d.getDate()-1);
  while(totals.has(dayKey(d))){streak++;d.setDate(d.getDate()-1);}
  const week=[];d.setTime(now);d.setHours(12,0,0,0);
  for(let i=0;i<days;i++){
    const day=dayKey(d);week.unshift({day,...(totals.get(day)||{learn:0,review:0})});d.setDate(d.getDate()-1);
  }
  return {count,fresh,learn:Math.min(fresh,Math.max(0,s.settings.goal-count.learn)),due,week,streak};
}
const rank=new Map((book.studyOrder||[]).map((word,i)=>[word.toLowerCase(),i]));
const order=(a,b)=>(b.priorityAt??0)-(a.priorityAt??0);
function oldQueue(s,mode,deck,now){
  const candidates=s.cards.filter(c=>(!deck||c.deck===deck)&&!c.familiar&&c.graduatedAt==null);
  if(mode==='review')return candidates.filter(c=>m.readyForReview(c,now)).sort((a,b)=>order(a,b)||effectiveDue(a.schedule)-effectiveDue(b.schedule));
  let fresh=candidates.filter(c=>!c.schedule);
  if(deck===book.deck||fresh.every(c=>c.deck===book.deck)){
    fresh=fresh.map(card=>({card,order:rank.get(card.word.toLowerCase())??Number.MAX_SAFE_INTEGER})).sort((a,b)=>a.order-b.order).map(x=>x.card);
  }
  if(fresh.some(c=>c.priorityAt!=null||isNotebookWord(c)))fresh.sort((a,b)=>order(a,b)||Number(isNotebookWord(b))-Number(isNotebookWord(a))||(isNotebookWord(a)?a.created-b.created:0));
  return fresh.slice(0,oldDaily(s,now).learn);
}
function oldLatest(s,id){
  const card=s.cards.find(c=>c.id===id);
  if(!card)return null;
  const time=card.familiarLearnedAt??card.familiarReviewedAt;
  if(card.familiar&&time!=null)return {id:card.familiarMark,cardId:id,time,grade:0,marked:true,first:card.familiarLearnedAt!=null};
  return s.events.slice().reverse().find(e=>e.cardId===id)||null;
}
function compare(s,now){
  assert.deepEqual(m.daily(s,now),oldDaily(s,now));
  for(const deck of ['',s.homeDeck,'unavailable'])for(const mode of ['learn','review']){
    assert.deepEqual(m.queue(s,mode,deck,now),oldQueue(s,mode,deck,now));
  }
  for(const c of s.cards.slice(0,6))assert.deepEqual(m.getLatest(s,c.id),oldLatest(s,c.id));
}
test('selectors match former linear behavior for 100000 synthetic ratings, future timestamps, and timezone changes',()=>{
  const {state,now}=fixture();
  const originalTZ=process.env.TZ;
  try {
    for(const tz of ['UTC','America/New_York','Asia/Shanghai']){
      process.env.TZ=tz;
      compare(state,now);
      compare(state,state.events[95000].time-1);
      // Same references and revision, different clock and zone: invalidate day buckets.
      assert.deepEqual(m.daily(state,now,14),oldDaily(state,now,14));
    }
  }finally{if(originalTZ===undefined)delete process.env.TZ;else process.env.TZ=originalTZ;}
});
test('append, historical correction, undo, deletion, familiar markers, reset, and equal-revision restore never reuse stale indexes',()=>{
  const time=new Date(2026,6,3,10).getTime(),next=time+2*864e5;
  let s=m.initialState(time-864e5);
  const [a,b,c,d]=s.cards;
  compare(s,time);const before=s;
  s=m.reduce(s,{type:'rate',id:a.id,grade:1},time);
  compare(s,time);compare(before,time);const first=s;
  s=m.reduce(s,{type:'rate',id:a.id,grade:3},next);compare(s,next);
  s=m.reduce(s,{type:'rate',id:b.id,grade:2},next);compare(s,next);
  s=m.reduce(s,{type:'familiar',id:c.id,value:true,learning:true},next);compare(s,next);
  s=m.reduce(s,{type:'priority',id:d.id,value:true},next);compare(s,next);
  s=m.reduce(s,{type:'regrade',id:a.id,eventId:first.events[0].id,grade:4},next);compare(s,next);
  s=m.reduce(s,{type:'undo',id:a.id},next);compare(s,next);
  s=m.reduce(s,{type:'delete',id:b.id},next);compare(s,next);
  s=m.reduce(s,{type:'reset',id:a.id},next);compare(s,next);
  const restored={...m.hydrate(JSON.parse(JSON.stringify(first))),revision:s.revision};
  compare(restored,time);compare(s,next);
  // Returned arrays and counts can be adapted by callers without corrupting caches.
  const expected=m.queue(s,'learn','',next);
  m.queue(s,'learn','',next).reverse();assert.deepEqual(m.queue(s,'learn','',next),expected);
  const h=m.history(restored);m.history(restored).pop();assert.deepEqual(m.history(restored),h);
  m.daily(restored,time).count.learn=500;assert.deepEqual(m.daily(restored,time),oldDaily(restored,time));
});
test('indexed row lookup preserves event insertion order for same-time correction and future backups',()=>{
  const time=new Date(2026,6,4,10).getTime();
  let s=m.initialState(time-100);const id=s.cards[0].id;
  s=m.reduce(s,{type:'rate',id,grade:1},time);m.daily(s,time);
  s=m.reduce(s,{type:'rate',id,grade:2},time);assert.equal(index.priorRatings(s,id).length,2);compare(s,time-1);
  assert.equal(m.getLatest(s,id).grade,2);
  compare(s,time);
});
