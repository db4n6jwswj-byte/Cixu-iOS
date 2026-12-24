'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const {cards}=require('../src/model').initialState();
const {guideFor,guideExamples}=require('../src/readingGuide');
const {makeRound,answerMatches,sources,mask,revisedMisses,resumePractice,readMistakes,puzzles}=require('../src/practiceDesk');
const {modes,swipeIndex,restorePool,distance}=require('../src/studioWheel');
const {newDrag,settleDrag}=require('../src/pickerDrag');

test('studio swipe is reversible, bounded to one mode, and accepts a small flick',()=>{
  assert.deepEqual(modes.map(m=>m.id),['context','pairs','dictation','repeat']);
  assert.equal(swipeIndex(0,192,375),0);
  assert.equal(swipeIndex(3,-180,375),3);
  assert.equal(swipeIndex(1,-120,375),1.5);
  assert.equal(swipeIndex(1,1,375,1,true),1);
  assert.equal(swipeIndex(1,18,375,.6,true),0);
  assert.equal(swipeIndex(1,18,375,-.6,true),1);
  assert.equal(swipeIndex(1,-280,375,-.4,true),2);
});
test('a coalesced touch-up determines the final stop, including a canceled drag',()=>{
  const end=x=>distance({pageX:200,changedTouches:[{pageX:x}]},150,100);
  assert.equal(settleDrag(newDrag(400,4,1,150),end(350),1),3);
  assert.equal(settleDrag(newDrag(400,4,1,150),end(150),1),1);
  assert.equal(distance({pageX:0},150,1),-150);
  assert.equal(distance({},150,43),43);
});
test('returning from the last correction never leaves the launch button on an empty set',()=>{
  const pools={all:[1,2],priority:[1],missed:[]};
  assert.equal(restorePool(pools,'priority'),'priority');
  assert.equal(restorePool(pools,'missed'),'all');
  assert.equal(restorePool(null,'paper'),'all');
});
const saved=Module._load;
let dictionary;
try {
  Module._load=function (n,...args){return n==='./dictionaryDb'?{}:saved.call(this,n,...args);};
  dictionary=require('../src/dictionary');
} finally {Module._load=saved;}

