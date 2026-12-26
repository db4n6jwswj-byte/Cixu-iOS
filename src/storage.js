'use strict';

const database = require('./db');
const {initialState,reduce,hydrate} = require('./model');
const {loadSessions,saveSessions}=require('./studyPlan');

// Keep Fast Refresh and rapidly repeated actions on the same serial writer.
const key = Symbol.for('cn.cixu.learning.store.v2');
const store = globalThis[key] || (globalThis[key] = {tail:Promise.resolve(),db:null,state:null});

function serial(operation) {
  const result = store.tail.then(operation).catch(error=>{
    if(database.isClosed?.(store.db)||error?.name==='InvalidStateError'){store.db=null;store.state=null;}
    throw error;
  });
  store.tail = result.catch(() => undefined);
  return result;
}

async function current() {
  if (store.state) return store.state;
  if (!store.db) store.db = await database.open();
  const previous = await database.read(store.db);
  if (previous) {
    store.state = hydrate(previous);
  } else {
    const state = initialState();
    await database.write(store.db,null,state);
    store.state = state;
  }
  return store.state;
}

function load() {
  return serial(current);
}

// A bookmark row (even an empty one) is the durable migration marker. A stale
// or invalid legacy preference is never replayed against a different revision.
function parseBookmark(state, body, now) {
  if(body==null) return {sessions:[],invalid:false};
  try {
    const raw=JSON.parse(body);
    const sessions=loadSessions(state,raw,now);
    return {sessions,invalid:raw!=null&&!sessions.length};
  } catch {return {sessions:[],invalid:true};}
}
function loadWorkspace(legacyBody=undefined,now=Date.now()) {
  return serial(async()=>{
    if(!store.db)store.db=await database.open();
    const records=await database.readWorkspace(store.db);
    const first=!records.state,old=records.bookmark;
    if(first&&old) throw new Error('本机学习位置仍存在，词库信息暂时无法读取。已停止初始化。');
    const persisted=first?initialState(now):hydrate(records.state);
    const matching=old?.revision===persisted.revision;
    const legacy=!old&&!first;
    // undefined means the legacy preference could not be read; null means
    // it was read successfully and absent. Do not consume an unknown cursor.
    if(legacy&&legacyBody===undefined)throw Object.assign(Error('旧学习位置暂时无法读取，请重试。原记录未更改。'),{code:'LEGACY_CURSOR_UNKNOWN'});
    const parsed=parseBookmark(persisted,matching?old.body:legacy?legacyBody:null,now);
    const state=first?persisted:reduce(persisted,{type:'migrateLegacyGraduations'},now);
    const sessions=state===persisted?parsed.sessions:parsed.sessions.map(group=>({...group,revision:state.revision}));
    const body=saveSessions(sessions);
    let generation=old?.generation??0;
    if(first) {
      generation=await database.write(store.db,null,state,{expectedGeneration:generation,body});
    } else if(state!==persisted){
      generation=await database.write(store.db,persisted,state,{expectedGeneration:generation,body});
    } else if(!old||!matching||body!==old.body) {
      generation=await database.writeSessions(store.db,state.revision,{expectedGeneration:generation,body});
    }
    store.state=state;
    return {state,sessions,generation,legacyMigrated:legacy,
      invalid:parsed.invalid||!!old&&!matching};
  }).catch(error=>{store.state=null;throw error;});
}

// Calculate the bookmark with the exact event IDs returned by the reducer,
// before the DB commits. A failed session write rolls the rating back too.
function dispatchWorkspace(action, generation, transition) {
  return serial(async()=>{
    const previous=await current();
    const next=reduce(previous,action);
    const sessions=transition(previous,next);
    const session={expectedGeneration:generation,body:saveSessions(sessions)};
    const committed=next===previous?
      await database.writeSessions(store.db,next.revision,session):
      await database.write(store.db,previous,next,session);
    store.state=next;
    return {state:next,sessions,generation:committed};
  }).catch(error=>{store.state=null;throw error;});
}

// Reveal/continue/park/undo of optional practice: no synthetic ratings, but
// their cursor is committed before the next card is displayed.
function saveWorkspace(revision,generation,sessions) {
  return serial(async()=>{
    const state=await current();
    if(state.revision!==revision) throw Object.assign(new Error('本地数据已更新，请重新打开后再试。'),{code:'STALE_SESSION'});
    const committed=await database.writeSessions(store.db,revision,{expectedGeneration:generation,body:saveSessions(sessions)});
    return {state,sessions,generation:committed};
  }).catch(error=>{store.state=null;throw error;});
}

function dispatch(action) {
  return serial(async () => {
    const previous = await current();
    const next = reduce(previous,action);
    if (next === previous) return previous;
    try {
      await database.write(store.db,previous,next);
      store.state = next;
      return next;
    } catch (error) {
      // A stale writer or interrupted transaction must reload the committed rows.
      store.state = null;
      throw error;
    }
  });
}

// Never interrupt a pending SQLite transaction during a user-requested reload.
async function waitForWrites() {
  let tail;
  do {
    tail = store.tail;
    await tail;
  } while (store.tail !== tail);
}

function loadUpgradeBackup() {
  return serial(async()=>{
    await current();
    return database.readUpgradeBackup(store.db);
  });
}
module.exports = {load,dispatch,loadWorkspace,dispatchWorkspace,saveWorkspace,waitForWrites,loadUpgradeBackup};
