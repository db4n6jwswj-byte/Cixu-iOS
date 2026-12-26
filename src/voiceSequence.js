'use strict';

const bounded=(n,lo,hi,def)=>Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):def;
const textOf=item=>String(typeof item==='object'?item?.text??'':item??'').trim();

// Cancellation must release both a gap and a still-opening audio asset.
function boundedWait(promise,timeout,signal) {
  return new Promise((resolve,reject)=>{
    const cancel=()=>settle(null);
    const timer=setTimeout(cancel,timeout);
    function settle(value,error) {
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
      if (error) reject(error);else resolve(value);
    }
    signal.addEventListener('abort',cancel);
    if (signal.aborted) cancel();
    if (promise!=null) Promise.resolve(promise).then(v=>settle(v),e=>settle(null,e));
  });
}

function createNarrator({speech,prepare,voice,playLocal,prime,active,quiet}) {
  let job,stopping;
  function stopVoice(){
    job?.abort();
    job=null;
    quiet?.();
  }
  function haltSpeech(){
    // Do not touch AVSpeechSynthesizer for ordinary offline playback.
    try {stopping=Promise.resolve(speech.stop()).catch(()=>{});} catch {stopping=null;}
    const current=stopping;
    current?.then(()=>{if (current===stopping) stopping=null;});
  }
  function speak(text,language,identifier,rate,signal){
    return new Promise((resolve,reject)=>{
      let done=false;
      const finish=(ok,error)=>{
        if (done) return;
        done=true;
        clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        if (error) reject(error);else resolve(ok);
      };
      const cancel=()=>{finish(false);haltSpeech();};
      // A missing platform callback must not permanently lock a replay button.
      const timer=setTimeout(cancel,Math.max(8000,3000+text.length*180/rate));
      signal.addEventListener('abort',cancel);
      if(signal.aborted){finish(false);return;}
      try {
        speech.speak(text,{language,voice:identifier,rate,useApplicationAudioSession:true,
          onDone:()=>finish(true),onStopped:()=>finish(false),
          onError:e=>finish(false,e||new Error('朗读失败'))});
      } catch(e){finish(false,e);}
    });
  }
  async function run(input,choice='alba',options={},probe=false){
    stopVoice();
    const list=(Array.isArray(input)?input:[input]).filter(textOf);
    if (!list.length||!active()) return null;
    const owner=job=new AbortController(),{signal}=owner;
    const rate=bounded(options.rate,.65,1.4,1);
    const repeat=Math.trunc(bounded(options.repeat,1,5,1));
    const gap=bounded(options.gapMs,0,8000,450);
    let result;
    try {
      const ready=await boundedWait(Promise.all([prepare(),stopping]),2000,signal);
      if (!ready||signal.aborted||!active()) return null;
      for(let cycle=0;cycle<repeat;cycle++) for(let i=0;i<list.length;i++){
        if ((i||cycle)&&gap) await boundedWait(null,gap,signal);
        if(signal.aborted||!active())return null;
        const item=list[i],text=textOf(item);
        const speed=bounded(item?.rate,.65,1.4,rate);
        options.onStep?.(i,cycle);
        if(signal.aborted||!active())return null;
        const upNext=list[i+1]||(cycle+1<repeat?list[0]:null);
        if (upNext&&(choice==='alba'||choice==='alba-live')) void prime(textOf(upNext),choice);
        const local=(choice==='alba'||choice==='alba-live')&&await playLocal(text,speed,signal,probe,choice);
        if(signal.aborted||!active())return null;
        if(probe)return local;
        if(local){result='alba';continue;}
        const language=choice==='us'?'en-US':'en-GB';
        const identifier=await boundedWait(voice(language),125,signal);
        if(signal.aborted||!active())return null;
        if(!await speak(text,language,identifier||undefined,speed,signal))return null;
        result='system';
      }
      return result;
    }finally{if(job===owner)job=null;}
  }
  return {stopVoice,busy:()=>!!job,say:run,
    saySequence:async(items,choice='alba',options)=>!!await run(items,choice,options),
    probe:text=>run(text,'alba',{},true)};
}
module.exports={createNarrator,boundedWait};
