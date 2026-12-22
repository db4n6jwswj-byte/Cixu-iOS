import {AppState} from 'react-native';
import * as Haptics from 'expo-haptics';
import {createFeedback} from './feedbackPolicy';

const engine=createFeedback(Haptics,()=>AppState.currentState==='active',()=>performance.now());
export const feedback=engine.play;
export const setFeedbackMode=engine.configure;
