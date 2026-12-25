import {useEffect} from 'react';
import {requireOptionalNativeModule} from 'expo';

// Comes with Expo itself.
const lamp=requireOptionalNativeModule('ExpoKeepAwake');

/** Keeps the screen on for as long as somebody listens without touching it. */
export function useAwake(on) {
  useEffect(()=>{
    if (!on||!lamp) return;
    lamp.activate('cixu').catch(()=>{});
    return ()=>{lamp.deactivate('cixu').catch(()=>{});};
  },[on]);
}
