'use strict';
// Simulated browser IndexedDB only. All data and databases are synthetic and
// in-memory; this is not a browser-engine or iOS runtime test.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const Module=require('node:module');
const {IDBFactory}=require('fake-indexeddb');
const root=path.resolve(__dirname,'..'),adapter=require(path.join(root,'src/db.web.js'));
const model=require(path.join(root,'src/model.js'));
const {startRound}=require(path.join(root,'src/round.js'));
const {saveSessions}=require(path.join(root,'src/studyPlan.js'));
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const completed=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('aborted'))});
async function seedV2(state,snapshot=undefined){
  const opening=indexedDB.open('cixu-ios-preview',2);
  opening.onupgradeneeded=()=>{opening.result.createObjectStore('learner');opening.result.createObjectStore('migrationBackup')};
  const legacy=await request(opening);
  const tx=legacy.transaction(['learner','migrationBackup'],'readwrite');
  tx.objectStore('learner').put(state,1);
  if(snapshot!==undefined)tx.objectStore('migrationBackup').put({snapshot},'fsrs-2.17');
  await completed(tx);
  return legacy;
}
function loadStorage(){
  const file=path.join(root,'src/storage.js');
  delete require.cache[require.resolve(file)];
  delete globalThis[Symbol.for('cn.cixu.learning.store.v2')];
  const load=Module._load;
  Module._load=function(name,parent,...args){
    if(name==='./db'&&parent.filename===file)return adapter;
    return load.call(this,name,parent,...args);
  };
  try{return require(file);}finally{Module._load=load;}
}
function genuineLegacyFixture(){
  // Recreate the old official step scheduler's five genuine Good ratings.
  const start=Date.UTC(2026,0,1,4),day=864e5,offsets=[0,1,4,11,25],id='old-graduated';
  const events=[];let schedule=null;
  for(let i=0;i<offsets.length;i++){
    const time=start+offsets[i]*day;
    events.push({id:'legacy-event-'+i,cardId:id,time,grade:3,first:i===0,before:schedule});
    schedule={kind:'steps',level:Math.min(i+1,4),due:i===4?null:start+offsets[i+1]*day,reps:i+1,lastReview:time};
  }
  return {revision:7,settings:{goal:10,groupSize:5,retention:.9,ratingMode:'simple'},homeDeck:'synthetic',
    cards:[
      {id,word:'legacy',meaning:'旧词',deck:'synthetic',phonetic:'',example:'',created:start,schedule,graduatedAt:schedule.lastReview},
      {id:'fresh',word:'fresh',meaning:'新词',deck:'synthetic',phonetic:'',example:'',created:start+1,schedule:null}
    ],events};
}

test('simulated IndexedDB blocks a held v2 connection, upgrades losslessly, serializes conflicting writers and rejects future schema',async()=>{
  globalThis.indexedDB=new IDBFactory();
  const initial={revision:1,settings:{goal:20},homeDeck:'test',cards:[{id:'a',word:'synthetic'}],events:[]};
  const legacy=await seedV2(initial);
  await assert.rejects(adapter.open(),/旧版/);
  legacy.close();
  const db=await adapter.open();
  let read=await adapter.readWorkspace(db);
  assert.deepEqual(read.state,initial);assert.equal(read.bookmark,null);
  assert.equal(await adapter.writeSessions(db,1,{expectedGeneration:0,body:'old-cursor'}),1);
  const scored={...initial,revision:2,events:[{id:'e1',cardId:'a'}]};
  assert.equal(await adapter.write(db,initial,scored,{expectedGeneration:1,body:'new-cursor'}),2);
  // The learner put happens before the stale generation is discovered. An
  // abort must undo both that tentative learner row and all related writes.
  await assert.rejects(adapter.write(db,scored,{...scored,revision:3,events:[...scored.events,{id:'stale'}]},
    {expectedGeneration:1,body:'stale'}),e=>e.code==='STALE_SESSION');
  read=await adapter.readWorkspace(db);
  assert.deepEqual(read.state,scored);assert.deepEqual(read.bookmark,{revision:2,generation:2,body:'new-cursor'});
  assert.deepEqual(await adapter.readUpgradeBackup(db),initial);
  const a={...scored,revision:3,events:[...scored.events,{id:'a'}]},b={...scored,revision:3,events:[...scored.events,{id:'b'}]};
  const results=await Promise.allSettled([adapter.write(db,scored,a,{expectedGeneration:2,body:'A'}),
    adapter.write(db,scored,b,{expectedGeneration:2,body:'B'})]);
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  read=await adapter.readWorkspace(db);
  assert.equal(read.state.revision,3);assert.equal(read.state.events.length,2);assert.equal(read.bookmark.generation,3);
  const newer=await request(indexedDB.open('cixu-ios-preview',4));
  assert.equal(adapter.isClosed(db),true);await assert.rejects(adapter.readWorkspace(db),e=>e.name==='InvalidStateError');
  newer.close();await assert.rejects(adapter.open(),e=>e.name==='VersionError');
});

