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
  const queue=new Map();
  const timers={
    setTimeout(fn,delay){queue.set(fn,time+delay);return fn;},
    clearTimeout(fn){queue.delete(fn);},
  };
  function advance(ms){
    time+=ms;
    for(const [fn,due] of queue){
      if(time>=due){queue.delete(fn);fn();}
    }
  }
  const engine=createFeedback(driver,()=>active,()=>time,timers);
  return {...engine,calls,driver,queue,advance,foreground:value=>{active=value;}};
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

test('an activation without touch plays one click in the saved mode, only inside the handler',()=>{
  for(const [mode,pulse] of Object.entries({off:[],gentle:['selection'],standard:['impact/light'],distinct:['impact/rigid']})){
    const d=device();
    d.configure(mode);
    assert.equal(d.press(()=>42),42);
    assert.deepEqual(d.calls,pulse);
    d.advance(500);
    d.press(()=>d.play('select'));
    d.advance(500);
    d.press(()=>d.play('next'),false);
    assert.deepEqual(d.calls,[...pulse,...pulse,...pulse]);
    d.advance(500);
    d.play('select');
    assert.deepEqual(d.calls.slice(3*pulse.length),['standard','distinct'].includes(mode)?['selection']:[]);
  }
});

test('physical keys press immediately and lift more lightly, even after a long hold',()=>{
  const styles={off:[],gentle:['impact/light','selection'],standard:['impact/medium','selection'],
    distinct:['impact/rigid','impact/light']};
  for(const [mode,pair] of Object.entries(styles)){
    const d=device();
    d.configure(mode);
    const token=d.keyDown();
    assert.deepEqual(d.calls,pair.slice(0,1));
    d.advance(3500);
    assert.deepEqual(d.calls,pair.slice(0,1));
    assert.equal(d.press(()=>42,true,token),42);
    assert.deepEqual(d.calls,pair);
    d.advance(100);
    assert.deepEqual(d.calls,pair);
  }
});

test('rapid taps commit immediately but their two tactile edges stay apart',()=>{
  const d=device();
  const token=d.keyDown();
  d.advance(8);
  let actions=0;
  d.press(()=>{actions++;d.play('next');},false,token);
  assert.equal(actions,1);
  d.advance(39);
  assert.deepEqual(d.calls,['impact/rigid']);
  d.advance(1);
  assert.deepEqual(d.calls,['impact/rigid','impact/light']);
  assert.equal(d.queue.size,0);
  d.advance(300);
  assert.equal(actions,1);
});

test('a semantic cue supplies the rebound rather than a third vibration',()=>{
  for(const cue of ['select','know','miss','start','complete','change','save','next']){
    const d=device();
    const token=d.keyDown();
    d.advance(100);
    d.press(()=>{d.play(cue);d.play('select');},false,token);
    d.advance(300);
    assert.deepEqual(d.calls,['impact/rigid',cue==='miss'?'impact/soft':'impact/light'],cue);
  }
});

test('cancel, drag takeover, rejection and a guarded action have no rebound',()=>{
  for(const cancel of [
    ()=>{},(d,token)=>d.press(()=>false,true,token),
    (d,token)=>d.press(()=>{},false,token),
    (d,token)=>assert.throws(()=>d.press(()=>{throw Error('aborted');},true,token),/aborted/),
  ]){
    const d=device();
    const token=d.keyDown();
    cancel(d,token);
    d.advance(500);
    assert.deepEqual(d.calls,['impact/rigid']);
    assert.equal(d.queue.size,0);
  }
});

test('a fresh contact, another cue, mode change, background or a stalled timer invalidates an old return',()=>{
  for(const interrupt of [
    d=>{d.keyDown();},
    d=>d.play('know'),
    d=>{d.configure('off');d.configure('distinct');},
    d=>{d.foreground(false);d.interrupt();d.foreground(true);},
    d=>d.foreground(false),
    d=>d.advance(120),
  ]){
    const d=device();
    const token=d.keyDown();
    d.advance(10);
    d.press(()=>{},true,token);
    assert.equal(d.queue.size,1);
    const callback=[...d.queue.keys()][0];
    interrupt(d);
    d.advance(40);
    // The native timer could already be queued when JS cancelled it.
    callback();
    assert.equal(d.queue.size,0);
    assert.ok(!d.calls.includes('impact/light'));
  }
  const d=device();
  d.foreground(false);
  const token=d.keyDown();
  d.foreground(true);
  d.press(()=>d.play('select'),true,token);
  assert.deepEqual(d.calls,[]);
});

test('result feedback wins, canceled or rejected actions cannot leave a click behind',()=>{
  const d=device();
  d.press(()=>false);
  d.press(()=>{},false);
  assert.throws(()=>d.press(()=>{throw Error('reject');}),/reject/);
  d.foreground(false);
  d.press(()=>{});
  d.foreground(true);
  assert.deepEqual(d.calls,[]);
  for(const cue of ['miss','know','start','complete']){
    d.press(()=>{d.play(cue);d.advance(500);});
  }
  assert.deepEqual(d.calls,['impact/soft','impact/rigid','impact/medium','notification/success']);
  d.press(()=>d.press(()=>{}));
  d.advance(30);
  d.press(()=>{});
  d.advance(150);
  d.play('select');
  assert.deepEqual(d.calls.slice(4),['impact/rigid','selection']);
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
