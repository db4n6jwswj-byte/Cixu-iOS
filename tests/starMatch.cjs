'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {starsFor,mapsFor,traceTo,initialSky,chooseStar}=require('../src/starMatch');
const {cards}=require('../src/model').initialState();

test('observatory packs zero to twelve cards without losing a star, changing decks or creating a schedule',()=>{
  const stock=cards.slice(0,12);
  const before=JSON.stringify(stock);
  for(let i=0;i<=12;i++){
    const stars=starsFor(stock.slice(0,i));
    assert.equal(stars.length,i);
    for(const seed of [0,1,2,35,200]){
      const maps=mapsFor(stars,seed);
      assert.equal(maps.length,Math.ceil(i/4));
      const seen=new Set();
      for(const {left,right} of maps){
        assert.ok(left.length<=4&&(i===1||left.length>=2));
        assert.deepEqual(new Set(left),new Set(right));
        if(left.length>1)assert.ok(left.some((e,j)=>right[j]!==e));
        left.forEach(star=>seen.add(star.n));
      }
      assert.equal(seen.size,i);
    }
  }
  assert.equal(JSON.stringify(stock),before);
});
test('same headwords are collapsed, overlapping readings never share one sky',()=>{
  const stars=starsFor([{word:'left',meaning:'n. 左边；剩下的'},{word:' LEFT ',meaning:'左'},{word:'other',meaning:'剩下的'},{word:'another',meaning:'左边'},{word:'blank',meaning:' '}]);
  assert.equal(stars.length,3);
  assert.equal(stars[0].gloss,'左边');
  for(const seed of [0,1,9]){
    const maps=mapsFor(stars,seed);
    assert.equal(maps.find(m=>m.left.includes(stars[0])).left.length,1);
  }
});
test('pairing works in either direction and records errors only once without locking out retries',()=>{
  for(const side of [0,1]){
    const a={side,n:0},b={side:1-side,n:1};
    const game=chooseStar(initialSky(),a);
    assert.equal(chooseStar(game,a).pick,null);
    const wrong=chooseStar(chooseStar(game,b),b);
    assert.deepEqual(wrong.miss,[side]);
    assert.deepEqual(wrong.pick,a);
    const fixed=chooseStar(wrong,{...b,n:0});
    assert.deepEqual(fixed.lit,[0]);
    assert.equal(fixed.wrong,null);
    assert.equal(fixed.pick,null);
    assert.equal(chooseStar(fixed,a),fixed);
  }
});
test('line targets use live row heights and ignore a release outside the board',()=>{
  const rows=[{y:0,height:62},{y:62,height:92},{y:154,height:74}];
  assert.deepEqual([-12,0,61.9,62,151,154,227,228].map(y=>traceTo(rows,y)),[-1,0,0,1,1,2,2,-1]);
});

test('a gloss does not break inside brackets and never shows half of a note',()=>{
  for (const {word,gloss} of starsFor([{word:'outbreak',meaning:'n. （疾病、战争等的）突然爆发'},{word:'erupt',meaning:'v. (火山；怒气) 爆发，喷发'},{word:'only',meaning:'（只有注解）'}]))
    assert.equal((gloss.match(/[（(]/g)||[]).length,(gloss.match(/[）)]/g)||[]).length,word+' '+gloss);
  assert.equal(starsFor([{word:'outbreak',meaning:'n. （疾病、战争等的）突然爆发'}])[0].gloss,'（疾病/战争等的）突然爆发');
  assert.equal(starsFor([{word:'aboard',meaning:'adv. 在（船、飞机）上；登机'}])[0].gloss,'在（船/飞机）上');
  assert.equal(starsFor([{word:'scroll',meaning:'v. 滚动（scroll through 浏览）；卷'}])[0].gloss,'滚动');
});
