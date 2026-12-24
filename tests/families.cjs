'use strict';
const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const {DatabaseSync}=require('node:sqlite');
const {gunzipSync}=require('node:zlib');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const {familyFor}=require('../src/wordFamilies');

test('spelling, inflections and part-specific glosses resolve to an independent family',()=>{
  const rows=familyFor('success');
  assert.deepEqual(rows.slice(0,3).map(r=>[r.word,r.part]),
    [['succeed','v.'],['successful','adj.'],['successfully','adv.']]);
  assert.match(rows[0].meaning,/成功/);
  assert.match(familyFor('nature').find(r=>r.word==='natural').meaning,/^自然的/);
  assert.deepEqual(familyFor('Succeeds'),familyFor('succeed'));
  assert.deepEqual(familyFor('succeeded','succeed'),familyFor('succeed'));
  assert.ok(familyFor('France').some(r=>r.word==='French'));
  for(const word of ['',undefined,'zorbex','look forward to'])assert.deepEqual(familyFor(word),[]);
  for(const [a,b] of [['water','underway'],['read','readiness'],['country','county'],['secret','secretary']]){
    assert.ok(!familyFor(a).some(r=>r.word===b));
    assert.ok(!familyFor(b).some(r=>r.word===a));
  }
});

test('all indexed destinations have a spelling, a POS and Chinese text, with no self links or duplicates',()=>{
  const rows=require('../assets/word-families.json');
  let previous='',count=0;
  for(const [word,,...links] of rows){
    assert.ok(previous<=word && links.length<=8,word);
    previous=word;
    if(!links.length)continue;
    count++;
    const relatives=familyFor(word);
    assert.equal(relatives.length,links.length,word);
    const seen=new Set([word.toLowerCase()]);
    for(const entry of relatives){
      assert.ok(entry.word && !seen.has(entry.word.toLowerCase()),word);
      seen.add(entry.word.toLowerCase());
      assert.ok(entry.part && /[一-鿿]/.test(entry.meaning),entry.word);
    }
  }
  assert.ok(count>25000);
});

// Exercise the real detail and the existing offline database with only
// the Expo file handle and native view primitives replaced.
const db=new DatabaseSync(require.resolve('../assets/dictionary.db'),{readOnly:true});
after(()=>db.close());
const manifest=JSON.parse(db.prepare('SELECT manifest FROM catalog').get().manifest);
const page=db.prepare('SELECT payload FROM pages WHERE name=?');
const bridge={openDictionary:async()=>({manifest,
  read:async name=>JSON.parse(gunzipSync(page.get(name).payload).toString('utf8'))})};
const load=Module._load;
let dictionary;
try {
  Module._load=function(name,...args){return name==='./dictionaryDb'?bridge:load.call(this,name,...args);};
  dictionary=require('../src/dictionary');
} finally { Module._load=load; }
const blank=()=>null,host=({children})=>children,buttons=new Map();
const dependencies={
  'react-native':{
    useWindowDimensions:()=>({width:320,height:620,fontScale:1.6}),
    StyleSheet:{create:x=>x,absoluteFill:{}},Platform:{OS:'web'},
    Animated:{Value:class {interpolate(){return 1;}},View:host,multiply:blank},Easing:{bezier:blank},
    View:host,Text:host,ScrollView:host,
    Pressable:props=>{
      if(props.accessibilityHint==='查看完整词条')buttons.set(props.accessibilityLabel.split('，')[0],props);
      return props.children;
    },
  },
  './dictionary':dictionary,'./feedback':{feedback:blank},'./pronunciation':{},
  './PriorityAction':{PriorityAction:blank},'./searchHistory':{},
  './ui':{Glyph:blank,Fade:blank,fittedHeading:()=>32,useTheme:()=>({lessMotion:true})},
};
for(const file of ['ReferenceNotes','StudyReading']){
  const source=fs.readFileSync(require.resolve('../src/'+file),'utf8');
  const code=ts.transpileModule(source,{fileName:file+'.jsx',
    compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
  }).outputText;
  const out={};
  new Function('require','exports',code)(name=>dependencies[name]||require(name.startsWith('.')?'../src/'+name.slice(2):name),out);
  dependencies['./'+file]=out;
}
function render(props={}){
  buttons.clear();
  return renderToStaticMarkup(React.createElement(dependencies['./StudyReading'].StudyReading,{
    card:{word:'success',meaning:'n. 成功'},state:{cards:[]},detail:true,revealed:true,reduceMotion:true,
    onDetail:blank,onSpeak:blank,...props,
  }));
}

test('success opens a full dictionary entry or an existing card without changing it',async()=>{
  const opened=[];
  const saved=Object.freeze({id:'mine',word:'successful',meaning:'adj. 我自己的笔记'});
  const html=render({state:{cards:[saved]},onDetail:item=>opened.push(item)});
  assert.match(html,/派生词/);
  assert.deepEqual([...buttons.keys()],['succeed','successful','successfully']);
  await buttons.get('succeed').onPress();
  assert.equal(opened[0].word,'succeed');
  assert.ok(opened[0].dictionary && opened[0].phonetic);
  assert.match(opened[0].meaning,/成功/);
  await buttons.get('successful').onPress();
  assert.equal(opened[1],saved);
  render({state:{cards:[saved]},onDetail:item=>opened.push(item)});
  await Promise.all([buttons.get('succeed').onPress(),buttons.get('successful').onPress()]);
  assert.deepEqual(opened.slice(2),[saved]);
});

test('hidden, protected and brief views contain no family navigation',()=>{
  for(const props of [{revealed:false},{protectedWord:'succeed'},{detail:false},{onDetail:undefined}]){
    assert.doesNotMatch(render(props),/派生词/);
    assert.equal(buttons.size,0);
  }
});
