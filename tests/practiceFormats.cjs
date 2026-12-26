'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const load=Module._load;
try {
  Module._load=function(name,...args){return name==='./dictionaryDb'?{}:load.call(this,name,...args);};
  require('../src/dictionary');
} finally {Module._load=load;}
const {cards}=require('../src/model').initialState();
const {makeRound,retryRound,answerMatches,resumePractice,revisedMisses,sources}=require('../src/practiceDesk');
const {formatFor,families,familyFor,solution,preferredFormat,rememberFormat,isOral}=require('../src/practiceFormats');
const {validGap,formNote,recallMeaning,contains,inflectionPrompt,particlePrompt,sentenceParts}=require('../src/practicePrompts');
const {validSession,persistPracticeSession,readPracticeRecord,syncPracticeMistakes}=require('../src/practicePagePolicy');
const {compareSpelling,spellingCue,recap,assess}=require('../src/spellingReview');
const draw=()=>.37;
const group=(mode,questions)=>({mode,questions,pos:0,trials:[],result:null,typed:'',run:1});
const store=()=>{
  const data=new Map();
  return {read:k=>data.get(k),write:(k,v)=>data.set(k,v)};
};
const word=w=>cards.find(c=>c.word===w);

test('four stable swipe stops expose eight distinct exercises, without overriding an explicit filter',()=>{
  assert.deepEqual(families.map(f=>f.id),['context','pairs','dictation','repeat']);
  const ids=families.flatMap(f=>[f.id,f.variant.id]);
  assert.equal(new Set(ids).size,8);
  for(const f of families)assert.equal(familyFor(f.variant.id),f.id);
  for(const id of ids)assert.ok(formatFor(id).name&&formatFor(id).hint);
  for(const id of ['constructor','toString',{},null])assert.equal(formatFor(id),undefined);
  const {read,write}=store();
  assert.equal(preferredFormat(read,{}),'context');
  rememberFormat(write,'recall');
  assert.equal(preferredFormat(read,{}),'recall');
  assert.equal(preferredFormat(read,{source:'library',mode:'context'}),'context');
  assert.equal(preferredFormat(read,{source:'recommendation',mode:'dictation'}),'dictation');
  assert.equal(preferredFormat(()=>{throw Error();},{}),'context');
  assert.doesNotThrow(()=>rememberFormat(()=>{throw Error();},'blind'));
  assert.deepEqual(makeRound(cards,'unknown',5),[]);
});

test('the shipping corpus supports independent written recall and listening with no exposed answers',t=>{
  for(const mode of ['recall','blind','inflect','particle']){
    const round=makeRound(cards,mode,cards.length,draw);
    const unique=new Set(round.map(q=>q.answer));
    assert.equal(unique.size,round.length);
    if(mode==='recall'||mode==='blind')assert.equal(round.length,cards.length);
    else assert.ok(round.length>=(mode==='particle'?1500:800));
    for(const q of round){
      assert.ok(q.line&&q.translation);
      assert.equal(q.card.word,q.answer);
      assert.equal(q.choices,undefined);
      if(mode==='blind'){assert.equal(q.prompt,'');continue;}
      const key=solution(q);
      assert.ok(q.prompt.includes('______'),key);
      assert.ok(!contains(q.prompt,key)&&!contains(q.translation,key),key+' / '+q.prompt+' / '+q.translation);
      if(mode==='recall')assert.ok(q.contextZh);
      else{
        assert.ok(validGap(q),q.line);
        assert.equal(q.prompt.replace('______',key),q.line);
        assert.ok(!answerMatches(key,q.answer));
      }
    }
    t.diagnostic(mode+' '+round.length+' / '+cards.length);
  }
});

test('a Chinese prompt retains the part of speech, respects personal edits and hides embedded English',()=>{
  assert.equal(recallMeaning({id:'a',word:'curious',meaning:'adj. 好奇（be curious about）；奇特'}),'adj. 好奇；奇特');
  assert.equal(recallMeaning({word:'curious',meaning:'curious 好奇'}),'… 好奇');
  assert.equal(recallMeaning({word:'curious',meaning:'English only'}),'');
  const edited={...word('overlook'),meaning:'我自己的释义',examples:[],example:''};
  const q=makeRound([edited],'recall',5,draw);
  assert.equal(q.length,1);
  assert.equal(q[0].translation,edited.meaning);
  assert.deepEqual(makeRound([{word:'toy',meaning:''}],'recall',1),[]);
  assert.deepEqual(makeRound([edited],'inflect',5),[]);
});

