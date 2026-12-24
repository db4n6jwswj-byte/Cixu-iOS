'use strict';

const { Asset } = require('expo-asset');
const { gunzipSync, strFromU8 } = require('fflate');

async function bytes(moduleId) {
  const asset = Asset.fromModule(moduleId);
  const response = await fetch(asset.uri);
  if (!response.ok) throw new Error('无法读取离线词典资源。');
  return new Uint8Array(await response.arrayBuffer());
}

// Only the browser preview needs a WASM engine. The native app opens the exact
// same database directly through expo-sqlite.
async function openPack(moduleId) {
  const initSqlJs = require('sql.js/dist/sql-wasm-browser.js');
  const [engine, data] = await Promise.all([
    bytes(require('sql.js/dist/sql-wasm-browser.wasm')).then(wasmBinary => initSqlJs({wasmBinary})),
    bytes(moduleId),
  ]);
  const db = new engine.Database(data);
  db.exec('PRAGMA query_only = ON');
  const manifest = JSON.parse(db.exec('SELECT manifest FROM catalog')[0].values[0][0]);
  return {
    manifest,
    async read(name) {
      const statement = db.prepare('SELECT payload FROM pages WHERE name = ?');
      try {
        const {payload} = statement.getAsObject([name]);
        if (!payload) throw new Error('离线词典分片缺失。');
        return JSON.parse(strFromU8(gunzipSync(payload)));
      } finally {
        statement.free();
      }
    },
  };
}

const openDictionary=()=>openPack(require('../assets/dictionary.db'));
const openReference=()=>openPack(require('../assets/reference.db'));
module.exports = { openDictionary, openReference };
