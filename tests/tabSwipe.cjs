'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createAxisLock,observeTouchAxis}=require('../src/gestureAxis');
const {createTabTouch,gestureStart,trackSwipe,releasedTab,lookupDistance,cancelHomePress}=require('../src/tabSwipe');
const {lookupDrag,moveLookup,releaseLookup}=require('../src/lookupGesture');

const screen={width:393,height:852,top:59,bottom:34,route:1,count:4};
function start({x=176,y=438,dx=-12,dy=0,touches=1,...options}={},attempt=undefined) {
  const g={x0:0,y0:0,moveX:x+dx,moveY:y+dy,dx,dy,numberActiveTouches:touches};
  return gestureStart(g,{...screen,...options},attempt);
}
function move(drag,dx,vx,time,dy=0,touches=1) {
  return trackSwipe(drag,{moveX:drag.x+dx,moveY:drag.y+dy,vx,numberActiveTouches:touches},time);
}

test('gesture capture honors the real pre-grant origin, the dock and the controls',()=>{
  for(const input of [
    {x:4,dx:38},{x:390},{y:780},{y:800,dx:0,dy:32,route:0},
    {route:3,y:443},{route:2,y:300},{route:1,y:170},{route:0,y:614},
    {route:0,dx:24},{route:3,dx:-24,y:74},{touches:2},{reader:true},
    {dx:24,dy:20},{dy:-21,dx:0},
  ])assert.equal(start(input),null,JSON.stringify(input));
  assert.equal(start({route:3,dx:25,y:81}).axis,'x');
  assert.equal(start({route:3,dx:25,x:21}).axis,'x');
  assert.equal(start({route:0}),null);
});

test('vertical lookup keeps the distance traveled before the responder grant',()=>{
  for(const route of [0,1,2,3]) {
    const drag=start({y:110,dx:2,dy:31,route});
    assert.equal(drag.axis,'y');
    assert.equal(drag.initialY,31);
  }
  for(const y of [110,350,700])assert.equal(start({route:0,y,dx:0,dy:25}).axis,'y');
  for(const route of [1,2,3])assert.equal(start({route,dx:0,dy:25}),null);
});

test('native lookup includes coalesced touch-up and rejects a sideways start with a late downward arc',()=>{
  const p=(dx,dy,ms)=>({pageX:177+dx,pageY:87+dy,timestamp:ms,identifier:1});
  const g={numberActiveTouches:1,dx:0,dy:0,vy:0};
  for(const route of [0,1,2,3]){
    const contact=createTabTouch(()=>{}),page={...screen,route};
    contact.begin(g,p(0,0,1000));
    const first=contact.sample(p(2,12,1016),g);
    const drag=gestureStart(first,page,contact.attempt);
    assert.equal(drag.axis,'y');
    assert.equal(lookupDistance(drag,first),12);
    assert.equal(lookupDistance(drag,contact.sample(p(1,34,1032),g)),34);
    const lift=contact.sample({touches:[],changedTouches:[p(1,80,1048)]},g,true);
    assert.equal(lookupDistance(drag,lift),80);
    contact.begin(g,p(0,0,1200));
    const sideways=contact.sample(p(-14,2,1216),g);
    contact.observe(sideways,page);
    gestureStart(sideways,page,contact.attempt);
    const arc=contact.sample(p(-8,100,1232),g);
    assert.notEqual(gestureStart(arc,page,contact.attempt)?.axis,'y');
  }
});

test('home only accepts single-finger downward pulls and stays fixed at every horizontal speed',()=>{
  for(const dx of [-295,-96,-12,0,22,174,310]){
    for(const dy of [-180,-12,0,5])assert.equal(start({route:0,dx,dy}),null);
  }
  for(const params of [{touches:2},{reader:true},{y:780},{dx:85,dy:90}]){
    assert.equal(start({route:0,dx:0,dy:90,...params}),null);
  }
  for(const [dx,dy] of [[-25,1],[23,21],[0,-15]]){
    const attempt={blocked:false};
    assert.equal(start({route:0,dx,dy},attempt),null);
    assert.equal(start({route:0,dx:3,dy:90},attempt),null);
    assert.equal(start({route:0,dx:3,dy:90}).axis,'y');
  }
});

