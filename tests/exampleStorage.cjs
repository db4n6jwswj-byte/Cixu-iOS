'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const Module=require('node:module');
const {initialState,reduce,hydrate,backupOf,validateBackup,daily,queue,status}=require('../src/model');
const {candidates,startRound,restoreRound,mark,next}=require('../src/round');

const now=new Date(2026,5,10,11).getTime();
const tomorrow=new Date(2026,5,11).getTime();
const en='The city is a palimpsest of centuries of rebuilding.';
const example={
  word:'palimpsest',meaning:'n. 重写本；多层叠加的事物',phonetic:'/ˈpælɪmpsest/',example:en,
  examples:[{en,zh:'这座城市保留着数百年来反复重建的痕迹。',usage:'a palimpsest of',source:{title:'例句测试'}}],
};
const add=(deck,card=example)=>({type:'addFromExample',deck,card});
const copy=x=>JSON.parse(JSON.stringify(x));

test('a saved example keeps its bilingual context and gets the next new-word slot',()=>{
  const original=initialState(now);
  const deck=original.homeDeck;
  const updated=reduce(original,add(deck),now+1);
  const card=updated.cards.find(c=>c.word===example.word);
  assert.equal(updated.cards.length,original.cards.length+1);
  assert.equal(updated.revision,original.revision+1);
  assert.equal(updated.homeDeck,deck);
  assert.deepEqual(updated.events,[]);
  assert.equal(status(card),'new');
  assert.equal(card.fromExample,true);
  assert.equal(card.deck,deck);
  for (const key of Object.keys(example)) assert.deepEqual(card[key],example[key]);
  assert.equal(daily(updated,now+1).count.learn,0);
  assert.equal(candidates(updated,'mix',deck,now+1)[0].id,card.id);
  assert.equal(queue(updated,'learn',deck,now+1)[0].id,card.id);
  assert.equal(queue(updated,'review',deck,now+1).length,0);
  const restored=validateBackup(copy(backupOf(updated)));
  assert.deepEqual(restored.cards.find(c=>c.id===card.id),card);
  assert.equal(queue(restored,'learn',deck,now+1)[0].id,card.id);
});

test('example intake deduplicates across decks without overwriting progress or changing the home deck',()=>{
  const original=initialState(now);
  const all=reduce(original,{type:'homeDeck',deck:''},now);
  const updated=reduce(all,add('自选'),now);
  assert.equal(updated.homeDeck,'');
  const first=queue(updated,'learn','',now)[0];
  assert.equal(first.word,example.word);
  assert.equal(first.deck,'自选');
  assert.ok(!queue(updated,'learn',original.homeDeck,now).some(c=>c.id===first.id));
  const duplicate=add(original.homeDeck,{...example,word:'PALIMPSEST',meaning:'不应覆盖'});
  const reviewed=reduce(updated,{type:'rate',id:first.id,grade:3},now);
  const known=reduce(updated,{type:'familiar',id:first.id,value:true},now);
  for (const state of [updated,reviewed,known]) {
    const before=copy(state);
    assert.equal(reduce(state,duplicate,now+1),state);
    assert.deepEqual(copy(state),before);
  }
  assert.equal(reduce(updated,add('自选',{word:original.cards[0].word.toUpperCase(),meaning:'重复'}),now),updated);
  assert.ok(!queue(known,'learn','',now).some(c=>c.id===first.id));
  assert.ok(!queue(known,'review','',tomorrow).some(c=>c.id===first.id));
  assert.ok(!queue(reviewed,'learn','',tomorrow).some(c=>c.id===first.id));
  assert.equal(queue(reviewed,'review','',now).length,0);
  const due=reviewed.cards.find(c=>c.id===first.id).schedule.due;
  assert.equal(queue(reviewed,'review','',due-1).length,0);
  assert.equal(queue(reviewed,'review','',due)[0].id,first.id);
});

test('saving a word after the daily limit leaves it ready for tomorrow',()=>{
  let state=initialState(now);
  const deck=state.homeDeck;
  state=reduce(state,{type:'settings',settings:{goal:1}},now);
  state=reduce(state,{type:'rate',id:state.cards[0].id,grade:3},now);
  state=reduce(state,add(deck),now+1);
  assert.deepEqual(candidates(state,'mix',deck,now+1),[]);
  assert.equal(daily(state,now+1).count.learn,1);
  assert.equal(queue(state,'learn',deck,tomorrow)[0].word,example.word);
});

