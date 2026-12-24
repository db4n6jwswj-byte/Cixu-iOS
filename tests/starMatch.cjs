'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {starsFor,mapsFor,traceTo,initialSky,chooseStar,retrySky,skyRound}=require('../src/starMatch');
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
test('retrace only mistaken pairs, keeping the chosen distractors and original non-contiguous card IDs',()=>{
  const stars=starsFor(cards.slice(0,12));
  let game={...initialSky(),seed:0};
  assert.equal(retrySky(game),game);
  const {maps}=skyRound(stars,game),expected=[];
  for(const page of [1,2]){
    const [a,b]=maps[page].left;
    expected.push([a.n,b.n]);
    game=chooseStar({...game,page,pick:null},{n:a.n,side:page%2});
    game=chooseStar(game,{n:b.n,side:1-page%2});
    game=chooseStar(game,{n:b.n,side:1-page%2});
  }
  const again=retrySky({...game,done:true});
  const retry=skyRound(stars,again);
  assert.equal(retry.entries.length,4);
  assert.equal(retry.maps.length,2);
  assert.deepEqual(again.miss,[]);
  assert.deepEqual(again.lit,[]);
  retry.maps.forEach((m,i)=>{
    assert.deepEqual(new Set(m.left.map(r=>r.n)),new Set(expected[i]));
    assert.ok(m.left.every(r=>r.card===stars[r.n].card));
  });
  assert.equal(retrySky({...again,done:true}).seed,again.seed);
  assert.equal(skyRound(stars,{...initialSky(),seed:2}).entries.length,12);
});