test('bilingual guide coverage belongs to the installed book, not the total number of overlay keys',t=>{
  const zh=/[\u3400-\u9fff]/;
  let patterns=0,examples=0,multi=0;
  assert.equal(cards.length,3039);
  for(const card of cards){
    const {word}=card;
    const guide=guideFor(word);
    assert.match(guide?.note||'',zh,word);
    assert.ok(guide.patterns.length>=2,word);
    assert.ok(guide.patterns.some(([en])=>mask(en,word)),word);
    for(const [en,cn] of guide.patterns){
      assert.match(en,/[a-z]/i,word);
      assert.match(cn,zh,word);
      patterns++;
    }
    const rows=guideExamples(card,dictionary.readingExamples(card),true);
    const study=guideExamples(card,dictionary.studyExamples(card),false);
    assert.ok(rows.length>0&&study.length>0,word);
    assert.equal(new Set(rows.map(r=>r.en.toLowerCase().replace(/[^a-z]/g,''))).size,rows.length,word);
    if(/[；\n]/.test(card.meaning)){
      assert.ok(rows.length>=2&&study.length>=2,word);
      multi++;
    }
    for(const row of rows){
      assert.match(row.zh,zh,word);
      assert.ok(mask(row.en,word),word+' '+row.en);
      examples++;
    }
  }
  t.diagnostic(JSON.stringify({cards:cards.length,patterns,examples,multi}));
});
test('a personal definition or edited example stays intact in study',()=>{
  const card={...cards.find(c=>c.word==='refine'),example:'We refine the fuel.',meaning:'提纯'};
  const rows=[{en:card.example,zh:'我们提纯燃料。'}];
  assert.deepEqual(guideExamples(card,rows,false),rows);
  assert.equal(guideExamples(card,rows,true)[0],rows[0]);
});
test('all four practice modes draw distinct headwords, preserve the deck and never create a schedule',()=>{
  const before=JSON.stringify(cards);
  for(const mode of ['context','pairs','dictation','repeat']){
    const round=makeRound(cards,mode,20,()=>.4);
    assert.equal(new Set(round.map(q=>q.answer)).size,20);
    for(const q of round){
      if(mode==='context'||mode==='pairs'){
        assert.equal(new Set(q.choices).size,4);
        assert.ok(q.choices.includes(q.answer));
        assert.ok(q.prompt.includes('______')&&q.translation);
      }
      if(mode==='repeat')assert.equal(q.prompt,q.line);
      if(mode==='dictation')assert.equal(q.prompt,'');
    }
  }
  assert.equal(JSON.stringify(cards),before);
  assert.equal(makeRound([cards[0]],'context',5)[0].choices,null);
  assert.equal(mask('an energy-efficient building','efficient'),'an energy-______ building');
  assert.equal(mask('two findings','finding'),'two ______');
  assert.equal(mask('an insect','in'),'');
  assert.equal(answerMatches('  FulFILL ','fulfill'),true);
});
test('error tracking is independent and the active-deck filter applies to every source',()=>{
  const [a,b,c]=cards.slice(0,3).map((x,i)=>({...x,priorityAt:i===0?1:null,deck:i===2?'B':'A'}));
  const context={cards:[a,b,c],homeDeck:'A',events:[{cardId:a.id,grade:1},{cardId:a.id,grade:3},{cardId:c.id,grade:1}]};
  const original=structuredClone(context);
  const first=revisedMisses([],b,false);
  const wrong=revisedMisses(first,b,false);
  assert.deepEqual(wrong,first);
  assert.equal(wrong.length,1);
  const groups=sources(context,wrong);
  assert.deepEqual(groups.all,[a,b]);
  assert.deepEqual(groups.missed,[b]);
  assert.deepEqual(groups.priority,[a]);
  assert.deepEqual(sources(context,revisedMisses(wrong,b,true)).missed,[]);
  assert.deepEqual(context,original);
});
test('practice resumes against live card identities after edits, renames and deletes',()=>{
  const [a,b,c]=cards;
  const session={pos:1,result:{ok:false},typed:'b',questions:[a,b,c].map(card=>({card,answer:card.word})),
    trials:[{card:a,ok:true},{card:b,ok:false}]};
  const edited={...b,meaning:'修改后的词义'};
  const next=resumePractice(session,[edited,c]);
  assert.equal(next.pos,0);
  assert.equal(next.trials[0].card,edited);
  assert.equal(next.questions[0].card,edited);
  assert.equal(next.result.ok,false);
  const changed=resumePractice(next,[{...b,word:'changed'},c]);
  assert.equal(changed.pos,0);
  assert.equal(changed.questions[0].card,c);
  assert.equal(changed.result,null);
  assert.equal(changed.typed,'');
  assert.equal(changed.trials.length,0);
  assert.equal(resumePractice(next,[]),null);
  assert.equal(resumePractice(next,[edited,c],'other'),null);
});
test('mistake tracking refuses to overwrite unreadable stored data',()=>{
  assert.deepEqual(readMistakes(()=>null),{items:[],blocked:false});
  assert.deepEqual(readMistakes(()=>'["ok"]'),{items:['ok'],blocked:false});
  for(const raw of ['[1]','{','{}','null',''])assert.equal(readMistakes(()=>raw).blocked,true);
  assert.equal(readMistakes(()=>{throw Error('store unavailable');}).blocked,true);
});

test('tile exercises shuffle complete expressions while preserving duplicates and ellipses',t=>{
  let total=0;
  for(const card of cards){
    const items=puzzles(card.word,()=>.9999);
    assert.ok(items.length,card.word);
    for(const {parts,slots,bag,answer,en} of items){
      assert.deepEqual(slots.map(i=>parts[i]),answer,en);
      assert.deepEqual([...bag].sort(),[...answer].sort(),en);
      assert.notDeepEqual(bag,answer,en);
      total++;
    }
  }
  t.diagnostic(total+' playable patterns');
});
