'use strict';
// Core ML prediction is not preemptible. Per-lane leases guard publication.
// Interactive requests can replace one pending task; optional warmup never
// replaces visible work. No unbounded queue or stale result can accumulate.
function createModelRuntime(){
  let epoch=0,blocked=0,tail=Promise.resolve();
  const active=new Map(),pending=new Map();
  function finish(owner,value){
    if(owner.settled)return;
    owner.settled=true;
    owner.signal?.removeEventListener('abort',owner.abort);
    owner.resolve(value);
  }
  function discard(owner,value){try{return Promise.resolve(owner.dispose(value)).catch(()=>{});}catch{return Promise.resolve();}}
  function drop(owner){
    owner.superseded=true;
    finish(owner,owner.fallback);
  }
  function begin(owner){
    active.set(owner.lane,owner);
    const current=()=>!blocked&&!owner.superseded&&!owner.signal?.aborted&&epoch===owner.epoch&&active.get(owner.lane)===owner;
    let result=owner.fallback,produced=false;
    Promise.resolve().then(async()=>{
      if(!current())return;
      const value=await owner.work(current);
      if(!current()){await discard(owner,value);return;}
      result=value;produced=true;
    }).catch(()=>{}).finally(async()=>{
      if(produced&&(!current()||owner.settled)){await discard(owner,result);result=owner.fallback;}
      if(active.get(owner.lane)!==owner){finish(owner,result);return;}
      active.delete(owner.lane);
      const next=pending.get(owner.lane);
      if(next){pending.delete(owner.lane);if(!blocked&&next.epoch===epoch&&!next.superseded&&!next.signal?.aborted)begin(next);else drop(next);}
      finish(owner,result);
    });
  }
  function run(lane,work,fallback,dispose=(_value)=>{},options={mode:'fallback',signal:undefined}){
    if(blocked||options.signal?.aborted)return Promise.resolve(fallback);
    const running=active.get(lane);
    if(running&&options.mode!=='latest')return Promise.resolve(fallback);
    return new Promise(resolve=>{
      const owner={lane,work,fallback,dispose,resolve,epoch,mode:options.mode,signal:options.signal,settled:false,superseded:false,abort:null};
      owner.abort=()=>{
        if(pending.get(lane)===owner)pending.delete(lane);
        drop(owner);
      };
      owner.signal?.addEventListener('abort',owner.abort,{once:true});
      if(owner.signal?.aborted){owner.abort();return;}
      if(!running){begin(owner);return;}
      const old=pending.get(lane);
      if(old)drop(old);
      // Preserve warmup work, but invalidate a superseded interactive result.
      if(running.mode==='latest')drop(running);
      pending.set(lane,owner);
    });
  }
  function transition(action){
    epoch++;blocked++;
    for(const owner of pending.values())drop(owner);
    pending.clear();
    // Publish nothing from an old model. Running tasks retain their lane until
    // native completion, so new work cannot overlap stale native inference.
    for(const owner of active.values())drop(owner);
    const operation=tail.then(action);
    const done=operation.finally(()=>{blocked--;});
    tail=done.catch(()=>{});
    return done;
  }
  return {run,transition,blocked:()=>blocked>0};
}
module.exports={createModelRuntime};
