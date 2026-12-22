'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {newDrag,trackDrag,settleDrag}=require('../src/pickerDrag');
const {palette}=require('../src/appearance');
const {rowPronunciation}=require('../src/libraryData');

function luminance(color) {
  const [r,g,b]=color.slice(1).match(/../g).map(value=>parseInt(value,16)/255)
    .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b) {
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

test('both glass palettes have readable text on paper and prominent actions',()=>{
  for (const dark of [false,true]) {
    const t=palette(dark);
    for (const foreground of [t.ink,t.muted,t.accent]) assert.ok(contrast(t.paper,foreground)>=4.5,foreground);
    assert.ok(contrast(t.accent,t.buttonInk)>=4.5,'button');
  }
});

test('picker tracks the lens, resists boundary jitter, respects reversal and clamps a flick',()=>{
  const d=newDrag(300,6,2,125);
  const first=trackDrag(d,12);
  assert.ok(!first.tick&&first.x>100);
  assert.ok(!trackDrag(d,25).tick);
  assert.ok(trackDrag(d,30).tick);
  assert.equal(d.index,3);
  assert.equal(trackDrag(d,24).tick,false);
  assert.equal(trackDrag(d,20).tick,true);
  assert.equal(settleDrag(d,0,2),2);
  assert.equal(settleDrag(newDrag(300,6,2,125),500,2),5);
  assert.equal(settleDrag(newDrag(300,6,5,275),-480,5),0);
  assert.equal(settleDrag(newDrag(300,4,1,112),27,1),2);
  assert.equal(settleDrag(newDrag(300,4,1,112),4,1),1);
});

test('library preserves headwords on narrow screens and never duplicates phonetic slashes',()=>{
  const card={word:'lion',phonetic:'ˈlaɪən'};
  assert.equal(rowPronunciation(card,250),'/ˈlaɪən/');
  assert.equal(rowPronunciation({...card,phonetic:'/li/'},250),'/li/');
  assert.equal(rowPronunciation({...card,phonetic:'[li]'},250),'[li]');
  assert.equal(rowPronunciation({...card,word:'a very long custom expression'},215),'');
  assert.equal(rowPronunciation(card,0),'');
  assert.equal(rowPronunciation({...card,phonetic:'x\ny'},250),'');
});
