'use strict';

// The dictionary writes "i'femәrәl". Show it like the word lists: ɪˈfemərəl.
// scripts/build-decks.py does the same for the exam lists.
// Slips of the sources: "down" and "good" with a j where the ʊ should be.
const mended=text=>text.replace(/jj/g,'jʊ').replace(/j(?![ˈˌ(]*[aeiouæɑɒɔəɜɛɪʊʌ\u0001\u0002])/g,'ʊ');
const pairs=[['ɒː','ɔː'],['əː','ɜː'],['ɛə','eə'],['ɛː','ɜː'],['ɛ','e'],['ɒi','ɔɪ'],['ɔi','ɔɪ'],['ai','aɪ'],['ei','eɪ'],
  ['iə','ɪə'],['uə','ʊə'],['au','aʊ'],['əu','əʊ'],['iː','\u0001'],['uː','\u0002']];
function ipa(text) {
  if (!text||/^[/[]/.test(text)) return mended(text||'');
  let s=text.split(/;|,  |\. /)[0].trim().replace(/ә/g,'ə').replace(/[єεɜ]/g,'ɛ').replace(/:/g,'ː').replace(/[g^]/g,'ɡ')
    .replace(/'/g,'ˈ').replace(/[,.]/g,'ˌ').replace(/hw/g,'w').replace(/\(([^)]*)\)/g,'$1');
  for (const [from,to] of pairs) s=s.split(from).join(to);
  s=mended(s).replace(/i/g,'ɪ').replace(/u/g,'ʊ').replace(/\u0001/g,'iː').replace(/\u0002/g,'uː').replace(/ɚ/g,'ə')
    // "cosmos" with another letter.
    .replace(/ɔ(?![ːɪ])/g,'ɒ').replace(/(^|[^aeɔ])ɪɪ/g,'$1iɪ')
    .replace(/(^|[^aeɔ])ɪ$/,'$1i').trim();
  // Better the original than half of a transcription.
  return /^[ˈˌa-zæɑɒɔəɜʌɪʊʃʒθðŋɡː \-]+$/.test(s)?'/'+s+'/':text;
}

// Mistakes of the sources, found by comparing what the voice says from them with
// 3000 recordings of the same voice.
const corrected=new Map(`affordability əˌfɔːdəˈbɪləti|articulate ɑːˈtɪkjuleɪt|attachment əˈtætʃmənt|biomarker ˈbaɪəʊˌmɑːkə|byproduct ˈbaɪˌprɒdʌkt|celebrity sɪˈlebrəti
collaboration kəˌlæbəˈreɪʃən|collective kəˈlektɪv|conduct ˈkɒndʌkt|constitute ˈkɒnstɪtjuːt|cuisine kwɪˈziːn|customize ˈkʌstəmaɪz|elite ɪˈliːt|empathetic ˌempəˈθetɪk|empathy ˈempəθi
engagement ɪnˈɡeɪdʒmənt|environmentalist ɪnˌvaɪrənˈmentəlɪst|forthcoming ˌfɔːθˈkʌmɪŋ|frustrate frʌˈstreɪt|gala ˈɡɑːlə|genre ˈʒɒnrə|geothermal ˌdʒiːəʊˈθɜːməl|habitual həˈbɪtʃuəl
inclusion ɪnˈkluːʒən|inconvenient ˌɪnkənˈviːnjənt|influential ˌɪnfluˈenʃəl|mask mɑːsk|maximum ˈmæksɪməm|measurement ˈmeʒəmənt|methane ˈmiːθeɪn|mindful ˈmaɪndfʊl|naive naɪˈiːv
notably ˈnəʊtəbli|outsider ˌaʊtˈsaɪdə|prematurely ˈpremətʃəli|primarily praɪˈmerəli|prioritize praɪˈɒrɪtaɪz|proficiency prəˈfɪʃənsi|protein ˈprəʊtiːn|psychologically ˌsaɪkəˈlɒdʒɪkəli
respiratory rɪˈspɪrətəri|scarce skeəs|smog smɒɡ|species ˈspiːʃiːz|splendid ˈsplendɪd|superb suːˈpɜːb|timely ˈtaɪmli|totality təʊˈtælɪti|travelogue ˈtrævəlɒɡ|trivial ˈtrɪvɪəl
vacuum ˈvækjuːm|version ˈvɜːʃən|virtue ˈvɜːtʃuː`.split(/[|\n]/).map(row=>{const at=row.indexOf(' ');return [row.slice(0,at),'/'+row.slice(at+1)+'/'];}));

// The high-school list has "ɹˈɛgjʊlˌeɪt" for some words, with other letters and the
// stress in front of the vowel. Show them like all others. scripts/mend-stress.cjs
// has added the ones where only the stress was wrong.
const unlike=/[ɹɛɐɚg]|[^ˈˌaeiouæɑɒɔəɜɪʊʌː/ ][ˈˌ][aeiouæɑɒɔəɜɪʊʌ]/;
let school;
function cardPhonetic({word,phonetic}) {
  const own=phonetic?.trim()||'';
  // Without a transcription of its own a card shows none.
  if (own&&corrected.has(word)) return corrected.get(word);
  if (!unlike.test(own)) return mended(own);
  school||=require('../assets/school-phonetics.json');
  return Object.hasOwn(school,word)?school[word]:mended(own);
}
module.exports={ipa,cardPhonetic,corrected};
