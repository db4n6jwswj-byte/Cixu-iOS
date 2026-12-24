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

test('native library and history show one continuous theme behind recycled rows and placeholders',()=>{
  const React=require('react'),ts=require('typescript'),fs=require('node:fs');
  const {renderToStaticMarkup}=require('react-dom/server');
  const model=require('../src/model'),original=model.initialState(),now=Date.now();
  const state=model.reduce(original,{type:'rate',id:original.cards[0].id,grade:3},now);
  const host=({children})=>children??null;
  const seen=[];
  const capture=kind=>props=>{seen.push([kind,props]);return host(props);};
  const swift=new Proxy({
    useNativeState:()=>({}),Toolbar:Object.assign(host,{Content:host}),
    Mask:Object.assign(capture('mask'),{Content:host}),
    ContextMenu:Object.assign(capture('menu'),{Trigger:host,Items:host}),
    Button:capture('button'),List:Object.assign(host,{ForEach:props=>{
      seen.push(['pool',props]);
      return props.children({item:props.data[0],index:0});
    }}),
  },{get:(o,k)=>o[k]||host});
  const modifiers=new Proxy({shapes:{rectangle:()=>({})},Animation:{smooth:()=>({})}},
    {get:(o,k)=>o[k]||((...args)=>[k,...args])});
  let theme;
  const mocks={
    'react-native':{Platform:{Version:'26'},View:host,useWindowDimensions:()=>({width:393,fontScale:1})},
    '@expo/ui/swift-ui':swift,'@expo/ui/swift-ui/modifiers':modifiers,
    './ui':{Scene:capture('scene'),useTheme:()=>theme},
    './rowStyle.ios':{ownStyles:false,listRow:()=>['plain'],pageEdges:[]},
    './model':model,'./libraryData':require('../src/libraryData'),'./meaningGuide':require('../src/meaningGuide'),
    './Apple':{BookMenu:host,Segments:host},'./TabMotion.ios':{MovingContent:host},'./Symbols.ios':{SwiftMark:host},
    './PracticeLinks':{LibraryLinks:host},'./PracticeChart':{PracticeChart:host},
    './ReviewOutlook':{ReviewLink:capture('agenda')},
    './typeStyle.ios':require('../src/typeStyle.ios'),
  };
  const code=ts.transpileModule(fs.readFileSync(require.resolve('../src/NativeScreens.ios'),'utf8'),{
    fileName:'NativeScreens.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,
      module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
  }).outputText;
  const out={};
  new Function('require','exports',code)(name=>mocks[name]||(name.startsWith('react')?require(name):{}),out);
  for(const dark of [false,true])for(const Page of [out.Library,out.Stats]){
    theme={...palette(dark),dark,reduceGlass:!dark};
    seen.length=0;
    const onAbout=()=>{};
    renderToStaticMarkup(React.createElement(Page,{state,now,onAbout}));
    const find=kind=>seen.find(([name])=>name===kind)?.[1];
    if(Page===out.Stats){
      assert.equal(find('agenda').onAbout,onAbout);
      assert.equal(find('agenda').state,state);
      assert.equal(find('agenda').now,now);
    }else assert.equal(find('agenda'),undefined);
    assert.equal(find('scene').readingList,true);
    assert.equal(!!find('mask'),!theme.reduceGlass);
    for(const kind of ['pool',Page===out.Library?'menu':'button']){
      const props=find(kind);
      assert.ok(props?.modifiers.some(m=>m?.[0]==='listRowBackground'&&m[1]==='#00000000'),kind);
    }
  }
});
