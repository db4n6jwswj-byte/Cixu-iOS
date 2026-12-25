import {AppState} from 'react-native';
import {Asset} from 'expo-asset';
import {createAudioPlayer,setAudioModeAsync} from 'expo-audio';
import {File,FileMode,Paths} from 'expo-file-system';
import * as Speech from 'expo-speech';
import {sentenceAudio} from './sentenceAudio';
import {createNarrator,boundedWait} from './voiceSequence';
import {completionWave} from './completionWave';
import {synthesize,warmModels} from './modelCapabilities';

/** @type {Record<string, number[]>} */
const index=require('../assets/Alba.json');
const words={id:'words',asset:require('../assets/Alba.db'),
  size:Object.values(index).reduce((size,[p,n])=>Math.max(size,p+n),0)};
const bundles=new Map(),pending=new Map(),prepared=new Map();
let session,voices,playing,tone,previewGeneration=0;

function configure(){
  return session??=setAudioModeAsync({playsInSilentMode:false,interruptionMode:'mixWithOthers',
    allowsRecording:false,shouldPlayInBackground:false})
    .catch(e=>{session=null;throw e;});
}
function systemVoices(){
  return voices??=Speech.getAvailableVoicesAsync().catch(()=>{voices=null;return [];});
}
async function voice(language){
  const local=(await systemVoices()).filter(v=>v.language.replace('_','-').toLowerCase()===language.toLowerCase());
  return (local.find(v=>/premium/i.test(v.identifier))||
    local.find(v=>v.quality==='Enhanced'||/enhanced/i.test(v.identifier))||
    local.find(v=>(language==='en-US'?/^Samantha\b/i:/^Daniel\b/i).test(v.name)))?.identifier;
}
function loadBundle({asset,size}){
  if(!bundles.has(asset)){
    const request=(async()=>{
      const source=Asset.fromModule(asset);
      if (!source.localUri) await source.downloadAsync();
      const file=source.localUri&&new File(source.localUri);
      if (!file||!size||file.size!==size) throw Error('语音资源不完整');
      return file;
    })().catch(()=>{bundles.delete(asset);return null;});
    bundles.set(asset,request);
  }
  return bundles.get(asset);
}

export async function warmVoice(choice='alba'){
  try {
    const [file]=await Promise.all([choice==='alba'?loadBundle(words):null,configure()]);
    if (!['alba','alba-live'].includes(choice)) void systemVoices();
    else if(choice==='alba-live')return await warmModels();
    else void warmModels();
    return !!file;
  }catch{return false;}
}
function recording(text){
  const key=text.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑]/g,'-').replace(/\s+/g,' ');
  const range=Object.hasOwn(index,key)&&index[key];
  if(range)return {...words,start:range[0],length:range[1]};
  // The supplemental pack includes 130 headwords alongside the sentences.
  return sentenceAudio(text)||sentenceAudio(key);
}

// A four-slot cache bounds disk use across launches. Only the selected byte
// ranges are read. Neither the active slot nor a concurrent request is reused.
function stage(clip){
  const {id,start,length,size}=clip,key=id+'-'+start+'-'+length;
  if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(length)||
    length<=0||start+length>size)return Promise.resolve(null);
  const hit=prepared.get(key);
  if(hit){
    prepared.delete(key);
    if(hit.file.exists&&hit.file.size===length){
      prepared.set(key,hit);
      return Promise.resolve(hit);
    }
  }
  if(!pending.has(key)){
    const task=(async()=>{
      const pack=await loadBundle(clip);
      if(!pack)return null;
      const handle=pack.open(FileMode.ReadOnly);
      let bytes;
      try{handle.offset=start;bytes=await handle.readBytes(length);}
      finally{handle.close();}
      if(bytes.length!==length)return null;
      let slot=[0,1,2,3].find(i=>playing?.slot!==i&&![...prepared.values()].some(v=>v.slot===i));
      if(slot==null){
        const oldest=[...prepared.values()].find(v=>v!==playing);
        if (!oldest)return null;
        prepared.delete(oldest.key);
        slot=oldest.slot;
      }
      const file=new File(Paths.cache,'cixu-voice-'+slot+'.mp3');
      file.writeSync(bytes);
      const entry={file,slot,key,id};
      prepared.set(key,entry);
      return entry;
    })().catch(()=>{bundles.delete(clip.asset);return null;}).finally(()=>pending.delete(key));
    pending.set(key,task);
  }
  return pending.get(key);
}

export async function primeVoice(input,choice='alba'){
  if (!['alba','alba-live'].includes(choice)||AppState.currentState!=='active')return false;
  const generation=++previewGeneration;
  let usable=false;
  for(const item of (Array.isArray(input)?input:[input]).slice(0,3)){
    if(generation!==previewGeneration||AppState.currentState!=='active')break;
    try{
      const clip=recording(String(item?.text??item??''));
      if (clip&&await stage(clip))usable=true;
    }catch{/* Cache warming may never surface an error to a reader. */}
  }
  return usable;
}

