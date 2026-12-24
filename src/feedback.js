// Haptic presets use the iOS Taptic Engine. Other previews remain silent.
export function feedback(_event='select',_preview=false) {}
export function keyDown(){return null;}
export function pressKey(action,_fallback=true,_token=null) {return action();}
export function setFeedbackMode(_mode,_preview=false) {}
import {readPreference,writePreference} from './preferences';
export function getCompletionSound(){
  try{return readPreference('completionSound')==='1';}catch{return false;}
}
export function setCompletionSound(value,_preview=false){
  try{writePreference('completionSound',value?'1':'0');}catch{}
}
