'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const {cards}=require('../src/model').initialState();
const {guideFor,guideExamples}=require('../src/readingGuide');
const {makeRound,answerMatches,sources,priorityIds,mask,revisedMisses,resumePractice,readMistakes,puzzles}=require('../src/practiceDesk');
const {modes,wheelTouch,newSwipe,trackSwipe,previewSwipe,previewRail,settleTime,finishSwipe,liftDistance,restorePool,distance}=require('../src/studioWheel');
const {newDrag,trackDrag,settleDrag}=require('../src/pickerDrag');
const {dayAxis,releasePull}=require('../src/daySwipe');
const {studyKinds,previewCounts,sourceHint}=require('../src/practicePreview');
const {detailBack,detailOffset,canEndPull}=require('../src/detailTouch');
test('detailBack rejects invalid inputs', () => {
  assert.equal(detailBack(NaN, -50, 30, 100, 50, -0.6), false);
  assert.equal(detailBack(100, NaN, 30, 100, 50, -0.6), false);
  assert.equal(detailBack(0, -50, 30, 100, 50, -0.6), false);
  assert.equal(detailBack(100, 10, 30, 100, 50, -0.6), false);
  assert.equal(detailBack(100, -10, 30, 100, 50, -0.6), false);
  assert.equal(detailBack(100, -50, 0, 100, 50, -0.6), false);
});
test('a short leftward arc does not leave on a last-frame X spike',()=>{
  assert.equal(detailBack(393,-30,30,106,22,-.61),false);
  assert.equal(detailBack(393,-30,30,46,10,-.61),true);
  assert.equal(detailBack(393,-96,96,600,140,0),true);
  assert.equal(detailBack(393,-96,170,600,10,-1),false);
  assert.equal(detailOffset(-39),-39);
  assert.ok(detailOffset(-1000)>=-128);
  assert.equal(detailOffset(33),0);
});
test('only a clean single-touch end may complete a missed pull',()=>{
  const valid={inReader:true,active:true,claimed:false,blocked:false,snapshot:false,
    event:{nativeEvent:{touches:[],changedTouches:[{pageX:90,pageY:99}]}}};
  assert.ok(canEndPull(valid));
  for(const replacement of [{claimed:true},{snapshot:true},{blocked:true},{inReader:false},{active:false},
    {snapshot:{scrolled:true}},{event:{nativeEvent:{changedTouches:[{pageX:0,pageY:0}]}}}]){
    assert.equal(canEndPull({...valid,...replacement}),false);
  }
});
function makeCard(id, familiar, learnedAt, reviewedAt) {
  return {id, familiar, familiarLearnedAt: learnedAt, familiarReviewedAt: reviewedAt};
}

function makeEvent(cardId, time, first) {
  return {cardId, time, first};
}

test('studyKinds returns correct kinds with events and familiar marks', () => {
  const now = 1000;
  const state = {
    cards: [
      makeCard('a', true, 100, 200),
      makeCard('b', false),
      makeCard('c', true, 300, 400),
      makeCard('d', true, 500, 600),
    ],
    events: [
      makeEvent('a', 150, true), // learn
      makeEvent('a', 250, false), // review
      makeEvent('b', 900, true), // learn
      makeEvent('c', 350, false), // review
      makeEvent('d', 600, true), // learn
      makeEvent('d', 600, false), // review same time
    ]
  };

  const kinds = studyKinds(state, now);

  assert.strictEqual(kinds.get('a'), 'review');
  assert.strictEqual(kinds.get('b'), 'learn');
  assert.strictEqual(kinds.get('c'), 'review');
  assert.strictEqual(kinds.get('d'), 'review');
});

test('previewCounts counts correctly with priority and kinds', () => {
  const questions = [
    {card: {id: 'a'}},
    {card: {id: 'b'}},
    {card: {id: 'c'}},
    {card: {id: 'd'}},
    {card: {id: 'a'}}, // duplicate
  ];
  const kinds = new Map([
    ['a', 'learn'],
    ['b', 'review'],
    ['c', 'learn'],
  ]);
  const priority = new Set(['a','d']);

  const counts = previewCounts(questions, kinds, priority);
  assert.deepStrictEqual(counts, {learn: 2, review: 1, weak: 2, total: 4});
});

test('sourceHint returns correct strings', () => {
  assert.strictEqual(sourceHint('today', {learn: 3, review: 2, weak: 0, total: 5}), '新学 3 · 复习 2');
  assert.strictEqual(sourceHint('days7', {learn: 0, review: 0, weak: 2, total: 2}), '先练没记牢的 2 词');
  assert.strictEqual(sourceHint('days30', {learn: 1, review: 0, weak: 1, total: 2}), '新学 1 · 先练没记牢的 1 词');
  assert.strictEqual(sourceHint('other', {learn: 0, review: 0, weak: 3, total: 3}), '本轮 3 词 · 先练没记牢的 3 词');
  assert.strictEqual(sourceHint('other', {learn: 0, review: 0, weak: 0, total: 0}), '');
  assert.strictEqual(sourceHint('', {}), '');
});
test('studioMotion axis selection', () => {
  const update = dayAxis();
  assert.strictEqual(update(0, 0), null);
  assert.strictEqual(update(10, 7), 'y');
  assert.strictEqual(update(0, 7), 'y');
  assert.strictEqual(update(1, 7), 'y');
  const update2 = dayAxis();
  assert.strictEqual(update2(8, 2), 'x');
  const update3 = dayAxis();
  assert.strictEqual(update3(11, 3), 'x');
  const update4 = dayAxis();
  assert.strictEqual(update4(9, 5), null);
  const update5 = dayAxis();
  assert.strictEqual(update5(12, 7), null);
  const update6 = dayAxis();
  assert.strictEqual(update6(1, 1), null);
  const update7 = dayAxis();
  assert.strictEqual(update7(0, -3), null);
  const update8 = dayAxis();
  assert.strictEqual(update8(10, 7), 'y');
  assert.strictEqual(update8(20, 1), 'y');
});
test('a committed pull, a quick flick and a reversal resolve independently of the wheel',()=>{
  assert.equal(releasePull(30,33,32,100,50,.1),false);
  assert.equal(releasePull(100,100,90,200,50,.1),true);
  assert.equal(releasePull(60,60,0,500,25,0),true);
  assert.equal(releasePull(29,29,30,100,10,.6),true);
  assert.equal(releasePull(29,29,30,100,10,.5),false);
  assert.equal(releasePull(48,48,48,500,300,.8),false);
  assert.equal(releasePull(20,125,22,100,10,.7),false);
});

