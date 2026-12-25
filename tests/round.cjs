'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {initialState:seed,reduce,daily,queue,hydrate,history}=require('../src/model');
const initialState=()=>reduce(seed(),{type:'settings',settings:{groupSize:5}});
const {startRound,fitRound,restoreRound,next,previous,mark,candidates,practiceMisses,missedItems,progress}=require('../src/round');
const Module=require('node:module');
const original=Module._load;
Module._load=function(name,parent,isMain){
  if (name==='./dictionaryDb') return {openDictionary:()=>null};
  return original.call(this,name,parent,isMain);
};
const {studyExamples,examples}=require('../src/dictionary');
Module._load=original;
function respond(state,round,grade,legacy=false) {
  const {id}=round.items[round.position];
  const updated=reduce(state,{type:'rate',id,grade});
  const pending=mark(round,updated,grade);
  assert.deepEqual(restoreRound(updated,JSON.parse(JSON.stringify(pending))),pending);
  if (legacy) pending.pending.deferred=false;
  return [updated,next(pending)];
}
test('changing the goal trims unasked new words but preserves a revealed last answer',()=>{
  const original=initialState();
  const round=startRound(original,'learn',original.homeDeck);
  const rated=reduce(original,{type:'rate',id:round.items[0].id,grade:3});
  const pending=mark(round,rated,3);
  const limited=reduce(rated,{type:'settings',settings:{goal:1}});
  const fitted=fitRound(limited,pending);
  assert.equal(fitted.total,1);
  assert.equal(fitted.pending,pending.pending);
  assert.deepEqual(restoreRound(limited,JSON.parse(JSON.stringify(fitted))),fitted);
  assert.equal(next(fitted).position,1);
  assert.equal(fitRound(limited,next(pending)),null);
  assert.equal(pending.items.length,5);
});
test('two legacy pending retries survive a lower goal and can still be undone in order',()=>{
  let state=initialState(),round=startRound(state,'learn',state.homeDeck);
  const [a,b]=round.items;
  [state,round]=respond(state,round,1,true);
  [state,round]=respond(state,round,1,true);
  state=reduce(state,{type:'settings',settings:{goal:2}});
  const fitted=fitRound(state,round);
  assert.deepEqual(fitted.items.map(i=>i.id),[a.id,b.id,a.id,b.id]);
  assert.equal(fitted.total,2);
  assert.deepEqual(restoreRound(state,fitted),fitted);
  const undoB=previous(fitted,state.revision+1);
  assert.deepEqual(undoB.items.map(i=>i.id),[a.id,b.id,a.id]);
  assert.deepEqual(previous(undoB,state.revision+2).items,[a,b]);
  assert.equal(round.items.length,7);
});
test('removing a superseded answer also removes its legacy retry and recalculates the other undo index',()=>{
  let state=initialState(),round=startRound(state,'learn',state.homeDeck);
  const [a,b,c,d,e]=round.items;
  [state,round]=respond(state,round,1,true);
  [state,round]=respond(state,round,1,true);
  state=reduce(state,{type:'delete',id:a.id});
  const fitted=fitRound(state,round,Date.now(),a.id);
  assert.deepEqual(fitted.items.map(item=>item.id),[b.id,c.id,b.id,d.id,e.id]);
  assert.equal(fitted.total,4);
  assert.equal(fitted.position,1);
  assert.equal(fitted.answers[0].inserted,2);
  const reboot=restoreRound(hydrate(state),JSON.parse(JSON.stringify(fitted)));
  assert.deepEqual(previous(reboot,state.revision+1).items,[b,c,d,e]);
});
test('partially superseded optional practice remains optional and preserves the next revealed attempt',()=>{
  let state=initialState();
  state=reduce(state,{type:'settings',settings:{goal:2}});
  let round=startRound(state);
  const [a,b]=round.items;
  [state,round]=respond(state,round,1);
  [state,round]=respond(state,round,1);
  const practice=next(mark(practiceMisses(round),state,3));
  const shown=mark(practice,state,3);
  state=reduce(state,{type:'familiar',id:a.id,value:true});
  const fitted=fitRound(state,shown,Date.now(),a.id);
  assert.equal(fitted.total,1);
  assert.equal(fitted.position,1);
  assert.deepEqual(fitted.items.map(item=>item.id),[b.id,b.id]);
  assert.equal(fitted.pending.practice,true);
  assert.equal(fitted.pending.grade,3);
  assert.deepEqual(restoreRound(hydrate(state),JSON.parse(JSON.stringify(fitted))),fitted);
  const concealed=previous(fitted,state.revision);
  assert.deepEqual(progress(concealed),{mode:'retry',index:0,total:1,canUndo:false});
  assert.equal(history(state).find(event=>event.cardId===b.id).grade,1);
});
test('a full quota never discards an outstanding review in a mixed round',()=>{
  let state=initialState();
  const review=state.cards[0].id;
  state=reduce(state,{type:'rate',id:review,grade:1},Date.now()-36*3600000);
  let round=startRound(state,'learn',state.homeDeck);
  round.mode='mix';
  round.items[1]={id:review,retry:false,context:1};
  [state,round]=respond(state,round,3);
  state=reduce(state,{type:'settings',settings:{goal:1}});
  const fitted=fitRound(state,round);
  assert.equal(fitted.total,2);
  assert.equal(fitted.items[fitted.position].id,review);
  assert.deepEqual(restoreRound(state,fitted),fitted);
});
test('a revealed answer survives restart until Continue, including the last word and corrections',()=>{
  let state=initialState();
  state=reduce(state,{type:'import',cards:[{word:'understory',meaning:'林下植被'}],deck:'恢复测试'});
  const round=startRound(state,'learn','恢复测试');
  const {id}=round.items[0];
  state=reduce(state,{type:'rate',id,grade:3});
  let pending=mark(round,state,3);
  for (const grade of [3,1,3]) {
    if (grade!==pending.pending.grade) {
      state=reduce(state,{type:'regrade',id,eventId:pending.pending.eventId,grade});
      pending=mark(pending,state,grade);
    }
    const resumed=restoreRound(hydrate(state),JSON.parse(JSON.stringify(pending)));
    assert.equal(resumed.position,0);
    assert.equal(resumed.pending.id,id);
    assert.equal(resumed.pending.grade,grade);
    assert.equal(state.events.length,1);
    assert.equal(next(resumed).position,1);
  }
});

