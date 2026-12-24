'use strict';

// Only the original high-school transcription is replaced for display.
// The editor, custom cards, and exported data retain the exact stored value.
function cardPhonetic({id,word,phonetic}) {
  const own=phonetic?.trim()||'';
  if(!id||!own)return own;
  const map=require('../assets/school-phonetics.json');
  const row=Object.hasOwn(map,word)?map[word]:null;
  return row&&row[0]===id&&row[1]===own?row[2]:own;
}
module.exports={cardPhonetic};
