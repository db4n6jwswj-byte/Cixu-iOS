'use strict';

const {normalize,existingWord}=require('./exampleWords');
const {cardPhonetic}=require('./ipa');

// Use the stored/display dictionary transcription only when it belongs to
// the exact headword. The synthesis-only IPA normalizer is not a source.
function entryPhonetic(word,entry){
  if(!entry||normalize(entry.word)!==normalize(word)||typeof entry.phonetic!=='string')return '';
  const text=cardPhonetic(entry);
  if(!text||/[\r\n]/.test(text))return '';
  return /^[[/]/.test(text)?text:'/'+text+'/';
}
function localThemePhonetic(word,cards,deck,preferred){
  const match=preferred??existingWord(cards,word,word,deck);
  const fromMatch=entryPhonetic(word,match);
  if(fromMatch)return fromMatch;
  for(const card of cards){
    const value=entryPhonetic(word,card);
    if(value)return value;
  }
  return '';
}
async function dictionaryThemePhonetic(word,lookup){
  try{return entryPhonetic(word,await lookup(word,[]));}
  catch{return '';}
}
module.exports={entryPhonetic,localThemePhonetic,dictionaryThemePhonetic};