test('a rejected drag inside an artwork cancels the press but leaves taps, VoiceOver and the dock alone',()=>{
  const home={...screen,route:0},attempt={blocked:false};
  const g={numberActiveTouches:1,moveY:504,dy:0,moveX:142,dx:3};
  assert.equal(gestureStart(g,home,attempt),null);
  assert.equal(cancelHomePress(g,home,attempt),false);
  g.dx=60;
  assert.equal(gestureStart(g,home,attempt),null);
  assert.equal(cancelHomePress(g,home,attempt),true);
  assert.equal(cancelHomePress(g,screen,attempt),false);
  assert.equal(cancelHomePress(g,{...home,reader:true},attempt),false);
  assert.equal(cancelHomePress({...g,moveY:800},home,attempt),false);
  assert.equal(cancelHomePress({...g,numberActiveTouches:2},home,attempt),false);
});

test('an initial vertical move may be reversed or cancelled without handing off to a tab',()=>{
  const drag=start({route:0,dx:3,dy:19});
  assert.equal(lookupDistance(drag,{dx:0,dy:0}),19);
  assert.equal(lookupDistance(drag,{dx:-90,dy:75}),null);
  const pull=lookupDrag(false,118);
  pull.start=0;
  const advance=lookupDistance(drag,{dx:3,dy:64});
  moveLookup(pull,advance);
  assert.equal(releaseLookup({...pull},advance,0).commit,true);
  const retreat=lookupDistance(drag,{dx:-1,dy:-16});
  assert.equal(releaseLookup(pull,retreat,-.45).commit,false);
});

test('swipes on the other three tabs still include a return to home',()=>{
  for(const [route,dx,target] of [[1,41,0],[1,-41,2],[2,41,1],[2,-41,3],[3,41,2]]){
    const drag=start({route,dx,x:22,y:490});
    assert.equal(drag.axis,'x');
    move(drag,dx,Math.sign(dx)*.3,42);
    assert.equal(releasedTab(drag,54),target);
  }
});

test('one detent across threshold jitter, including after a tentative pullback',()=>{
  const drag=start();
  const ticks=[-12,-21,-30,-28,-31,-25,-10,-28,-33].map((dx,i)=>move(drag,dx,-.1,5*i).tick);
  assert.deepEqual(ticks,[false,false,true,false,false,false,false,false,false]);
  assert.equal(releasedTab(drag,45),2);
  move(drag,-24,.06,48);
  assert.equal(releasedTab(drag,66),2);
  move(drag,-11,.16,71);
  assert.equal(releasedTab(drag,82),1);
});

test('fast short flicks select once, stale velocity and deliberate reversal cancel',()=>{
  const drag=start();
  assert.equal(move(drag,-17,-.8,40).tick,false);
  assert.equal(releasedTab(drag,57),2);
  assert.equal(releasedTab(drag,204),1);
  assert.equal(move(drag,-68,-.9,281).tick,true);
  assert.equal(releasedTab(drag,300),2);
  move(drag,-50,.36,316);
  assert.equal(releasedTab(drag,325),1);
  assert.equal(move(drag,42,.55,378).tick,false);
  assert.equal(releasedTab(drag,395),0);
});

