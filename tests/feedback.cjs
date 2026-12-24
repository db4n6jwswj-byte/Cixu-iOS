'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createFeedback,normalizedMode,modes,defaultMode,ratingCue,samples}=require('../src/feedbackPolicy');

function device() {
  let time=0,active=true;
  const calls=[];
  const driver={
    selectionAsync:()=>{calls.push('selection');},
    impactAsync:style=>{calls.push('impact/'+style);},
    notificationAsync:result=>{calls.push('notification/'+result);},
  };
  const engine=createFeedback(driver,()=>active,()=>time);
  return {...engine,calls,driver,advance:ms=>{time+=ms;},foreground:value=>{active=value;}};
}

test('feedback uses the saved mode, falling back to the default for unknown preferences',()=>{
  assert.equal(defaultMode,'distinct');
  for(const value of [null,undefined,true,'vibrate','toString',42])assert.equal(normalizedMode(value),defaultMode);
  const expected={
    off:[],
    gentle:['selection','selection','selection','impact/soft','impact/light','selection','selection','selection','impact/light'],
    standard:['selection','selection','impact/light','selection','impact/light','impact/soft','impact/medium',
      'impact/light','impact/soft','impact/light','impact/medium'],
    distinct:['selection','impact/light','impact/medium','impact/light','impact/rigid','impact/soft','impact/heavy',
      'impact/medium','impact/medium','impact/rigid','notification/success'],
  };
  assert.deepEqual(modes.map(m=>m.id),Object.keys(expected));
  for(const {id} of modes){
    const d=device();
    assert.equal(normalizedMode(id),id);
    d.configure(id);
    assert.deepEqual(d.calls,[]);
    for(const event of ['select','detent','start','next','know','miss','familiar','change','undo','save','complete']){
      d.play(event);
      d.advance(500);
    }
    assert.deepEqual(d.calls,expected[id],id);
  }
});

test('the final ordinary rating stays distinct from completion and a familiar mark can end the group',()=>{
  for(const last of [true,false]){
    assert.equal(ratingCue(3,false,last),'know');
    assert.equal(ratingCue(1,false,last),'miss');
    assert.equal(ratingCue(0,false,last),last?'complete':'familiar');
    for(const grade of [1,3])assert.equal(ratingCue(grade,true,last),'change');
  }
});

test('one swipe makes one pulse on quick release, with separate feedback after a long hold',()=>{
  for(const event of ['know','miss','select']){
    const d=device();
    d.play('detent');
    d.advance(24);
    d.play('detent');
    d.advance(70);
    d.play(event);
    assert.deepEqual(d.calls,['impact/light']);
    d.advance(130);
    d.play(event);
    assert.equal(d.calls.length,2);
    d.advance(22);
    d.play(event);
    assert.equal(d.calls.length,2);
  }
});

test('completion has room to finish and a later tap can start the next group',()=>{
  const d=device();
  d.play('know');
  d.advance(110);
  d.play('complete');
  d.advance(135);
  d.play('start');
  assert.deepEqual(d.calls,['impact/rigid','notification/success']);
  d.advance(150);
  d.play('start');
  assert.equal(d.calls.at(-1),'impact/medium');
});

test('previews are opt-in, obey mute and do not fire again for the selected mode',()=>{
  const d=device();
  d.configure('standard');
  d.configure('standard',true);
  d.configure('off',true);
  d.play('complete',true);
  assert.deepEqual(d.calls,[]);
  d.configure('gentle',true);
  assert.deepEqual(d.calls,['selection']);
  d.advance(1000);
  d.configure('gentle',true);
  assert.deepEqual(d.calls,['selection']);
  d.configure('distinct',false);
  for(const sample of samples){
    d.play(sample,true);
    d.advance(160);
  }
  assert.deepEqual(d.calls,['selection','impact/rigid','impact/soft','notification/success']);
});

test('background events and unknown cues never play or consume a subsequent real tap',()=>{
  const d=device();
  d.foreground(false);
  d.play('know');
  d.configure('standard',true);
  d.play('complete',true);
  d.foreground(true);
  d.play('constructor');
  d.play('__proto__');
  d.play('invalid');
  assert.deepEqual(d.calls,[]);
  d.play();
  assert.deepEqual(d.calls,['selection']);
});

test('missing, throwing and rejected drivers do not block interactions or leak failures',async()=>{
  const d=device();
  delete d.driver.selectionAsync;
  d.driver.impactAsync=()=>{throw new Error('unavailable');};
  d.driver.notificationAsync=()=>Promise.reject(new Error('no haptic engine'));
  for(const event of ['select','know','complete']){
    assert.doesNotThrow(()=>d.play(event));
    d.advance(500);
  }
  await new Promise(resolve=>setImmediate(resolve));
  d.driver.selectionAsync=()=>Promise.resolve(d.calls.push('ok'));
  d.play();
  assert.deepEqual(d.calls,['ok']);
});
