import {feedback} from './feedback';

// Slow enough to hear every sound, and still a voice.
export const slowly = .72;

// Every button that reads something aloud. Held down, it reads slowly.
export const listening = (text, onSpeak) => ({
  accessibilityHint: '长按放慢朗读',
  onPress: () => { feedback('select'); onSpeak(text); },
  onLongPress: () => { feedback('detent'); onSpeak(text, true); },
});
