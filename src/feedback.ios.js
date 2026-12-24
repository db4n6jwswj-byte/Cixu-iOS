import {AppState} from 'react-native';
import * as Haptics from 'expo-haptics';
import {createFeedback} from './feedbackPolicy';
import {chime} from './chime';

const engine=createFeedback(Haptics,()=>AppState.currentState==='active',()=>performance.now());
export function feedback(event='select',preview=false) {
  engine.play(event,preview);
  if (event==='complete'&&!preview) chime();
}
export const setFeedbackMode=engine.configure;
