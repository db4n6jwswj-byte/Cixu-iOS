import {Platform} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import {createAudioPlayer, setAudioModeAsync} from 'expo-audio';
import {File, Paths} from 'expo-file-system';
import * as Speech from 'expo-speech';
import {reading} from './dictionary';
import {read, signs} from './transcription';
import {slowly} from './listening';

// Reads any text on the phone itself. Expo Go does not have it.
const alba = requireOptionalNativeModule('CixuVoice');
let session, voices, cancelClip, albaReady;
let turn = 0;
let rate = 1; // Of the text that is read now.

function configure() {
  // Android has a volume of its own for this, whatever the ringer is set to.
  return session ??= setAudioModeAsync({playsInSilentMode:Platform.OS === 'android', interruptionMode:'mixWithOthers'})
    .catch(error => { session = null; throw error; });
}

function systemVoices() {
  return voices ??= Speech.getAvailableVoicesAsync().catch(() => { voices = null; return []; });
}

function preferredVoice(list, language) {
  const local = list.filter(v => v.language.replace('_','-').toLowerCase() === language.toLowerCase());
  // Android lists voices that need the network as well.
  if (Platform.OS === 'android') {
    const own = local.filter(v => !/network/i.test(v.identifier));
    return (own.find(v => v.quality === 'Enhanced') || own[0])?.identifier;
  }
  // Some iOS releases expose Premium voices as Default through expo-speech.
  return (local.find(v => /premium/i.test(v.identifier)) ||
    local.find(v => v.quality === 'Enhanced' || /enhanced/i.test(v.identifier)) ||
    local.find(v => (language === 'en-US' ? /^Samantha\b/i : /^Daniel\b/i).test(v.name)))?.identifier;
}

function openAlba() {
  return albaReady ??= alba ? alba.prepare().catch(() => false) : Promise.resolve(false);
}

/** @returns {Promise<boolean>} */
export async function warmVoice(choice = 'alba') {
  // Opening the model can wait until the first page stands still.
  if (choice === 'alba') setTimeout(openAlba, 1500);
  try {
    await configure();
    return choice === 'alba' && !!alba;
  } catch { return false; }
  // The list of voices shares a queue with the sound itself, so it comes last.
  finally { systemVoices(); }
}

function interrupt() {
  turn++;
  cancelClip?.();
  return Speech.stop().catch(() => {});
}

export function stopVoice() {
  void interrupt();
}

async function playAlba(phrase, id, whole = false) {
  if (!await openAlba() || turn !== id) return null;
  const list = signs(await read(phrase, reading));
  if (!list || turn !== id) return null;
  // Every turn has a file of its own, so a late one writes over nothing.
  const file = new File(Paths.cache, 'cixu-alba-' + id + '.wav');
  const written = await alba.speak(list, file.uri).catch(() => false);
  if (written && turn === id) return playFile(file, whole);
  try { file.delete(); } catch {}
  return null;
}

// Answers when the sound begins, or with "whole" when it has ended.
function playFile(file, whole = false) {
  return new Promise(resolve => {
    let player, listener, timer, begun = false, silent;
    function close(result = null) {
      if (cancelClip !== close) return;
      cancelClip = null;
      clearTimeout(timer);
      clearTimeout(silent);
      listener?.remove();
      try { player?.pause(); } catch {}
      try { player?.remove(); } catch {}
      try { file.delete(); } catch {}
      resolve(result);
    }
    cancelClip = close;
    try {
      player = createAudioPlayer(file.uri, {updateInterval:100});
      if (rate !== 1) player.setPlaybackRate(rate);
      listener = player.addListener('playbackStatusUpdate', status => {
        if (status.error || status.playbackState === 'failed') return close();
        if (status.didJustFinish) close(status);
        else if (status.playing && status.isLoaded) {
          clearTimeout(timer);
          clearTimeout(silent);
          silent = undefined;
          begun = true;
          if (!whole) resolve(status);
        } else if (begun && !silent && status.timeControlStatus === 'paused') {
          // Headphones that are pulled out only pause it, and nothing would ever
          // come after that. The last status before the end looks the same.
          silent = setTimeout(() => {
            if (cancelClip !== close) return;
            turn++;
            close();
          }, 300);
        }
      });
      timer = setTimeout(close, 1200);
      player.play();
    } catch { close(); }
  });
}

/** @returns {Promise<'alba'|'system'>} */
export async function say(text, choice = 'alba', slow = false) {
  const stopped = interrupt();
  const id = turn;
  rate = slow ? slowly : 1;
  await Promise.all([stopped, configure()]);
  return aloud(text, choice, id);
}

/** One after the other, each to its end. False if something else came between.
 * @param {string[]} texts @param {string} choice
 * @param {{slow?:boolean,gap?:number,onStep?:(index:number)=>void}} options */
export async function saySequence(texts, choice = 'alba', {slow = false, gap = 900, onStep = () => {}} = {}) {
  const stopped = interrupt();
  const id = turn;
  rate = slow ? slowly : 1;
  await Promise.all([stopped, configure()]);
  for (let i = 0; i < texts.length; i++) {
    if (i) await new Promise(resolve => setTimeout(resolve, gap));
    if (turn !== id) return false;
    onStep(i);
    await aloud(texts[i], choice, id, true);
  }
  return turn === id;
}

async function aloud(text, choice, id, whole = false) {
  const phrase = String(text ?? '').trim();
  if (!phrase || turn !== id) return 'system';
  // Not every Android phone can read English by itself. Silence helps nobody.
  const alone = Platform.OS === 'android' && choice !== 'alba' && !(await systemVoices()).some(v => /^en/i.test(v.language));
  if (choice === 'alba' || alone) {
    if (await playAlba(phrase, id, whole).catch(() => null)) return 'alba';
  }
  if (turn !== id) return 'system';
  const region = choice === 'us' ? 'en-US' : 'en-GB';
  const voice = preferredVoice(await systemVoices(), region);
  // On Android the voice carries the region. Together with one, the language
  // would be unknown, and English be read in the language of the phone.
  const language = Platform.OS === 'android' ? 'en' : region;
  if (turn !== id) return 'system';
  const options = {language, voice, rate, useApplicationAudioSession:true};
  if (!whole) Speech.speak(phrase, options);
  else await new Promise(resolve => {
    // A platform that never answers must not hold up the rest.
    const timer = setTimeout(resolve, 4000 + phrase.length * 180 / rate);
    const done = () => { clearTimeout(timer); resolve(undefined); };
    Speech.speak(phrase, {...options, onDone:done, onStopped:done, onError:done});
  });
  return 'system';
}
