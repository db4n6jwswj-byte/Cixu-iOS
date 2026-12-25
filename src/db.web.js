'use strict';
const {LEARNER_SCHEMA}=require('./compatibility');
const closedConnections=new WeakSet();
const isClosed=db=>!!db&&closedConnections.has(db);

function open() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('cixu-ios-preview',LEARNER_SCHEMA);
    request.onupgradeneeded = () => {
      const db=request.result;
      if(!db.objectStoreNames.contains('learner')) db.createObjectStore('learner');
      if(!db.objectStoreNames.contains('migrationBackup')) db.createObjectStore('migrationBackup');
      if(!db.objectStoreNames.contains('sessions')) db.createObjectStore('sessions');
    };
    let blocked=false;
    request.onblocked=()=>{blocked=true;reject(Error('请关闭旧版词序页面后重试。学习记录未更改。'));};
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db=request.result;
      if(blocked){db.close();return;}
      db.onversionchange=()=>{closedConnections.add(db);db.close();};
      db.onclose=()=>closedConnections.add(db);
      resolve(db);
    };
  });
}

function readWorkspace(db) {
  return new Promise((resolve,reject) => {
    const tx=db.transaction(['learner','sessions']);
    const state=tx.objectStore('learner').get(1);
    const session=tx.objectStore('sessions').get(1);
    tx.onabort=()=>reject(tx.error||new Error('无法读取学习记录'));
    tx.oncomplete=()=>resolve({state:state.result??null,bookmark:session.result??null});
  });
}
async function read(db) {return (await readWorkspace(db)).state;}

function staleSession() {
  return Object.assign(new Error('本组学习位置已变动，请重新打开后再试。'),{code:'STALE_SESSION'});
}
function writeBookmark(tx, revision, session, accept, reject) {
  const store=tx.objectStore('sessions'), saved=store.get(1);
  saved.onsuccess=()=>{
    if((saved.result?.generation??0)!==session.expectedGeneration){reject(staleSession());tx.abort();return;}
    const generation=session.expectedGeneration+1;
    store.put({revision,generation,body:session.body??null},1);
    accept(generation);
  };
}

function write(db, previous, next, session=undefined) {
  return new Promise((resolve,reject) => {
    const tx = db.transaction(['learner','migrationBackup','sessions'],'readwrite');
    const store = tx.objectStore('learner');
    const saved = store.get(1);
    let generation,error;
    saved.onsuccess = () => {
      if ((saved.result?.revision ?? 0) !== (previous?.revision ?? 0)) tx.abort();
      else {
        const backup=tx.objectStore('migrationBackup');
        const marker=backup.get('fsrs-2.17');
        marker.onsuccess=()=>{
          if(marker.result===undefined) backup.add({snapshot:saved.result??null},'fsrs-2.17');
          const graduated=(saved.result?.cards||[]).filter(card=>card.schedule?.kind==='steps'&&card.schedule.due===null);
          if(graduated.length){
            const updated=new Map(next.cards.map(card=>[card.id,card]));
            const rows=graduated.filter(card=>updated.get(card.id)?.schedule?.kind==='fsrs');
            for(const row of rows){
              const key='legacy-graduation-2.17.1:'+row.id;
              const prior=backup.get(key);prior.onsuccess=()=>{if(prior.result===undefined)backup.add(row,key);};
            }
          }
          store.put(next,1);
          if(session) writeBookmark(tx,next.revision,session,g=>{generation=g;},e=>{error=e;});
        };
      }
    };
    tx.onabort = () => reject(error||tx.error || new Error('本地数据已更新，请重新打开后再试。'));
    tx.oncomplete = () => resolve(generation);
  });
}
function writeSessions(db, revision, session) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['learner','sessions'],'readwrite');
    const saved=tx.objectStore('learner').get(1);
    let generation,error;
    saved.onsuccess=()=>{
      if(saved.result?.revision!==revision){error=staleSession();tx.abort();return;}
      writeBookmark(tx,revision,session,g=>{generation=g;},e=>{error=e;});
    };
    tx.onabort=()=>reject(error||tx.error||staleSession());
    tx.oncomplete=()=>resolve(generation);
  });
}

function readUpgradeBackup(db) {
  return new Promise((resolve,reject)=>{
    const request=db.transaction('migrationBackup').objectStore('migrationBackup').get('fsrs-2.17');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>resolve(request.result?.snapshot??null);
  });
}
module.exports = {isClosed,open,read,readWorkspace,write,writeSessions,readUpgradeBackup};
