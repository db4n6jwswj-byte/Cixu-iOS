'use strict';

const database = require('./db');
const {initialState,reduce,hydrate} = require('./model');

// Keep Fast Refresh and rapidly repeated actions on the same serial writer.
const key = Symbol.for('cn.cixu.learning.store.v2');
const store = globalThis[key] || (globalThis[key] = {tail:Promise.resolve(),db:null,state:null});

function serial(operation) {
  const result = store.tail.then(operation);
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
module.exports = {load,dispatch,waitForWrites,loadUpgradeBackup};
