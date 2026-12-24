'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const {palette}=require('../src/appearance');
const {commonMeaning}=require('../src/meaningGuide');
const {guideExamples}=require('../src/readingGuide');
const {cards}=require('../src/model').initialState();
const get=word=>cards.find(c=>c.word===word);

// Exercise the same component used for new words, reviews and practice. Keep
// actual examples, guide data, POS parsing and styling. Stub only device APIs.
const orig=Module._load;
let dictionary;
try {
  Module._load=function(name,...args){return name==='./dictionaryDb'?{}:orig.call(this,name,...args);};
  dictionary=require('../src/dictionary');
} finally {Module._load=orig;}
const blank=()=>null, host=({children})=>children;
let theme,dimensions;
const labels=[];
function View({accessibilityLabel,children}){
  if(accessibilityLabel)labels.push(accessibilityLabel);
  return children;
}
function Text({accessibilityLanguage,accessibilityRole,style,accessibilityLabel,children}){
  if(accessibilityLabel)labels.push(accessibilityLabel);
  const value=Object.assign({},...[style].flat(Infinity));
  if(value.fontWeight==='700'&&value.color===theme.accent)return React.createElement('mark',null,children);
  if(accessibilityLanguage==='en-US'&&accessibilityRole!=='header')return React.createElement('q',null,children);
  return children;
}
const dependencies={
  'react-native':{
    useWindowDimensions:()=>dimensions,StyleSheet:{create:x=>x,absoluteFill:{}},Platform:{OS:'web'},
    Animated:{Value:class {interpolate(){return 1;}},View:host,multiply:blank},Easing:{bezier:blank},
    View,Text,Pressable:host,ScrollView:host,
  },
  './ui':{Glyph:blank,Raised:host,Fade:blank,fittedHeading:()=>32,useTheme:()=>theme},
  './dictionary':dictionary,'./ReferenceNotes':{ReferenceNotes:blank,Usage:blank},
  './feedback':{},'./PriorityAction':{PriorityAction:blank},'./searchHistory':{},'./pronunciation':{},
};
const source=fs.readFileSync(require.resolve('../src/StudyReading'),'utf8')+'\nexport { WordPeek };';
const code=ts.transpileModule(source,{fileName:'StudyReading.jsx',compilerOptions:{
  jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,
}}).outputText;
const components={};
new Function('require','exports',code)(name=>dependencies[name]||require(name.startsWith('.')?'../src/'+name.slice(2):name),components);
function render(card,props={},large=false,Component=components.StudyReading){
  labels.length=0;
  theme={...palette(large),lessMotion:true};
  dimensions={width:large?320:390,height:large?590:844,fontScale:large?1.7:1};
  return renderToStaticMarkup(React.createElement(Component,{
    card,state:{cards:[card]},revealed:true,onSpeak:blank,reduceMotion:true,...props,
  }));
}
const plain=text=>text.replace(/<[^>]+>|\s+/g,'');
const lookup={word:'render',dictionary:true,meaning:'vt. 回报, 给于'};
const saved={word:'render',id:'test',inNotebook:true,
  meaning:'vt. 回报, 给于, 付给, 汇报, 提出, 舍弃, 反映, 表示, 表演, 致使, 执行, 实施\nvi. 给予补偿\nn. 交纳, 打底'};

test('the main definition is identical for every example, review and retry',()=>{
  for(const word of ['advance','abstract']){
    const card=get(word);
    const rows=guideExamples(card,dictionary.studyExamples(card),false);
    assert.ok(new Set(rows.map(r=>r.sense).filter(Boolean)).size>1);
    const expected=commonMeaning(card);
    const first=render(card).split('<q>')[0];
    assert.ok(plain(first).includes(plain(expected.meaning)),word);
    assert.ok(first.includes('<mark>'+expected.focus+'</mark>'));
    rows.forEach((row,index)=>{
      const current={...card,schedule:{reps:index},priorityAt:index};
      const [main,example]=render(current,{exampleIndex:index}).split('<q>');
      assert.equal(main,first);
      if(row.sense)assert.ok(example.includes(row.sense),row.sense);
      if(row.zh)assert.ok(example.includes(row.zh));
    });
  }
});

test('full POS groups, inline second senses and notes survive both compact and large text layouts',()=>{
  for(const word of ['abuse','absorb','attendant','adopt','suspect']){
    const card=get(word);
    for(const large of [false,true]){
      const main=render(card,{},large).split('<q>')[0];
      const expected=commonMeaning(card);
      assert.ok(plain(main).includes(plain(expected.meaning)),word);
      assert.equal(main.match(/<mark>/g)?.length,1);
      assert.equal(labels.filter(label=>label.includes('常用义，'+expected.focus)).length,1);
    }
  }
});

test('render has the same highlighted reading and unobtrusive hint in the dictionary and saved card',()=>{
  const expected=commonMeaning(lookup);
  assert.equal(expected.focus,'使……变得');
  assert.ok(expected.hint);
  for(const card of [lookup,saved])for(const detail of [false,true])for(const large of [false,true]){
    const html=render(card,{detail},large);
    assert.ok(plain(html).includes(plain(expected.meaning+expected.hint)));
    assert.ok(html.includes('<mark>使……变得</mark>'));
    assert.doesNotMatch(html,/给于/);
  }
});

test('the example popover uses the same overlay and respects an existing personal entry',()=>{
  const result={item:lookup,token:'render',row:{en:'This could render it useless.'},bounds:{width:350,height:600},x:100,y:80};
  const peek=cards=>render(lookup,{result,cards},false,components.WordPeek);
  for(const cards of [[],[saved]]){
    const html=peek(cards);
    assert.ok(html.includes('<mark>使……变得</mark>'));
    assert.doesNotMatch(html,/给于/);
  }
  const edited={...saved,meaning:'我的释义。保留笔记。\n第二行。'};
  for(const html of [peek([edited]),render(edited)]){
    assert.ok(html.includes(edited.meaning));
    assert.doesNotMatch(html,/使……变得|<mark>/);
  }
});

test('no highlighted answer, translation, sense label or hint is rendered while concealed',()=>{
  for(const card of [get('advance'),lookup,saved]){
    const guide=commonMeaning(card);
    for(const props of [{revealed:false},{revealed:false,detail:true},{protectedWord:card.word},{protectedWord:card.word,detail:true}]){
      const html=render(card,props);
      assert.doesNotMatch(html,/<mark>|预支款|pay an advance　/);
      assert.ok(!html.includes(guide.focus));
      if(guide.hint)assert.ok(!html.includes(guide.hint));
    }
  }
});