test('simulated web workspace preserves an unknown old cursor, migrates real graduation atomically, rejects malformed restore and re-imports idempotently',async()=>{
  globalThis.indexedDB=new IDBFactory();const old=genuineLegacyFixture(),now=Date.UTC(2027,0,1,4),id=old.cards[0].id;
  const legacyCursor=saveSessions([startRound(model.hydrate(old),'learn',old.homeDeck,now)]);
  const legacy=await seedV2(old,old);legacy.close();
  const storage=loadStorage();
  await assert.rejects(storage.loadWorkspace(undefined,now),e=>e.code==='LEGACY_CURSOR_UNKNOWN');
  const inspect=await adapter.open();
  let read=await adapter.readWorkspace(inspect);
  assert.deepEqual(read.state,old);assert.equal(read.bookmark,null);
  const loaded=await storage.loadWorkspace(legacyCursor,now);
  assert.equal(loaded.state.cards.find(c=>c.id===id).schedule.kind,'fsrs');assert.equal(loaded.generation,1);
  assert.equal(loaded.state.revision,old.revision+1);assert.equal(loaded.sessions[0].revision,loaded.state.revision);
  assert.deepEqual(loaded.state.events.map(e=>e.id),old.events.map(e=>e.id));
  assert.deepEqual(await request(inspect.transaction('migrationBackup').objectStore('migrationBackup').get('legacy-graduation-2.17.1:'+id)),old.cards[0]);
  assert.deepEqual(await adapter.readUpgradeBackup(inspect),old);
  const again=await storage.loadWorkspace(null,now);
  assert.equal(again.state.revision,loaded.state.revision);assert.equal(again.generation,1);assert.deepEqual(again.sessions,loaded.sessions);

  const valid=model.backupOf(loaded.state),invalid=[
    b=>b.cards.push({...b.cards[0],word:'duplicate-id'}),
    b=>b.cards.push({...b.cards[0],id:'unique',word:b.cards[0].word.toUpperCase()}),
    b=>b.events.push({...b.events[0]}),
    b=>b.events[0].cardId='missing',
    b=>b.events[0].grade=0,
    b=>b.events[1].before.lastReview+=1,
    b=>b.settings.retention=1.2,
    b=>b.settings.groupSize=101,
    b=>b.cards.find(c=>c.id===id).schedule.dueDay='2026-02-30',
    b=>b.cards.find(c=>c.id===id).schedule.earlyReview='yes',
    b=>b.version=3,
    b=>b.cards.find(c=>c.id===id).schedule.stability=-1,
    b=>b.cards[0].created=null,
    b=>delete b.events,
    b=>b.events[0].retention=0.1,
    b=>b.cards.find(c=>c.id===id).schedule.reps++,
  ];
  for(const mutate of invalid){
    const bad=structuredClone(valid);mutate(bad);
    await assert.rejects(storage.dispatchWorkspace({type:'restore',backup:bad,expectedRevision:loaded.state.revision},
      loaded.generation,()=>[]));
    read=await adapter.readWorkspace(inspect);
    assert.deepEqual(read.state,loaded.state);
    assert.equal(read.bookmark.generation,loaded.generation);assert.equal(read.bookmark.revision,loaded.state.revision);
  }
  const originalExport=model.backupOf(old);
  // Add a literal JSON prototype-looking field; word fields are whitelisted.
  Object.defineProperty(originalExport.cards[0],'__proto__',{value:{polluted:true},enumerable:true});
  const restored=await storage.dispatchWorkspace({type:'restore',backup:JSON.parse(JSON.stringify(originalExport)),
    expectedRevision:loaded.state.revision},loaded.generation,()=>[]);
  assert.equal(({}).polluted,undefined);assert.equal(restored.state.cards[0].polluted,undefined);
  assert.equal(restored.state.cards.find(c=>c.id===id).schedule.kind,'fsrs');
  assert.equal(restored.state.events.length,old.events.length);assert.deepEqual(restored.sessions,[]);
  const second=await storage.dispatchWorkspace({type:'restore',backup:model.backupOf(old),
    expectedRevision:restored.state.revision},restored.generation,()=>[]);
  assert.deepEqual(model.backupOf(second.state),model.backupOf(restored.state));
  assert.equal(new Set(second.state.events.map(e=>e.id)).size,old.events.length);
  assert.deepEqual(model.hydrate(JSON.parse(JSON.stringify(second.state))),second.state);
  inspect.close();
});
