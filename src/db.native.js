'use strict';

const SQLite = require('expo-sqlite');
const {LEARNER_SCHEMA,checkSchema}=require('./compatibility');

async function ensureCompatible(tx){
  const declared=await tx.getFirstAsync('PRAGMA user_version');
  checkSchema(declared?.user_version);
}
async function open() {
  const db = await SQLite.openDatabaseAsync('cixu-study.db');
  try{
    await ensureCompatible(db);
    await db.execAsync('PRAGMA journal_mode = WAL;');
    await db.withExclusiveTransactionAsync(async tx=>{
    await ensureCompatible(tx);
    await tx.execAsync(`
    CREATE TABLE IF NOT EXISTS learner (
      id INTEGER PRIMARY KEY CHECK (id = 1), revision INTEGER NOT NULL, settings TEXT NOT NULL, deck TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cards (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS migration_backup_217 (
      section TEXT NOT NULL, row_id TEXT NOT NULL, ordinal INTEGER NOT NULL, body TEXT NOT NULL,
      PRIMARY KEY (section,row_id)
    );
    CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY NOT NULL);
    CREATE TABLE IF NOT EXISTS migration_backup_grad_2171 (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS learner_session (
      id INTEGER PRIMARY KEY CHECK (id = 1), revision INTEGER NOT NULL,
      generation INTEGER NOT NULL, body TEXT
    );
    PRAGMA user_version = ${LEARNER_SCHEMA};
    `);
    });
  }catch(error){
    try{await db.closeAsync?.();}catch{}
    throw error;
  }
  return db;
}

async function readLearner(tx) {
  const meta = await tx.getFirstAsync('SELECT revision,settings,deck FROM learner WHERE id=1');
  if (!meta) {
    // A partial database is not a first launch. Never seed over existing rows.
    if (await tx.getFirstAsync('SELECT 1 FROM cards LIMIT 1') ||
        await tx.getFirstAsync('SELECT 1 FROM events LIMIT 1')) {
      throw new Error('学习记录仍在本机，词库信息暂时无法读取。已停止初始化，请重新打开。');
    }
    return null;
  }
  const cards = await tx.getAllAsync('SELECT body FROM cards ORDER BY rowid');
  const events = await tx.getAllAsync('SELECT body FROM events ORDER BY rowid');
  return {
    revision:meta.revision, settings:JSON.parse(meta.settings), homeDeck:meta.deck,
    cards:cards.map(row => JSON.parse(row.body)), events:events.map(row => JSON.parse(row.body)),
  };
}
async function readWorkspace(db) {
  /** @type {any} */
  let result=null;
  await db.withExclusiveTransactionAsync(async tx => {
    await ensureCompatible(tx);
    const state=await readLearner(tx);
    const bookmark=await tx.getFirstAsync('SELECT revision,generation,body FROM learner_session WHERE id=1');
    result={state,bookmark:bookmark??null};
  });
  if(!result)throw new Error('无法读取学习记录');
  return result;
}
async function read(db) { return (await readWorkspace(db)).state; }

function staleSession() {
  return Object.assign(new Error('本组学习位置已变动，请重新打开后再试。'),{code:'STALE_SESSION'});
}
async function writeBookmark(tx, revision, session) {
  const latest=await tx.getFirstAsync('SELECT generation FROM learner_session WHERE id=1');
  if((latest?.generation??0)!==session.expectedGeneration) throw staleSession();
  const generation=session.expectedGeneration+1;
  await tx.runAsync('INSERT OR REPLACE INTO learner_session (id,revision,generation,body) VALUES (1,?,?,?)',
    [revision,generation,session.body??null]);
  return generation;
}
async function writeSessions(db, revision, session) {
  let generation;
  await db.withExclusiveTransactionAsync(async tx=>{
    await ensureCompatible(tx);
    const learner=await tx.getFirstAsync('SELECT revision FROM learner WHERE id=1');
    if(learner?.revision!==revision) throw staleSession();
    generation=await writeBookmark(tx,revision,session);
  });
  return generation;
}

