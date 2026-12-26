'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {initialState,reduce,queue,daily,history,backupOf,hydrate,validateBackup,status,preview} = require('../src/model');
const {beginSession,refreshSessions,studyPlan,saveSessions,loadSessions} = require('../src/studyPlan');
const {mark,next} = require('../src/round');

const day = (offset,hour=0) => new Date(2026,11,23+offset,hour).getTime();
const now = day(0,12);
const base = initialState(day(-50));
const deck = base.homeDeck;
const find = (state,id) => state.cards.find(card=>card.id===id);
const pin = (state,id,value=true,at=now) => reduce(state,{type:'priority',id,value},at);
const rate = (state,id,grade=3,at=now) => reduce(state,{type:'rate',id,grade},at);
const ids = (state,mode='learn',scope=state.homeDeck,at=now) => queue(state,mode,scope,at).map(c=>c.id);
const roundtrip = state => hydrate(JSON.parse(JSON.stringify(state)));
const [first,second,third] = ids(base);
const far = base.cards.at(-1).id;

test('the newest explicit choices lead notebook words but still share the daily limit',()=>{
  let s=reduce(base,{type:'addFromSearch',token:'newnotebookword',deck,
    card:{word:'newnotebookword',meaning:'新增'}},day(-1));
  const notebook=s.cards.at(-1).id;
  s=reduce(s,{type:'settings',settings:{goal:3}},now);
  assert.deepEqual(ids(s),[notebook,first,second]);
  const original=s;
  s=pin(pin(s,third),far);
  assert.deepEqual(ids(s),[far,third,notebook]);
  assert.equal(find(s,far).priorityAt>find(s,third).priorityAt,true);
  assert.equal(pin(s,far),s);
  assert.equal(s.events,original.events);
  assert.deepEqual(daily(s,now),daily(original,now));
  assert.deepEqual(ids(pin(pin(s,far,false),third,false)),ids(original));
  assert.equal(Object.hasOwn(find(pin(s,far,false),far),'priorityAt'),false);
  assert.deepEqual(ids(roundtrip(s)),ids(s));
  const exhausted=rate(rate(rate(s,first),second),notebook);
  assert.deepEqual(ids(exhausted),[]);
  assert.deepEqual(ids(exhausted,'learn',deck,day(1)).slice(0,2),[far,third]);
});

test('a priority belongs to one card and never switches decks',()=>{
  let s=reduce(base,{type:'import',deck:'另一本',cards:[{word:find(base,first).word,meaning:'同形词'}]},now-100);
  const custom=s.cards.at(-1).id;
  s=pin(pin(s,custom),third);
  assert.equal(s.homeDeck,'另一本');
  assert.deepEqual(ids(s),[custom]);
  assert.equal(ids(s,'learn',deck)[0],third);
  assert.deepEqual(ids(s,'learn','').slice(0,2),[third,custom]);
  assert.equal(find(s,first).priorityAt,undefined);
  assert.throws(()=>pin(s,first,1),/优先/);
  assert.throws(()=>pin(s,'missing'),/删除/);
  assert.throws(()=>reduce(s,{type:'priority',id:first,value:true,expectedRevision:base.revision},now),/变动/);
});

test('early review can be cancelled with the exact schedule and history intact',()=>{
  const original=rate(rate(rate(base,first,1,day(-5)),second,1,day(-1)),third,3,day(0,8));
  assert.deepEqual(ids(original,'review'),[first,second]);
  const due=pin(original,second);
  const early=pin(due,third);
  assert.equal(find(early,third).schedule,find(original,third).schedule);
  assert.deepEqual(history(early),history(original));
  assert.deepEqual(daily(early,now).count,daily(original,now).count);
  assert.equal(daily(early,now).due,3);
  assert.deepEqual(ids(early,'review'),[third,second,first]);
  assert.deepEqual(ids(early,'review',deck,day(1)),[third,second,first]);
  assert.equal(studyPlan(early,[],now).review.first.id,third);
  const cancelled=pin(pin(roundtrip(early),third,false),second,false);
  assert.deepEqual(ids(cancelled,'review'),[first,second]);
  assert.deepEqual(find(cancelled,third).schedule,find(original,third).schedule);
});

test('unpinning the sole early review removes the suspended shortcut, including older bookmarks',()=>{
  const original=rate(base,first,3,day(0,8));
  const early=pin(original,first);
  const paused=beginSession(early,[],'review',now);
  assert.equal(paused[0].items[0].id,first);
  const cancel={type:'priority',id:first,value:false};
  const s=reduce(early,cancel,now);
  const groups=refreshSessions(paused,s,cancel,now);
  assert.deepEqual(groups,[]);
  assert.equal(studyPlan(s,groups,now).review.first,undefined);
  assert.equal(beginSession(s,groups,'review',now),null);
  assert.equal(saveSessions(groups),null);
  const old=JSON.parse(saveSessions([{...paused[0],revision:s.revision}]));
  assert.deepEqual(loadSessions(roundtrip(s),old,now),[]);
  assert.equal(beginSession(s,groups,'review',find(original,first).schedule.due)[0].items[0].id,first);
  assert.deepEqual(find(s,first).schedule,find(original,first).schedule);
  assert.deepEqual(history(s),history(original));
});

