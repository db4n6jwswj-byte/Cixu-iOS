'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const {palette,wallpaperNames}=require('../src/appearance');
const {scenes}=require('../src/sceneCatalog');
const {festivals}=require('../src/festivalPolicy');
const card=require('../src/model').initialState().cards.find(item=>item.word==='advance');
let dictionary;
const load=Module._load;
try {
  Module._load=function(name,...args){return name==='./dictionaryDb'?{}:load.call(this,name,...args);};
  dictionary=require('../src/dictionary');
} finally {Module._load=load;}

const blank=()=>null,host=({children})=>children;
let theme,actions,labels,paths,words,cursor,slots,topInset,fade;
// Only keep the study item's state between static renders. Child views are
// rendered by React, including real meanings, tappable sentences and phrases.
const deps={
  react:{...React,useState(value){
    if(cursor==null)return React.useState(value);
    const n=cursor++;
    if(!(n in slots))slots[n]=value;
    return [slots[n],next=>{slots[n]=typeof next==='function'?next(slots[n]):next;}];
  }},
  'react-native':{
    useWindowDimensions:()=>({width:320,height:568,fontScale:1.65}),
    Platform:{OS:'web'},StyleSheet:{create:x=>x,absoluteFill:{}},
    Animated:{Value:class {interpolate(){return 1;}},View:host,multiply:blank},Easing:{bezier:blank},
    ScrollView:props=>{
      if(props.contentContainerStyle)topInset=Object.assign({},...props.contentContainerStyle).paddingTop;
      return props.children;
    },
    View:props=>{if(props.accessibilityLabel)labels.push(props.accessibilityLabel);return props.children;},
    Text:props=>{
      if(props.accessibilityLabel)labels.push(props.accessibilityLabel);
      if(props.onPress)words.push([props.children].flat()[0]);
      return props.children;
    },
    Pressable:props=>{
      if(props.accessibilityLabel)actions.set(props.accessibilityLabel,props);
      return props.children;
    },
  },
  'react-native-svg':{__esModule:true,default:host,Path:({d})=>{paths.push(d);return null;},Circle:blank},
  './dictionary':dictionary,'./ui':{Glyph:blank,Fade:props=>{fade=props;return null;},fittedHeading:()=>32,useTheme:()=>theme},
  './feedback':{feedback:blank},'./pronunciation':{stopVoice:blank},
  './PriorityAction':{PriorityAction:blank},'./searchHistory':{},
};
for(const file of ['FestivalStamp','ReadingEtching','ReferenceNotes','StudyReading']){
  const source=fs.readFileSync(require.resolve('../src/'+file),'utf8');
  const js=ts.transpileModule(source,{fileName:file+'.jsx',compilerOptions:{
    jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,
  }}).outputText;
  const out={};
  new Function('require','exports',js)(name=>deps[name]||require(name.startsWith('.')?'../src/'+name.slice(2):name),out);
  deps['./'+file]=out;
}
function Study(props){
  cursor=0;
  try {return deps['./StudyReading'].StudyReading(props);}
  finally {cursor=null;}
}
function draw(props={},style={}){
  theme={...palette(!!style.dark),wallpaper:'ice',lessMotion:true,...style};
  actions=new Map();labels=[];paths=[];words=[];
  fade=topInset=undefined;
  return renderToStaticMarkup(React.createElement(Study,{
    card,state:{cards:[card]},revealed:true,onSpeak:blank,onDetail:blank,reduceMotion:true,...props,
  }));
}

test('recall removes every answer and target link, keeps other lookups and restores the selected sentence',()=>{
  slots=[];
  const answer=draw();
  assert.match(answer,/进步/);
  assert.match(answer,/出版社/);
  assert.match(answer,/在会议召开前/);
  assert.ok(words.includes('advance'));
  actions.get('遮义自测').onPress();
  const hidden=draw();
  assert.match(hidden,/publisher/);
  assert.doesNotMatch(hidden+labels.join(' '),/进步|出版社|预支款|会议召开|完整词条|常用义/);
  assert.ok(words.includes('publisher')&&!words.includes('advance'));
  assert.ok(actions.has('朗读例句'));
  actions.get('恢复释义').onPress();
  assert.equal(draw(),answer);
  actions.get('遮义自测').onPress();
  draw();
  const next=[...actions.keys()].find(s=>s.startsWith('换一句'));
  actions.get(next).onPress();
  const other=draw();
  assert.match(other,/handwritten/);
  assert.doesNotMatch(other,/手写草稿|会议召开/);
  assert.ok(!words.includes('advances'));
  actions.get('恢复释义').onPress();
  assert.match(draw(),/手写草稿/);
});

test('the study-only toggle cannot unlock an unrevealed or protected item',()=>{
  slots=[];
  for(const props of [{revealed:false},{protectedWord:card.word},{detail:true,protectedWord:card.word}]){
    assert.doesNotMatch(draw(props),/遮义自测|恢复释义|进步|出版社|预支款|会议召开/);
  }
  assert.doesNotMatch(draw({detail:true}),/遮义自测|恢复释义/);
  const first=draw({busy:true});
  assert.equal(actions.get('遮义自测').disabled,true);
  actions.get('遮义自测').onPress();
  assert.equal(draw(),first);
});

test('detail ornaments start below the entire top fade, even with large text on a compact screen',()=>{
  const themes=[...scenes.map(scene=>({scene})),...festivals.map(festival=>({festival})),
    ...Object.keys(wallpaperNames).map(wallpaper=>({wallpaper}))];
  for(const dark of [true,false])for(const style of themes){
    slots=[];
    draw({detail:true,card:{word:'curious',meaning:'好奇的'}},{...style,dark});
    assert.ok(paths.length>=2);
    assert.equal(fade.edge,'top');
    assert.ok(fade.height>0 && topInset>=fade.height+2);
  }
  slots=[];
  draw({detail:false});
  assert.equal(fade.edge,'bottom');
  assert.equal(topInset,4);
});

test('each day and night scene, holiday and wallpaper gets a different etching without touching a long entry',()=>{
  slots=[];
  const word='an exceptionally long imported phrase';
  const themes=[...scenes.map(scene=>({scene})),...festivals.map(festival=>({festival})),
    ...Object.keys(wallpaperNames).map(wallpaper=>({wallpaper}))];
  for(const dark of [true,false]){
    const drawings=new Set();
    for(const style of themes){
      const html=draw({card:{word,meaning:'自定义词条'}},{...style,dark});
      assert.ok(html.includes(word)&&html.includes('自定义词条'));
      assert.ok(paths.length>=2&&paths.every(d=>/^M/.test(d)));
      drawings.add(paths.join(' '));
    }
    assert.equal(drawings.size,themes.length);
  }
});
