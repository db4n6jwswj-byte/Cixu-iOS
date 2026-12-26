'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {initialState,reduce,daily,history,hydrate,status,getLatest}=require('../src/model');
const {mark,next,previous,startRound,practiceMisses}=require('../src/round');
const {beginSession,studyPlan,saveSessions,loadSessions,refreshSessions,nextOption,actionTitle}=require('../src/studyPlan');
const day=(offset,hour=0)=>new Date(2026,11,22+offset,hour).getTime();
const now=day(0,18);
const rated=(state,id,grade,time)=>reduce(state,{type:'rate',id,grade},time);

test('home, quick start and group summary choose the same deck and never pad a short review',()=>{
  let s=initialState(day(-30));
  const [late,lessLate,soon]=s.cards;
  s=rated(s,lessLate.id,1,day(-1));
  s=rated(s,late.id,1,day(-5));
  s=rated(s,soon.id,1,day(0,11));
  const plan=studyPlan(s,[],now);
  assert.equal(plan.preferred,'review');
  assert.equal(plan.review.left,2);
  assert.equal(plan.learn.left,19);
  assert.equal(actionTitle(plan.review),'复习 · 2 词');
  assert.equal(plan.review.first.id,late.id);
  const [auto]=beginSession(s,[],undefined,now);
  assert.deepEqual(auto.items.map(q=>q.id),[late.id,lessLate.id]);
  let done=auto;
  for(const q of auto.items){
    s=rated(s,q.id,1,now);
    done=next(mark(done,s,1));
  }
  const remaining=studyPlan(s,[done],now);
  assert.equal(remaining.preferred,'learn');
  assert.equal(nextOption(remaining,done),remaining.learn);
  assert.equal(startRound(s,'review',s.homeDeck,now),null);
  assert.equal(remaining.learn.left,19);
  assert.deepEqual(daily(s,now).count,{learn:1,review:2});
  assert.equal(studyPlan(s,[],day(1)).review.left,3);
});

test('a revealed answer in each lane survives switching, a restart and a goal change',()=>{
  let s=initialState(day(-10));
  const id=s.cards.at(-1).id;
  s=rated(s,id,1,day(-3));
  let [learn]=beginSession(s,[],'learn',now);
  s=rated(s,learn.items[0].id,3,now);
  learn=mark(learn,s,3);
  const [review,paused]=beginSession(s,[learn],'review',now);
  const answer={type:'rate',grade:1,id};
  s=reduce(s,answer,now);
  const sessions=[mark(review,s,1),...refreshSessions([paused],s,answer)];
  const reboot=loadSessions(hydrate(s),JSON.parse(saveSessions(sessions)));
  assert.deepEqual(reboot,sessions);
  assert.equal(studyPlan(s,reboot,now).preferred,'review');
  assert.equal(beginSession(s,reboot,'learn',now)[0].pending.id,learn.items[0].id);
  assert.equal(studyPlan(s,reboot,now).review.left,0);
  assert.equal(actionTitle(studyPlan(s,reboot,now).review),'继续复习');
  const correction={type:'settings',settings:{goal:1}};
  s=reduce(s,correction,now);
  const adjusted=refreshSessions(reboot,s,correction,now);
  assert.ok(adjusted.every(r=>r.total===1&&r.pending));
  assert.equal(saveSessions(adjusted.map(next)),null);
  assert.equal(history(s).length,3);
  assert.deepEqual(refreshSessions(adjusted,s,{type:'restore'}),[]);
});

test('same-day voluntary recall does not move tomorrow’s review, including after restart',()=>{
  let s=initialState(day(-2));
  s=reduce(s,{type:'settings',settings:{goal:1}},now);
  const [learn]=beginSession(s,[],'learn',now);
  const id=learn.items[0].id;
  s=rated(s,id,1,day(0,23));
  const practice=practiceMisses(next(mark(learn,s,1)));
  const [restored]=loadSessions(hydrate(s),JSON.parse(saveSessions([mark(practice,s,3)])));
  assert.equal(restored.pending.grade,3);
  assert.equal(restored.pending.practice,true);
  assert.equal(getLatest(s,id).grade,1);
  assert.equal(studyPlan(s,[],day(1)-1).review.left,0);
  assert.equal(studyPlan(s,[],day(1)).review.first.id,id);
  assert.deepEqual(daily(s,day(1)-1).count,{learn:1,review:0});
});

