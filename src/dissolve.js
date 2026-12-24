import {Platform} from 'react-native';
import {requireOptionalNativeModule} from 'expo';

const native=Platform.OS==='ios'?requireOptionalNativeModule('CixuWarmup'):null;

// Another theme changes every colour on the screen. Text and controls would jump
// while the picture fades, so a picture of the old screen fades away above all.
export async function dissolve(change) {
  try {await native?.dissolve?.();} catch { /* Then it changes at once. */ }
  change();
}
