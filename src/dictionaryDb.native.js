'use strict';

const { Asset } = require('expo-asset');
const { Directory, File, Paths } = require('expo-file-system');
const SQLite = require('expo-sqlite');
const { gunzipSync, strFromU8 } = require('fflate');

async function openPack(asset, prefix) {
  const folder = new Directory(Paths.document, 'cixu-dictionary');
  folder.create({ intermediates: true, idempotent: true });
  const database = new File(folder, prefix + (asset.hash || 'v1') + '.db');
  if (!database.exists) {
    // Expo Go serves assets over Metro the first time. Keep our own complete copy
    // so later launches can search without going back to the development machine.
    await asset.downloadAsync();
    if (!asset.localUri) throw new Error('离线词典文件暂时不可用。');
    const source = new File(asset.localUri);
    const staged = new File(folder, database.name + '.tmp');
    if (staged.exists) staged.delete();
    await source.copy(staged);
    if (!staged.size || staged.size !== source.size) throw new Error('离线词典文件不完整。');
    await staged.move(database);
  }
  const db = await SQLite.openDatabaseAsync(database.name, { useNewConnection: true }, folder.uri);
  try {
    await db.execAsync('PRAGMA query_only = ON');
    const catalog = await db.getFirstAsync('SELECT manifest FROM catalog');
    const manifest = JSON.parse(catalog.manifest);
    if (!manifest.ends?.length || !manifest.buckets) throw new Error('离线词典索引不完整。');
    return {
      manifest,
      async read(name) {
        const page = await db.getFirstAsync('SELECT payload FROM pages WHERE name = ?', name);
        if (!page?.payload) throw new Error('离线词典分片缺失。');
        return JSON.parse(strFromU8(gunzipSync(page.payload)));
      },
    };
  } catch (error) {
    await db.closeAsync();
    if (database.exists) database.delete();
    throw error;
  }
}

const openDictionary=()=>openPack(Asset.fromModule(require('../assets/dictionary.db')), 'ecdict-');
const openReference=()=>openPack(Asset.fromModule(require('../assets/reference.db')), 'usage-');
module.exports = { openDictionary, openReference };
