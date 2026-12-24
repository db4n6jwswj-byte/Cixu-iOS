'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const {initialState}=require('../src/model');
const {guideFor,guideExamples,studyRecord}=require('../src/readingGuide');
const {phraseForLabel,phrasesFor,phraseMatches,phraseExact,spokenSense}=require('../src/phraseGuide');
const {cardPhonetic}=require('../src/ipa');
const original=Module._load;
let dict;
try{
  Module._load=function(name,...args){return name==='./dictionaryDb'?{}:original.call(this,name,...args)};
  dict=require('../src/dictionary');
}finally{Module._load=original;}

test('every stock word has stable bilingual phrases and every English example tag has a gloss',()=>{
  const cards=initialState().cards;
  assert.equal(cards.length,3039);
  const untouched=JSON.stringify(cards);
  const tags=new Set();
  for(const card of cards){
    const pairs=phrasesFor(card.word);
    assert.ok(pairs.length>=2,card.word);
    assert.equal(new Set(pairs.map(([en])=>en)).size,pairs.length);
    for(const [en,zh] of pairs){
      assert.match(en,/[a-z]/i);
      assert.match(zh,/\p{Script=Han}/u);
    }
    assert.deepEqual(pairs.slice(0,2),guideFor(card.word).patterns.slice(0,2));
    for(const detail of [false,true]){
      const base=detail?dict.readingExamples(card):dict.studyExamples(card);
      for(const row of guideExamples(card,base,detail)){
        if(!row.usage||!/[a-z]/i.test(row.usage)||/\p{Script=Han}/u.test(row.usage))continue;
        tags.add(row.usage);
        const [en,zh]=phraseForLabel(row.usage)||[];
        assert.ok(en&&/\p{Script=Han}/u.test(zh),card.word+' '+row.usage);
      }
    }
  }
  assert.ok(tags.size>1100);
  assert.equal(JSON.stringify(cards),untouched);
});

test('bilingual labels are preserved, inflected heads fall back, placeholder queries rank useful matches first',()=>{
  assert.equal(phraseForLabel('take off · 起飞'),null);
  assert.equal(phraseForLabel('constructor'),null);
  assert.ok(phrasesFor('witnessed','witness').some(([en,zh])=>en==='witness an event'&&zh==='目击事件'));
  assert.ok(phrasesFor('give').some(([en,zh])=>en==='give up'&&zh.includes('放弃')));
  assert.match(phraseMatches('Lies in')[0][1],/在于/);
  assert.equal(phraseMatches('turn the lights off')[0][0],'turn off');
  assert.match(phraseMatches('cut me some slack')[0][1],/宽容/);
  assert.ok(phraseMatches('放弃').some(([en])=>en==='give up'));
  assert.equal(phraseExact('give'),null);
  assert.equal(phraseExact("  TAKE   OFF ")[0],'take off');
  assert.equal(phraseMatches('it '.repeat(1000)).length,0);
  assert.match(spokenSense('slay')[0],/惊艳/);
  assert.equal(spokenSense('__proto__'),null);
});

test('a corrected school transcription is display-only and only applies to the original field',()=>{
  const stock=studyRecord('restore');
  assert.equal(cardPhonetic(stock),'/rɪˈstɔː/');
  assert.equal(cardPhonetic({...stock,phonetic:'my IPA'}),'my IPA');
  assert.equal(cardPhonetic({...stock,id:'my-card'}),stock.phonetic);
});
