'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createSearchHistory,viewedLookup,orderedHistory}=require('../src/searchHistory');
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

test('undo a removal once with the original chronological position, pin, count and Chinese lookup intact',()=>{
  const {history,start,values}=local();
  history.remember({word:'tea'});
  history.remember({word:'coffee'},'咖啡');
  history.remember({word:'coffee'},'咖啡');
  history.setPinned({word:'coffee'},true);
  history.remember({word:'sugar'});
  const before=start().getSnapshot().items;
  const undo=history.remove({word:'COFFEE'});
  assert.deepEqual(start().getSnapshot().items,[{word:'sugar'},{word:'tea'}]);
  assert.equal(values.get('searchHistory').includes('coffee'),false);
  history.setOrder('frequent');
  history.remember({word:'milk'});
  assert.equal(undo(),true);
  assert.equal(undo(),false);
  assert.deepEqual(start().getSnapshot().items,[{word:'milk'},...before]);
  assert.equal(start().getSnapshot().order,'frequent');
  assert.equal(values.get('round'),'untouched');
});

test('removed rows stay gone after a clear, another removal or fresh lookup; failed restores can be retried',()=>{
  const {history,start,preferences}=local('[{"word":"first"},{"word":"second"},{"word":"third"}]');
  const undoFirst=history.remove({word:'first'});
  const undoSecond=history.remove({word:'second'});
  assert.equal(undoFirst(),false);
  history.remember({word:'second'});
  assert.equal(undoSecond(),false);
  const again=history.remove({word:'second'});
  const save=preferences.writePreference;
  preferences.writePreference=()=>{throw Error('readonly');};
  assert.equal(again(),false);
  assert.equal(history.getSnapshot().failed,true);
  preferences.writePreference=save;
  assert.equal(again(),true);
  const undoLast=history.remove({word:'third'});
  history.clear();
  assert.equal(undoLast(),false);
  assert.deepEqual(start().getSnapshot().items,[]);
});

test('new lookups count once each, duplicate actions in the same visit do not notify',()=>{
  const {history}=local();
  let calls=0;
  const visit={};
  const unsubscribe=history.subscribe(()=>calls++);
  history.remember({word:' Café '});
  history.remember({word:'tea'});
  history.remember({word:'CAFE'},'咖啡',visit);
  const snapshot=history.getSnapshot();
  history.remember({word:'CAFE'},'咖啡',visit);
  assert.equal(history.getSnapshot(),snapshot);
  assert.deepEqual(snapshot.items,[{word:'CAFE',query:'咖啡',count:2},{word:'tea'}]);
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
  assert.deepEqual(history.getSnapshot(),{failed:true,order:'recent',items:[{word:'hello'}]});
  const unreadable=createSearchHistory({readPreference(){throw Error('read');},writePreference(){assert.fail();}});
  unreadable.remember({word:'hello'});
  assert.equal(unreadable.getSnapshot().failed,true);
  assert.equal(unreadable.getSnapshot(),unreadable.getSnapshot());
});

test('legacy history stays chronological by default, frequency and ties survive restarts',()=>{
  const {start,history}=local('[{"word":"café","query":"咖啡"},{"word":"tea"}]');
  const words=h=>orderedHistory(h.getSnapshot().items,h.getSnapshot().order).map(row=>row.word);
  assert.equal(history.getSnapshot().order,'recent');
  history.remember({word:'CAFE'},'咖啡');
  history.remember({word:'tea'});
  history.remember({word:'fresh'});
  assert.deepEqual(words(history),['fresh','tea','CAFE']);
  history.setOrder('frequent');
  assert.deepEqual(words(start()),['tea','CAFE','fresh']);
  history.remember({word:'CAFE'},'咖啡');
  history.remember({word:'newest'});
  assert.deepEqual(words(start()),['CAFE','tea','newest','fresh']);
  history.setOrder('recent');
  assert.deepEqual(words(start()),['newest','CAFE','fresh','tea']);
});

test('pinning and unpinning retain the true query order, form and lookup count',()=>{
  const {history,start,values}=local();
  const ranked=()=>{const {items,order}=start().getSnapshot();return orderedHistory(items,order);};
  history.remember({word:'ran',lemma:'run',meaning:'run 的过去式',rootMeaning:'跑'});
  history.remember({word:'talk'});
  history.remember({word:'talk'});
  history.setPinned({word:'RAN'},true);
  assert.equal(ranked()[0].pinned,true);
  assert.equal(ranked()[0].lemma,'run');
  history.setOrder('frequent');
  assert.equal(ranked()[0].word,'ran');
  history.remember({word:'ran'},'跑过');
  history.remember({word:'talk'});
  assert.equal(ranked()[0].query,'跑过');
  assert.equal(ranked()[0].count,2);
  assert.equal(ranked()[0].pinned,true);
  assert.equal(notebookIndex([{word:'run',id:1}])(ranked()[0]).id,1);
  history.setPinned({word:'ran'},false);
  assert.deepEqual(ranked().map(row=>row.word),['talk','ran']);
  assert.equal(ranked()[1].pinned,undefined);
  history.setPinned({word:'talk'},true);
  history.remove({word:'TALK'});
  assert.equal(ranked().length,1);
  history.setPinned({word:'ran'},true);
  history.clear();
  assert.deepEqual(ranked(),[]);
  assert.equal(values.get('round'),'untouched');
  assert.equal(start().getSnapshot().order,'frequent');
});

test('one query ticket can record several different rows, and a later query can repeat one',()=>{
  const {history,start}=local();
  const visit={};
  for(const word of ['overlook','oversee','overlook','oversee'])history.remember({word},'over',visit);
  assert.equal(start().getSnapshot().items.every(x=>!x.count),true);
  history.remember({word:'overlook'},'over',{});
  assert.equal(start().getSnapshot().items[0].count,2);
});

test('only trusted metadata is retained, invalid and failed changes do not overwrite local data',()=>{
  const {history,start,values,preferences}=local('[{"word":"seed","pinned":"false","count":-1,"meaning":"private"}]');
  assert.deepEqual(history.getSnapshot().items,[{word:'seed'}]);
  const init=history.getSnapshot();
  history.setPinned({word:'unknown'},true);
  history.setPinned({word:'seed'},false);
  history.setOrder('unsupported');
  assert.equal(history.getSnapshot(),init);
  const data=values.get('searchHistory');
  preferences.writePreference=()=>{throw Error('readonly');};
  history.setPinned({word:'seed'},true);
  history.setOrder('frequent');
  assert.deepEqual(history.getSnapshot(),{...init,failed:true});
  assert.equal(values.get('searchHistory'),data);
  assert.equal(start().getSnapshot().order,'recent');
  const bad=local('{');
  bad.history.remember({word:'recovered'});
  assert.equal(bad.values.get('searchHistory'),'{');
  assert.equal(bad.history.getSnapshot().failed,true);
});
