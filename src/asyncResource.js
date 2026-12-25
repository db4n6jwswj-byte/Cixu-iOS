'use strict';
// Own one asynchronous native resource. The inner controller stops any JS
// preparation on timeout; already-running native work may complete later but
// its result can no longer be returned and must be disposed exactly once.
function awaitResource(start,{signal,timeout,dispose}){
  return new Promise(resolve=>{
    const child=new AbortController();
    let settled=false,timer;
    const clean=value=>{if(value!=null)try{dispose(value);}catch{}};
    function finish(value){
      if(settled){clean(value);return;}
      settled=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);
      if(value==null)child.abort();
      resolve(value??null);
    }
    const cancel=()=>finish(null);
    signal.addEventListener('abort',cancel,{once:true});
    if(signal.aborted)return cancel();
    timer=setTimeout(cancel,timeout);
    Promise.resolve().then(()=>settled?null:start(child.signal)).then(finish,cancel);
  });
}
module.exports={awaitResource};
