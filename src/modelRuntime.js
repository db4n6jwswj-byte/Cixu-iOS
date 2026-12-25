'use strict';
// Native Core ML prediction is non-preemptible. A lease guards its result,
// and a model transition invalidates every older lease before touching native
// state. Work in distinct lanes does not block, nor can an older result publish.
function createModelRuntime(){
  let epoch=0, blocked=0, tail=Promise.resolve();
  const active=new Map();
  function run(lane,work,fallback,dispose=(_value)=>{}){
    if(blocked||active.has(lane))return Promise.resolve(fallback);
    const owner={epoch};
    active.set(lane,owner);
    const current=()=>!blocked&&epoch===owner.epoch&&active.get(lane)===owner;
    return Promise.resolve().then(async()=>{
      if(!current())return fallback;
      const value=await work(current);
      if(!current()){try{await dispose(value);}catch{}return fallback;}
      return value;
    }).catch(()=>fallback).finally(()=>{if(active.get(lane)===owner)active.delete(lane);});
  }
  function transition(action){
    epoch++;blocked++;
    const operation=tail.then(action);
    // A failed release/selection cannot strand the gate.
    const done=operation.finally(()=>{blocked--;});
    tail=done.catch(()=>{});
    return done;
  }
  return {run,transition,blocked:()=>blocked>0};
}
module.exports={createModelRuntime};
