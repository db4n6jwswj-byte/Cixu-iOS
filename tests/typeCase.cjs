'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {proof,prefix,tip,solved}=require('../src/typeCase');

test('all shipped cards have a shuffled solution, including repeated letters',()=>{
  const cards=require('../src/model').initialState().cards;
  const pages=cards.map(card=>proof(card)).filter(Boolean);
  assert.equal(pages.length,cards.length);
  for(const page of pages){
    assert.notDeepEqual(page.letters,page.tray);
    const chosen=solved(page);
    assert.equal(prefix(page,chosen),page.letters.length);
    assert.equal(new Set(chosen).size,page.tray.length);
    assert.equal(page.layout.map(k=>typeof k==='number'?page.tray[chosen[k]]:k).join(''),page.word.toLowerCase());
  }
});
test('fixed punctuation, mixed case, long words and an explicit answer in the gloss',()=>{
  const page=proof({word:"Re-enter café",meaning:"RE-ENTER CAFÉ 重新进入咖啡馆"},()=>.9999999);
  assert.equal(page.clue,'____ 重新进入咖啡馆');
  assert.notDeepEqual(page.tray,page.letters);
  assert.ok(page.layout.includes('-')&&page.layout.includes(' '));
  assert.ok(proof({word:'counterrevolutionaries'}).tray.length<=16);
  assert.equal(proof({word:'aa'}),null);
  assert.equal(proof({word:'---'}),null);
  assert.equal(proof({word:'I'}),null);
  assert.equal(proof({word:'a'.repeat(130)}),null);
});
test('a hint keeps what is right and puts the first wrong letter in its place',()=>{
  const page=proof({word:'press'});
  const wrong=page.tray.map((_,i)=>i);
  const good=prefix(page,wrong);
  assert.ok(good<page.letters.length);
  const next=tip(page,wrong);
  assert.deepEqual(next.slice(0,good),wrong.slice(0,good));
  assert.equal(prefix(page,next),good+1);
});