test('rapid tab reversals resolve the last touch point and leave native dock gestures alone',()=>{
  for(const side of [-1,1]){
    const drag=start({route:2,y:482,dx:side*12});
    move(drag,side*56,side*.67,50);
    assert.equal(releasedTab(drag,61,drag.x+side*55),2-side);
    assert.equal(releasedTab(drag,61,drag.x+side*6),2);
    assert.equal(releasedTab(drag,61,drag.x-side*33),2+side);
    assert.equal(releasedTab(drag,61,drag.x-side*16),2+side);
    assert.equal(releasedTab(drag,241,drag.x-side*16),2);
    assert.equal(releasedTab(drag,61),2-side);
    const native=[];
    const touch=createTabTouch((...event)=>native.push(event));
    const g={numberActiveTouches:1,dx:side*24,dy:1,moveX:175+side*24,moveY:780};
    touch.begin(g);
    touch.observe(g,screen);
    assert.equal(gestureStart(g,screen,touch.attempt),null);
    touch.release();
    assert.deepEqual(native,[]);
  }
});

test('empty iOS lift samples and a repeated starting point cannot reverse a committed tab swipe',()=>{
  for(const side of [-1,1]){
    const drag=start({dx:side*12});
    assert.equal(move(drag,side*55,side*.65,74).tick,true);
    for(const [x,y] of [[0,0],[drag.x,drag.y],[drag.x+.1,drag.y-.1]]){
      assert.equal(releasedTab(drag,86,x,y),1-side);
    }
    // Real screen-edge data has a Y value. A different Y at the starting
    // X, or returning after a pause, is still a valid reversal.
    assert.equal(releasedTab(drag,86,0,drag.y),2);
    assert.equal(releasedTab(drag,86,drag.x,drag.y+5),1);
    assert.equal(releasedTab(drag,190,drag.x,drag.y),1);
    move(drag,side*44,side*-.12,100);
    assert.equal(releasedTab(drag,110,drag.x,drag.y),1);
  }
});

test('a bad touch-up preserves actual flick speed without arming a short ordinary drag',()=>{
  for(const side of [-1,1]){
    const drag=start({dx:side*10});
    move(drag,side*18,side*.21,60);
    assert.equal(releasedTab(drag,70,0,0),1);
    assert.equal(releasedTab(drag,70,drag.x,drag.y),1);
    move(drag,side*20,side*.64,74);
    assert.equal(releasedTab(drag,81,drag.x,drag.y),1-side);
    assert.equal(releasedTab(drag,210,0,0),1);
  }
});

test('iOS content keeps sub-point movement and never reanimates a finger-down reversal',()=>{
  const ts=require('typescript'),fs=require('node:fs');
  const file=require.resolve('../src/TabMotion.ios.js');
  const js=ts.transpile(fs.readFileSync(file,'utf8'),{target:ts.ScriptTarget.ES2022,
    module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,allowJs:true},'TabMotion.tsx');
  const channels={current:[]};
  let state=null,cleanup;
  const deps={
    react:{__esModule:true,default:{createElement:(_,props)=>props.modifiers},createContext:()=>channels,
      useContext:x=>x,useState:()=>[state,v=>{state=v;}],useLayoutEffect:fn=>{cleanup=fn();}},
    'react-native':{PixelRatio:{roundToNearestPixel:x=>Math.round(x*3)/3}},
    '@expo/ui/swift-ui':{Group:'Group'},
    '@expo/ui/swift-ui/modifiers':{Animation:{linear:o=>o,smooth:o=>o},
      animation:(a,key)=>({...a,key}),offset:({x})=>x,scrollDisabled:held=>held}
  };
  const mod={};
  Function('require','exports',js)(key=>deps[key],mod);
  const render=()=>mod.MovingContent({route:1,children:null});
  render();
  for(const raw of [0,.41,.95,1.73,9.77,2.36,0,-.73,-6.41]){
    channels.current[1](raw);
    const [x,animation,locked]=render();
    assert.ok(Math.abs(x-raw)<=1/6+.0001);
    assert.equal(locked,true);
    assert.deepEqual(animation,{duration:0,key:true});
  }
  channels.current[1](null);
  const [x,animation,locked]=render();
  assert.equal(x,0);
  assert.equal(locked,false);
  assert.ok(animation.duration>0&&!animation.key);
  cleanup();
  assert.equal(channels.current[1],undefined);
});

