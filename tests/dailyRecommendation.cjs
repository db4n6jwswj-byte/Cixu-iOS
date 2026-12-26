'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const rows=require('../assets/daily-words.json');
const {wordOfDay,dailyCard,dailyPracticeCard}=require('../src/dailyWord');
const {initialState,reduce,queue,hydrate,history,daily}=require('../src/model');
const {existingWord}=require('../src/exampleWords');
const {makeRound}=require('../src/practiceDesk');
const day=offset=>new Date(2026,11,25+offset,10).getTime();

test('daily choice is stable on a local calendar day and recent eighty percent are not repeated',()=>{
  assert.ok(rows.length>250);
  assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);
  let selected=wordOfDay(null,day(0),()=>.123);
  assert.equal(wordOfDay(JSON.parse(JSON.stringify(selected)),day(0)+1000,()=>.5).word,selected.word);
  for(let i=1;i<=rows.length;i++){
    const next=wordOfDay(selected,day(i));
    assert.ok(!selected.seen.slice(-Math.floor(rows.length*.8)).includes(next.word));
    selected=next;
  }
  assert.equal(dailyCard(selected.word).examples[0].source.license,'CC BY-SA 4.0');
});

test('recommendation joins normal learning atomically within quota, respecting existing words and saved progress',()=>{
  let s=initialState(day(0));
  const rec=dailyCard(rows.find(row=>!existingWord(s.cards,row[0],row[0],s.homeDeck))[0]);
  const action={type:'recommendation',card:rec,deck:s.homeDeck,learn:true};
  const base=s;
  s=reduce(s,action,day(0));
  const kept=existingWord(s.cards,rec.word,rec.word,s.homeDeck);
  assert.equal(s.cards.length,base.cards.length+1);
  assert.equal(s.homeDeck,base.homeDeck);
  assert.equal(kept.inNotebook,true);
  assert.equal(queue(s,'learn',s.homeDeck,day(0))[0].id,kept.id);
  assert.equal(history(s).length,0);
  assert.equal(reduce(s,action,day(0)+10),s);
  s=hydrate(JSON.parse(JSON.stringify(s)));
  assert.equal(existingWord(s.cards,rec.word).examples[0].zh,rec.examples[0].zh);
  s=reduce(s,{type:'settings',settings:{goal:1}},day(0));
  s=reduce(s,{type:'rate',id:kept.id,grade:1},day(0));
  assert.equal(queue(s,'learn',s.homeDeck,day(0)).length,0);
  assert.equal(reduce(s,action,day(0)),s);
  assert.equal(history(s).length,1);
  assert.equal(daily(s,day(0)).count.learn,1);
});

test('practice-only recommendation is temporary, gives a real exercise and never changes learner data',()=>{
  let s=initialState(day(0));
  const rec=dailyCard(rows.find(row=>!existingWord(s.cards,row[0],row[0],s.homeDeck))[0]);
  const action={type:'recommendation',card:rec,deck:'自选',learn:false};
  assert.equal(reduce(s,action,day(0)),s);
  const kept=dailyPracticeCard(s,rec,'自选');
  assert.match(kept.id,/^daily-practice:/);
  assert.equal(existingWord(s.cards,rec.word),undefined);
  const before=JSON.stringify(s);
  const exercises=makeRound([kept],'dictation',5,()=>.5);
  assert.equal(exercises.length,1);
  assert.equal(exercises[0].answer,rec.word);
  assert.equal(JSON.stringify(s),before);
  s=reduce(s,{...action,learn:true},day(0));
  assert.equal(dailyPracticeCard(s,rec,'另一词库').id,existingWord(s.cards,rec.word).id);
  assert.equal(s.events.length,0);
});
