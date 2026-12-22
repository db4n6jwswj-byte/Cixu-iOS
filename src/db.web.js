'use strict';

function open() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('cixu-ios-preview',1);
    request.onupgradeneeded = () => request.result.createObjectStore('learner');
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
    const tx = db.transaction('learner','readwrite');
    const store = tx.objectStore('learner');
    const saved = store.get(1);
    saved.onsuccess = () => {
      if ((saved.result?.revision ?? 0) !== (previous?.revision ?? 0)) tx.abort();
      else store.put(next,1);
    };
    tx.onabort = () => reject(tx.error || new Error('本地数据已更新，请重新打开后再试。'));
    tx.oncomplete = () => resolve();
  });
}

module.exports = {open,read,write};
