const test = require('node:test');
const assert = require('node:assert/strict');
const {festivalFor, festivals} = require('../src/festivalPolicy');
const {particlesFor,drawingFrame} = require('../src/particleMotion');

test('festival dates use the phone’s local day and change at midnight', ()=>{
  for (const [year,month,day,id,length] of [
    [2025,1,29,'spring',7], [2025,10,6,'moon',1],
    [2026,2,17,'spring',7], [2026,6,19,'dragon',1], [2026,9,25,'moon',1],
    [2026,12,24,'christmas',2], [2027,2,6,'spring',7], [2027,6,9,'dragon',1],
    [2027,9,15,'moon',1], [2028,5,28,'dragon',1], [2030,2,3,'spring',7],
    [2033,1,31,'spring',7],
  ]) {
    const at = i => new Date(year,month-1,day+i);
    assert.equal(festivalFor(at(0).getTime()-1),'');
    for (let i=0; i<length; i++) {
      assert.equal(festivalFor(at(i)),id);
      assert.equal(festivalFor(at(i+1).getTime()-1),id);
    }
    assert.equal(festivalFor(at(length)),'');
  }
  assert.equal(festivalFor(new Date(2028,5,27)),''); // Leap fifth month
  for (const bad of [null, {}, NaN, new Date(NaN)]) assert.equal(festivalFor(bad),'');
});

test('one regular occurrence per lunar holiday, including years with leap months', ()=>{
  for (let year=2024; year<=2036; year++) {
    const tally = {};
    for (let d=new Date(year,0,1); d.getFullYear()===year; d.setDate(d.getDate()+1)) {
      const id = festivalFor(d);
      if (id) tally[id]=(tally[id]||0)+1;
    }
    assert.deepEqual(tally,{spring:7,dragon:1,moon:1,christmas:2});
  }
});

test('no dependency on lunar Intl support within the almanac range', t=>{
  const sample = new Date(2023,0,22);
  if (new Intl.DateTimeFormat('en-u-ca-chinese').resolvedOptions().calendar==='chinese') {
    assert.equal(festivalFor(sample),'spring');
  }
  t.mock.method(Intl,'DateTimeFormat',function () { throw Error('no lunar calendar'); });
  assert.equal(festivalFor(sample),'');
  assert.equal(festivalFor(new Date(2023,11,25)),'christmas');
  assert.equal(festivalFor(new Date(2031,9,1)),'moon');
});

