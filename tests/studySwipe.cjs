'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {studySwipe,studyDelta,studyPreview}=require('../src/studySwipe');

test('coalesced release coordinates can finish a swipe or undo it before grading',()=>{
  const origin={pageX:162,pageY:401,identifier:7};
  for(const side of [-1,1]){
    for(const [last,end,grade] of [[12,69,side],[69,8,0]]){
      const swipe=studySwipe(393);
      swipe.move(last*side,0);
      const event={pageX:162+last*side,pageY:400,changedTouches:[{identifier:7,pageX:162+end*side,pageY:404}]};
      const {dx,dy}=studyDelta(origin,event,last*side,0);
      assert.equal(dy,3);
      assert.equal(swipe.finish(dx,dy,0),grade);
    }
  }
  assert.deepEqual(studyDelta(origin,{},6,7),{dx:6,dy:7});
  assert.deepEqual(studyDelta(origin,{pageX:266,pageY:401,identifier:5},6,7),{dx:6,dy:7});
});

test('re-grabbing an unfinished spring preserves its frame without inheriting its grade',()=>{
  for(const from of [-.89,-.2,0,.32,.95]){
    assert.equal(studyPreview(0,from),from);
    for(const side of [-1,1]){
      const swipe=studySwipe(393);
      const points=[12,16,18].map(dx=>studyPreview(swipe.move(dx*side,3).position,from));
      assert.ok(points.every((p,i)=>Math.abs(p)<=1&&(p-(i?points[i-1]:from))*side>=0));
      assert.equal(swipe.finish(18*side,3,0),0);
    }
  }
});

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

test('the first clear direction owns the gesture through finger lift',()=>{
  for (const side of [-1,1]) {
    const swipe=studySwipe(390);
    assert.equal(swipe.capture(2,-3),false);
    assert.equal(swipe.capture(side*12,2),true);
    assert.ok(swipe.move(side*60,4).detent);
    assert.equal(swipe.move(side*61,89).detent,false);
    assert.equal(swipe.finish(side*63,105,0),side);
    const read=studySwipe(390);
    assert.equal(read.capture(2,-9),false);
    assert.equal(read.capture(side*30,-10),false);
    assert.deepEqual(read.move(side*81,-14),{position:0,detent:false});
    assert.equal(read.finish(side*90,-13,side),0);
    const back=studySwipe(390);
    assert.ok(back.move(side*70,0).detent);
    assert.equal(back.finish(side*10,110,0),0);
    const diagonal=studySwipe(390);
    assert.equal(diagonal.capture(side*11,8),false);
    assert.equal(diagonal.finish(side*70,50,side),0);
  }
});