test('a center flick with no intermediary move closes the studio exactly once',()=>{
  let closed=0;
  const {PanelSheet}=appleFixture();
  function open(){
    const modal=PanelSheet({t:{top:62,panel:'#213549'},stack:[{type:'studio'}],children:'studio',open:true,onLeave:()=>closed++});
    return modal.type(modal.props).props.children.props.children.props;
  }
  const g={numberActiveTouches:1,dx:0,dy:0};
  const start={nativeEvent:{timestamp:100,pageX:196,pageY:416,touches:[{pageX:196,pageY:416}]}};
  const end=(x,y,dt)=>({nativeEvent:{timestamp:100+dt,touches:[],changedTouches:[{pageX:196+x,pageY:416+y}]}});
  for(const [x,y,ms,expected] of [[4,80,200,1],[-3,33,49,1],[9,30,500,0],[-90,11,55,0],[100,16,170,0],[3,-87,80,0]]){
    const h=open();
    const before=closed;
    h.onStartShouldSetPanResponderCapture(start,g);
    h.onTouchEnd(end(x,y,ms));h.onTouchEnd(end(x,y,ms));
    assert.equal(closed,before+expected);
  }
  const count=closed;
  const h=open();
  h.onStartShouldSetPanResponderCapture(start,g);
  h.onTouchCancel();
  h.onTouchEnd(end(5,100,100));
  assert.equal(closed,count);
});

