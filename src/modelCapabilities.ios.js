import {requireOptionalNativeModule} from 'expo';
import {File,Paths} from 'expo-file-system';
import {lookup} from './dictionary';
import {read,signs} from './transcription';
import {voicePhonetic} from './voicePhonetic';
import {createModelRuntime} from './modelRuntime';
const voice=requireOptionalNativeModule('CixuVoice'), meaning=requireOptionalNativeModule('CixuMeaning'), manager=requireOptionalNativeModule('CixuModelManager');
const runtime=createModelRuntime();
let serial=0, cleaned=false, audioInterrupt=()=>{};
export function registerModelAudioInterrupt(interrupt){audioInterrupt=interrupt;}
function stopModelAudio(){try{audioInterrupt();}catch{}}
const available=async module=>{
  try{return typeof module?.capability==='function'&&Boolean(await module.capability());}
  catch{return false;}
};
export async function nativeCompatibility(){
  try{
    if(typeof manager?.compatibility!=='function')return null;
    const info=await manager.compatibility();
    return typeof info?.installed==='string'&&info.installed?info:null;
  }catch{return null;}
}
export async function modelCapabilities(){
  const capabilities=await Promise.all([typeof voice?.speak==='function'&&available(voice),typeof meaning?.headwords==='function'&&available(meaning)]);
  let externalModels=false;try{externalModels=['enabled','validate','checkFile','install','select','versions'].every(name=>typeof manager?.[name]==='function')&&!!await manager.enabled();}catch{}
  return {voice:capabilities[0],meaning:capabilities[1],externalModels};
}
// The transition gate is closed immediately, before native release is
// scheduled. Inference finishing after a switch is discarded by its lease.
async function nativeRelease(){
  await Promise.allSettled([
    Promise.resolve().then(()=>voice?.release?.()),
    Promise.resolve().then(()=>meaning?.release?.()),
  ]);
}
export function withModelTransition(action){
  stopModelAudio();
  return runtime.transition(async()=>{
    await nativeRelease();
    try{return await action();}finally{await nativeRelease();}
  });
}
export function releaseModels(){
  stopModelAudio();
  return runtime.transition(nativeRelease);
}
function cleanOldSynthesis(){
  if(cleaned)return;
  try{
    // Only app-generated temporary synthesis files older than an hour.
    const before=Date.now()-3600000;
    for(const file of Paths.cache.list()){
      if(file instanceof File&&/^cixu-synth-\d+-\d+\.wav$/.test(file.name)&&file.modificationTime&&file.modificationTime<before)discard(file);
    }
    cleaned=true;
  }catch{/* Cache enumeration is optional, never block audio. */}
}
export function warmModels(){
  cleanOldSynthesis();
  return runtime.run('voice',async current=>current()&&!!await voice?.prepare?.(),false);
}
export function warmMeaning(){
  return runtime.run('meaning',async current=>current()&&!!await meaning?.prepare?.(),false);
}
// Optional bridge v1. Older IPAs continue to search without these methods.
export async function meaningRuntimeInfo(){
  try{
    const info=await meaning?.runtimeInfo?.();
    if(info?.api!==1)return null;
    const result={};
    for(const key of ['api','capacity','maxCapacity','entries','hits','misses','edition','warmed']){
      if(!Number.isSafeInteger(info[key])||info[key]<0)return null;
      result[key]=info[key];
    }
    return result;
  }catch{return null;}
}
export async function setMeaningCacheSize(size){
  if(!Number.isSafeInteger(size)||size<0||size>32)return false;
  try{return await meaning?.setQueryCapacity?.(size)===size;}catch{return false;}
}
export async function clearMeaningCache(){
  if(typeof meaning?.clearQueries!=='function')return false;
  try{await meaning.clearQueries();return true;}catch{return false;}
}
export function semanticWords(text,limit=10,signal=undefined){
  if(typeof meaning?.headwords!=='function'||typeof text!=='string'||!text.trim()||text.length>120||!Number.isSafeInteger(limit)||limit<1)return Promise.resolve([]);
  return runtime.run('meaning',async current=>{
    if(!current())return [];
    const words=await meaning.headwords(text,Math.max(1,Math.min(30,limit)));
    return Array.isArray(words)?[...new Set(words.filter(w=>typeof w==='string'&&w.length<=150))]:[];
  },[],undefined,{mode:'latest',signal});
}
const discard=file=>{try{if(file?.exists)file.delete();}catch{}};
export function synthesize(text,signal,guessUnknown=false){
  if(typeof voice?.speak!=='function'||!text||text.length>600||signal.aborted)return Promise.resolve(null);
  return runtime.run('voice',async current=>{
    if(!current()||signal.aborted)return null;
    // Public builds may omit the optional Voice model. Avoid dictionary
    // transcription and temporary files when capability reports it absent.
    if(typeof voice.capability==='function'&&!await available(voice))return null;
    if(!current()||signal.aborted)return null;
    // File creation is inside the guarded work; a constructor error cannot
    // leave the lane permanently busy.
    cleanOldSynthesis();
    const file=new File(Paths.cache,'cixu-synth-'+Date.now()+'-'+(++serial)+'.wav');
    let kept=false;
    try{
      const seen=new Map();
      const phonetic=async word=>{
        if(signal.aborted||!current())throw Error('朗读已取消');
        if(!seen.has(word))seen.set(word,voicePhonetic(word,(await lookup(word,[]))?.phonetic||''));
        return seen.get(word);
      };
      const sounds=await read(text,phonetic,{guessUnknown});
      if(!sounds||signal.aborted||!current())return null;
      const input=signs(sounds);
      if(!input||input.length<4||input.length>1500)return null;
      const ok=await voice.speak(input,file.uri);
      if(!ok||signal.aborted||!current()||!file.exists||file.size<=44)return null;
      kept=true;return file;
    }finally{if(!kept)discard(file);}
  },null,discard,{mode:'latest',signal});
}