test('five misses end at five. Extra recall is voluntary, resumable and leaves the schedule intact',()=>{
  let state=initialState();
  let round=startRound(state);
  const ids=round.items.map(q=>q.id);
  for (let i=0;i<5;i++) {
    assert.equal(round.items.length,5);
    assert.equal(round.items[i].id,ids[i]);
    assert.deepEqual(progress(round),{mode:'learn',index:i,total:5,canUndo:i>0});
    [state,round]=respond(state,round,1);
  }
  assert.equal(round.position,5);
  assert.equal(restoreRound(state,round),null);
  assert.deepEqual(missedItems(round).map(q=>q.id),ids);
  const before=JSON.stringify(state);
  round=practiceMisses(round);
  for (let i=0;i<5;i++) {
    assert.deepEqual(progress(round),{mode:'retry',index:i,total:5,canUndo:i>0});
    assert.equal(round.items[round.position].context,1);
    const pending=mark(round,state,3);
    const resumed=restoreRound(state,JSON.parse(JSON.stringify(pending)));
    assert.deepEqual(previous(resumed,state.revision),round);
    round=next(mark(resumed,state,1));
  }
  assert.equal(round.position,10);
  assert.equal(practiceMisses(round),round);
  assert.equal(JSON.stringify(state),before);
  assert.deepEqual(daily(state).count,{learn:5,review:0});
  assert.equal(queue(state,'review').length,0);
  assert.ok(!candidates(state).some(item=>ids.includes(item.id)));
});
test('automatic, review, learn, and a one-word deck use separate queues',()=>{
  let state=initialState();
  const deck=state.homeDeck;
  const now=Date.now();
  const yesterday=now-36*3600*1000;
  const due=candidates(state,'mix');
  for(const {id} of due) state=reduce(state,{type:'rate',id,grade:1},yesterday);
  assert.deepEqual(candidates(state,'mix').map(c=>!!c.schedule),[true,true,true,true,true]);
  assert.ok(candidates(state,'learn').every(c=>!c.schedule));
  assert.ok(candidates(state,'review').every(c=>!!c.schedule));
  const review=startRound(state,'review',deck);
  assert.equal(review.items[0].context,1);
  const [reviewed,done]=respond(state,review,3);
  const restored=reduce(reviewed,{type:'undo',id:done.answers[0].id});
  assert.equal(history(restored).length,5);
  assert.deepEqual(previous(done,restored.revision),{...review,revision:restored.revision});
  state=reduce(state,{type:'import',cards:[{word:'rowan',meaning:'花楸'}],deck:'测试'});
  const short=startRound(state,'mix','测试');
  assert.equal(short.total,1);
  const [,finished]=respond(state,short,1);
  assert.equal(finished.items.length,1);
  assert.equal(finished.position,1);
  assert.equal(practiceMisses(finished).items.length,2);
});
test('context notes keep translations and credits attached, leaving custom examples alone',()=>{
  const state=initialState();
  const [first,second]=candidates(state);
  const contexts=studyExamples(first);
  assert.match(contexts[0].zh,/工作流程/);
  assert.ok(contexts[0].source.zhEdited);
  assert.ok(contexts[1].en.length>contexts[0].en.length);
  assert.match(studyExamples(second)[0].usage,/needs/);
  const own={...first,example:contexts[0].en,examples:[{en:contexts[0].en,zh:'我的译文'}]};
  assert.equal(studyExamples(own)[0].zh,'我的译文');
  let count=0;
  for(const card of state.cards) {
    const practice=studyExamples(card);
    assert.equal(practice.length,examples(card).length);
    assert.ok(practice.every(row=>row.en&&row.zh));
    count+=practice.length;
  }
  assert.equal(count,require('../src/readingBook').stats.examples);
  assert.equal(globalThis.WordScheduler.model,'FSRS-7');
});

