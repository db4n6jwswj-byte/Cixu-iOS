'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const Module=require('node:module');
const {initialState,reduce}=require('../src/model');
const {startRound}=require('../src/round');
const {saveSessions}=require('../src/studyPlan');
const {afterAction,rateCurrent,undoCurrent,replaceActive}=require('../src/workspaceSessions');
const now=new Date(2026,11,25,12).getTime();

test('legacy preference imports only once; atomic answer/regrade/undo/cursor survives cold reload and stale writes',async()=>{
  const db=new DatabaseSync(':memory:');
  let afterCommitFailure=false,concurrentUpgrade=false;
  const bridge={
    execAsync:async sql=>db.exec(sql),
    getFirstAsync:async sql=>{
      const result=db.prepare(sql).get();
      if(concurrentUpgrade&&sql==='PRAGMA user_version'){concurrentUpgrade=false;db.exec('CREATE TABLE newer_only (id INTEGER); PRAGMA user_version=4');}
      return result;
    },
    getAllAsync:async sql=>db.prepare(sql).all(),
    runAsync:async(sql,args=[])=>db.prepare(sql).run(...args),
    withExclusiveTransactionAsync:async fn=>{
      db.exec('BEGIN EXCLUSIVE');
      try{await fn(bridge);db.exec('COMMIT');}
      catch(error){db.exec('ROLLBACK');throw error;}
      if(afterCommitFailure){afterCommitFailure=false;throw Error('driver reported an error after commit');}
    }
  };
  const oldLoad=Module._load;
  Module._load=function(name,parent,main){
    if(name==='expo-sqlite')return {openDatabaseAsync:async()=>bridge};
    if(name==='./db'&&parent.filename.endsWith('storage.js'))return require('../src/db.native');
    return oldLoad(name,parent,main);
  };
  let adapter,storage;
  try{adapter=require('../src/db.native');storage=require('../src/storage');}finally{Module._load=oldLoad;}
  await adapter.open();
  const original=initialState(now);
  // Simulate an old release: learner rows exist, bookmark only in preference.
  await adapter.write(bridge,null,original);
  const active=startRound(original,'learn',original.homeDeck,now);
  const prefer=saveSessions([active]);
  await assert.rejects(storage.loadWorkspace(undefined,now),error=>error.code==='LEGACY_CURSOR_UNKNOWN');
  assert.equal((await adapter.readWorkspace(bridge)).bookmark,null);
  let loaded=await storage.loadWorkspace(prefer,now);
  assert.equal(loaded.legacyMigrated,true);
  assert.equal(loaded.generation,1);
  assert.deepEqual(loaded.sessions,[active]);
  const duplicateMigration=await storage.loadWorkspace(null,now);
  assert.equal(duplicateMigration.legacyMigrated,false);
  assert.deepEqual(duplicateMigration.sessions,[active]);
  assert.equal(duplicateMigration.generation,1);
  const first=active.items[0].id;
  const action={type:'rate',id:first,grade:1,expectedRevision:loaded.state.revision};
  function rate(before,after){return afterAction(loaded.sessions,before,after,action,true,(round,state)=>rateCurrent(round,state,1),now);}
  // A failed bookmark write after learner cards and events update rolls back all.
  db.exec("CREATE TRIGGER reject_cursor BEFORE INSERT ON learner_session BEGIN SELECT RAISE(ABORT,'cursor failed'); END");
  await assert.rejects(storage.dispatchWorkspace(action,loaded.generation,rate),/cursor failed/);
  assert.deepEqual((await adapter.readWorkspace(bridge)).state,original);
  assert.equal((await adapter.readWorkspace(bridge)).bookmark.generation,1);
  db.exec('DROP TRIGGER reject_cursor');
  await storage.load(); // reload after the deliberately failed transaction
  // Actual transaction commits, then driver reports a false error. Never rate again.
  afterCommitFailure=true;
  await assert.rejects(storage.dispatchWorkspace(action,loaded.generation,rate),/after commit/);
  loaded=await storage.loadWorkspace(prefer,now);
  assert.equal(loaded.state.events.length,1);
  assert.equal(loaded.sessions[0].pending.eventId,loaded.state.events[0].id);
  assert.equal(loaded.sessions[0].position,0);
  assert.equal(loaded.generation,2);
  // Retrying an already committed event using its prior revision and cursor is refused.
  await assert.rejects(storage.dispatchWorkspace(action,1,rate),error=>error.code==='STALE_REVIEW');
  const current=loaded;
  const correction={type:'regrade',id:first,eventId:loaded.sessions[0].pending.eventId,grade:3,expectedRevision:loaded.state.revision};
  loaded=await storage.dispatchWorkspace(correction,loaded.generation,(before,after)=>afterAction(current.sessions,before,after,correction,true,(round,s)=>rateCurrent(round,s,3),now));
  assert.equal(loaded.state.events.length,1);
  assert.equal(loaded.sessions[0].pending.grade,3);
  const {next}=require('../src/round');
  const cursor=loaded;
  loaded=await storage.saveWorkspace(loaded.state.revision,loaded.generation,replaceActive(loaded.sessions,next(loaded.sessions[0])));
  assert.equal(loaded.state.events.length,1);
  assert.equal(loaded.sessions[0].position,1);
  await assert.rejects(storage.saveWorkspace(loaded.state.revision,cursor.generation,cursor.sessions),error=>error.code==='STALE_SESSION');
  const recovered=await storage.loadWorkspace(prefer,now);
  assert.equal(recovered.sessions[0].position,1);
  const undo={type:'undo',id:first,eventId:recovered.sessions[0].answers[0].eventId,expectedRevision:recovered.state.revision};
  loaded=await storage.dispatchWorkspace(undo,recovered.generation,(before,after)=>afterAction(recovered.sessions,before,after,undo,true,undoCurrent,now));
  assert.equal(loaded.state.events.length,0);
  assert.equal(loaded.sessions[0].position,0);
  assert.equal(loaded.sessions[0].pending,null);
  assert.equal((await storage.loadWorkspace(prefer,now)).sessions[0].position,0);
  loaded=await storage.saveWorkspace(loaded.state.revision,loaded.generation,[]);
  const final=await storage.loadWorkspace(prefer,now);
  assert.deepEqual(final.sessions,[]);
  assert.equal(final.generation,loaded.generation);
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,3);
  concurrentUpgrade=true;
  await assert.rejects(adapter.open(),error=>error.code==='SCHEMA_INCOMPATIBLE');
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,4);
  assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name='newer_only'").get());
  await assert.rejects(adapter.readWorkspace(bridge),error=>error.code==='SCHEMA_INCOMPATIBLE');
  assert.equal(db.prepare('SELECT revision FROM learner WHERE id=1').get().revision,final.state.revision);
  db.close();
});
