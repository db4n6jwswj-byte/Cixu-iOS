'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {festivals}=require('../src/festivalPolicy');
const {getLetter}=require('../src/festivalLetters');

test('every festival opens and reopens at 1/6, even after reading the last word',()=>{
  for(const {id} of festivals){
    const opening=getLetter(id);
    assert.equal(opening.index,0,id);
    assert.deepEqual(opening,getLetter(id,0));
    assert.equal(getLetter(id,opening.total-1).index,5);
    assert.deepEqual(getLetter(id),opening);
  }
});

test('each festival has six bilingual letters and reversible page turns',()=>{
  const words=new Set(),titles=new Set();
  for(const {id} of festivals){
    const first=getLetter(id,0);
    titles.add(first.title);
    assert.equal(first.total,6);
    for(let i=0;i<first.total;i++){
      const letter=getLetter(id,i);
      assert.equal(letter.index,i);
      assert.deepEqual(getLetter(id,i-first.total),letter);
      assert.deepEqual(getLetter(id,i+first.total*18),letter);
      assert.ok(!words.has(letter.word));
      words.add(letter.word);
      assert.match(letter.pos,/^(?:n|v|adj)\.$/);
      assert.match(letter.translation,/[\u3400-\u9fff]。$/);
      assert.ok(letter.meaning&&letter.translation.length<=19&&letter.sentence.length<=48);
      assert.equal(letter.sentence,letter.before+letter.highlight+letter.after);
      assert.equal(letter.sentence.split(letter.highlight).length,2);
      assert.ok(!/[{}_]/.test(letter.sentence));
    }
    assert.deepEqual(getLetter(id,-1),getLetter(id,5));
  }
  assert.equal(words.size,festivals.length*6);
  assert.equal(titles.size,festivals.length);
});
test('the answer and its inflected form disappear together, independently of translation',()=>{
  assert.equal(getLetter('spring',2).word,'linger');
  assert.equal(getLetter('spring',2).highlight,'lingered');
  for(const {id} of festivals)for(let i=0;i<6;i++){
    const full=getLetter(id,i);
    for(const translated of [true,false]){
      const hidden=getLetter(id,i,true,translated);
      assert.equal(hidden.word,'____');
      assert.equal(hidden.sentence,full.before+'____'+full.after);
      for(const spelling of [full.word,full.highlight]){
        assert.ok(!Object.values(hidden).some(v=>typeof v==='string'&&v.toLowerCase().includes(spelling)));
      }
      assert.equal(hidden.translation,translated?full.translation:'');
      assert.equal(hidden.meaning,translated?full.meaning:'');
      const visible=getLetter(id,i,false,translated);
      assert.equal(visible.sentence,full.sentence);
      assert.equal(visible.translation,hidden.translation);
    }
  }
});
