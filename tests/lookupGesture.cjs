'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {lookupContact,lookupDrag,moveLookup,releaseLookup}=require('../src/lookupGesture');

function touch(closing=false,start=closing?1:0) {
  return {...lookupDrag(closing,120),start};
}

test('opening and dismissing each give one threshold cue despite tremor or re-crossing',()=>{
  for (const closing of [false,true]) {
    const drag=touch(closing);
    const cross=closing?-46:62, sign=closing?-1:1;
    const cues=[-10,0,3,-2,2,-6,-23,0,5].map(delta=>{
      const cue=moveLookup(drag,cross+delta*sign);
      assert.equal(drag.armed,delta>-10);
      return cue;
    });
    assert.deepEqual(cues.filter(Boolean),['detent']);
    assert.deepEqual(releaseLookup(drag,cross,0),{commit:true,cue:null});
  }
});

test('a finger can reverse after either detent and short accidental pulls stay silent',()=>{
  for (const closing of [false,true]) {
    const sign=closing?-1:1;
    const drag=touch(closing);
    assert.equal(moveLookup(drag,84*sign),'detent');
    assert.equal(releaseLookup(drag,70*sign,-.55*sign).commit,false);
    const slow=touch(closing);
    assert.equal(moveLookup(slow,84*sign),'detent');
    assert.deepEqual(releaseLookup(slow,21*sign,0),{commit:false,cue:null});
    assert.deepEqual(releaseLookup(touch(closing),13*sign,1.9*sign),{commit:false,cue:null});
    assert.deepEqual(releaseLookup(touch(closing),24*sign,.17*sign),{commit:false,cue:null});
  }
});

test('fast flick supplies a selection only when no detent was felt, including a late native position',()=>{
  for (const closing of [false,true]) {
    const sign=closing?-1:1;
    const drag=lookupDrag(closing,120);
    assert.equal(moveLookup(drag,23*sign),undefined);
    assert.deepEqual(releaseLookup(drag,23*sign,.75*sign),{commit:true,cue:'select'});
    assert.deepEqual(releaseLookup(lookupDrag(closing,120),80*sign,.75*sign),{commit:true,cue:'detent'});
    const pulled=touch(closing);
    assert.equal(moveLookup(pulled,77*sign),'detent');
    assert.deepEqual(releaseLookup(pulled,80*sign,1.24*sign),{commit:true,cue:null});
  }
});

test('interrupted spring continues at its actual position and an outward pull has bounded elastic travel',()=>{
  const opening=touch(false,.25),closing=touch(true,.75);
  assert.equal(moveLookup(opening,0),undefined);
  assert.equal(moveLookup(closing,0),undefined);
  assert.equal(opening.value,.25);
  assert.equal(closing.value,.75);
  assert.equal(moveLookup(opening,32),'detent');
  assert.equal(moveLookup(closing,-16),'detent');
  for (const travel of [90,120,153,210]) {
    const drag=lookupDrag(false,travel);
    drag.start=0;
    let last=0;
    for (let dy=7;dy<680;dy+=3) {
      moveLookup(drag,dy);
      assert.ok(drag.value>last || !last);
      assert.ok((drag.value-1)*travel<10);
      last=drag.value;
    }
    assert.ok(drag.value>1);
    assert.equal(releaseLookup(drag,0,0).commit,false);
    assert.equal(drag.value,0);
  }
});

test('a tap beside a panel that is leaving lets it go; a tap or a pull on any other panel keeps it',()=>{
  const release=(leaving,start,dy)=>releaseLookup({...touch(true,start),leaving},dy,0).commit;
  assert.equal(release(true,.6,0),true);     // Tapped on its way out.
  assert.equal(release(false,.6,0),false);   // Tapped on its way in.
  assert.equal(release(true,.6,20),false);   // Caught and pulled down again.
  assert.equal(release(true,.6,-30),true);   // Caught and pushed up.
});