test('all built-in words and examples resolve to complete, contiguous MP3 ranges',()=>{
  const fs=require('node:fs');
  const path=require('node:path');
  const words=require('../assets/Alba.json');
  const lines=require('../assets/voice/lines.json');
  const cards=initialState().cards;
  const key=text=>text.trim().toLowerCase();
  // Base packs must remain available for a retired card with study history.
  assert.deepEqual(new Set(Object.keys(words)),new Set(require('../assets/book.json').cards.map(card=>key(card.word))));
  for (const card of cards) {
    assert.ok(words[key(card.word)] || lines[key(card.word)],card.word);
    for(const row of studyExamples(card)) assert.ok(lines[key(row.en)],row.en);
  }
  const files=new Map([['Alba.db',Object.values(words)]]);
  for(const [n,offset,size] of Object.values(lines)){
    const file='voice/lines-'+String(n).padStart(2,'0')+'.db';
    if(!files.has(file))files.set(file,[]);
    files.get(file).push([offset,size]);
  }
  for(const [file,ranges] of files){
    const data=fs.readFileSync(path.join(__dirname,'../assets',file));
    let end=0;
    for(const [offset,size] of ranges.sort((a,b)=>a[0]-b[0])){
      assert.equal(offset,end,file);
      assert.ok(size>0&&offset+size<=data.length,file);
      assert.equal(data.readUInt16BE(offset)&0xffe0,0xffe0,file+' @ '+offset);
      end+=size;
    }
    assert.equal(end,data.length,file);
  }
});


test('default group is ten, quota independent, maximum one hundred and saved rounds survive a size change',()=>{
  let state=seed();
  assert.equal(startRound(state).total,10);
  state=reduce(state,{type:'settings',settings:{goal:200,groupSize:100}});
  let round=startRound(state);
  assert.equal(round.total,100);
  state=reduce(state,{type:'settings',settings:{groupSize:5}});
  round=fitRound(state,round);
  assert.equal(restoreRound(hydrate(state),JSON.parse(JSON.stringify(round))).total,100);
  assert.equal(startRound(state).total,5);
  assert.equal(state.settings.goal,200);
  for (const groupSize of [4,101,5.5]) assert.throws(()=>reduce(state,{type:'settings',settings:{groupSize}}));
});
