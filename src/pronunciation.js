import * as Speech from 'expo-speech';
import {createNarrator} from './voiceSequence';
const engine=createNarrator({speech:Speech,prepare:()=>true,voice:async()=>undefined,
  playLocal:async()=>null,prime:async()=>false,active:()=>typeof document==='undefined'||!document.hidden,
  quiet:()=>{}});
export async function warmVoice(){return false;}
export async function primeVoice(){return false;}
export const stopVoice=engine.stopVoice;
export const say=engine.say;
export const saySequence=engine.saySequence;