test('an inflected token already saved in another deck blocks a second copy under its lemma',()=>{
  const original=initialState(now);
  const imported=reduce(original,{type:'import',deck:'复数形式',cards:[
    {word:'Palimpsests',meaning:'n. 重写本（复数）'}
  ]},now);
  const action={...add(original.homeDeck),token:'PALIMPSESTS'};
  assert.equal(reduce(imported,action,now+1),imported);
  const saved=reduce(original,action,now+1);
  assert.equal(queue(saved,'learn',original.homeDeck,now+1)[0].word,example.word);
});

// Exercise the production SQL and serial writer. Only Expo's JS transport
// is replaced, with a private in-memory database for this test process.
function openStorage(db) {
  const bridge={
    execAsync:async sql=>db.exec(sql),
    getFirstAsync:async sql=>db.prepare(sql).get(),
    getAllAsync:async sql=>db.prepare(sql).all(),
    runAsync:async(sql,args)=>db.prepare(sql).run(...args),
    withExclusiveTransactionAsync:async operation=>{
      db.exec('BEGIN EXCLUSIVE');
      try { await operation(bridge); db.exec('COMMIT'); }
      catch (error) { db.exec('ROLLBACK'); throw error; }
    },
  };
  const load=Module._load;
  Module._load=function(name,parent,main) {
    if (name==='expo-sqlite') return {openDatabaseAsync:async()=>bridge};
    if (name==='./db' && parent.filename.endsWith('storage.js')) return require('../src/db.native');
    return load.call(this,name,parent,main);
  };
  try {
    const adapter=require('../src/db.native');
    return {store:require('../src/storage'),reload:async()=>hydrate(await adapter.read(bridge))};
  } finally { Module._load=load; }
}

test('SQLite preserves pending answers without forced retries, rolls back a failed save and accepts a retry',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const {store,reload}=openStorage(db);
  let state=await store.load();
  const deck=state.homeDeck;
  let round=startRound(state,'mix',deck);
  for (const grade of [1,3]) {
    state=await store.dispatch({type:'rate',id:round.items[round.position].id,grade,expectedRevision:state.revision});
    round=mark(round,state,grade);
    if (grade===1) round=next(round);
  }
  assert.equal(round.items.length,state.settings.groupSize);
  assert.ok(round.items.every(item=>!item.retry));
  assert.equal(round.pending.grade,3);
  const save={...add(deck),expectedRevision:state.revision};
  // Fail the last statement, after the new card row has been inserted.
  db.exec("CREATE TRIGGER fail_save BEFORE INSERT ON learner BEGIN SELECT RAISE(ABORT,'example save failed'); END");
  await assert.rejects(store.dispatch(save),/example save failed/);
  db.exec('DROP TRIGGER fail_save');
  assert.deepEqual(copy(await reload()),copy(state));
  assert.deepEqual(copy(await store.load()),copy(state));
  assert.deepEqual(restoreRound(state,copy(round)),copy(round));
  const saved=await store.dispatch(save);
  const persisted=await reload();
  const added=persisted.cards.find(c=>c.word===example.word);
  assert.equal(added.fromExample,true);
  assert.deepEqual(added.examples,example.examples);
  assert.equal(persisted.homeDeck,deck);
  assert.deepEqual(persisted.events,state.events);
  assert.equal(persisted.revision,state.revision+1);
  assert.equal(restoreRound(persisted,copy(round)),null);
  const resumed={...round,revision:saved.revision};
  assert.deepEqual(restoreRound(persisted,copy(resumed)),copy(resumed));
  assert.equal(candidates(persisted,'mix',deck)[0].id,added.id);
  const duplicate=add('另一词库',{...example,word:'Palimpsest'});
  assert.equal(await store.dispatch(duplicate),saved);
  await assert.rejects(store.dispatch(save),error=>error.code==='STALE_REVIEW');
  assert.deepEqual(copy(await reload()),copy(persisted));
});
