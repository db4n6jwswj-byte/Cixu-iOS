'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {proof,prefix,tip,round,act,correction}=require('../src/typeCase');

test('all shipped cards have a shuffled solution, including repeated letters',()=>{
  const cards=require('../src/model').initialState().cards;
  const pages=round(cards).pages;
  assert.equal(pages.length,cards.length);
  for(const page of pages){
    assert.notDeepEqual(page.letters,page.tray);
    let chosen=[];
    for(let i=0;i<page.letters.length;i++)chosen=tip(page,chosen);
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
  assert.equal(round([{word:'I'},{word:'text'},{word:'a'.repeat(130)}]).skipped,2);
});
test('a proof must be checked, hints repair the first error, retries are local',()=>{
  const cards=Object.freeze([Object.freeze({word:'press'}),Object.freeze({word:'letter'})]);
  let book=round(cards);
  assert.equal(act(book,'check'),book);
  book=act(book,0);
  assert.equal(act(book,0),book);
  assert.deepEqual(act(book,'undo').order,[]);
  for(let i=1;i<5;i++)book=act(book,i);
  book=act(book,'check');
  assert.equal(book.state,'wrong');
  book=act(book,'hint');
  assert.equal(prefix(book.pages[0],book.order),book.order.length);
  for(let i=0;i<5;i++)book=act(book,'hint');
  book=act(book,'check');
  assert.equal(book.state,'printed');
  assert.equal(book.index,0);
  assert.equal(act(book,'undo'),book);
  book=act(book,'next');
  for(const k of book.pages[1].letters){
    const slot=book.pages[1].tray.findIndex((s,i)=>s===k&&!book.order.includes(i));
    book=act(book,slot);
  }
  book=act(act(book,'check'),'next');
  assert.deepEqual(book.missed,[0]);
  assert.equal(round(cards,book.missed).pages[0].word,'press');
  assert.equal(act(book,'next'),book);
});
test('correction repairs transpositions without disturbing already correct duplicates or auto-submitting',()=>{
  const cards=[{word:'letter'},{word:'Re-entry'},{word:'counterrevolutionaries'}];
  for(const page of round(cards).pages){
    let book={pages:[page],index:0,order:page.tray.map((_,i)=>i),missed:[],state:'set'};
    assert.equal(act(book,'swap'),book);
    book=act(book,'check');
    assert.equal(book.state,'wrong');
    for(let k=0;k<page.letters.length&&book.state==='wrong';k++){
      const before=book.order.slice(),[i,j]=correction(page,before);
      book=act(book,'swap');
      assert.equal(book.order[i],before[j]);
      assert.equal(book.order[j],before[i]);
      assert.ok(prefix(page,book.order)>prefix(page,before));
      assert.equal(new Set(book.order).size,page.letters.length);
      before.forEach((tile,n)=>{
        if(page.tray[tile]===page.letters[n])assert.equal(book.order[n],tile);
      });
    }
    assert.equal(book.state,'corrected');
    assert.equal(correction(page,book.order),null);
    assert.deepEqual(book.missed,[page.id]);
    assert.equal(act(book,'check').state,'printed');
  }
});