function luminance(hex) {
  const values = hex.slice(1).match(/../g).map(v=>Number.parseInt(v,16)/255);
  const [r,g,b] = values.map(v=>v<=0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4);
  return 0.2126*r+0.7152*g+0.0722*b;
}
function contrast(a,b) {
  const ratio=(luminance(a)+0.05)/(luminance(b)+0.05);
  return Math.max(ratio,1/ratio);
}
test('festival metadata covers all four IDs with readable day and night palettes', ()=>{
  assert.deepEqual(festivals.map(f=>f.id),['spring','dragon','moon','christmas']);
  for (const f of festivals) {
    assert.ok(f.title && f.subtitle && f.detail);
    for (const p of [f.light,f.dark]) {
      for (const token of [p.paper,p.ink,p.muted,p.accent,p.buttonInk]) {
        assert.match(token,/^#[a-f\d]{6}$/i);
      }
      for (const token of [p.soft,p.subtle]) assert.match(token,/^#[a-f\d]{8}$/i);
      for (const text of [p.ink,p.muted,p.accent]) {
        assert.ok(contrast(p.paper,text)>=4.5, f.id+' on '+p.paper+' with '+text);
      }
      assert.ok(contrast(p.accent,p.buttonInk)>=4.5, f.id+' main action');
    }
  }
});

function loadJsx(file,mocks) {
  const fs = require('node:fs');
  const ts = require('typescript');
  const code = ts.transpileModule(fs.readFileSync(require.resolve('../src/'+file),'utf8'),{
    fileName:file+'.jsx',
    compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
  }).outputText;
  const out = {};
  new Function('require','exports',code)(name=>mocks[name]||require(name),out);
  return out;
}

test('the four scenes and their previews can be drawn together without SVG ID collisions', ()=>{
  const React = require('react');
  const {renderToStaticMarkup} = require('react-dom/server');
  const svg = {__esModule:true,default:'svg'};
  for (const tag of ['G','Path','Circle','Ellipse','Defs','LinearGradient','RadialGradient','Stop','Rect']) {
    svg[tag]=tag[0].toLowerCase()+tag.slice(1);
  }
  const native = {
    StyleSheet:{absoluteFill:{}}, View:({children})=>children,
    useWindowDimensions:()=>({height:667,width:375,fontScale:1.3}),
  };
  const out=loadJsx('Festival',{'react-native-svg':svg,'react-native':native,'./festivalPolicy':{festivals},
    './particleMotion':{drawingFrame}});
  const render = props=>React.createElement(out.FestivalScene,props);
  assert.equal(renderToStaticMarkup(render({id:'unknown'})),'');
  const scenes = festivals.flatMap(({id})=>[false,true].flatMap(dark=>
    [false,true].map(preview=>render({id,dark,preview,key:id+dark+preview}))));
  const markup = renderToStaticMarkup(React.createElement(React.Fragment,null,...scenes));
  const frames = [...markup.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)];
  assert.equal(frames.length,16);
  const seen = new Set();
  for (const [frame] of frames) {
    assert.match(frame,/<path /);
    assert.doesNotMatch(frame,/NaN|undefined|Infinity|<image |<text /);
    const ids = [...frame.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
    for (const id of ids) {
      assert.ok(!seen.has(id),id);
      seen.add(id);
    }
    for (const [,name] of frame.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(name),name);
    for (const [,offset] of frame.matchAll(/offset="([^"]+)"/g)) {
      assert.match(offset,/^\d+(\.\d+)?%?$/); // iOS rejects offsets like ".5".
    }
  }
});

test('each particle path loops without a seam and stays clear of the toolbar and study controls', ()=>{
  const families={spring:['petal'],dragon:['wake','spray'],moon:['bloom','light','wake'],christmas:['snow']};
  for (const [width,height,top,fontScale] of [
    [320,568,20,1],[375,667,20,1],[393,852,59,1],[430,932,59,1],
    [375,812,44,1.2],[393,852,0,1],[768,1024,24,1],
  ]) {
    const window={width,height,fontScale};
    assert.equal(drawingFrame(window,true).scale,1);
    for (const {id} of festivals) {
      const plan=particlesFor(id,window,top);
      assert.ok(plan.ms>=6000 && plan.tracks.length<=10);
      const kinds=new Set(plan.tracks.map(t=>t.kind));
      for (const kind of families[id]) assert.ok(kinds.has(kind),id+' '+kind+' '+width);
      assert.equal(plan.inputRange[0],0);
      assert.equal(plan.inputRange.at(-1),1);
      for (const track of plan.tracks) {
        const {frames}=track;
        assert.equal(frames.length,plan.inputRange.length);
        assert.deepEqual(frames[0],frames.at(-1));
        assert.ok(frames.some(f=>f.opacity===0));
        assert.ok(frames.some(f=>f.opacity>0));
        for (const f of frames) {
          assert.ok(Object.values(f).every(Number.isFinite));
          assert.ok(f.opacity>=0&&f.opacity<1&&f.stretch>0);
          if (!f.opacity) continue;
          assert.ok(f.y>top+48&&f.y+track.height<height*.32,id+' vertical position');
          assert.ok(f.x>=0&&f.x+track.width<=width,id+' horizontal position');
        }
      }
    }
  }
  assert.equal(particlesFor('unknown',{width:390,height:800}),null);
  assert.equal(particlesFor('moon',{width:0,height:0}),null);
});

test('only visible home mounts the single non-blocking native clock, stopped on cleanup', ()=>{
  const React=require('react');
  const {renderToStaticMarkup}=require('react-dom/server');
  const effects=[];
  const calls=[];
  const native={
    Animated:{
      Value:class {
        interpolate({inputRange,outputRange}) {
          assert.equal(inputRange.length,outputRange.length);
          return outputRange[0];
        }
        setValue(value) { assert.equal(value,0); }
      },
      loop:()=>({start:()=>calls.push('start'),stop:()=>calls.push('stop')}),
      timing:(_,config)=>{calls.push(config);},
      View:({children})=>children,
    },
    Platform:{OS:'ios'},Easing:{linear:x=>x},StyleSheet:{create:v=>v,absoluteFill:{}},
    View:({children})=>children,useWindowDimensions:()=>({width:393,height:852,fontScale:1}),
  };
  const layers=loadJsx('FestivalParticles',{
    react:{...React,useEffect:fn=>effects.push(fn)},'react-native':native,
    'react-native-svg':{__esModule:true,default:'svg',Path:'path'},'./particleMotion':{particlesFor},
  });
  const {FestivalBackground,FestivalMotionContext}=loadJsx('seasonal',{
    'react-native':native,'./festivalPolicy':{festivals,festivalFor},'./preferences':{},
    './FestivalParticles':layers,'./Festival':{FestivalScene:()=>null},
  });
  function render(visible,home,settings={}) {
    const scene=React.createElement(FestivalBackground,{home,t:{top:59,festival:festivals[0],...settings}});
    renderToStaticMarkup(visible==null?scene:React.createElement(FestivalMotionContext.Provider,{value:visible},scene));
  }
  render(null,true);
  render(true,false);
  render(false,true);
  for (const option of ['lessMotion','reader','reduceGlass']) render(true,true,{[option]:true});
  assert.equal(effects.length,0);
  for (const festival of festivals) {
    render(true,true,{festival});
    assert.equal(effects.length,1);
    const stop=effects.pop()();
    const config=calls.shift();
    assert.equal(config.isInteraction,false);
    assert.equal(config.useNativeDriver,true);
    assert.equal(config.toValue,1);
    stop();
    assert.deepEqual(calls.splice(0),['start','stop']);
  }
});
