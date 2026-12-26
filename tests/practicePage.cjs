'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {practiceScope,validSession,readPracticeRecord,readPracticeSession,persistPracticeSession,archiveInvalidPractice,archiveInvalidMistakes,practicePresentation}=require('../src/practicePagePolicy');
const Module=require('node:module');
const load=Module._load;
let makeRound;
try {
  Module._load=function(name,...args){return name==='./dictionaryDb'?{}:load.call(this,name,...args);};
  require('../src/dictionary');
  ({makeRound}=require('../src/practiceDesk'));
} finally {Module._load=load;}
const {initialState}=require('../src/model');
const fs=require('node:fs');

test('answer route has a separate full-screen presentation with swipe dismissal disabled',()=>{
  assert.equal(practicePresentation.presentationStyle,'fullScreen');
  assert.equal(practicePresentation.transparent,false);
  assert.equal(practicePresentation.allowSwipeDismissal,false);
  const page=fs.readFileSync(require.resolve('../src/PracticePage.js'),'utf8');
  assert.match(page,/<Modal visible=\{visible\} \{\.\.\.practicePresentation\}/);
  assert.match(page,/<CardReading.Provider value=\{null\}>/);
  assert.doesNotMatch(page,/PanResponder|pageSheet/);
  const studio=fs.readFileSync(require.resolve('../src/Studio.js'),'utf8');
  assert.match(studio,/<PracticePage visible=\{pageOpen\|\|twist>=0\}/);
  assert.match(studio,/<PracticePage visible=\{visible\}/);
});
test('practice page saves exact pending answer, score and choices; reopen does not change formal learning',()=>{
  const state=initialState(), cards=state.cards.slice(0,20);
  for(const mode of ['context','pairs','dictation','repeat']){
    const questions=makeRound(cards,mode,5,()=>.37);
    assert.ok(questions.length>0);
    const session={mode,questions,pos:0,trials:[],result:null,typed:'draft',run:1};
    const items=new Map(),read=k=>items.get(k),write=(k,v)=>items.set(k,v);
    const scope=practiceScope({source:'library',ids:cards.map(c=>c.id)},state.homeDeck);
    assert.equal(validSession(session),true);
    persistPracticeSession(read,write,scope,session);
    assert.equal(readPracticeSession(read,scope,cards,state.homeDeck).typed,'draft');
    session.result={ok:mode==='repeat',value:''};
    session.trials.push({ok:session.result.ok,card:questions[0].card});
    persistPracticeSession(read,write,scope,session);
    // Preferences don't contain a second full copy of vocab definitions or schedules.
    const raw=JSON.parse(read('studio-session-v1'));
    assert.deepEqual(Object.keys(raw.session.questions[0].card),['id','word']);
    const restored=readPracticeSession(read,scope,cards,state.homeDeck);
    assert.deepEqual(restored.result,session.result);
    assert.equal(restored.trials.length,1);
    assert.deepEqual(restored.questions.map(q=>q.choices),session.questions.map(q=>q.choices));
    assert.equal(readPracticeSession(read,'different-deck',cards,state.homeDeck),null);
    // An edited or deleted answer is never attached to another card.
    const revised=cards.filter(c=>c.id!==questions[0].card.id);
    const rebound=readPracticeSession(read,scope,revised,state.homeDeck);
    if(rebound){assert.equal(rebound.result,null);assert.equal(rebound.trials.length,0);}
    persistPracticeSession(read,write,'other-scope',null);
    assert.ok(readPracticeSession(read,scope,cards,state.homeDeck));
    persistPracticeSession(read,write,scope,null);
    assert.equal(readPracticeSession(read,scope,cards,state.homeDeck),null);
    assert.equal(state.events.length,0);
  }
});


test('failed practice preference read never overwrites unknown paused exercise',()=>{
  let writes=0;
  const fail=()=>{throw Error('temporarily unavailable');};
  const cards=initialState().cards.slice(0,8),scope='scope';
  const session={mode:'context',questions:makeRound(cards,'context',5,()=>.37),pos:0,trials:[],result:null};
  assert.deepEqual(readPracticeRecord(fail,scope,cards,''),{session:null,blocked:true,otherScope:false});
  assert.throws(()=>persistPracticeSession(fail,()=>writes++,scope,session));
  assert.throws(()=>persistPracticeSession(()=>'{bad json}',()=>writes++,scope,session));
  assert.equal(writes,0);
  persistPracticeSession(()=>null,()=>writes++,scope,session);
  assert.equal(writes,1);
});


test('explicit repair archives corrupt raw bytes before clearing them',()=>{
  const key='studio-session-v1',items=new Map([[key,'{old malformed bytes']]),read=k=>items.get(k);
  assert.throws(()=>archiveInvalidPractice(read,()=>{throw Error('storage full');},42));
  assert.equal(read(key),'{old malformed bytes');
  assert.equal(archiveInvalidPractice(read,(k,v)=>items.set(k,v),42),true);
  assert.equal(read('studio-session-invalid-v1-42'),'{old malformed bytes');assert.equal(read(key),null);
});


