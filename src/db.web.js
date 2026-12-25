'use strict';

function open() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('cixu-ios-preview',2);
    request.onupgradeneeded = () => {
      const db=request.result;
      if(!db.objectStoreNames.contains('learner')) db.createObjectStore('learner');
      if(!db.objectStoreNames.contains('migrationBackup')) db.createObjectStore('migrationBackup');
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function read(db) {
  return new Promise((resolve,reject) => {
    const request = db.transaction('learner').objectStore('learner').get(1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result || null);
  });
}

function write(db, previous, next) {
  return new Promise((resolve,reject) => {
    const tx = db.transaction(['learner','migrationBackup'],'readwrite');
    const store = tx.objectStore('learner');
    const saved = store.get(1);
    saved.onsuccess = () => {
      if ((saved.result?.revision ?? 0) !== (previous?.revision ?? 0)) tx.abort();
      else {
        const backup=tx.objectStore('migrationBackup');
        const marker=backup.get('fsrs-2.17');
        marker.onsuccess=()=>{
          if(marker.result===undefined) backup.add({snapshot:saved.result??null},'fsrs-2.17');
          store.put(next,1);
        };
      }
    };
    tx.onabort = () => reject(tx.error || new Error('本地数据已更新，请重新打开后再试。'));
    tx.oncomplete = () => resolve();
  });
}

function readUpgradeBackup(db) {
  return new Promise((resolve,reject)=>{
    const request=db.transaction('migrationBackup').objectStore('migrationBackup').get('fsrs-2.17');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>resolve(request.result?.snapshot??null);
  });
}
module.exports = {open,read,write,readUpgradeBackup};