function appleFixture({fontScale=1,onOffset=()=>{},onExit=()=>{}}={}){
  const React=require('react'),ts=require('typescript');
  const hooks={...React,useContext:()=>true,useRef:current=>({current}),useState:n=>[typeof n==='function'?n():n,()=>{}],useMemo:f=>f(),
    useEffect:()=>{},useLayoutEffect:()=>{}};
  const rn={View:'view',Modal:'modal',Pressable:'target',Platform:{OS:'ios'},Easing:{out:x=>x,quad:n=>n*n,bezier:(...args)=>args},
    useWindowDimensions:()=>({width:440,height:956,fontScale}),
    Animated:{View:'surface',Value:class {setValue(v){onOffset(v);}interpolate(){return '#07172140';}},
      timing:(_,cfg)=>({start(done){onExit(cfg);done?.({finished:true});},stop(){}}),
      multiply:(a,b)=>({a,b}),spring:()=>({start(){onOffset(0);}})},
    StyleSheet:{create:x=>x,flatten:x=>x},PanResponder:{create:h=>({panHandlers:h})}};
  const noop=()=>null;
  const mocks={react:hooks,'react-native':rn,'./daySwipe':require('../src/daySwipe'),'./detailTouch':require('../src/detailTouch'),
    './gestureAxis':require('../src/gestureAxis'),'expo-glass-effect':{isLiquidGlassAvailable:()=>true},
    'expo-blur':{BlurView:'blur'},
    './rowStyle.ios':{},'./Symbols.ios':{SwiftMark:'glyph'},'./feedback':{keyDown:()=>({}),pressKey:f=>f()},'./typeStyle.ios':require('../src/typeStyle.ios'),
    './PixelSurface':{PixelSurface:'pixels'},'./MotionVisibility':{MotionVisibilityContext:{}},'./themeMotion':require('../src/themeMotion'),
    '@expo/ui/swift-ui':{Host:'host',Rectangle:'rectangle',BottomSheet:'sheet',Group:'group',RNHostView:'bridge',
      HStack:'stack',Button:'button',Text:'text'},
    '@expo/ui/swift-ui/modifiers':new Proxy({shapes:{rectangle:()=> 'rectangle',circle:noop},foregroundStyle:value=>value,
      buttonStyle:value=>({buttonStyle:value}),contentShape:value=>({target:value}),frame:value=>({frame:value}),
      disabled:value=>({disabled:value}),accessibilityLabel:value=>({label:value})},
      {get:(obj,key)=>obj[key]||noop})};
  function load(name){
    const source=require('node:fs').readFileSync(require.resolve('../src/'+name+'.js'),'utf8');
    const code=ts.transpileModule(source,{fileName:name+'.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,
      module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
    const out={};
    new Function('require','exports',code)(n=>mocks[n]||require(n),out);
    return out;
  }
  mocks['./CardReading']=load('CardReading');
  mocks['./PixelKey']=load('PixelKey');
  return {React,mocks,...load('Apple.ios').apple};
}

test('pixel actions keep one full-size native target, label and disabled state',()=>{
  const t={accent:'#154383',buttonInk:'#FFFFFF',ink:'#202633'};
  for(const fontScale of [1,1.6]){
    const {Action}=appleFixture({fontScale});
    for(const [primary,disabled] of [[true,false],[false,false],[true,true]]){
      const active=primary&&!disabled;
      let count=0;
      const onPress=()=>count++;
      const action=Action({t,title:'认识',accessibilityLabel:'记录为认识',icon:'checkmark.circle',
        style:{minHeight:57},primary,disabled,onPress});
      const button=action.type(action.props);
      const [base,cap]=button.props.children;
      const [surface,host]=cap.props.children;
      assert.equal(button.type,'target');
      assert.equal(button.props.accessibilityRole,'button');
      assert.equal(button.props.accessibilityLabel,'记录为认识');
      assert.equal(button.props.disabled,disabled);
      assert.equal(button.props.accessibilityState.disabled,disabled);
      assert.equal(button.props.style[0].height,fontScale===1?57:64);
      assert.equal(base.props.base,true);
      assert.equal(base.props.depth,active?3:2);
      assert.equal(cap.props.pointerEvents,'none');
      assert.equal(cap.props.accessibilityElementsHidden,true);
      assert.equal(surface.type,'pixels');
      assert.equal(surface.props.tone,active?'action':'control');
      assert.equal(surface.props.tint,active?t.accent:undefined);
      button.props.onPress();
      assert.equal(count,disabled?0:1);
      const label=host.props.children;
      assert.equal(label.type,'stack');
      assert.ok(label.props.modifiers.some(m=>m?.frame?.maxWidth===Infinity&&m.frame.maxHeight===Infinity));
      assert.equal(label.props.children[0].props.color,active?t.buttonInk:t.ink);
      assert.equal(label.props.children[1].props.children,'认识');
    }
  }
});

test('a quick press finishes the downstroke, lifts once and can be interrupted without firing',()=>{
  const {Action,mocks}=appleFixture();
  const anim=mocks['react-native'].Animated;
  const calls=[];
  let finish;
  anim.timing=(_value,config)=>({start(cb){
    assert.equal(config.useNativeDriver,true);
    if(config.toValue===1){
      calls.push('down');finish=()=>cb({finished:true});
    }else{
      assert.equal(config.toValue,0);calls.push('lift');
    }
  }});
  const action=Action({t:{},title:'继续',primary:true,onPress:()=>calls.push('accepted')});
  const {onPressIn,onPressOut,onPress}=action.type(action.props).props;
  onPressIn();onPress();
  assert.deepEqual(calls,['down','accepted']);
  finish();onPressOut();
  assert.deepEqual(calls,['down','accepted','lift']);
  onPressIn();finish();onPressOut();
  assert.deepEqual(calls.slice(3),['down','lift']);
  onPressIn();finish();onPressOut();onPress();
  assert.deepEqual(calls.slice(5),['down','lift','accepted']);
});

test('room and daily reader agree on thumb arcs, hesitant starts and a sideways drag that bends down',()=>{
  const {dayAxis,daySwipe}=require('../src/daySwipe');
  const paths=[
    [[[0,0],[8,2],[10,3],[12,4],[20,70]],'x'],
    [[[11,3],[15,4],[20,5]],'x'],
    [[[7,5],[10,7],[12,9],[60,20]],'y'],
    [[[0,8],[1,12]],'y'], [[[5,8],[7,12]],'y'], [[[3,5],[6,9],[9,14]],'y'],
    [[[3,2],[5,3],[7,4]],null], [[[4,3],[8,5],[12,7]],null],
  ];
  for(const sign of [-1,1])for(const [path,expected] of paths){
    const sample=(x,y)=>({pageX:190+x*sign,pageY:350+y});
    const wheel=wheelTouch(sample(0,0)),card=daySwipe(390),sheet=dayAxis();
    let direction;
    for(const [x,y] of path){
      direction=sheet(sign*x,y);
      assert.equal(wheel.capture(sample(x,y),{numberActiveTouches:1})!==null,direction==='x');
      assert.equal(card.accepts(sign*x,y),direction==='x');
    }
    assert.equal(direction,expected);
  }
});

test('the iOS practice room stays in one over-screen presentation and cannot follow a diagonal wheel swipe',()=>{
  let closed=0,popped=0,offset=0;
  const {React,mocks,PanelSheet}=appleFixture({onOffset:v=>{offset=v;}});
  const theme={top:62,panel:'#213549',reduceGlass:false};
  function open(...pages){
    const panel=PanelSheet({t:theme,stack:pages.map(type=>type==='detail'?{type,card:{id:'curious'}}:{type}),open:true,
      children:'studio',onLeave:()=>closed++,onBack:()=>popped++});
    assert.equal(panel.type,mocks['./CardReading'].CardPanel);
    const modal=panel.type(panel.props);
    assert.equal(modal.props.presentationStyle,'overFullScreen');
    return modal.props.children.props.children.props;
  }
  function trace(h,start,points,reader,origin=230){
    const g={numberActiveTouches:1,dx:0,dy:0,vy:1};
    let time=0;
    const event=(dx,dy)=>({nativeEvent:{pageX:origin+dx,pageY:start+dy,timestamp:time+=50}});
    h.onStartShouldSetPanResponderCapture(event(0,0),g);
    if(reader)React.Children.toArray(h.children).find(el=>el.type===mocks['./CardReading'].CardReading.Provider).props.value.current=reader;
    let active=false;
    for(const [dx,dy] of points){
      const e=event(dx,dy);
      g.dx=dx;g.dy=dy;
      if(!active&&h.onMoveShouldSetPanResponderCapture(e,g)){
        active=true;
        h.onPanResponderGrant(e,g);
      }
      if(active)h.onPanResponderMove(e,g);
    }
    if(active)h.onPanResponderRelease(event(...points.at(-1)),g);
    h.onTouchEnd();
    return active;
  }
  for(const y of [125,346,650,745])for(const sign of [-1,1]){
    const room=open('studio');
    assert.equal(trace(room,y,[[sign*11,3],[sign*39,58],[sign*81,144]]),false);
    assert.equal(trace(room,y,[[1,-12],[3,150]]),false);
    assert.equal(trace(room,y,[[1,12],[3,150]],true),false);
    assert.equal(trace(room,y,[[1,12],[3,150]],{scrolled:true,release(){}}),false);
    assert.equal(trace(room,y,[[1,12],[3,84],[1,20]]),true);
  }
  const room=open('studio');
  assert.equal(trace(room,83,[[17,2],[36,120]]),false);
  assert.equal(offset,0);
  assert.equal(closed,0);
  assert.ok(trace(room,83,[[1,20],[3,146]]));
  assert.equal(closed,1);
  assert.ok(trace(open('studio','daily'),453,[[1,21],[3,147]]));
  assert.equal(popped,1);
  assert.equal(closed,1);
  assert.equal(offset,0);
  // A detail over a deck may pull from its body. It only pops that word.
  const detail=open('studio','daily','detail');
  assert.ok(trace(detail,340,[[1,22],[1,186]]));
  assert.equal(popped,2);
  assert.equal(closed,1);
  assert.equal(offset,0);
  const {detailScroll}=mocks['./detailTouch'];
  const pins=[],frozen=[];
  const reading=detailScroll({current:{scrollTo:({y})=>pins.push(y)}},v=>frozen.push(v));
  const scroll=y=>reading.onScroll({nativeEvent:{contentOffset:{y}}});
  scroll(120);
  const fromMiddle=reading.start();
  scroll(0);
  assert.equal(trace(detail,340,[[2,24],[1,180]],fromMiddle),false);
  assert.equal(trace(detail,340,[[2,-18],[1,176]],reading.start()),false);
  assert.equal(trace(detail,340,[[1,15],[3,144]],true),false);
  assert.ok(trace(detail,340,[[1,15],[3,114],[2,4]],reading.start()));
  for(const sign of [-1,1]){
    scroll(40);
    const horizontal=reading.start();
    scroll(48);
    assert.equal(trace(detail,340,[[12*sign,3],[38*sign,122]],horizontal),sign===-1);
    assert.equal(pins.at(-1),40);
    assert.deepEqual(frozen.slice(-2),[true,false]);
  }
  assert.equal(popped,2);
  scroll(0);
  assert.ok(trace(detail,340,[[2,14],[123,91]],reading.start()));
  assert.equal(popped,3);
  assert.equal(trace(open('daily','detail','edit'),340,[[1,20],[1,119]]),false);
  assert.ok(trace(open('detail'),340,[[2,18],[1,93]],reading.start()));
  assert.equal(closed,2);
  assert.equal(popped,3);
  for(const type of ['studio','daily','atlas','exercise','verdantia','agenda','festivals','press','stars','radio']){
    const before=popped;
    assert.ok(trace(open('studio',type),380,[[1,14],[3,85]]));
    assert.equal(popped,before+1);
    assert.equal(closed,2);
  }
  for(const type of ['daily','studio'])for(const sign of [-1,1]){
    const before=closed,h=open(type);
    assert.ok(trace(h,405,[[sign*5,1],[sign*10,7],[sign*24,17],[sign*90,60]]));
    assert.equal(closed,before+1);
    assert.equal(trace(h,405,[[sign*10,3],[sign*28,18],[sign*90,82]]),false);
    assert.equal(closed,before+1);
  }
  for(const entries of [['daily'],['studio','daily']]){
    const h=open(...entries),before=closed+popped;
    assert.equal(trace(h,400,[[12,1],[65,12],[131,24]],undefined,12),true);
    assert.equal(closed+popped,before+1);
    assert.equal(trace(h,400,[[10,2],[65,12],[131,135]],undefined,160),false);
    assert.equal(closed+popped,before+1);
  }
  const before=popped;
  assert.ok(trace(open('daily','detail'),366,[[-14,1],[-70,50],[-120,170]],reading.start()));
  assert.equal(popped,before+1);
  const preview=PanelSheet({t:theme,stack:[{type:'detail',card:{word:'lookup'}}],children:'dictionary',open:true});
  assert.equal(preview.type,mocks['./CardReading'].CardPanel);
  // The two presenters each need one backing material. Their fallback
  // must be opaque even if the user changes transparency while reading.
  for (const reduceGlass of [false,true]){
    theme.reduceGlass=reduceGlass;
    const direct=open('daily');
    const blur=React.Children.toArray(direct.children).filter(child=>child.type==='blur');
    assert.equal(blur.length,reduceGlass?0:1);
    if(reduceGlass)assert.equal(direct.style[1].backgroundColor,theme.panel);
    else assert.equal(blur[0].props.pointerEvents,'none');
    const native=PanelSheet({t:theme,stack:[{type:'goal'}],children:'settings',open:true});
    const backdrop=native.props.children.props.presentationBackground;
    assert.equal(backdrop.type,'rectangle');
    const style=backdrop.props.modifiers[0];
    if(reduceGlass)assert.equal(style,theme.panel);
    else assert.equal(style.type,'material');
  }
});

test('sheet tracks a live finger before grant, tolerates stale iOS lifts and never dismisses on cancellation',()=>{
  let closed=0,y=0;
  const {PanelSheet}=appleFixture({onOffset:v=>{y=v;}});
  const event=(dy,ms,up=false)=>({nativeEvent:{timestamp:ms,
    ...(up?{touches:[],changedTouches:[{pageX:172,pageY:320+dy}]}:{touches:[{pageX:172,pageY:320+dy}]})}});
  for(const type of ['studio','daily']){
    function down(locked=false){
      const panel=PanelSheet({t:{top:62,panel:'#213549'},stack:[{type}],children:type,open:true,locked,onLeave:()=>closed++});
      const h=panel.type(panel.props).props.children.props.children.props;
      const g={numberActiveTouches:0,dx:0,dy:0,vy:0};
      h.onStartShouldSetPanResponderCapture(event(0,0),g);
      assert.equal(h.onMoveShouldSetPanResponderCapture(event(10,12),g),!locked);
      if(!locked)h.onPanResponderGrant(event(10,12),g);
      return {h,g};
    }
    down(true);
    const before=closed;
    for(const [travel,ms,finish,wait,change] of [
      [62,320,0,20,1],[40,50,40,5,1],[40,50,40,150,0],[48,400,48,20,0],
    ]){
      const {h,g}=down();
      const n=closed;
      h.onPanResponderMove(event(travel,ms),g);
      assert.equal(y,require('../src/gestureAxis').pullOffset(travel,type==='daily'?12:8));
      h.onPanResponderRelease(event(finish,ms+wait,true),g);
      assert.equal(closed,n+change);
    }
    const {h,g}=down();
    h.onPanResponderMove(event(128,120),g);
    h.onPanResponderTerminate();
    assert.equal(y,0);
    assert.equal(closed,before+2);
  }
});

test('small movements stay still, then track continuously and finish faster with less travel',()=>{
  const {pullOffset,exitDuration}=require('../src/gestureAxis');
  for(const gate of [8,9,12]){
    assert.equal(pullOffset(gate,gate),0);
    for(let dy=gate;dy<140;dy+=.5){
      const step=pullOffset(dy+.5,gate)-pullOffset(dy,gate);
      assert.ok(step>=.49&&step<.70);
      if(dy>=gate*5)assert.equal(pullOffset(dy,gate),dy);
    }
  }
  assert.equal(exitDuration(840,840,0),0);
  assert.ok(exitDuration(840,100,1.1)<exitDuration(840,100,0));
  assert.ok(exitDuration(840,600,0)<exitDuration(840,100,0));
  assert.equal(releasePull(33,33,33,35,4,1.2,true),false);
  assert.equal(releasePull(34,34,34,35,4,1.2,true),true);
  assert.equal(releasePull(61,61,61,450,4,0,true),false);
  assert.equal(releasePull(62,62,62,450,4,0,true),true);
});

test('only the studio takes a longer glide after lift, still respecting speed and distance',()=>{
  const {exitDuration}=require('../src/gestureAxis');
  const studio=(offset,vy)=>exitDuration(800,offset,vy,'studio');
  assert.equal(studio(0,0),290);
  assert.ok(studio(100,0)>studio(100,1)&&studio(100,1)>studio(100,3));
  assert.ok(studio(400,1)<studio(100,1));
  assert.equal(studio(700,3),155);
  assert.equal(studio(800,0),0);
  for(const type of ['daily','detail','exercise']){
    assert.equal(exitDuration(800,0,0,type),175);
    assert.equal(exitDuration(800,700,3,type),80);
    assert.equal(exitDuration(800,100,1,type),exitDuration(800,100,1));
  }
});

test('the studio starts its native exit immediately, before notifying the parent and only once',()=>{
  const order=[];
  const {PanelSheet}=appleFixture({onExit:cfg=>order.push(cfg)});
  const start={nativeEvent:{timestamp:0,touches:[{pageX:176,pageY:400}]}};
  const end={nativeEvent:{timestamp:80,touches:[],changedTouches:[{pageX:178,pageY:510}]}};
  for(const lessMotion of [false,true]){
    const modal=PanelSheet({t:{top:62,panel:'#213549',lessMotion},stack:[{type:'studio'}],children:'studio',open:true,onLeave:()=>order.push('left')});
    const h=modal.type(modal.props).props.children.props.children.props;
    h.onStartShouldSetPanResponderCapture(start,{numberActiveTouches:1});
    h.onTouchEnd(end);
    h.onTouchEnd(end);
    if(!lessMotion){
      const cfg=order.shift();
      assert.ok(cfg.useNativeDriver&&!cfg.isInteraction&&cfg.duration>=235&&cfg.duration<=250);
      assert.equal(cfg.toValue,895);
    }
    assert.deepEqual(order.splice(0),['left']);
  }
});

test('both studio drag surfaces keep one direction until lift and leave edge touches alone',()=>{
  const point=(x=170,n=1)=>({pageX:x,touches:Array(n).fill({})});
  const move=(touch,dx,dy,n=1)=>touch.capture(point(touch.offset+dx,n),{numberActiveTouches:n,dx,dy});
  for(const side of [-1,1]){
    const h=wheelTouch(point());
    assert.equal(move(h,3,4),null);
    assert.equal(move(h,side*8,3),side*8);
    assert.equal(move(h,side*29,90),side*29);
    const v=wheelTouch(point());
    assert.equal(move(v,2,8),null);
    assert.equal(move(v,side*42,9),null);
    const multi=wheelTouch(point());
    assert.equal(move(multi,side*38,0,2),null);
    assert.equal(move(multi,side*40,0),null);
    assert.equal(move(wheelTouch(point(19)),side*41,0),null);
  }
});

test('the studio accepts a coalesced sideways start, then ignores vertical drift',()=>{
  for(const dir of [1,-1]){
    const touch=wheelTouch({pageX:220,pageY:200});
    const move=(x,y)=>touch.capture({pageX:220+x,pageY:200+y},{numberActiveTouches:1,dx:x,dy:y});
    assert.equal(move(dir*19,11),dir*19);
    assert.equal(move(dir*105,15),dir*105);
    assert.equal(move(dir*120,150),dir*120);
  }
});

test('the studio uses the single live touch for both axes if the event fields lag',()=>{
  const ev=(x,y)=>({touches:[{pageX:x,pageY:y}]});
  const touch=wheelTouch(ev(220,200));
  assert.equal(touch.offset,220);
  assert.equal(touch.capture(ev(242,201),{numberActiveTouches:0,dx:0,dy:0}),22);
  const vertical=wheelTouch(ev(220,200));
  const g={numberActiveTouches:1,dx:8,dy:0};
  assert.equal(vertical.capture(ev(228,226),g),null);
  assert.equal(vertical.capture(ev(300,234),g),null);
  assert.equal(wheelTouch(ev(10,200)).capture(ev(55,202),g),null);
});

test('an empty iOS lift cannot reverse a swipe, cancel a rail selection or turn a real edge into a miss',()=>{
  const empty={changedTouches:[{pageX:0,pageY:0}],touches:[]};
  for(const dir of [1,-1]){
    const s=newSwipe(dir===1?3:0,440,0);
    trackSwipe(s,dir*97,121);
    trackSwipe(s,liftDistance(s,distance(empty,220,s.dx)),130);
    assert.equal(finishSwipe(s),s.index0-dir);
    const rail=Object.assign(newSwipe(1,440,0),newDrag(360,4,1,135));
    trackSwipe(rail,dir*97,121);
    trackDrag(rail,rail.dx);
    const lift=liftDistance(rail,distance(empty,175,rail.dx));
    trackSwipe(rail,lift,130);
    trackDrag(rail,lift);
    assert.equal(finishSwipe(rail),1+dir);
  }
  assert.equal(distance({changedTouches:[{pageX:0,pageY:174}]},220,10),-220);
});

test('studio artwork follows the finger, bounded to one mode even on interrupted swipes',()=>{
  assert.deepEqual(modes.map(m=>m.id),['context','pairs','dictation','repeat']);
  for(const [start,dx,preview,next] of [[0,192,0,0],[3,-180,3,3],[1,-120,1.8,2],[1,-280,2,2]]){
    const s=newSwipe(start,375,0);
    trackSwipe(s,dx,88);
    assert.equal(previewSwipe(s),preview);
    assert.equal(finishSwipe(s),next);
  }
  const s=newSwipe(1,375,0);
  s.from=.75;
  assert.equal(previewSwipe(s),.75);
  trackSwipe(s,-9,80);
  assert.equal(previewSwipe(s),.75);
  trackSwipe(s,-30,100);
  assert.equal(previewSwipe(s),.75+1.25*(require('../src/gestureAxis').pullOffset(30,9)/150));
  assert.equal(finishSwipe(s),2);
});
test('slow short swipes, coalesced flicks and slowing down on lift all count',()=>{
  for(const width of [320,375,393,430]){
    for(const dir of [-1,1]){
      for(const path of [[[21,200],[18,260]],[[12,24],[12,115]],[[14,123,.5],[11,180]],[[28,0]]]){
        const s=newSwipe(1,width,0);
        for(const [dx,time,vx=0] of path)trackSwipe(s,dx*dir,time,vx*dir);
        assert.equal(finishSwipe(s),1-dir);
      }
    }
  }
});
test('ignore tiny jitter and reverse velocity, disarm on a deliberate return, then allow a new direction',()=>{
  const s=newSwipe(1,393,0);
  for(const [dx,time,vx] of [[5,8,1],[10,18,.8],[18,110,-.6]]) {
    trackSwipe(s,dx,time,vx);
    assert.equal(finishSwipe(s),1);
  }
  trackSwipe(s,62,192);
  assert.equal(finishSwipe(s),0);
  trackSwipe(s,5,224,-1.7);
  assert.equal(finishSwipe(s),1);
  trackSwipe(s,-22,332);
  assert.equal(finishSwipe(s),2);
});
test('iOS sheet takeover retains a clear horizontal swipe at each observed turn-around',()=>{
  // Approximate preview positions converted to points, not raw touch telemetry.
  const paths=[[3,[10,23,60],2],[2,[13,23,38,82],1],[2,[13,26,53],1],[1,[-6,-18,-40,-62,-84],2]];
  for(const [from,path,to] of paths){
    const s=newSwipe(from,440,0);
    path.forEach((x,i)=>trackSwipe(s,x,(i+1)*16.67));
    assert.equal(finishSwipe(s,true),to);
    trackSwipe(s,liftDistance(s,0),s.time+2);
    assert.equal(finishSwipe(s),to);
    trackSwipe(s,4,s.time+30);
    assert.equal(finishSwipe(s,true),from);
  }
});
test('a pullback can end at the start in a single lift, interrupted taps cannot switch rail slots',()=>{
  const s=newSwipe(2,440,0);
  trackSwipe(s,-60,80);
  trackSwipe(s,-32,110);
  trackSwipe(s,liftDistance(s,0),150);
  assert.equal(finishSwipe(s),2);
  const rail=Object.assign(newSwipe(1,440,0),newDrag(360,4,2,225));
  trackSwipe(rail,6,20);
  trackDrag(rail,6);
  assert.equal(finishSwipe(rail,true),1);
  trackSwipe(rail,84,80);
  trackDrag(rail,84);
  assert.equal(finishSwipe(rail,true),3);
});
test('the rail follows the finger, including cross-and-return and multi-slot scrubs',()=>{
  for(const [origin,path,target] of [[1,[22],2],[1,[-22],0],[1,[200],3],[1,[189,21],1],[3,[-10],3]]){
    const drag=Object.assign(newSwipe(1,393,0),newDrag(360,4,origin,90*origin+45));
    for(const dx of path){
      trackSwipe(drag,dx,drag.time+120);
      trackDrag(drag,dx);
    }
    assert.equal(finishSwipe(drag),target);
  }
});
test('a coalesced touch-up determines the final stop, including a canceled drag',()=>{
  const end=x=>distance({pageX:200,changedTouches:[{pageX:x}]},150,100);
  assert.equal(settleDrag(newDrag(400,4,1,150),end(350),1),3);
  assert.equal(settleDrag(newDrag(400,4,1,150),end(150),1),1);
  assert.equal(distance({pageX:0},150,1),-150);
  assert.equal(distance({},150,43),43);
});

test('studio lens crosses detents continuously even after grabbing off centre or reversing',()=>{
  for(const offset of [91,135,179]){
    const drag=Object.assign(newSwipe(1,393,0),newDrag(360,4,1,offset));
    drag.from=1.22;
    assert.equal(previewRail(drag),drag.from);
    let previous=drag.from;
    for(const dir of [1,-1]){
      for(let i=1;i<=160;i++){
        const dx=dir===1?i:160-i;
        trackSwipe(drag,dx,drag.time+9);
        trackDrag(drag,dx);
        const shown=previewRail(drag);
        assert.ok((shown-previous)*dir>=0&&Math.abs(shown-previous)*90<2);
        previous=shown;
      }
    }
    assert.equal(previous,drag.from);
    assert.equal(finishSwipe(drag),1);
  }
});

test('studio release time follows residual distance and forward velocity without stale momentum',()=>{
  const s=newSwipe(1,393,0);
  s.shown=1.1;
  const rest=settleTime(s,2);
  trackSwipe(s,-42,24);
  assert.ok(settleTime(s,2)<rest);
  trackSwipe(s,-42,170);
  assert.equal(settleTime(s,2),rest);
  s.shown=1.9;
  assert.ok(settleTime(s,2)<rest);
  s.shown=2;
  assert.equal(settleTime(s,2),0);
});
test('an empty date or cleared mistake list never silently draws from the full deck',()=>{
  const pools={all:[1,2],priority:[1],missed:[]};
  assert.equal(restorePool(pools,'priority'),'priority');
  assert.equal(restorePool(pools,'missed'),'missed');
  assert.equal(restorePool(pools,'unknown'),'all');
  const current={...pools,today:[],days7:[]};
  assert.equal(restorePool(current,'today'),'today');
  assert.equal(restorePool(current,'days7'),'days7');
  assert.equal(restorePool(current,'unknown'),'today');
  assert.equal(restorePool(null,'paper'),'all');
});
const saved=Module._load;
let dictionary;
try {
  Module._load=function (n,...args){return n==='./dictionaryDb'?{}:saved.call(this,n,...args);};
  dictionary=require('../src/dictionary');
} finally {Module._load=saved;}

test('bilingual guide coverage belongs to the installed book, not the total number of overlay keys',t=>{
  const zh=/[\u3400-\u9fff]/;
  let patterns=0,examples=0,multi=0;
  assert.equal(cards.length,3039);
  for(const card of cards){
    const {word}=card;
    const guide=guideFor(word);
    assert.match(guide?.note||'',zh,word);
    assert.ok(guide.patterns.length>=2,word);
    assert.ok(guide.patterns.some(([en])=>mask(en,word)),word);
    for(const [en,cn] of guide.patterns){
      assert.match(en,/[a-z]/i,word);
      assert.match(cn,zh,word);
      patterns++;
    }
    const rows=guideExamples(card,dictionary.readingExamples(card),true);
    const study=guideExamples(card,dictionary.studyExamples(card),false);
    assert.ok(rows.length>0&&study.length>0,word);
    assert.equal(new Set(rows.map(r=>r.en.toLowerCase().replace(/[^a-z]/g,''))).size,rows.length,word);
    if(/[；\n]/.test(card.meaning)){
      assert.ok(rows.length>=2&&study.length>=2,word);
      multi++;
    }
    for(const row of rows){
      assert.match(row.zh,zh,word);
      assert.ok(mask(row.en,word),word+' '+row.en);
      examples++;
    }
  }
  t.diagnostic(JSON.stringify({cards:cards.length,patterns,examples,multi}));
});
test('a personal definition or edited example stays intact in study',()=>{
  const card={...cards.find(c=>c.word==='refine'),example:'We refine the fuel.',meaning:'提纯'};
  const rows=[{en:card.example,zh:'我们提纯燃料。'}];
  assert.deepEqual(guideExamples(card,rows,false),rows);
  assert.equal(guideExamples(card,rows,true)[0],rows[0]);
});
test('all four practice modes draw distinct headwords, preserve the deck and never create a schedule',()=>{
  const before=JSON.stringify(cards);
  for(const mode of ['context','pairs','dictation','repeat']){
    const round=makeRound(cards,mode,20,()=>.4);
    assert.equal(new Set(round.map(q=>q.answer)).size,20);
    for(const q of round){
      if(mode==='context'||mode==='pairs'){
        assert.equal(new Set(q.choices).size,4);
        assert.ok(q.choices.includes(q.answer));
        assert.ok(q.prompt.includes('______')&&q.translation);
      }
      if(mode==='repeat')assert.equal(q.prompt,q.line);
      if(mode==='dictation')assert.equal(q.prompt,'');
    }
  }
  assert.equal(JSON.stringify(cards),before);
  assert.equal(makeRound([cards[0]],'context',5)[0].choices,null);
  assert.equal(mask('an energy-efficient building','efficient'),'an energy-______ building');
  assert.equal(mask('two findings','finding'),'two ______');
  assert.equal(mask('an insect','in'),'');
  assert.equal(answerMatches('  FulFILL ','fulfill'),true);
});
test('answer keys agree with option deduplication and rotate distractors between prompts',()=>{
  const rows=['blend in','Blend   In','optimise','OPTIMIZE','café','CAFE'].map((word,id)=>({id,word}));
  assert.equal(makeRound(rows,'dictation',10,()=>.99).length,3);
  assert.equal(makeRound(rows,'dictation',0).length,0);
  assert.ok(answerMatches('Blend   In','blend in'));
  assert.equal(answerMatches('','  '),false);
  const options=Array.from({length:14},(_,i)=>{
    const word='sample'+String.fromCharCode(97+i);
    return {word,id:i,meaning:'n. 词'+i,examples:[{en:'Consider '+word+' here.',zh:'例句。'}]};
  });
  const group=makeRound(options,'context',5,()=>.9999);
  assert.equal(group.length,5);
  for(const q of group){
    assert.equal(q.choices.length,4);
    assert.equal(q.choices.filter(x=>answerMatches(q.answer,x)).length,1);
  }
  const sets=group.map(q=>q.choices.filter(x=>x!==q.answer).sort().join(' '));
  assert.ok(new Set(sets).size>2);
});
test('error tracking is independent and the active-deck filter applies to every source',()=>{
  const [a,b,c]=cards.slice(0,3).map((x,i)=>({...x,priorityAt:i===0?1:null,deck:i===2?'B':'A'}));
  const context={cards:[a,b,c],homeDeck:'A',events:[{cardId:a.id,grade:1,time:1},{cardId:a.id,grade:3,time:2},{cardId:c.id,grade:1,time:3}]};
  const original=structuredClone(context);
  const first=revisedMisses([],b,false);
  const wrong=revisedMisses(first,b,false);
  assert.deepEqual(wrong,first);
  assert.equal(wrong.length,1);
  const groups=sources(context,wrong);
  assert.deepEqual(groups.all,[a,b]);
  assert.deepEqual(groups.missed,[b]);
  assert.deepEqual(groups.priority,[a]);
  assert.deepEqual(sources(context,revisedMisses(wrong,b,true)).missed,[]);
  assert.deepEqual(context,original);
});
test('practice dates include local midnight, overlap only once per spelling and follow the current deck',()=>{
  for(const now of [+new Date(2026,0,1,0,1),+new Date(2026,2,9,0,1),+new Date(2026,10,2,23,30)]){
    const midnight=n=>{
      const date=new Date(now);
      return +new Date(date.getFullYear(),date.getMonth(),date.getDate()-n);
    };
    const rows=cards.slice(0,13).map((c,i)=>({...c,deck:i===8?'B':'A'}));
    rows[9]={...rows[9],familiar:true,familiarLearnedAt:now};
    rows[10]={...rows[10],familiar:true,familiarReviewedAt:now};
    rows[11]={...rows[11],word:rows[0].word.toUpperCase()};
    const event=(i,time,grade=1,first=false)=>({cardId:rows[i].id,time,grade,first});
    const state={homeDeck:'A',cards:rows,events:[
      event(0,midnight(0),1,true),event(1,midnight(2)),event(2,midnight(2)-1),
      event(3,midnight(6)),event(4,midnight(6)-1),event(5,midnight(29)),
      event(6,midnight(29)-1),event(7,now+1),event(8,now),event(10,now),
      event(11,midnight(1)),event(0,midnight(1),3),event(12,now-1,1,true),event(12,now-1,3),
    ]};
    const before=structuredClone(state);
    const groups=sources(state,[],now);
    const check=(pool,ids)=>assert.deepEqual(groups[pool].map(c=>rows.indexOf(c)).sort((a,b)=>a-b),ids);
    check('today',[0,9,10,12]);
    check('days3',[0,1,9,10,12]);
    check('days7',[0,1,2,3,9,10,12]);
    check('days30',[0,1,2,3,4,5,9,10,12]);
    const priority=priorityIds(state,revisedMisses([],rows[12],false),now);
    assert.ok(priority.has(rows[0].id));
    for(const i of [7,8,9,10,12])assert.ok(!priority.has(rows[i].id));
    assert.deepEqual(state,before);
  }
});
test('weak words lead all modes, without borrowing questions or choices from other sources',()=>{
  const selection=cards.slice(0,8);
  const priority=new Set([selection[5].id,selection[7].id,cards[10].id]);
  for(const mode of ['context','pairs','dictation','repeat']){
    for(const n of [1,2,5,20]){
      const group=makeRound(selection,mode,n,()=>.999,priority);
      assert.equal(group.length,Math.min(n,selection.length));
      for(const [i,q] of group.entries()){
        assert.equal(priority.has(q.card.id),i<2);
        assert.ok(selection.includes(q.card));
        assert.ok((q.choices||[]).every(word=>selection.some(c=>c.word===word)));
      }
      assert.deepEqual(makeRound([],mode,n,Math.random,priority),[]);
    }
  }
  const custom={word:'qzzxytest',id:'custom',meaning:'手动词'};
  const mixed=[custom,selection[0]];
  for(const mode of ['context','pairs','repeat']){
    assert.deepEqual(makeRound([custom],mode,5,Math.random,priority),[]);
    const round=makeRound(mixed,mode,5,Math.random,new Set([custom.id]));
    assert.deepEqual(round.map(q=>q.card),[selection[0]]);
  }
});
test('practice resumes against live card identities after edits, renames and deletes',()=>{
  const [a,b,c]=cards;
  const session={pos:1,result:{ok:false},typed:'b',questions:[a,b,c].map(card=>({card,answer:card.word})),
    trials:[{card:a,ok:true},{card:b,ok:false}]};
  const edited={...b,meaning:'修改后的词义'};
  const next=resumePractice(session,[edited,c]);
  assert.equal(next.pos,0);
  assert.equal(next.trials[0].card,edited);
  assert.equal(next.questions[0].card,edited);
  assert.equal(next.result.ok,false);
  const changed=resumePractice(next,[{...b,word:'changed'},c]);
  assert.equal(changed.pos,0);
  assert.equal(changed.questions[0].card,c);
  assert.equal(changed.result,null);
  assert.equal(changed.typed,'');
  assert.equal(changed.trials.length,0);
  assert.equal(resumePractice(next,[]),null);
  assert.equal(resumePractice(next,[edited,c],'other'),null);
});
test('mistake tracking refuses to overwrite unreadable stored data',()=>{
  assert.deepEqual(readMistakes(()=>null),{items:[],blocked:false});
  assert.deepEqual(readMistakes(()=>'["ok"]'),{items:['ok'],blocked:false});
  for(const raw of ['[1]','{','{}','null',''])assert.equal(readMistakes(()=>raw).blocked,true);
  assert.equal(readMistakes(()=>{throw Error('store unavailable');}).blocked,true);
});

test('tile exercises shuffle complete expressions while preserving duplicates and ellipses',t=>{
  let total=0;
  for(const card of cards){
    const items=puzzles(card.word,()=>.9999);
    assert.ok(items.length,card.word);
    for(const {parts,slots,bag,answer,en} of items){
      assert.deepEqual(slots.map(i=>parts[i]),answer,en);
      assert.deepEqual([...bag].sort(),[...answer].sort(),en);
      assert.notDeepEqual(bag,answer,en);
      total++;
    }
  }
  t.diagnostic(total+' playable patterns');
});

test('a missed grant can only be recovered from a clean horizontal lift',()=>{
  const start=()=>wheelTouch({touches:[{pageX:123,pageY:231}]});
  const up=(x,y)=>({touches:[],changedTouches:[{pageX:123+x,pageY:231+y}]});
  for(const dir of [-1,1]){
    const flick=start();
    assert.equal(flick.flick(up(33*dir,4)),33*dir);
    assert.equal(flick.flick(up(2*dir,1)),0);
    assert.equal(flick.flick(up(35*dir,-53)),0);
    assert.equal(flick.flick(up(-123,-231)),0);
    assert.equal(flick.flick({...up(71*dir,6),touches:[{}]}),0);
    const vertical=start();
    vertical.capture({pageX:125,pageY:253},{dx:2,dy:22,numberActiveTouches:1});
    assert.equal(vertical.flick(up(78*dir,28)),0);
    const claimed=start();
    claimed.capture({pageX:145,pageY:232},{dx:22,dy:1,numberActiveTouches:1});
    assert.equal(claimed.flick(up(94,17)),0);
  }
});
