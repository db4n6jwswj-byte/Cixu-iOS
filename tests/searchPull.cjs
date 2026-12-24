'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {searchPull}=require('../src/searchPull');

const screen={width:393,height:852,top:59,bottom:34,route:1,count:4,atTop:true};
function start({x=176,y=438,dx=0,dy=0,touches=1,...options}={}) {
  const g={x0:0,y0:0,moveX:x+dx,moveY:y+dy,dx,dy,numberActiveTouches:touches};
  return searchPull(g,{...screen,...options});
}

test('pages do not change by swiping, wherever and however far the finger goes sideways',()=>{
  for (const route of [0,1,2,3]) for (const dx of [-320,-60,-14,14,60,320]) for (const y of [90,300,438,614]) for (const dy of [0,8]) {
    assert.equal(start({route,dx,dy,y}),null,JSON.stringify({route,dx,dy,y}));
  }
  for (const file of ['Navigation.js','Navigation.ios.js']) {
    assert.doesNotMatch(fs.readFileSync(require.resolve('../src/'+file),'utf8'),/axis|releasedTab|g\.dx\*|viaSwipe/,file);
  }
});

test('a pull down keeps the distance traveled before the responder grant',()=>{
  for (const route of [0,1,2,3]) assert.deepEqual(start({y:110,dx:2,dy:31,route}),{route,initialY:31});
  assert.equal(start({route:0,atTop:true,dy:25}).initialY,25);
  for (const input of [
    {route:0,atTop:false,dy:25},{route:1,dy:25},{route:0,dy:-25},{route:0,dy:9},
    {route:0,y:800,dy:32},{y:110,dy:31,touches:2},{y:110,dy:31,reader:true},{y:110,dx:24,dy:20},
  ]) assert.equal(start(input),null,JSON.stringify(input));
});
