import {AppState} from 'react-native';
import {createAudioPlayer} from 'expo-audio';
import {File,Paths} from 'expo-file-system';
import {completionWave} from './completionWave';

// Two quiet notes at the end of a group. The sound mode is set by the voice,
// so the ring switch of the phone silences them as well.
let on=false,player=null,at=-Infinity;
export function chime() {
  const now=performance.now();
  if (!on||AppState.currentState!=='active'||now-at<480) return;
  at=now;
  try {
    if (!player) {
      const file=new File(Paths.cache,'cixu-end-v1.wav'), wave=completionWave();
      if (!file.exists||file.size!==wave.length) file.writeSync(wave);
      player=createAudioPlayer(file.uri);
    } else void player.seekTo(0);
    player.play();
  } catch { /* A sound is never worth an error. */ }
}
export function setChime(value,preview=false) {
  on=value;
  if (on&&preview) chime();
}
