'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {studySwipe}=require('../src/studySwipe');

test('one detent over a noisy threshold, left and right on small and large screens',()=>{
  for(const width of [320,393,730]) for(const side of [-1,1]) {
    const swipe=studySwipe(width);
    const limit=Math.min(60,Math.max(42,width*.132));
    const trail=[12,limit-3,limit+1,limit-1,limit+2,limit-2,limit+4].map(n=>swipe.move(n*side,4));
    assert.deepEqual(trail.map(x=>x.detent),[false,false,true,false,false,false,false]);
    assert.ok(trail[0].position*side>0);
    assert.ok(trail.every(x=>Math.abs(x.position)<1));
    assert.equal(swipe.finish((limit+4)*side,4,0),side);
    assert.equal(swipe.finish((limit+4)*side,4,0),0);
  }
});

test('reversing the thumb, returning to the centre or adding a finger cancels the grade',()=>{
  const back=studySwipe(390);
  assert.ok(back.move(90,4).detent);
  assert.equal(back.finish(65,5,0),0);
  const fast=studySwipe(390);
  fast.move(66,4);
  assert.equal(fast.finish(63,4,-.75),0);
  const centre=studySwipe(390);
  centre.move(54,1);
  centre.move(8,1);
  assert.equal(centre.finish(-25,1,-.9),0);
  const two=studySwipe(390);
  two.move(-32,6);
  two.move(-52,6,2);
  assert.equal(two.move(-75,6).detent,false);
  assert.equal(two.finish(-90,6,-1),0);
});

test('deliberate flicks work but tiny movements and vertical scrolls never grade',()=>{
  for (const side of [-1,1]){
    assert.equal(studySwipe(390).finish(side*28,4,side*.8),side);
    assert.equal(studySwipe(390).finish(side*28,4,0),0);
    assert.equal(studySwipe(390).finish(side*18,1,side*2),0);
    assert.equal(studySwipe(390).finish(side*70,68,side*.6),0);
    assert.equal(studySwipe(390).finish(side*27,2,side*Infinity),0);
    assert.equal(studySwipe(390).finish(side*44,NaN,0),0);
  }
});
