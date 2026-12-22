'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const base=require('../assets/book.json');
const edition=require('../assets/reading-edition.json');
const book=require('../src/readingBook');
const {initialState,hydrate,reduce,backupOf}=require('../src/model');
const {needsReadingUpgrade}=require('../src/readingUpgrade');
const {notebookIndex}=require('../src/exampleWords');
const {restoreRound,mark}=require('../src/round');
const original=Module._load;
Module._load=function(name,...args) {
  if(name==='./dictionaryDb') return {openDictionary:async()=>null};
  return original.call(this,name,...args);
};
const {studyExamples,readingExamples,isTarget,lookup}=require('../src/dictionary');
Module._load=original;
const now=Date.now();
function legacy(){
  const cards=base.cards.map((c,i)=>({...c,deck:base.deck,id:'book-'+String(i).padStart(8,'0'),created:now,schedule:null}));
  return hydrate({cards,revision:8,homeDeck:base.deck,events:[],settings:{goal:14}});
}
const get=(state,word)=>state.cards.find(c=>c.word===word);
test('the entire legacy book upgrades once, survives backup, preserves order and never restores deletions',()=>{
  const old=legacy();
  const upgraded=reduce(old,{type:'upgradeReading'},now);
  assert.equal(upgraded.revision,9);
  assert.equal(upgraded.settings.goal,14);
  assert.deepEqual(upgraded.cards,initialState(now).cards);
  assert.deepEqual(hydrate(upgraded),upgraded);
  assert.deepEqual(reduce(old,{type:'restore',backup:backupOf(old)},now).cards,upgraded.cards);
  const removed=reduce(upgraded,{type:'delete',id:edition.additions[0].id});
  const restored=reduce(old,{type:'restore',backup:backupOf(removed)});
  assert.equal(needsReadingUpgrade(restored),false);
  assert.equal(reduce(restored,{type:'upgradeReading'}),restored);
  assert.equal(get(restored,edition.additions[0].word),undefined);
  const personal={...old,cards:[{...old.cards[0],deck:'自选',id:'mine'}]};
  assert.equal(reduce(personal,{type:'upgradeReading'}),personal);
  assert.throws(()=>reduce(upgraded,{type:'upgradeReading',expectedRevision:8}));
});
test('upgrade protects a pending answer, edits, familiar words, personal additions, and unfinished group',()=>{
  let state=legacy();
  const [a,b,c,d,e,f]=Object.keys(edition.retired).map(w=>get(state,w));
  const original=get(state,'concrete');
  const add=edition.additions[0];
  state=reduce(state,{type:'import',deck:'我的生词',cards:[{word:add.word.toUpperCase(),meaning:'自定'}]});
  state=reduce(state,{type:'edit',card:{id:a.id,meaning:'保留我改的释义'}});
  state=reduce(state,{type:'edit',card:{id:original.id,meaning:'我自己的意思'}});
  state=reduce(state,{type:'familiar',id:b.id,value:true});
  state=reduce(state,{type:'delete',id:get(state,'tailor').id});
  state=reduce(state,{type:'rate',id:c.id,grade:3});
  const round=mark({mode:'learn',deck:book.deck,position:0,total:2,items:[c,d].map(x=>({id:x.id,retry:false})),answers:[]},state,3);
  const old={...state,cards:state.cards.map(card=>card.id===e.id?{...card,inNotebook:true}:card)};
  const after=reduce(old,{type:'upgradeReading',protectedIds:round.items.map(x=>x.id)});
  for (const card of [a,b,c,d,e,original]) assert.deepEqual(get(after,card.word),get(old,card.word));
  assert.equal(get(after,f.word),undefined);
  assert.equal(get(after,'tailor'),undefined);
  assert.equal(get(after,add.word),undefined);
  assert.equal(get(after,add.word.toUpperCase()).meaning,'自定');
  assert.equal(after.homeDeck,'我的生词');
  assert.deepEqual(hydrate(after).events,old.events);
  assert.equal(restoreRound(after,{...round,revision:after.revision}).pending.id,c.id);
  assert.equal(reduce(after,{type:'undo',id:c.id}).events.length,0);
});
test('every added word has cross-paper evidence, pronunciation and complete contexts; exclusions stay out',()=>{
  const state=initialState();
  const words=new Set(state.cards.map(c=>c.word));
  assert.equal(words.size,3039);
  assert.equal(new Set(state.cards.map(c=>c.id)).size,words.size);
  assert.deepEqual(new Set(book.studyOrder),words);
  assert.equal(edition.additions.length,130);
  for(const word of ['evaluate','distinguish','preserve','negotiate',...Object.keys(edition.retired)]) assert.ok(!words.has(word));
  for(const row of edition.additions){
    assert.ok(new Set(row.papers).size>=2 && row.papers.every(i=>base.paperIndex[i]));
    assert.ok(row.papers.some(i=>!row.choicesOnly?.includes(i)));
    assert.ok(/^\/.+\/$/.test(row.phonetic));
    for(const pair of readingExamples(get(state,row.word))){
      assert.ok(pair.zh && pair.usage && pair.en.length>35,row.word);
      assert.ok(pair.en.match(/[A-Za-z]+/g).some(t=>isTarget(t,row.word)),row.word);
    }
  }
});
test('context notes belong to the headword and sentence; edits and regional spellings are respected',async()=>{
  const state=initialState();
  const match=w=>studyExamples(get(state,w)).find(r=>r.en.startsWith('The king, convinced'));
  assert.match(match('convince').sense,/信服/);
  assert.match(match('tailor').sense,/裁缝/);
  assert.match(studyExamples(get(state,'concrete'))[0].sense,/具体/);
  assert.equal(studyExamples({...get(state,'concrete'),meaning:'自定'})[0].sense,undefined);
  assert.match(studyExamples(get(state,'compound'))[1].sense,/化合物/);
  const saved=notebookIndex(state.cards,state.homeDeck);
  for(const [variant,word] of [['prioritise','prioritize'],['optimise','optimize'],['sceptical','skeptical']]){
    assert.ok(isTarget(variant,word));
    assert.equal(saved({word:variant}).id,get(state,word).id);
    assert.equal((await lookup(variant,state.cards)).word,word);
    assert.equal(reduce(state,{type:'addFromSearch',token:variant,card:{word:variant,meaning:'重复'},deck:book.deck}),state);
  }
});