// Only insert changed rows. Fixed-size batches also handle imports on SQLite
// builds with a small maximum parameter count.
async function writeRows(tx, table, previous, next) {
  if (previous === next) return;
  let writes = [], removed = [];
  // An answer changes one row and adds another. Look rows up by id only after
  // some were removed or moved.
  if (next.length >= previous.length && previous.every((row,i) => row.id === next[i].id)) {
    writes = next.filter((row,i) => row !== previous[i]);
  } else {
    const before = new Map(previous.map(row => [row.id,row]));
    for (const row of next) {
      if (before.get(row.id) !== row) writes.push(row);
      before.delete(row.id);
    }
    removed = Array.from(before.keys());
  }
  for (let i=0; i<removed.length; i+=250) {
    const ids = removed.slice(i,i+250);
    await tx.runAsync('DELETE FROM ' + table + ' WHERE id IN (' + ids.map(() => '?').join(',') + ')',ids);
  }
  for (let i=0; i<writes.length; i+=200) {
    const rows = writes.slice(i,i+200);
    const params = [];
    for (const row of rows) params.push(row.id,JSON.stringify(row));
    await tx.runAsync('INSERT INTO ' + table + ' (id,body) VALUES ' + rows.map(() => '(?,?)').join(',') +
      ' ON CONFLICT(id) DO UPDATE SET body=excluded.body', params);
  }
}

async function write(db, previous, next, session=undefined) {
  let generation;
  await db.withExclusiveTransactionAsync(async tx => {
    await ensureCompatible(tx);
    const saved = await tx.getFirstAsync('SELECT revision FROM learner WHERE id=1');
    if ((saved?.revision ?? 0) !== (previous?.revision ?? 0)) {
      throw new Error('本地数据已更新，请重新打开后再试。');
    }
    // Keep a one-time, original-row snapshot before the first upgraded write.
    // The marker, backup, and actual update commit or roll back together.
    if (saved && !await tx.getFirstAsync("SELECT name FROM migrations WHERE name='fsrs-2.17'")) {
      await tx.execAsync(`
        INSERT INTO migration_backup_217 SELECT 'learner','1',1,json_object(
          'revision',revision,'settings',json(settings),'homeDeck',deck) FROM learner WHERE id=1;
        INSERT INTO migration_backup_217 SELECT 'cards',id,rowid,body FROM cards;
        INSERT INTO migration_backup_217 SELECT 'events',id,rowid,body FROM events;
        INSERT INTO migrations VALUES ('fsrs-2.17');
      `);
    }
    if (!saved) await tx.runAsync("INSERT OR IGNORE INTO migrations VALUES ('fsrs-2.17')",[]);
    // Preserve the exact pre-reactivation stored row, even if a previous
    // version already created its own unrelated upgrade snapshot.
    const graduated=(previous?.cards||[]).filter(card=>card.schedule?.kind==='steps'&&card.schedule.due===null);
    if(graduated.length){
      const updated=new Map(next.cards.map(card=>[card.id,card]));
      const ids=graduated.filter(card=>updated.get(card.id)?.schedule?.kind==='fsrs').map(card=>card.id);
      for(let i=0;i<ids.length;i+=250){
        const batch=ids.slice(i,i+250);
        await tx.runAsync('INSERT OR IGNORE INTO migration_backup_grad_2171 SELECT id,body FROM cards WHERE id IN ('+batch.map(()=>'?').join(',')+')',batch);
      }
    }
    await writeRows(tx,'cards',previous?.cards || [],next.cards);
    await writeRows(tx,'events',previous?.events || [],next.events);
    await tx.runAsync('INSERT OR REPLACE INTO learner (id,revision,settings,deck) VALUES (1,?,?,?)',
      [next.revision,JSON.stringify(next.settings),next.homeDeck]);
    if(session) generation=await writeBookmark(tx,next.revision,session);
  });
  return generation;
}

async function readUpgradeBackup(db) {
  let snapshot=null;
  await db.withExclusiveTransactionAsync(async tx=>{
    await ensureCompatible(tx);
    const meta=await tx.getFirstAsync("SELECT body FROM migration_backup_217 WHERE section='learner'");
    if(!meta) return;
    const cards=await tx.getAllAsync("SELECT body FROM migration_backup_217 WHERE section='cards' ORDER BY ordinal");
    const events=await tx.getAllAsync("SELECT body FROM migration_backup_217 WHERE section='events' ORDER BY ordinal");
    snapshot={...JSON.parse(meta.body),cards:cards.map(r=>JSON.parse(r.body)),events:events.map(r=>JSON.parse(r.body))};
  });
  return snapshot;
}
// Native connections are not closed by a browser version-change event.
const isClosed=(_db)=>false;
module.exports = {isClosed,open,read,readWorkspace,write,writeSessions,readUpgradeBackup};
