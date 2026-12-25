'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {makeRound,dictation,sources,blank}=require('../src/practice');
const {initialState,reduce}=require('../src/model');
const {normalize}=require('../src/exampleWords');
const phrases=require('../assets/collocations.json');

const now=new Date(2026,11,24,20).getTime(), day=864e5;
const base=initialState(now-90*day);
const none=()=>[];
const ask=(cards,options={})=>makeRound(cards,{examplesOf:none,others:base.cards,...options})
  .map(question=>({...question,options:question.options.map(({word})=>word)}));

test('nothing but the meaning of the words leads to the answer',()=>{
  // Counting how often an option comes up, in the round or so far, gave the
  // answer away in an earlier version of this exercise.
  const place=[0,0,0,0];
  let questions=0;
  for (let i=0;i<60;i++) {
    const round=ask(base.cards);
    assert.equal(round.length,10);
    const all=round.flatMap(question=>question.options.map(normalize));
    assert.equal(all.length,40);
    assert.equal(new Set(all).size,40);
    for (const {options,answer} of round) {place[options.indexOf(answer)]++;questions++;}
  }
  for (const count of place) assert.ok(count>questions*.17&&count<questions*.33,String(place));
});

test('the other options have the same part of speech and another meaning',()=>{
  let questions=0,same=0;
  const kinds=card=>[...card.meaning.matchAll(/(?:^|\s)([a-z]+)\./g)].map(([,kind])=>kind.replace(/^v[ti]$/,'v'));
  const cards=new Map(base.cards.map(card=>[card.word,card]));
  for (let i=0;i<40;i++) for (const {card,options,answer,translation,text} of ask(base.cards)) {
    for (const option of options) {
      if (option===answer) continue;
      const other=cards.get(option);
      questions++;
      if (kinds(other).some(kind=>kinds(card).includes(kind))) same++;
      const senses=other.meaning.replace(/（[^）]*）/g,'').match(/[\u3400-\u9fff]{2,}/g)||[];
      assert.ok(!senses.some(sense=>translation.includes(sense)),text+' '+option+' '+translation);
      // "a" and "an" must not tell either.
      const article=text.match(/\b(an?) _/i)?.[1].toLowerCase();
      if (article) assert.equal(/^[aeiou]/.test(option),article==='an',text+' '+option);
    }
  }
  assert.ok(same>questions*.97,same+' of '+questions);
});

test('the words of this person are mixed with other words they have met',()=>{
  let state=base;
  const ids=base.cards.slice(100,160).map(card=>card.id);
  for (const id of ids) state=reduce(state,{type:'rate',id,grade:3},now);
  const learned=new Set(state.cards.filter(card=>card.schedule).map(card=>card.word));
  const options=ask(sources(state,now).learned,{others:state.cards}).flatMap(question=>question.options);
  assert.ok(options.filter(word=>learned.has(word)).length>=25);
});

test('the gap fits the form that is learned, and the word is nowhere else in the line',()=>{
  assert.equal(blank('Abandon the plan before you abandon hope.','abandon'),'______ the plan before you ______ hope.');
  assert.equal(blank('She abandoned the plan.','abandon'),'');
  assert.equal(blank('They run and he runs.','run'),'');
  assert.equal(blank('an energy-efficient building','efficient'),'');
  assert.equal(blank('Please give  up now.','give up'),'Please ______ now.');
  assert.equal(blank('give it up','give up'),'');
  assert.equal(blank('in the café','cafe'),'in the ______');
  assert.equal(blank('',''),'');
  for (const [word,rows] of Object.entries(phrases)) for (const [en,zh] of rows) {
    assert.ok(blank(en,word),word+': '+en);
    assert.match(zh,/[\u3400-\u9fff]/);
  }
});

test('a sentence serves where there is no phrase, and a word without either is left out',()=>{
  const cards=[
    {id:'a',word:'zorbing',meaning:'n. 太空球运动',deck:'我的',schedule:null},
    {id:'b',word:'plim',meaning:'v. 膨胀',deck:'我的',schedule:null},
  ];
  const examplesOf=card=>card.id==='a'?[{en:'We tried zorbing.',zh:''},{en:'They love zorbing.',zh:'他们喜欢太空球。'}]:[];
  const [question,...rest]=ask(cards,{examplesOf});
  assert.deepEqual(rest,[]);
  assert.equal(question.text,'They love ______.');
  assert.equal(question.options.length,4);
  assert.deepEqual(ask([]),[]);
  // Alone it has nothing to be mixed up with.
  assert.deepEqual(ask(cards,{examplesOf,others:[]}),[]);
});

test('a new round asks for other words first',()=>{
  const cards=base.cards.slice(0,18);
  const first=ask(cards), recent=new Set(first.map(({card})=>card.id));
  const second=ask(cards,{recent});
  assert.equal(second.filter(({card})=>!recent.has(card.id)).length,8);
  const words=dictation(cards,{recent});
  assert.equal(words.length,10);
  assert.equal(words.filter(card=>!recent.has(card.id)).length,8);
  assert.equal(dictation(cards.concat({...cards[0],id:'again',deck:'另一本'}),{length:50}).length,18);
});

test('the sources follow the last answer and the list that is studied',()=>{
  let state=base;
  const [a,b,c]=base.cards.map(card=>card.id);
  state=reduce(state,{type:'rate',id:a,grade:1},now-2*day);
  state=reduce(state,{type:'rate',id:b,grade:1},now-2*day);
  state=reduce(state,{type:'rate',id:b,grade:3},now);
  state=reduce(state,{type:'familiar',id:c,value:true,learning:true},now);
  const ids=list=>list.map(card=>card.id);
  const found=sources(state,now);
  assert.deepEqual(ids(found.today),[b,c]);
  assert.deepEqual(ids(found.missed),[a]);
  assert.deepEqual(ids(found.learned),[a,b,c]);
  assert.equal(found.all.length,base.cards.length);
  state=reduce(state,{type:'import',deck:'另一本',cards:[{word:'zest',meaning:'n. 热情'}]},now);
  assert.deepEqual(sources(state,now).learned,[]);
  assert.equal(sources(state,now).all.length,1);
});

test('a word whose review ended with 熟词 belongs to today as well',()=>{
  const [a,b]=base.cards.map(card=>card.id);
  let state=reduce(base,{type:'rate',id:a,grade:3},now-2*day);
  state=reduce(state,{type:'rate',id:b,grade:3},now-2*day);
  state=reduce(state,{type:'familiar',id:a,value:true,learning:true},now);
  assert.deepEqual(sources(state,now).today.map(card=>card.id),[a]);
});
