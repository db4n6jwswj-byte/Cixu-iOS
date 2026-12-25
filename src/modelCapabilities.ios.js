import {requireOptionalNativeModule} from 'expo';
import {File,Paths} from 'expo-file-system';
import {lookup} from './dictionary';
import {read,signs} from './transcription';
import {voicePhonetic} from './voicePhonetic';
const voice=requireOptionalNativeModule('CixuVoice'), meaning=requireOptionalNativeModule('CixuMeaning'), manager=requireOptionalNativeModule('CixuModelManager');
let speechBusy=false, searchBusy=false, serial=0, started=0;
const available=async module=>{
  try{return typeof module?.capability==='function'&&Boolean(await module.capability());}
  catch{return false;}
};
export async function modelCapabilities(){
  const capabilities=await Promise.all([available(voice),available(meaning)]);
  let externalModels=false;try{externalModels=!!await manager?.enabled?.();}catch{}
  return {voice:capabilities[0],meaning:capabilities[1],externalModels};
}
export async function releaseModels(){
  started++;
  await Promise.allSettled([voice?.release?.(),meaning?.release?.()]);
}
export async function warmModels(){
  try{return !!await voice?.prepare?.();}catch{return false;}
}
export function warmMeaning(){
  try{return Promise.resolve(meaning?.prepare?.()).then(Boolean).catch(()=>false);}catch{return Promise.resolve(false);}
}
export async function semanticWords(text,limit=10){
  if(searchBusy||typeof meaning?.headwords!=='function'||!text||text.length>120)return [];
  searchBusy=true;
  try{
    const words=await meaning.headwords(text,Math.max(1,Math.min(30,limit)));
    return Array.isArray(words)?[...new Set(words.filter(w=>typeof w==='string'&&w.length<=150))]:[];
  }catch{return [];} finally{searchBusy=false;}
}
export async function synthesize(text,signal,guessUnknown=false){
  if(speechBusy||typeof voice?.speak!=='function'||!text||text.length>600||signal.aborted)return null;
  speechBusy=true;
  const generation=started;
  const file=new File(Paths.cache,'cixu-synth-'+Date.now()+'-'+(++serial)+'.wav');
  let kept=false;
  try{
    const seen=new Map();
    const phonetic=async word=>{
      if(signal.aborted||generation!==started)throw Error('朗读已取消');
      if(!seen.has(word))seen.set(word,voicePhonetic(word,(await lookup(word,[]))?.phonetic||''));
      return seen.get(word);
    };
    const sounds=await read(text,phonetic,{guessUnknown});
    if(!sounds||signal.aborted||generation!==started)return null;
    const input=signs(sounds);
    if(!input||input.length<4||input.length>1500)return null;
    const ok=await voice.speak(input,file.uri);
    if(!ok||signal.aborted||generation!==started||!file.exists||file.size<=44)return null;
    kept=true;return file;
  }catch{return null;}finally{
    speechBusy=false;if(!kept){try{if(file.exists)file.delete();}catch{}}
  }
}