test('the entire unresisted pull follows the finger point for point, including reversals',()=>{
  for(const travel of [72,96,120,145,210]){
    const opening={...lookupDrag(false,travel),start:0};
    const closing={...lookupDrag(true,travel),start:1};
    for(const points of [6,9,17,49,64,21,13,50,travel,travel-5]){
      moveLookup(opening,points);
      moveLookup(closing,-points);
      assert.ok(Math.abs(opening.value*travel-points)<1e-6);
      assert.ok(Math.abs((1-closing.value)*travel-points)<1e-6);
    }
    assert.equal(releaseLookup({...lookupDrag(false,travel),start:0},61,0).commit,false);
    assert.equal(releaseLookup({...lookupDrag(false,travel),start:0},62,0).commit,true);
  }
});

test('a spring caught halfway can be dragged immediately without a second inset',()=>{
  const drag=touch(false,.5);
  moveLookup(drag,0);
  assert.equal(drag.value,.5);
  moveLookup(drag,12);
  assert.equal(drag.value,.6);
  moveLookup(drag,-12);
  assert.equal(drag.value,.4);
});

test('re-grabbing elastic travel is continuous and the spring inherits the resisted velocity',()=>{
  const long=touch(false);
  moveLookup(long,150,1);
  const displayed=long.value;
  assert.ok(Math.abs(displayed*120-127.5)<.001);
  for(const closing of [true,false]){
    const resumed=touch(closing,displayed);
    moveLookup(resumed,0,1);
    assert.ok(Math.abs(resumed.value-displayed)<1e-6);
    moveLookup(resumed,-36,5);
    assert.ok(Math.abs(resumed.value*120-91.5)<1e-6);
    moveLookup(resumed,460,8);
    assert.ok(resumed.value>displayed&&resumed.value*120<130);
    const caught=touch(closing,resumed.value);
    moveLookup(caught,-14,10);
    assert.ok(Math.abs((resumed.value-caught.value)*120-14)<1e-6);
  }
  releaseLookup(long,150,-.8,3);
  assert.ok(Math.abs(long.velocity+.05)<1e-6);
  const pastEnd=touch(true);
  releaseLookup(pastEnd,-180,-1.2,6);
  assert.equal(pastEnd.velocity,0);
});

test('a pause or invalid velocity cannot turn a partial lookup into a flick on lift',()=>{
  for(const closing of [true,false]){
    const sign=closing?-1:1;
    for(const [timing,speed,commit] of [[108,.9,false],[24,NaN,false],[24,.9,true]]){
      const drag=touch(closing);
      moveLookup(drag,sign*23,10);
      assert.equal(releaseLookup(drag,sign*23,sign*speed,timing).commit,commit);
      assert.equal(drag.velocity,commit?sign*speed:0);
    }
  }
});

test('lookup travel uses the finger on grant, through lift and after PanResponder drops a move',()=>{
  for(const sign of [1,-1]){
    const point=(distance,time)=>({pageX:140,pageY:400+distance*sign,timestamp:time,identifier:4});
    const touch=lookupContact({touches:[point(0,1000)]});
    const fallback={dx:0,dy:0,vy:0,numberActiveTouches:1};
    const a=touch({touches:[point(12,1016)]},fallback);
    const b=touch({touches:[point(37,1032)]},{...fallback,dy:sign*3});
    const end=touch({touches:[],changedTouches:[point(71,1048)]},fallback,true);
    assert.deepEqual([a.dy,b.dy,end.dy],[12*sign,37*sign,71*sign]);
    assert.ok(end.vy*sign>0);
    const drag=touching(sign);
    moveLookup(drag,a.dy);moveLookup(drag,b.dy);
    assert.equal(releaseLookup(drag,end.dy,end.vy).commit,true);
    function touching(s){return {...lookupDrag(s<0,120),start:s<0?1:0};}
  }
});

