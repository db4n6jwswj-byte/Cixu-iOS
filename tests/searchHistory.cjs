'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createSearchHistory,viewedLookup}=require('../src/searchHistory');
const {notebookIndex}=require('../src/exampleWords');

function local(raw) {
  const values=new Map([['searchHistory',raw],['round','untouched']]);
  const preferences={
    readPreference:key=>values.get(key),
    writePreference:(key,value)=>value==null?values.delete(key):values.set(key,value),
  };
  const start=()=>createSearchHistory(preferences);
  return {values,start,preferences,history:start()};
}

test('the words survive a restart, without notes or progress, and can be cleared',()=>{
  const {values,start,history}=local();
  history.remember({word:'hello',meaning:'private',id:'1',schedule:{due:1}},'hell');
  history.remember({word:'curious',example:'private'},'好奇');
  assert.deepEqual(start().getSnapshot(),[{word:'curious',query:'好奇'},{word:'hello'}]);
  history.clear();
  assert.deepEqual([...values],[['round','untouched']]);
  assert.deepEqual(start().getSnapshot(),[]);
});

test('a word that is looked up again moves to the top, and only a change is announced',()=>{
  const {history}=local();
  let calls=0;
  const unsubscribe=history.subscribe(()=>calls++);
  history.remember({word:' Café '});
  history.remember({word:'tea'});
  history.remember({word:'CAFE'},'咖啡');
  const rows=history.getSnapshot();
  history.remember({word:'CAFE'},'咖啡');
  assert.equal(history.getSnapshot(),rows);
  assert.deepEqual(rows,[{word:'CAFE',query:'咖啡'},{word:'tea'}]);
  unsubscribe();
  history.clear();
  history.clear();
  assert.equal(calls,3);
});

test('reading a result counts, a prefix, a failed search or a pasted text does not',()=>{
  assert.equal(viewedLookup('hel',{word:'hello'}),null);
  assert.equal(viewedLookup('hello',null),null);
  assert.equal(viewedLookup('你好\n世界',{word:'hello'}),null);
  assert.deepEqual(viewedLookup('HELLO',{word:'hello'}),{word:'hello'});
  assert.deepEqual(viewedLookup('你好',{word:'hello'}),{query:'你好',word:'hello'});
});

test('an inflected form still finds its word in the notebook after a restart',()=>{
  const {history,start}=local();
  history.remember({word:'ran',lemma:'run',meaning:'run 的过去式',rootMeaning:'跑'});
  const [item]=start().getSnapshot();
  assert.equal(notebookIndex([{word:'run',id:1}])(item).id,1);
  assert.equal(notebookIndex([])(item),undefined);
});

test('the list ends after a hundred words',()=>{
  const {history,start}=local();
  for (let i=0;i<130;i++) history.remember({word:'word'+i});
  const rows=start().getSnapshot();
  assert.equal(rows.length,100);
  assert.equal(rows[0].word,'word129');
});

test('damaged or unavailable storage neither stops the lookup nor gets overwritten',()=>{
  assert.deepEqual(local('{').history.getSnapshot(),[]);
  const {history,preferences}=local('[null,{"word":42},{"word":"hello"},{"word":"Hello"}]');
  assert.deepEqual(history.getSnapshot(),[{word:'hello'}]);
  preferences.writePreference=()=>{throw Error('storage unavailable');};
  history.remember({word:'tea'});
  assert.equal(history.getSnapshot()[0].word,'tea');
  const unreadable=createSearchHistory({readPreference(){throw Error('read');},writePreference(){assert.fail();}});
  unreadable.remember({word:'hello'});
  assert.deepEqual(unreadable.getSnapshot(),[{word:'hello'}]);
});

test('a pinned word stays above the others, and one record can be removed',()=>{
  const {start,history}=local();
  for (const word of ['one','two','three']) history.remember({word});
  history.pin({word:'One'},true);
  history.remember({word:'four'});
  history.remember({word:'one'},'一');
  assert.deepEqual(start().getSnapshot(),[{word:'one',query:'一',pinned:true},{word:'four'},{word:'three'},{word:'two'}]);
  history.remove({word:'Three'});
  history.pin({word:'one'},false);
  assert.deepEqual(start().getSnapshot().map(row=>row.word),['one','four','two']);
  assert.equal(start().getSnapshot()[0].pinned,undefined);
});
