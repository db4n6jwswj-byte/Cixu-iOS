'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
const {DatabaseSync}=require('node:sqlite');
const {initialState,reduce,queue,hydrate,backupOf}=require('../src/model');
const {examDecks,deckTaken,examImport}=require('../src/examDecks');

// Run the real form and data layer. Never open Expo's on-device database.
const sqlite=new DatabaseSync(':memory:');
const bridge={
  execAsync:async sql=>sqlite.exec(sql),
  getFirstAsync:async sql=>sqlite.prepare(sql).get(),
  getAllAsync:async sql=>sqlite.prepare(sql).all(),
  runAsync:async (sql,args)=>sqlite.prepare(sql).run(...args),
  withExclusiveTransactionAsync:async run=>{
    sqlite.exec('BEGIN EXCLUSIVE');
    try{await run(bridge);sqlite.exec('COMMIT');}
    catch(error){sqlite.exec('ROLLBACK');throw error;}
  },
};
const load=Module._load;
let dictionary,db;
try {
  Module._load=function(name,...args){
    if(name==='./dictionaryDb')return {};
    if(name==='expo-sqlite')return {openDatabaseAsync:async()=>bridge};
    return load.call(this,name,...args);
  };
  dictionary=require('../src/dictionary');
  db=require('../src/db.native');
} finally {Module._load=load;}

test('only a confirmed choice on the add sheet loads its own deck and changes the home deck',()=>{
  const React=require('react'),ts=require('typescript');
  const {renderToStaticMarkup}=require('react-dom/server');
  let confirmation,action,savedDeck,draft;
  const buttons=[];
  const host=({children})=>children;
  const mocks={
    'react-native':{Platform:{OS:'ios'},StyleSheet:{create:x=>x},
      Alert:{alert:(title,message,choices)=>{confirmation=choices;}}},
    './preferences':{readPreference:key=>{assert.equal(key,'lastAddDeck');return savedDeck;}},
    './FormControls':{Group:host,SettingsForm:host,DeckPicker:()=>null,FormButton:p=>{buttons.push(p);return null;},
      WordFields:p=>{draft=p.draft;return null;}},
    './ui':{useTheme:()=>({dark:true})},'./pronunciation':{},'./feedback':{},'./dictionary':dictionary,
  };
  const code=ts.transpileModule(fs.readFileSync(require.resolve('../src/Sheets'),'utf8'),{
    fileName:'Sheets.jsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,
      target:ts.ScriptTarget.ES2022,esModuleInterop:true},
  }).outputText;
  const out={};
  new Function('require','exports',code)(name=>mocks[name]||require(name.startsWith('.')?'../src/'+name:name),out);
  const editor=card=>{
    const state={cards:[{deck:'高考'},{deck:'自建'}],homeDeck:'自建'};
    renderToStaticMarkup(React.createElement(out.FormSheet,{sheet:{type:'edit',card},state}));
    return draft.deck;
  };
  assert.equal(editor(),'我的词库');
  savedDeck='高考';
  assert.equal(editor(),'高考');
  assert.equal(editor({id:'existing',deck:'自建',word:'test',examples:[]}),'自建');
  savedDeck='已删除';
  assert.equal(editor(),'我的词库');
  const render=(type,state)=>{
    buttons.length=0;
    renderToStaticMarkup(React.createElement(out.FormSheet,{sheet:{type},state,onCommit:a=>{action=a;}}));
    return buttons.find(p=>p.label.startsWith('GRE'));
  };
  const loaded=()=>examDecks.filter(item=>require.cache[require.resolve('../assets/exam-'+item.id+'.json')]);
  const base=initialState();
  assert.equal(render('deck',base),undefined);
  const gre=render('add',base);
  assert.ok(!gre.disabled);
  gre.onPress();
  assert.equal(confirmation[0].style,'cancel');
  assert.equal(confirmation[1].text,'导入并切换');
  assert.equal(action,undefined);
  assert.deepEqual(loaded(),[]);
  confirmation[1].onPress();
  assert.deepEqual(loaded().map(x=>x.id),['gre']);
  const imported=reduce(base,action);
  assert.equal(imported.homeDeck,'GRE');
  assert.ok(render('add',imported).disabled);
  assert.ok(deckTaken([[' ｇｒｅ ',1]],'GRE'));
  assert.equal(examImport('gre',[['GRE',1]],dictionary.readingExamples),null);
  assert.equal(examImport('other',[],dictionary.readingExamples),null);
});

test('all four optional libraries preserve the original queue, ratings and bilingual source credits across SQLite and a full backup',async t=>{
  t.after(()=>sqlite.close());
  await db.open();
  let now=Date.now(),state=initialState(now++);
  const original=state.homeDeck;
  state=reduce(state,{type:'rate',id:state.cards[0].id,grade:3},now++);
  const baseline=state;
  const before=queue(state,'learn',original,now);
  assert.equal(state.cards.length,3039);
  await db.write(bridge,null,state);
  const books=[[original,state.cards.length]];
  for(const {id,deck,count} of examDecks){
    const action=examImport(id,books,dictionary.readingExamples);
    assert.equal(action.type,'import');
    const next=reduce(state,action,now++);
    assert.equal(next.homeDeck,deck);
    assert.equal(next.cards.length,state.cards.length+count);
    assert.ok(queue(next,'learn',deck,now).every(card=>card.deck===deck));
    assert.ok(next.cards.slice(state.cards.length).every(c=>c.schedule===null&&c.word&&c.phonetic&&/\p{Script=Han}/u.test(c.meaning)));
    assert.equal(next.events,state.events);
    await db.write(bridge,state,next);
    state=next;
    books.push([deck,count]);
  }
  const reloaded=hydrate(await db.read(bridge));
  assert.equal(reloaded.cards.length,24959);
  const payload=JSON.parse(JSON.stringify(backupOf(reloaded)));
  const restored=reduce(initialState(now++),{type:'restore',backup:payload},now++);
  assert.deepEqual(backupOf(restored),backupOf(state));
  assert.deepEqual(restored.cards.slice(0,baseline.cards.length),baseline.cards);
  assert.deepEqual(restored.events,baseline.events);
  assert.deepEqual(queue(restored,'learn',original,now),before);
  const issue=restored.cards.find(c=>c.deck==='GRE'&&c.word==='issue');
  assert.ok(issue.examples.some(r=>r.zh&&r.en&&r.source.enId&&r.source.zhId));
});
