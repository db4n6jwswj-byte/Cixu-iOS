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

test('history survives a bundle restart without copying private notes or progress',()=>{
  const {values,start,history}=local();
  history.remember({word:'hello',meaning:'private',id:'1',schedule:{due:1}},'hell');
  history.remember({word:'curious',example:'private'},'好奇');
  assert.deepEqual(start().getSnapshot().items,[{word:'curious',query:'好奇'},{word:'hello'}]);
  history.remove({word:'HELLO'});
  assert.deepEqual(start().getSnapshot().items,[{word:'curious',query:'好奇'}]);
  history.clear();
  assert.deepEqual([...values],[['round','untouched']]);
  assert.deepEqual(start().getSnapshot().items,[]);
});

test('repeated lookups move to the top, listeners only fire for changes',()=>{
  const {history}=local();
  let calls=0;
  const unsubscribe=history.subscribe(()=>calls++);
  history.remember({word:' Café '});
  history.remember({word:'tea'});
  history.remember({word:'CAFE'},'咖啡');
  const snapshot=history.getSnapshot();
  history.remember({word:'CAFE'},'咖啡');
  assert.equal(history.getSnapshot(),snapshot);
  assert.deepEqual(snapshot.items,[{word:'CAFE',query:'咖啡'},{word:'tea'}]);
  unsubscribe();
  history.clear();
  assert.equal(calls,3);
});

test('a passive lookup requires a match, not a prefix, failed search or pasted paragraph',()=>{
  assert.equal(viewedLookup('hel',{word:'hello'}),null);
  assert.equal(viewedLookup('hello',null),null);
  assert.equal(viewedLookup('你好\n世界',{word:'hello'}),null);
  assert.deepEqual(viewedLookup('HELLO',{word:'hello'}),{word:'hello'});
  assert.deepEqual(viewedLookup('你好',{word:'hello'}),{query:'你好',word:'hello'});
});

test('confirmed inflections resolve against the live notebook after restart',()=>{
  const {history,start}=local();
  history.remember({word:'ran',lemma:'run',meaning:'run 的过去式',rootMeaning:'跑'});
  const [item]=start().getSnapshot().items;
  assert.equal(notebookIndex([{word:'run',id:1}])(item).id,1);
  assert.equal(notebookIndex([])(item),undefined);
});

test('long histories preserve even the earliest entry across a restart',()=>{
  const {history,start}=local();
  const historyLimit=260;
  for (let i=0;i<=historyLimit;i++) history.remember({word:'word'+i});
  const items=start().getSnapshot().items;
  assert.ok(items.length>6);
  assert.equal(items.length,historyLimit+1);
  assert.equal(items[0].word,'word'+historyLimit);
  assert.equal(items.at(-1).word,'word0');
});

test('malformed preferences and failed storage do not break lookup or silently clear history',()=>{
  assert.deepEqual(local('{').history.getSnapshot().items,[]);
  const {history,preferences}=local('[null,{"word":42},{"word":"hello"},{"word":"Hello"}]');
  preferences.writePreference=()=>{throw Error('storage unavailable');};
  history.clear();
  assert.deepEqual(history.getSnapshot(),{failed:true,items:[{word:'hello'}]});
  const unreadable=createSearchHistory({readPreference(){throw Error('read');},writePreference(){assert.fail();}});
  unreadable.remember({word:'hello'});
  assert.equal(unreadable.getSnapshot().failed,true);
  assert.equal(unreadable.getSnapshot(),unreadable.getSnapshot());
});
