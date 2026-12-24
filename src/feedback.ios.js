import {AppState} from 'react-native';
import * as Haptics from 'expo-haptics';
import {createFeedback} from './feedbackPolicy';
import {readPreference,writePreference} from './preferences';
import {playCompletionSound,stopCompletionSound} from './pronunciation';

const engine=createFeedback(Haptics,()=>AppState.currentState==='active',()=>performance.now());
AppState.addEventListener?.('change',state=>{if(state!=='active')engine.interrupt();});
let enabled,lastCue=-Infinity;
export function getCompletionSound(){
  if(enabled===undefined){
    try {enabled=readPreference('completionSound')==='1';}
    catch{enabled=false;}
  }
  return enabled;
}
export function setCompletionSound(value,preview=false){
  const next=value===true,changed=next!==getCompletionSound();
  enabled=next;
  try{writePreference('completionSound',next?'1':'0');}catch{}
  if(!next)stopCompletionSound();
  else if(changed&&preview)void playCompletionSound();
}
export function feedback(event='select',preview=false){
  engine.play(event,preview);
  if(event!=='complete'||preview||AppState.currentState!=='active'||!getCompletionSound())return;
  const now=performance.now();
  if(now-lastCue<480)return;
  lastCue=now;
  void playCompletionSound();
}
export const setFeedbackMode=engine.configure;
export const keyDown=engine.keyDown;
export const pressKey=engine.press;
