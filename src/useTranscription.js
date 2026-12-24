import {useEffect, useState} from 'react';
import {phonetic} from './dictionary';
import {cardPhonetic} from './ipa';

// How the word of a card is read. Phrases, and cards from before the dictionary
// had all transcriptions, do not have it themselves.
// The second value tells that nobody knows it.
/** @returns {[string,boolean]} */
export function useKnownTranscription({word, phonetic: own = ''}) {
  const [found, setFound] = useState({word:'', text:''});
  // Older copies of the dictionary wrote some of them in a code with "\".
  const text = own && !own.includes('\\') ? cardPhonetic({word, phonetic: own}) : '';
  useEffect(() => {
    if (text || !word) return;
    let current = true;
    phonetic(word).then(answer => { if (current) setFound({word, text:answer}); }, () => { if (current) setFound({word, text:''}); });
    return () => { current = false; };
  }, [word, text]);
  const shown = text || (found.word === word ? found.text : '');
  return [shown && !/^[/[]/.test(shown) ? '/' + shown + '/' : shown, !shown && !!word && found.word === word];
}
export const useTranscription = card => useKnownTranscription(card)[0];
