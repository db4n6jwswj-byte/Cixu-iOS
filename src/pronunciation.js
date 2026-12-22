import * as Speech from 'expo-speech';

let turn = 0;

export async function warmVoice() {
  return false;
}

export function stopVoice() {
  turn++;
  Speech.stop().catch(() => {});
}

/** @returns {Promise<'alba'|'system'>} */
export async function say(text, choice = 'alba') {
  const id = ++turn;
  await Speech.stop().catch(() => {});
  const phrase = String(text ?? '').trim();
  if (phrase && id === turn) Speech.speak(phrase, {language:choice === 'us' ? 'en-US' : 'en-GB', rate:1});
  return 'system';
}