function release(player){
  try{player?.pause();}catch{}
  try{player?.remove();}catch{}
  try{player?.release?.();}catch{}
}
async function syntheticEntry(text,signal,guessUnknown) {
  // Keep late CoreML results out of the current playback and clean the files.
  let keep=true;
  const pending=synthesize(text,signal,guessUnknown).then(file=>{
    if(file&&!keep){try{file.delete();}catch{};return null;}
    return file;
  });
  const file=await boundedWait(pending,2500,signal);
  keep=false;
  return file?{file,key:file.uri,id:'synth',slot:-1,temporary:true}:null;
}
async function playLocal(text,rate,signal,probe,choice='alba'){
  /** @type {any} */
  let entry;
  try{
    // Opt-in real-time mode always tries the embedded model, even with a
    // recording present. Existing Alba defaults and offline fallback remain.
    if(choice==='alba-live'&&!probe&&!signal.aborted)entry=await syntheticEntry(text,signal,true);
    if(!entry&&!signal.aborted){
      const clip=recording(text);
      if(clip)entry=await boundedWait(stage(clip),probe?1800:clip.id==='words'?175:420,signal);
    }
    if(!entry&&!probe&&!signal.aborted&&choice!=='alba-live')entry=await syntheticEntry(text,signal,false);
  }catch{return null;}
  if (!entry||(!entry.temporary&&prepared.get(entry.key)!==entry)||signal.aborted||AppState.currentState!=='active'){
    if(entry?.temporary)try{entry.file.delete();}catch{}
    return null;
  }
  playing=entry;
  return new Promise((resolve,reject)=>{
    let player,listener,timer,closed=false,started=false,position=-1;
    const cancel=()=>close();
    function close(result=null,failed=false){
      if(closed)return;
      closed=true;
      signal.removeEventListener('abort',cancel);
      clearTimeout(timer);
      try{listener?.remove();}catch{}
      release(player);
      if(entry.temporary)try{entry.file.delete();}catch{}
      if(playing===entry)playing=null;
      // Do not repeat a partially heard sentence in a second voice.
      if(failed&&started&&!probe)reject(Error('播放中断'));
      else resolve(result);
    }
    const fail=()=>{prepared.delete(entry.key);close(null,true);};
    try {
      signal.addEventListener('abort',cancel);
      player=createAudioPlayer(entry.file.uri,{updateInterval:160});
      if(probe){
        player.muted=true;
        if(!player.muted)return close();
      }
      if(rate!==1){
        player.shouldCorrectPitch=true;
        player.setPlaybackRate(rate,'medium');
      }
      listener=player.addListener('playbackStatusUpdate',status=>{
        if(closed)return;
        if(status.error||status.playbackState==='failed')return fail();
        if(status.didJustFinish)return close(probe?null:status);
        if(!status.playing||!status.isLoaded||status.currentTime<=position)return;
        position=status.currentTime;
        started=position>0;
        if(probe&&status.mute&&started)return close({...status,id:entry.id});
        clearTimeout(timer);
        timer=setTimeout(fail,4000);
      });
      timer=setTimeout(fail,1350);
      player.play();
    }catch{fail();}
  });
}

export function stopCompletionSound(){tone?.abort();tone=null;}
const narrator=createNarrator({speech:Speech,prepare:configure,voice,playLocal,prime:primeVoice,
  active:()=>AppState.currentState==='active',quiet:stopCompletionSound});
export const say=narrator.say;
export const saySequence=narrator.saySequence;
export function stopVoice(){previewGeneration++;narrator.stopVoice();}
export async function probeVoice(text){return __DEV__?narrator.probe(text):null;}

export async function playCompletionSound(){
  if(tone||narrator.busy()||AppState.currentState!=='active')return;
  const owner=tone=new AbortController();
  let listener,player,timer;
  function close(){
    clearTimeout(timer);
    try{listener?.remove();}catch{}
    release(player);
    if(tone===owner)tone=null;
  }
  try{
    await configure();
    if(owner.signal.aborted||narrator.busy()||AppState.currentState!=='active')return close();
    const file=new File(Paths.cache,'cixu-end-v1.wav');
    if(!file.exists||file.size!==completionWave().length)file.writeSync(completionWave());
    player=createAudioPlayer(file.uri);
    listener=player.addListener('playbackStatusUpdate',s=>{if(s.didJustFinish||s.error)close();});
    owner.signal.addEventListener('abort',close,{once:true});
    timer=setTimeout(close,900);
    player.play();
  }catch{close();}
}