test('deleting, moving or marking a later card leaves the reveal and its undo intact',()=>{
  const initial=reduce(initialState(day(-2)),{type:'settings',settings:{groupSize:5}});
  const [round]=beginSession(initial,[],'learn',now);
  const [a,b,c,d,e]=round.items;
  const graded=rated(initial,a.id,1,now);
  const revealed=mark(round,graded,1);
  for(const change of [
    {type:'delete',id:e.id},
    {type:'edit',card:{id:e.id,deck:'别的词库'}},
    {type:'familiar',id:e.id,value:true},
    {type:'rate',id:e.id,grade:3},
  ]){
    const changed=reduce(graded,change,now);
    const sessions=refreshSessions([revealed],changed,change,now);
    const [saved]=loadSessions(hydrate(changed),JSON.parse(saveSessions(sessions)),now);
    assert.deepEqual(saved.items,[a,b,c,d]);
    assert.deepEqual(saved.pending,revealed.pending);
    assert.equal(saved.position,0);
    assert.equal(saved.total,4);
    const undone=reduce(changed,{type:'undo',id:a.id,eventId:saved.pending.eventId},now);
    assert.equal(previous(saved,undone.revision).items[0].id,a.id);
    assert.equal(getLatest(undone,a.id),null);
    assert.deepEqual(getLatest(undone,e.id),getLatest(changed,e.id));
  }
  assert.equal(revealed.items.length,5);
});

test('reviewing yesterday’s answer elsewhere keeps the other paused new words, never a stale undo',()=>{
  let state=reduce(initialState(day(-3)),{type:'settings',settings:{groupSize:5}});
  const [learn]=beginSession(state,[],'learn',now);
  const [a,b,c,d,e]=learn.items;
  state=rated(state,a.id,1,now);
  const answered=next(mark(learn,state,1));
  state=rated(state,b.id,1,now+100);
  const paused=mark(answered,state,1);
  const tomorrow=day(1,8);
  const all={type:'homeDeck',deck:''};
  state=reduce(state,all,tomorrow);
  const [review,parked]=beginSession(state,refreshSessions([paused],state,all,tomorrow),'review',tomorrow);
  assert.equal(review.items[0].id,a.id);
  const answer={type:'rate',id:a.id,grade:3};
  state=reduce(state,answer,tomorrow);
  const groups=[mark(review,state,3),...refreshSessions([parked],state,answer,tomorrow)];
  const [,resumed]=loadSessions(hydrate(state),JSON.parse(saveSessions(groups)),tomorrow);
  assert.deepEqual(resumed.items,[b,c,d,e]);
  assert.equal(resumed.position,0);
  assert.equal(resumed.answers.length,0);
  assert.deepEqual(resumed.pending,paused.pending);
  assert.equal(daily(state,tomorrow).count.review,1);
  const after=refreshSessions([resumed],rated(state,b.id,3,tomorrow+100),{...answer,id:b.id},tomorrow+100);
  assert.deepEqual(after[0].items,[c,d,e]);
  assert.equal(after[0].pending,null);
  assert.equal(after[0].position,0);
});

test('correcting a past miss and a later review marked familiar is reversible',()=>{
  let s=initialState(day(-50));
  const id=s.cards[0].id;
  for (const [d,grade] of [[-40,3],[-39,3],[-36,3],[-29,3],[-15,1]]) s=rated(s,id,grade,day(d));
  const miss=getLatest(s,id);
  s=reduce(s,{type:'familiar',value:true,learning:true,id},now);
  const markId=getLatest(s,id).id;
  assert.deepEqual(daily(s,now).count,{learn:0,review:1});
  s=reduce(s,{type:'regrade',id,eventId:miss.id,grade:3},now);
  assert.equal(status(s.cards[0]),'familiar');
  assert.equal(getLatest(s,id).id,markId);
  const prior=s.cards[0].schedule;
  assert.ok(prior.stability>0);
  const changed=reduce(hydrate(s),{type:'regrade',id,eventId:markId,grade:1},now);
  assert.equal(changed.cards[0].schedule.due,day(1));
  assert.equal(status(changed.cards[0]),'learning');
  assert.deepEqual(daily(changed,now).count,{learn:0,review:1});
  assert.equal(history(hydrate(changed)).length,6);
  const undone=reduce(changed,{type:'undo',id},now);
  assert.equal(status(undone.cards[0]),'learning');
  assert.deepEqual(undone.cards[0].schedule,prior);
  assert.equal(history(undone).length,5);
});

// 每日新词 → 20 → 保存, tapped twice: the second save may reach storage after
// the first. A group left halfway must survive both, a restart included.
test('saving the same daily goal twice keeps a half-finished group',()=>{
  let s=initialState(day(-1));
  let [learn]=beginSession(s,[],'learn',now);
  s=rated(s,learn.items[0].id,3,now);
  learn=next(mark(learn,s,3));
  let sessions=[learn];
  for (let i=0;i<2;i++) {
    const save={type:'settings',settings:{goal:20}};
    s=reduce(s,save,now);
    sessions=refreshSessions(sessions,s,save,now);
  }
  assert.equal(sessions.length,1);
  assert.equal(sessions[0].position,1);
  assert.equal(sessions[0].total,learn.total);
  const reboot=loadSessions(hydrate(s),JSON.parse(saveSessions(sessions)));
  assert.deepEqual(reboot,sessions);
  assert.equal(actionTitle(studyPlan(s,reboot,now).learn),'继续学新词');
});
