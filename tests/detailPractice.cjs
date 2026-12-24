'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');

// Render the actual detail and study components. Replace platform views and
// capture Pressable handlers so the selected bilingual example can be checked.
const load=Module._load;
let dictionary;
try {
  Module._load=function(name,...args){return name==='./dictionaryDb'?{}:load.call(this,name,...args);};
  dictionary=require('../src/dictionary');
} finally {Module._load=load;}
const host=({children})=>children;
const blank=()=>null;
const buttons=new Map();
const native={
  useWindowDimensions:()=>({width:320,height:620,fontScale:1.6}),
  StyleSheet:{create:x=>x,absoluteFill:{}},Platform:{OS:'web',select:o=>o.web},
  Animated:{Value:class {interpolate(){return 1;}},View:host,multiply:blank},Easing:{bezier:blank},
  View:host,ScrollView:host,Text:host,
  Pressable:props=>{
    if (props.accessibilityLabel) buttons.set(props.accessibilityLabel,props);
    return props.children;
  },
};
const dependencies={
  'react-native':native,'./dictionary':dictionary,'./feedback':{feedback:blank},
  './StudyChrome':{},'./studySwipe':{},'./model':{},'./pronunciation':{stopVoice:blank},
  './PriorityAction':{PriorityAction:blank},'./searchHistory':{},
  './ui':{Glyph:blank,IconButton:blank,Fade:blank,fittedHeading:()=>32,useTheme:()=>({lessMotion:true,bottom:0})},
};
for(const file of ['ReferenceNotes','StudyReading','Study']){
  const source=fs.readFileSync(require.resolve('../src/'+file),'utf8');
  const code=ts.transpileModule(source,{fileName:file+'.jsx',
    compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
  }).outputText;
  const out={};
  new Function('require','exports',code)(name=>dependencies[name]||require(name.startsWith('.')?'../src/'+name.slice(2):name),out);
  dependencies['./'+file]=out;
}
const {WordDetail}=dependencies['./Study'];
const {StudyReading}=dependencies['./StudyReading'];
const card={word:'illustrate',meaning:'v. 举例说明',deck:'私人词库',id:'personal',examples:[
  {en:'These charts illustrate the change.',zh:'这些图表展示了变化。'},
  {en:'The artist illustrated a new book.',zh:'这位画家为一本新书画了插图。'},
]};
function render(props={},Component=WordDetail){
  buttons.clear();
  return renderToStaticMarkup(React.createElement(Component,{card,state:{cards:[card]},onAtlas:blank,
    onSpeak:blank,onExercise:blank,reduceMotion:true,...props}));
}

test('detail exercises retain the original card, exact selected example, star map and listening controls',()=>{
  const actions=[];
  const html=render({onExercise:(...args)=>actions.push(args)});
  assert.match(html,/连听词句/);
  assert.ok(buttons.has('词汇星图'));
  assert.ok(buttons.has('朗读例句'));
  buttons.get('练搭配').onPress();
  buttons.get('跟读第 2 句').onPress();
  assert.equal(actions[0][0],'pairs');
  assert.equal(actions[0][1],card);
  const [mode,selected,row]=actions[1];
  assert.equal(mode,'repeat');
  assert.equal(selected,card);
  assert.equal(row.en,card.examples[1].en);
  assert.equal(row.zh,card.examples[1].zh);
});

test('hidden, protected and ordinary study cards cannot expose an exercise',()=>{
  for(const [Component,props] of [[WordDetail,{protectedWord:'secret'}],[WordDetail,{onExercise:undefined}],
    [StudyReading,{detail:true,revealed:false}],[StudyReading,{revealed:true}],[StudyReading,{revealed:false}]]){
    assert.doesNotMatch(render(props,Component),/练搭配|跟读/);
  }
});

test('personal examples require the target and a translation, and do not borrow an unrelated word guide',()=>{
  const custom={...card,word:'zorbex',examples:[
    {en:'Zorbex is a name.'},{en:'A different word.',zh:'另一个词。'},
    {en:'The name is Zorbex.',zh:'名字是 Zorbex。'},
  ]};
  render({card:custom});
  assert.equal(buttons.has('练搭配'),false);
  assert.equal(buttons.has('跟读第 1 句'),false);
  assert.equal(buttons.has('跟读第 2 句'),false);
  assert.equal(buttons.has('跟读第 3 句'),true);
});