test('only observed and unambiguous inflections become single blanks, including irregulars',()=>{
  const sample=word('restore');
  const rows=['Restore the old map.','They restored and restored the map.','Our restored map.','An unrelated word here.'];
  assert.equal(inflectionPrompt(sample,rows.map(en=>({en,zh:'地图'}))),null);
  const q=inflectionPrompt(sample,[{en:'The team restored the old map.',zh:'团队修复了旧地图。'}]);
  assert.equal(q.solution,'restored');assert.equal(q.prompt,'The team ______ the old map.');
  assert.equal(inflectionPrompt(sample,[{en:q.line,zh:'restored 指修复了'}]),null);
  for(const [lemma,form,piece] of [['restore','restored','只加 d'],['study','studies','变成 i'],['run','running','双写'],['write','writing','去掉'],['arise','arose','过去式'],['phenomenon','phenomena','复数']]){
    assert.ok(formNote(lemma,form).includes(piece));
  }
  for(const [a,b] of [['restore','restore'],['restore','restoration'],['prioritize','prioritise'],['one day','one days']])assert.equal(formNote(a,b),'');
});

test('review highlights the exact source spelling, not the headword typed into an inflected slot',()=>{
  assert.deepEqual(sentenceParts('He ran and she runs.','He ______ and she ______.'),['He ','ran',' and she ','runs','.']);
  assert.deepEqual(sentenceParts('On duty','______ duty'),['','On',' duty']);
  assert.deepEqual(sentenceParts('They left','They ______'),['They ','left','']);
  assert.equal(sentenceParts('Go away.','______ back.'),null);
  for(const q of makeRound(cards,'context',300,draw)){
    const parts=sentenceParts(q.line,q.prompt);
    if(parts)assert.equal(parts.join(''),q.line);
  }
});

test('collocations ask for the particle, preserve the headword and never reveal a repeated answer',()=>{
  const q=particlePrompt({word:'curious'},[['be curious about','对……好奇']]);
  assert.equal(q.solution,'about');assert.equal(q.prompt,'be curious ______');
  assert.equal(particlePrompt({word:'curious'},[['be curious','好奇']]),null);
  assert.equal(particlePrompt({word:'go'},[['go on and on','继续']]),null);
  assert.equal(particlePrompt({word:'book'},[['look after someone','照顾某人']]),null);
  assert.equal(particlePrompt({word:'on'},[['on duty','值班']]),null);
  assert.equal(particlePrompt({word:'curious'},[['be curious about','常接 about']]),null);
});

test('a round, a partial word, both hints and the exact surface answer survive a cold restart',()=>{
  for(const mode of ['inflect','particle','recall','blind','context','pairs','repeat','dictation']){
    const {read,write}=store(),questions=makeRound(cards.slice(0,80),mode,5,draw);
    const session=group(mode,questions),q=questions[0];
    assert.ok(validSession(session));
    session.typed='dr';session.hint=mode==='recall';session.contextHint=mode==='recall'||mode==='blind';
    persistPracticeSession(read,write,'deck',session);
    const resume=()=>readPracticeRecord(read,'deck',cards,'').session;
    assert.equal(resume().typed,'dr');assert.equal(resume().hint,session.hint);
    assert.equal(resume().contextHint,session.contextHint);
    const value=isOral(mode)?'':solution(q).toUpperCase();
    Object.assign(session,assess(session,value,answerMatches));
    assert.ok(session.result.ok);assert.ok(validSession(session));
    persistPracticeSession(read,write,'deck',session);
    const answer=resume();
    assert.equal(answer.questions[0].card.word,q.answer);
    assert.equal(solution(answer.questions[0]),solution(q));assert.equal(answer.result.value,value);
    assert.equal(!!answer.trials[0].assisted,mode==='recall');
    if(q.solution){
      assert.equal(validSession({...session,result:{ok:true,value:q.answer}}),false);
      for(const bad of [{solution:'other'},{prompt:''},{mode:null},{solution:null}]){
        assert.equal(validSession({...session,questions:[{...q,...bad},...questions.slice(1)]}),false);
      }
    }
    const rebound=resumePractice(answer,cards.filter(c=>c.id!==q.card.id),'');
    assert.equal(rebound.result,null);assert.equal(rebound.hint,false);assert.equal(rebound.contextHint,false);
    assert.equal(rebound.typed,'');assert.equal(rebound.trials.length,0);
  }
});

