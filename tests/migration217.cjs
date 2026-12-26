'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {DatabaseSync}=require('node:sqlite');
const Module=require('node:module');

test('pre-upgrade SQLite snapshot records original bytes once and rolls back on failed write',async()=>{
  const db=new DatabaseSync(':memory:');
  const bridge={
    execAsync:async sql=>db.exec(sql),
    getFirstAsync:async sql=>db.prepare(sql).get(),
    getAllAsync:async sql=>db.prepare(sql).all(),
    runAsync:async(sql,args=[])=>db.prepare(sql).run(...args),
    withExclusiveTransactionAsync:async fn=>{
      db.exec('BEGIN EXCLUSIVE');
      try{await fn(bridge);db.exec('COMMIT');}
      catch(error){db.exec('ROLLBACK');throw error;}
    }
  };
  const loader=Module._load;
  Module._load=function(name,...args){
    return name==='expo-sqlite'?{openDatabaseAsync:async()=>bridge}:loader.call(this,name,...args);
  };
  let adapter;
  try{adapter=require('../src/db.native');}finally{Module._load=loader;}
  // Seed a real database with the exact old schema, without upgraded marker.
  db.exec("CREATE TABLE learner (id INTEGER PRIMARY KEY, revision INTEGER, settings TEXT, deck TEXT); CREATE TABLE cards (id TEXT PRIMARY KEY, body TEXT); CREATE TABLE events (id TEXT PRIMARY KEY, body TEXT);");
  db.prepare('INSERT INTO learner VALUES (1,7,?,?)').run('{"goal":20}', 'custom');
  const card={id:'a',word:'apple',meaning:'苹果',deck:'custom',schedule:{kind:'steps',level:2,reps:2,lastReview:42,due:100}};
  db.prepare('INSERT INTO cards VALUES (?,?)').run(card.id,JSON.stringify(card));
  const event={id:'e',cardId:'a',grade:3,time:42};
  db.prepare('INSERT INTO events VALUES (?,?)').run(event.id,JSON.stringify(event));
  await adapter.open();
  const previous=await adapter.read(bridge);
  const next={...previous,revision:8,settings:{...previous.settings,groupSize:10},cards:[{...card,meaning:'新释义'}]};
  db.exec("CREATE TRIGGER reject_upgrade BEFORE INSERT ON learner BEGIN SELECT RAISE(ABORT,'simulated failure'); END");
  await assert.rejects(adapter.write(bridge,previous,next),/simulated failure/);
  assert.deepEqual(await adapter.read(bridge),previous);
  assert.equal(db.prepare('SELECT count(*) AS n FROM migration_backup_217').get().n,0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM migrations').get().n,0);
  db.exec('DROP TRIGGER reject_upgrade');
  await adapter.write(bridge,previous,next);
  assert.deepEqual(await adapter.read(bridge),next);
  const snapshot=db.prepare('SELECT section,row_id,body FROM migration_backup_217 ORDER BY section').all();
  assert.equal(snapshot.length,3);
  assert.deepEqual(await adapter.readUpgradeBackup(bridge),previous);
  assert.deepEqual(JSON.parse(snapshot.find(r=>r.section==='learner').body),{revision:7,settings:{goal:20},homeDeck:'custom'});
  assert.deepEqual(JSON.parse(snapshot.find(r=>r.section==='cards').body),card);
  assert.deepEqual(JSON.parse(snapshot.find(r=>r.section==='events').body),event);
  await adapter.write(bridge,next,{...next,revision:9});
  assert.deepEqual(db.prepare('SELECT section,row_id,body FROM migration_backup_217 ORDER BY section').all(),snapshot);
  db.close();
});