test('unpinning one early review preserves a pending reveal and reviews already due',()=>{
  let s=rate(rate(rate(base,first,3,day(0,8)),second,1,day(-2)),third,1,day(-3));
  s=pin(pin(pin(s,first),second),third);
  const [review]=beginSession(s,[],'review',now);
  assert.deepEqual(review.items.map(item=>item.id),[third,second,first]);
  s=rate(s,third,1);
  let groups=[mark(review,s,1)];
  const pending=groups[0].pending;
  for(const id of [first,second]){
    const cancel={type:'priority',id,value:false};
    s=reduce(s,cancel,now);
    groups=refreshSessions(groups,s,cancel,now);
  }
  const [restored]=loadSessions(roundtrip(s),JSON.parse(saveSessions(groups)),now);
  assert.deepEqual(restored.pending,pending);
  assert.equal(restored.total,2);
  assert.deepEqual(restored.items.map(item=>item.id),[third,second]);
  assert.equal(next(restored).position,1);
  assert.deepEqual(ids(s,'review'),[second]);
});

test('answers consume priority and undo restores the exact rank, due date and history',()=>{
  for (const start of [base,rate(base,third,3,day(0,8))]) {
    const queued=pin(start,third);
    const answer=rate(queued,third);
    const eventId=answer.events.at(-1).id;
    assert.equal(Object.hasOwn(find(answer,third),'priorityAt'),false);
    assert.equal(find(answer,third).schedule.due,preview(queued,find(queued,third),now)[3].due);
    const corrected=reduce(roundtrip(answer),{type:'regrade',id:third,eventId,grade:1},now);
    assert.equal(find(corrected,third).priorityAt,undefined);
    assert.equal(find(corrected,third).schedule.due,day(1));
    const restored=reduce(base,{type:'restore',backup:JSON.parse(JSON.stringify(backupOf(corrected)))},now);
    const undone=reduce(restored,{type:'undo',id:third,eventId},now);
    assert.deepEqual(find(undone,third),find(queued,third));
    assert.deepEqual(undone.events,queued.events);
    const newer=pin(answer,third,true,now+1000);
    assert.equal(find(reduce(newer,{type:'undo',id:third},now),third).priorityAt,now+1000);
    const later=rate(answer,third,1,day(3));
    const olderUndo=reduce(later,{type:'undo',id:third,eventId},day(3));
    assert.equal(find(olderUndo,third).priorityAt,undefined);
  }
});

test('familiar and mastered cards stay out until restored, including a replaced answer',()=>{
  const active=pin(base,first);
  const action={type:'familiar',id:first,value:true,learning:true};
  const rated=rate(active,first);
  for (const marked of [reduce(active,action,now),reduce(rated,{...action,replaceEventId:rated.events[0].id},now)]) {
    assert.throws(()=>pin(marked,first),/恢复/);
    assert.equal(find(marked,first).priorityAt,undefined);
    assert.ok(!ids(marked).includes(first));
    const restored=reduce(roundtrip(marked),{type:'familiar',id:first,value:false},now);
    assert.deepEqual(find(restored,first),find(active,first));
    assert.deepEqual(restored.events,[]);
  }
  // A legacy graduated record remains excluded. Existing FSRS cards do
  // not graduate just because five successful ratings were made.
  let s=base;
  for (const d of [-25,-24,-21,-14]) s=rate(s,first,3,day(d));
  s=pin(s,first);
  const done=rate(s,first);
  assert.equal(status(find(done,first)),'learning');
  assert.equal(find(done,first).priorityAt,undefined);
  assert.deepEqual(find(reduce(roundtrip(done),{type:'undo',id:first}),first),find(s,first));
  const legacy=structuredClone(done);
  const card=find(legacy,first);card.schedule={kind:'steps',level:4,due:null,reps:5,lastReview:now};card.graduatedAt=now;
  assert.equal(status(find(legacy,first)),'graduated');
  assert.throws(()=>pin(legacy,first),/恢复/);
  assert.ok(!ids(legacy,'review').includes(first));
});

test('priority leaves revealed and parked groups intact across a restart and leads the next group',()=>{
  let s=rate(base,third,1,day(-1));
  const [review]=beginSession(s,[],'review',now);
  let [learn]=beginSession(s,[],'learn',now);
  s=rate(s,learn.items[0].id);
  learn=mark(learn,s,3);
  let groups=[learn,{...review,revision:s.revision}];
  for (const id of [third,learn.items[2].id,far]) {
    const request={type:'priority',id,value:true};
    s=reduce(s,request,now);
    const refreshed=refreshSessions(groups,s,request,now);
    assert.deepEqual(refreshed,groups.map(r=>({...r,revision:s.revision})));
    groups=loadSessions(roundtrip(s),JSON.parse(saveSessions(refreshed)));
    assert.deepEqual(groups,refreshed);
  }
  assert.equal(studyPlan(s,groups,now).learn.first.id,learn.items[0].id);
  learn=next(groups[0]);
  while(learn.items[learn.position]) {
    s=rate(s,learn.items[learn.position].id);
    learn=next(mark(learn,s,3));
  }
  assert.equal(beginSession(s,[learn],'learn',now)[0].items[0].id,far);
});

test('older backups remain unmodified and invalid priority metadata is rejected',()=>{
  assert.ok(roundtrip(base).cards.every(card=>!Object.hasOwn(card,'priorityAt')));
  const backup=backupOf(base);
  for (const priorityAt of [0,-1,1.5,'1',Infinity]) {
    const invalid={...backup,cards:[{...backup.cards[0],priorityAt}]};
    assert.throws(()=>validateBackup(invalid),/优先/);
  }
  const s=pin(base,third);
  const restored=reduce(base,{type:'restore',backup:backupOf(s)},now);
  assert.equal(ids(restored)[0],third);
});