test('general practice entry restores previous daily recommendation without inserting it into formal vocabulary',()=>{
  const m=require('../src/model').initialState(),{dailyCard}=require('../src/dailyWord');
  const word=require('../assets/daily-words.json')[0][0],temporary={...dailyCard(word),id:'daily-practice:'+word,dailyTemporary:true};
  const scope=practiceScope({source:'recommendation',ids:[temporary.id]},m.homeDeck),general=practiceScope({},m.homeDeck);
  const questions=makeRound([temporary],'dictation',1,()=>.37);
  const session={mode:'dictation',questions,pos:0,trials:[],result:null,typed:'half',run:1};
  const items=new Map(),read=k=>items.get(k),write=(k,v)=>items.set(k,v);
  persistPracticeSession(read,write,scope,session);
  assert.equal(readPracticeRecord(read,general,m.cards,m.homeDeck).otherScope,true);
  const restored=readPracticeRecord(read,general,m.cards,m.homeDeck,true);
  assert.equal(restored.session.typed,'half');assert.equal(restored.origin,'recommendation');assert.equal(restored.scope,scope);
  assert.equal(restored.session.questions[0].card.id,temporary.id);assert.ok(!m.cards.some(c=>c.id===temporary.id));
});


test('opaque imported daily-practice-like IDs do not collide or become temporary references',()=>{
  const m=require('../src/model').initialState(),{dailyCard,dailyPracticeCard}=require('../src/dailyWord');
  const word=require('../assets/daily-words.json')[0][0],card=dailyCard(word),colliding={...m.cards[0],id:'daily-practice:'+word,word:'unrelated imported word'};
  const state={...m,cards:[colliding,...m.cards.slice(1)]};
  const temporary=dailyPracticeCard(state,card,'My deck');
  assert.notEqual(temporary.id,colliding.id);assert.equal(temporary.dailyTemporary,true);
  const scope=practiceScope({source:'recommendation',ids:[temporary.id]},state.homeDeck),general=practiceScope({},state.homeDeck);
  const session={mode:'dictation',questions:makeRound([temporary],'dictation',1,()=>.37),pos:0,trials:[],result:null};
  const items=new Map(),read=k=>items.get(k),write=(k,v)=>items.set(k,v);
  persistPracticeSession(read,write,scope,session);
  assert.equal(readPracticeRecord(read,general,state.cards,state.homeDeck,true).session.questions[0].card.id,temporary.id);
  // A newly imported real card reusing the exact paused temporary ID cannot
  // inherit the temporary exercise or be treated as an untracked suggestion.
  const replacement={...colliding,id:temporary.id,word};
  assert.equal(readPracticeRecord(read,general,[replacement,...state.cards],state.homeDeck,true).session,null);
  assert.equal(replacement.dailyTemporary,undefined);
});


test('corrupt optional mistake records are archived before an explicit repair',()=>{
  const items=new Map([['studioErrors','{bad ledger']]),read=k=>items.get(k);
  assert.throws(()=>archiveInvalidMistakes(read,()=>{throw Error('failed backup');},42));assert.equal(read('studioErrors'),'{bad ledger');
  assert.equal(archiveInvalidMistakes(read,(k,v)=>items.set(k,v),42),true);
  assert.equal(read('studio-errors-invalid-v1-42'),'{bad ledger');assert.equal(read('studioErrors'),'[]');
  assert.equal(archiveInvalidMistakes(read,()=>assert.fail('should not replace valid ledger'),43),false);
});


test('odd imported IDs cannot alias another word’s optional mistake; ambiguous old raw marker is preserved',()=>{
  const {sources,revisedMisses}=require('../src/practiceDesk');
  const base=initialState(),deck=base.homeDeck;
  const a={...base.cards[0],id:'a\tb',word:'c',deck},b={...base.cards[1],id:'a',word:'b\tc',deck};
  const state={...base,cards:[a,b],events:[]};const ambiguous='a\tb\tc';
  assert.deepEqual(sources(state,[ambiguous]).missed,[]);
  let saved=revisedMisses([ambiguous],a,false,state.cards);
  assert.ok(saved.includes(ambiguous));assert.equal(sources(state,saved).missed[0].id,a.id);
  saved=revisedMisses(saved,b,true,state.cards);assert.equal(sources(state,saved).missed[0].id,a.id);
  saved=revisedMisses(saved,a,true,state.cards);assert.deepEqual(saved,[ambiguous]);
  const unique={...state,cards:[a]};assert.deepEqual(sources(unique,[ambiguous]).missed,[]);
  assert.deepEqual(revisedMisses([ambiguous],a,true,unique.cards),[ambiguous]);
});


test('malformed practice choice lists and contradictory answer/trial data are rejected without editing raw bookmark',()=>{
 const cards=initialState().cards.slice(0,12),questions=makeRound(cards,'context',5,()=>.37);
 const base={mode:'context',questions,pos:0,trials:[],result:null,run:1};assert.equal(validSession(base),true);
 const q0=questions[0];
 for(const choices of [Array.from({length:6},(_,i)=>'wrong'+i),['wrong','missing'],[q0.answer,q0.answer]]){
  assert.equal(validSession({...base,questions:[{...q0,choices},...questions.slice(1)]}),false);
 }
 assert.equal(validSession({...base,result:{ok:true,value:'wrong'},trials:[{ok:false,card:q0.card}]}),false);
 assert.equal(validSession({...base,result:{ok:false,value:''},trials:[{ok:false,card:{...q0.card,word:'different'}}]}),false);
});