test('wrong or helped trials are isolated from formal scheduling and oral self-practice cannot clear an error',()=>{
  const card=word('restore'),before=JSON.stringify(card),{read,write}=store();
  const errors=revisedMisses([],card,false);
  write('studioErrors',JSON.stringify(errors));
  for(const mode of ['repeat','blind','recall']){
    const session=group(mode,makeRound([card],mode,1));
    session.hint=mode==='recall';session.contextHint=mode==='blind';
    Object.assign(session,assess(session,mode==='recall'?card.word:'',answerMatches));
    assert.ok(session.result.ok);
    assert.deepEqual(syncPracticeMistakes(read,write,session,[card]).items,errors);
  }
  const s=group('recall',makeRound([card],'recall',1));
  Object.assign(s,assess(s,'restroe',answerMatches));
  assert.equal(s.trials[0].attempted,'restroe');
  assert.deepEqual(syncPracticeMistakes(read,write,s,[card]).items,errors);
  const retry=group('recall',retryRound(s,[card]));
  Object.assign(retry,assess(retry,card.word,answerMatches));
  assert.deepEqual(syncPracticeMistakes(read,write,retry,[card]).items,[]);
  assert.equal(JSON.stringify(card),before);
  const helped={card:cards[3],ok:true,assisted:true};
  const missed={card:cards[4],ok:false};
  assert.deepEqual(recap([{card:cards[2],ok:true},helped,missed]),{misses:[cards[4]],helped:[cards[3]],again:[cards[3],cards[4]],independent:1});
});

test('single-error retries preserve the exact prompt and distractors, changing the answer position',()=>{
  for(const mode of ['pairs','context','inflect','particle','recall']){
    const questions=makeRound(cards.slice(0,90),mode,5,draw);
    const last=questions.at(-1),keep=[last.card],prior=JSON.stringify(questions);
    const [q]=retryRound({questions},keep,()=>.999);
    assert.equal(q.prompt,last.prompt);
    assert.equal(solution(q),solution(last));
    if(last.choices){
      assert.notEqual(q.choices.indexOf(q.answer),last.choices.indexOf(q.answer));
      assert.deepEqual(new Set(q.choices),new Set(last.choices));
      q.choices.forEach((w,i)=>assert.equal(q.choiceIds[i],word(w).id));
    }
    const batch=retryRound({questions},questions.map(item=>item.card),()=>0);
    assert.notEqual(batch[0].answer,last.answer);
    assert.equal(JSON.stringify(questions),prior);
  }
});

test('only eligible weak words go first; an empty scope never borrows from another deck',()=>{
  const pool=cards.slice(0,72),before=JSON.stringify(pool);
  for(const mode of ['recall','blind','particle','inflect']){
    assert.deepEqual(makeRound([],mode,9),[]);
    const first=makeRound(pool,mode,8,()=>0)[7].card;
    const trial=makeRound(pool,mode,5,draw,new Set([first.id,cards[99].id]));
    assert.equal(trial[0].card.id,first.id);
    assert.ok(trial.every(q=>pool.includes(q.card)));
    assert.equal(makeRound([first,{...first,id:'duplicate'}],mode,8,draw).length,1);
  }
  assert.equal(JSON.stringify(pool),before);
});

test('practice errors and the broader weak pool stay distinct after a successful retry',()=>{
  const [a,b]=cards,now=Date.now(),state={
    cards:[a,b],homeDeck:a.deck,events:[{cardId:a.id,grade:1,time:now-1,first:true}],
  };
  const wrong=revisedMisses([],b,false);
  const pools=sources(state,wrong,now);
  assert.deepEqual(pools.practiceMissed,[b]);
  assert.deepEqual(pools.missed,[a,b]);
  const next=sources(state,revisedMisses(wrong,b,true),now);
  assert.deepEqual(next.practiceMissed,[]);
  assert.deepEqual(next.missed,[a]);
});

test('spelling alignment flags deletion, insertion, replacement and reversal without exposing arbitrary input',()=>{
  for(const [right,attempt,word,expected,wrong] of [
    ['restore','retore','少了','s',''],['restore','resxtore','多了','','x'],['restore','restare','用','o','a'],
    ['restore','restroe','写反','or','ro'],['necessary','necesary','少了','s',''],
    ['take off','takeoff','空格',' ',''],['well-known','wellknown','连字符','-',''],
  ]){
    const review=compareSpelling(right,attempt);
    assert.equal(review.edits.length,1);assert.match(review.edits[0],new RegExp(word));
    for(const [segments,value,marked] of [[review.correct,right,expected],[review.entered,attempt,wrong]]){
      assert.equal(segments.map(r=>r.text).join(''),value);
      assert.equal(segments.filter(r=>r.mark).map(r=>r.text).join(''),marked);
    }
  }
  for(const attempt of ['','CITY ','其他','a'.repeat(400),'different'])assert.equal(compareSpelling('city',attempt),null);
  assert.equal(compareSpelling('optimise','optimize'),null);
  assert.equal(spellingCue('a',true),null);
  assert.equal(spellingCue('take off').pattern,'____ ___');
  assert.equal(spellingCue('well-known',true).pattern,'w___-_____');
});
