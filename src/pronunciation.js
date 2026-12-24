import * as Speech from 'expo-speech';
import {slowly} from './listening';

let turn = 0;

export async function warmVoice() {
  return false;
}

export function stopVoice() {
  turn++;
  Speech.stop().catch(() => {});
}

/** @returns {Promise<'alba'|'system'>} */
export async function say(text, choice = 'alba', slow = false) {
  const id = ++turn;
  await Speech.stop().catch(() => {});
  const phrase = String(text ?? '').trim();
  if (phrase && id === turn) Speech.speak(phrase, {language:choice === 'us' ? 'en-US' : 'en-GB', rate:slow ? slowly : 1});
  return 'system';
}

/** @param {string[]} texts @param {string} choice
 * @param {{slow?:boolean,gap?:number,onStep?:(index:number)=>void}} options */
export async function saySequence(texts, choice = 'alba', {slow = false, gap = 900, onStep = () => {}} = {}) {
  const id = ++turn;
  await Speech.stop().catch(() => {});
  for (let i = 0; i < texts.length; i++) {
    if (i) await new Promise(resolve => setTimeout(resolve, gap));
    if (turn !== id) return false;
    onStep(i);
    await new Promise(resolve => {
      const done = () => resolve(undefined);
      Speech.speak(texts[i], {language:choice === 'us' ? 'en-US' : 'en-GB', rate:slow ? slowly : 1, onDone:done, onStopped:done, onError:done});
    });
  }
  return turn === id;
}