test('damped movement ignores vertical drift after capture, and a second finger cancels',()=>{
  const drag=start({route:1});
  let offset=0;
  for(const distance of [12,21,29,130,360]) {
    const sample=move(drag,-distance,-.2,distance);
    assert.ok(sample.offset<offset&&sample.offset>=-16);
    offset=sample.offset;
  }
  assert.equal(releasedTab(drag,382),2);
  const edge=start({route:3,dx:32,y:74});
  assert.deepEqual(move(edge,-65,-.6,442),{offset:0,tick:false});
  assert.equal(releasedTab(edge,465),3);
  const arced=start();
  assert.equal(move(arced,-39,-.2,90,103).tick,true);
  assert.equal(releasedTab(arced,101),2);
  assert.equal(move(arced,-4,.1,120,-117).tick,false);
  assert.equal(releasedTab(arced,130),1);
  assert.equal(move(start(),38,.9,1,0,2),null);
});

test('the first deliberate axis survives curves and reversals until the next finger',()=>{
  const lock=createAxisLock();
  assert.equal(lock.update(2,-3),null);
  assert.equal(lock.update(6,6),null);
  assert.equal(lock.update(-8,4),'x');
  assert.equal(lock.update(0,98),'x');
  lock.reset();
  assert.equal(lock.update(2,8),'y');
  assert.equal(lock.update(-98,1),'y');
  lock.reset();
  assert.equal(lock.update(23,22),'y');
  const a={blocked:false};
  assert.equal(start({route:2,dx:-8,dy:1,y:78,x:177},a),null);
  assert.equal(start({route:2,dx:-9,dy:96,y:78,x:177},a),null);
  const b={blocked:false};
  assert.equal(start({dx:0,dy:11},b),null);
  assert.equal(start({dx:88,dy:12},b),null);
});

test('holding a native child still suspends scrolling once and cleans up without a tab turn',()=>{
  const changes=[],contact=createTabTouch((i,b)=>changes.push([i,b]));
  const g={numberActiveTouches:1,dx:21,dy:3,moveX:154,moveY:172};
  contact.begin(g);
  assert.equal(contact.observe(g,screen),'x');
  assert.equal(gestureStart(g,screen,contact.attempt),null);
  assert.equal(contact.observe({...g,dy:74},screen),'x');
  contact.release();contact.release();
  assert.deepEqual(changes,[[1,true],[1,false]]);
  for(const page of [{...screen,reader:true},{...screen,route:0}]){
    contact.begin(g);contact.observe(g,page);contact.release();
  }
  assert.equal(changes.length,2);
});

test('nested native dial and sheet ignore noise, lock once and clear on cancel or multi-touch',()=>{
  const events=[],watch=observeTouchAxis(value=>events.push(value));
  const e=(x,y,count=1)=>({nativeEvent:{touches:Array.from({length:count},(_,identifier)=>({pageX:x,pageY:y,identifier}))}});
  watch.onTouchStart(e(100,200));
  watch.onTouchMove(e(102,199));
  watch.onTouchMove(e(115,201));
  watch.onTouchMove(e(120,250));
  watch.onTouchCancel();
  watch.onTouchEnd();
  watch.onTouchStart(e(100,200));
  watch.onTouchMove(e(101,223));
  watch.onTouchStart(e(102,225,2));
  watch.onTouchMove(e(130,225));
  watch.onTouchEnd();
  assert.deepEqual(events,['x',null,'y',null]);
});

test('a clear downward start carries the first six points into search',()=>{
  for(const route of [0,1,2,3]){
    const attempt={blocked:false};
    assert.equal(start({route,y:86,dx:1,dy:4},attempt),null);
    const drag=start({route,y:86,dx:1,dy:6},attempt);
    assert.equal(drag.axis,'y');
    assert.equal(lookupDistance(drag,{dy:0,dx:0}),6);
    assert.equal(lookupDistance(drag,{dy:29,dx:3}),35);
  }
});