test('lifting with an empty sample or after a pause cannot launch another fling',()=>{
  const point=(y,ts)=>({pageX:130,pageY:y,timestamp:ts});
  const from=lookupContact(point(300,1000));
  const g={dx:0,dy:17,vy:.9,numberActiveTouches:1};
  assert.equal(from(point(327,1016),g).dy,27);
  const up=from({touches:[],changedTouches:[{pageX:0,pageY:0,timestamp:1220}]},g,true);
  assert.equal(up.dy,27);
  assert.equal(up.vy,0);
  assert.equal(releaseLookup(touch(),up.dy,up.vy).commit,false);
  const raw=lookupContact(point(300,1000));
  raw(point(395,1055),g);
  const retreat=raw({touches:[],changedTouches:[point(330,1075)]},g,true);
  assert.ok(retreat.vy<0);
  assert.equal(releaseLookup(touch(),retreat.dy,retreat.vy).commit,false);
});

test('the first inward point after a long pull moves the field immediately at both ends',()=>{
  for(const length of [83,120,156]){
    const drag={...lookupDrag(false,length),start:0};
    moveLookup(drag,350);
    const atLimit=drag.value*length;
    for(const step of [1,2,4,7,14,60]){
      moveLookup(drag,350-step);
      assert.ok(Math.abs(drag.value*length-atLimit+step)<1e-6);
    }
    const closing={...lookupDrag(true,length),start:1};
    moveLookup(closing,-350);
    assert.equal(closing.value,0);
    moveLookup(closing,-347);
    assert.ok(Math.abs(closing.value*length-3)<1e-6);
  }
});

test('lookup controls stay outside the iPhone scroll edge, with a compact keyboard fallback',()=>{
  const React=require('react'),fs=require('node:fs'),ts=require('typescript');
  const {renderToStaticMarkup}=require('react-dom/server');
  const code=ts.transpileModule(fs.readFileSync(require.resolve('../src/SearchSheet'),'utf8'),{
    fileName:'SearchSheet.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,
      target:ts.ScriptTarget.ES2022,esModuleInterop:true},
  }).outputText;
  const pass=({children})=>children,empty=()=>null;
  const window={width:440,height:956,fontScale:1};
  const version={OS:'ios',Version:'26.1'};
  const history={items:Array.from({length:12},(_,i)=>({word:'row'+i})),order:'recent'};
  let reserve;
  function FlatList({style,contentContainerStyle,ListHeaderComponent}){
    reserve=contentContainerStyle.paddingTop;
    assert.equal(Math.abs(style.marginTop+reserve),0);
    return React.createElement('article',null,ListHeaderComponent);
  }
  const imports={
    'react-native':{View:pass,Pressable:pass,FlatList,Platform:version,StyleSheet:{create:o=>o},
      PanResponder:{create:()=>({panHandlers:{}})},useWindowDimensions:()=>window,
      Animated:{View:pass,Value:class{interpolate(){return 1;}}}},
    './ui':{Label:pass,Glyph:empty,Scene:empty,useTheme:()=>({top:59,bottom:34})},
    './SearchField':{SearchField:empty},'./dictionary':{normalize:s=>s,searchTerm:s=>s},
    './gestureAxis':require('../src/gestureAxis'),
    './searchHistory':{searchHistory:{subscribe:empty,getSnapshot:()=>history},orderedHistory:items=>items},
  };
  function render(){
    const out={};
    new Function('require','exports',code)(name=>imports[name]||(name.startsWith('react/')||name==='react'?require(name):{}),out);
    return renderToStaticMarkup(React.createElement(out.SearchSheet,{state:{cards:[]}}));
  }
  const normal=render();
  assert.match(normal,/最近查词常查优先全部 12清空<article>/);
  assert.ok(reserve>=44);
  window.height=245;
  assert.match(render(),/<article>最近查词常查优先全部 12清空/);
  version.Version='18.4';
  render();
  assert.equal(reserve,0);
});
