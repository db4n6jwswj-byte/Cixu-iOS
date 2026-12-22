'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const Module=require('node:module');
const {initialState,reduce,backupOf,hydrate,canUndoSearchAdd}=require('../src/model');

const original=initialState();
const deck=original.homeDeck;
const copy=value=>JSON.parse(JSON.stringify(value));
const add=(session,word='palimpsest',token=word)=>({
  type:'addFromSearch',session,token,deck,card:{word,meaning:'测试释义'},
});
const undo=(state,session,card,token=card.word)=>({
  type:'undoSearchAdd',session,card,token,expectedRevision:state.revision,
});

test('search additions can be undone independently, including after unrelated changes',()=>{
  const session={};
  const one=reduce(original,add(session));
  const a=one.cards.at(-1);
  const two=reduce(one,add(session,'penguin'));
  const b=two.cards.at(-1);
  assert.equal(two.cards.length,original.cards.length+2);
  assert.ok(canUndoSearchAdd(session,a,a.word));
  assert.ok(canUndoSearchAdd(session,b,b.word));
  const rated=reduce(two,{type:'rate',id:two.cards[0].id,grade:3});
  assert.throws(()=>reduce(rated,undo(two,session,a)),error=>error.code==='STALE_REVIEW');
  const remaining=reduce(rated,undo(rated,session,a));
  assert.equal(remaining.revision,rated.revision+1);
  assert.equal(remaining.homeDeck,deck);
  assert.deepEqual(remaining.cards,rated.cards.filter(c=>c.id!==a.id));
  assert.equal(remaining.events,rated.events);
  assert.equal(reduce(remaining,undo(remaining,session,a)),remaining);
  assert.ok(canUndoSearchAdd(session,b,b.word));
  const done=reduce(remaining,undo(remaining,session,b));
  assert.deepEqual(done.cards,rated.cards.slice(0,-2));
  assert.equal(done.events,rated.events);
  const again=reduce(done,add(session));
  assert.notEqual(again.cards.at(-1).id,a.id);
  assert.equal(reduce(again,undo(again,session,a)),again);
});

test('undo requires the original search session and normalized tapped spelling, not just the lemma',()=>{
  const session={},other={};
  const state=reduce(original,add(session,'believe','Believed'));
  const card=state.cards.at(-1);
  assert.equal(card.word,'believe');
  assert.ok(canUndoSearchAdd(session,card,' BELIEVED '));
  for (const [scope,token] of [[other,'believed'],[undefined,'believed'],
    [session,'believe'],[session,'believing'],[session,'']]) {
    assert.ok(!canUndoSearchAdd(scope,card,token));
    assert.equal(reduce(state,undo(state,scope,card,token)),state);
  }
  assert.equal(reduce(state,add(other,'believe','believed')),state);
  assert.ok(!canUndoSearchAdd(other,card,'believed'));
  assert.equal(reduce(state,undo(state,session,card,' BELIEVED ')).cards.length,original.cards.length);
});

test('pre-existing words, ordinary imports, example words and unsessioned saves stay protected',()=>{
  const session={};
  const previous=reduce(original,add(undefined));
  const example=reduce(original,{...add(session),type:'addFromExample'});
  const imported=reduce(original,{type:'import',deck,cards:[add(session).card]});
  for (const state of [original,previous,example,imported]) {
    const card=state.cards.at(-1);
    assert.equal(reduce(state,add(session,card.word.toUpperCase())),state);
    assert.ok(!canUndoSearchAdd(session,card,card.word));
    assert.equal(reduce(state,undo(state,session,card)),state);
  }
});

test('even editing back, undoing a rating or unmarking a familiar word revokes the original shortcut',()=>{
  const session={};
  const added=reduce(original,add(session));
  const card=added.cards.at(-1);
  const {id,word}=card;
  const edited=reduce(added,{type:'edit',card:{id,meaning:'更正后的释义'}});
  const rated=reduce(added,{type:'rate',id,grade:1});
  const known=reduce(added,{type:'familiar',id,value:true});
  const cases=[edited,rated,known,
    reduce(edited,{type:'edit',card:{id,meaning:card.meaning}}),
    reduce(rated,{type:'undo',id}),reduce(known,{type:'familiar',id,value:false})];
  for (const state of cases) {
    const latest=state.cards.find(c=>c.id===id);
    assert.ok(!canUndoSearchAdd(session,latest,word));
    for (const supplied of [latest,card]) assert.equal(reduce(state,undo(state,session,supplied)),state);
  }
});

test('JSON and backup restoration keep the word but discard the session-specific undo permission',()=>{
  const session={};
  const added=reduce(original,add(session));
  const card=added.cards.at(-1);
  assert.ok(!canUndoSearchAdd(session,copy(card),card.word));
  for (const state of [hydrate(copy(added)),reduce(added,{type:'restore',backup:copy(backupOf(added))})]) {
    const saved=state.cards.find(c=>c.id===card.id);
    assert.equal(saved.inNotebook,true);
    assert.ok(!canUndoSearchAdd(session,saved,saved.word));
    assert.equal(reduce(state,undo(state,session,card)),state);
    assert.equal(reduce(state,undo(state,session,saved)),state);
  }
});

// Use the production SQL and serialized dispatch, replacing only Expo's transport.
function storage(db) {
  const bridge={
    execAsync:async sql=>db.exec(sql),
    getFirstAsync:async sql=>db.prepare(sql).get(),
    getAllAsync:async sql=>db.prepare(sql).all(),
    runAsync:async(sql,args)=>db.prepare(sql).run(...args),
    withExclusiveTransactionAsync:async operation=>{
      db.exec('BEGIN EXCLUSIVE');
      try { await operation(bridge); db.exec('COMMIT'); }
      catch(error) { db.exec('ROLLBACK'); throw error; }
    },
  };
  const load=Module._load;
  Module._load=function(name,parent,main) {
    if (name==='expo-sqlite') return {openDatabaseAsync:async()=>bridge};
    if (name==='./db' && parent.filename.endsWith('storage.js')) return require('../src/db.native');
    return load.call(this,name,parent,main);
  };
  try { return require('../src/storage'); }
  finally { Module._load=load; }
}

test('SQLite serializes double taps and restores the card and revision if undo fails after deletion',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const store=storage(db),session={};
  const before=await store.load();
  const first=await store.dispatch(add(session));
  const request=undo(first,session,first.cards.at(-1));
  const [ok,duplicate]=await Promise.allSettled([store.dispatch(request),store.dispatch(request)]);
  assert.equal(ok.status,'fulfilled');
  assert.equal(ok.value.cards.length,before.cards.length);
  assert.equal(duplicate.status,'rejected');
  assert.equal(duplicate.reason.code,'STALE_REVIEW');
  const saved=await store.dispatch(add(session));
  const card=saved.cards.at(-1);
  const rollback=undo(saved,session,card);
  db.exec("CREATE TRIGGER fail_undo BEFORE INSERT ON learner BEGIN SELECT RAISE(ABORT,'undo write failed'); END");
  await assert.rejects(store.dispatch(rollback),/undo write failed/);
  db.exec('DROP TRIGGER fail_undo');
  const restored=await store.load();
  assert.equal(restored.revision,saved.revision);
  assert.deepEqual(restored.cards.find(c=>c.id===card.id),copy(card));
  assert.equal(await store.dispatch(rollback),restored);
});
