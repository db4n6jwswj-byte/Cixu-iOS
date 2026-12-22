'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {gestureStart,trackSwipe,releasedTab}=require('../src/tabSwipe');

const screen={width:393,height:852,top:59,bottom:34,route:1,count:4,atTop:true};
function start({x=176,y=438,dx=-12,dy=0,touches=1,...options}={}) {
  const g={x0:0,y0:0,moveX:x+dx,moveY:y+dy,dx,dy,numberActiveTouches:touches};
  return gestureStart(g,{...screen,...options});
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
  assert.equal(start({route:0}).axis,'x');
});

test('vertical lookup keeps the distance traveled before the responder grant',()=>{
  for(const route of [0,1,2,3]) {
    const drag=start({y:110,dx:2,dy:31,route});
    assert.equal(drag.axis,'y');
    assert.equal(drag.initialY,31);
  }
  assert.equal(start({route:0,atTop:true,dx:0,dy:25}).axis,'y');
  assert.equal(start({route:0,atTop:false,dx:0,dy:25}),null);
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

test('damped movement never overflows, and vertical drift or another finger cancels',()=>{
  const drag=start({route:0});
  let offset=0;
  for(const distance of [12,21,29,130,360]) {
    const sample=move(drag,-distance,-.2,distance);
    assert.ok(sample.offset<offset&&sample.offset>=-16);
    offset=sample.offset;
  }
  assert.equal(releasedTab(drag,382),1);
  assert.deepEqual(move(drag,65,.6,442),{offset:0,tick:false});
  assert.equal(releasedTab(drag,465),0);
  assert.equal(move(start(),24,.9,1,37),null);
  assert.equal(move(start(),38,.9,1,0,2),null);
});
