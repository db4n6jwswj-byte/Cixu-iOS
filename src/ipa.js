'use strict';
const {verbForm}=require('./transcription');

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
  // "tˈʃɔːz": the stress stands before all of the syllable.
  s=mended(s).replace(/^([^ˈˌaeiouæɑɒɔəɜɛɪʊʌ\u0001\u0002 -]+)([ˈˌ])/,'$2$1').replace(/d([ˈˌ])ʒ/g,'$1dʒ').replace(/i/g,'ɪ').replace(/u/g,'ʊ').replace(/\u0001/g,'iː').replace(/\u0002/g,'uː').replace(/ɚ/g,'ə')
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
vacuum ˈvækjuːm|version ˈvɜːʃən|virtue ˈvɜːtʃuː
accrued əˈkruːd|affects əˈfekts|annexed əˈnekst|artisans ˌɑːtɪˈzænz|atrophied ˈætrəfid|bce ˌbiːsiːˈiː|behaviors bɪˈheɪvjəz|bellowing ˈbeləʊɪŋ|besieged bɪˈsiːdʒd|bmi ˌbiːemˈaɪ|brochures ˈbrəʊʃəz
capitalize ˈkæpɪtəlaɪz|circulating ˈsɜːkjʊleɪtɪŋ|clerk klɑːk|cloning ˈkləʊnɪŋ|closer ˈkləʊsə|coincidences kəʊˈɪnsɪdənsɪz|combatants ˈkɒmbətənts|comes kʌmz|consecrated ˈkɒnsɪkreɪtɪd|constricted kənˈstrɪktɪd|contractor kənˈtræktə|contractors kənˈtræktəz
deepen ˈdiːpən|dictate dɪkˈteɪt|donate dəʊˈneɪt|expanded ɪkˈspændɪd|flaunt flɔːnt|foreign ˈfɒrən|foreigner ˈfɒrənə|glistening ˈɡlɪsnɪŋ|glower ˈɡlaʊə|groping ˈɡrəʊpɪŋ|halved hɑːvd|hover ˈhɒvə|hydrangeas haɪˈdreɪndʒəz
imaging ˈɪmɪdʒɪŋ|implied ɪmˈplaɪd|innovation ˌɪnəˈveɪʃən|institutes ˈɪnstɪtjuːts|interning ɪnˈtɜːnɪŋ|laboratory ləˈbɒrətəri|leafed liːft|leisure ˈleʒə|lever ˈliːvə|leverage ˈliːvərɪdʒ|levees ˈleviz|levied ˈlevid|levies ˈleviz|levying ˈleviɪŋ|linguist ˈlɪŋɡwɪst|locate ləʊˈkeɪt
mathematicians ˌmæθəməˈtɪʃənz|memes miːmz|migrate maɪˈɡreɪt|millimeters ˈmɪlɪˌmiːtəz|millimetre ˈmɪlɪˌmiːtə|millimetres ˈmɪlɪˌmiːtəz|mobile ˈməʊbaɪl|multiplying ˈmʌltɪplaɪɪŋ|mutate mjuːˈteɪt|narrated nəˈreɪtɪd|narrates nəˈreɪts|narrating nəˈreɪtɪŋ|newcomer ˈnjuːˌkʌmə|newcomers ˈnjuːˌkʌməz|ones wʌnz|orange ˈɒrɪndʒ|overturned ˌəʊvəˈtɜːnd
paramedics ˌpærəˈmedɪks|parent ˈpeərənt|photographers fəˈtɒɡrəfəz|postponing pəˈspəʊnɪŋ|predecessors ˈpriːdɪsesəz|privatised ˈpraɪvətaɪzd|process ˈprəʊses|processing ˈprəʊsesɪŋ|quarantined ˈkwɒrəntiːnd|quarantining ˈkwɒrəntiːnɪŋ
redefined ˌriːdɪˈfaɪnd|reeking ˈriːkɪŋ|reelected ˌriːɪˈlektɪd|refugees ˌrefjʊˈdʒiːz|rehousing ˌriːˈhaʊzɪŋ|renewables rɪˈnjuːəblz|reschedule ˌriːˈʃedjuːl|rescheduled ˌriːˈʃedjuːld|rescheduling ˌriːˈʃedjuːlɪŋ|researcher rɪˈsɜːtʃə|researchers rɪˈsɜːtʃəz|reunited ˌriːjuːˈnaɪtɪd|reused ˌriːˈjuːzd|rivulets ˈrɪvjʊlɪts|rotate rəʊˈteɪt|ruin ˈruːɪn|rwanda rʊˈændə|ruined ˈruːɪnd
securities sɪˈkjʊərɪtiz|serenade ˌserəˈneɪd|submarine ˌsʌbməˈriːn|submarines ˌsʌbməˈriːnz|sustainability səˌsteɪnəˈbɪləti|swapping ˈswɒpɪŋ|syringe sɪˈrɪndʒ|syringes sɪˈrɪndʒɪz|towing ˈtəʊɪŋ|twining ˈtwaɪnɪŋ
underline ˌʌndəˈlaɪn|undermining ˌʌndəˈmaɪnɪŋ|unearthed ʌnˈɜːθt|utc ˌjuːtiːˈsiː|vibrate vaɪˈbreɪt|vibrations vaɪˈbreɪʃənz|warrant ˈwɒrənt|warranted ˈwɒrəntɪd`.split(/[|\n]/).map(row=>{const at=row.indexOf(' ');return [row.slice(0,at),'/'+row.slice(at+1)+'/'];}));

// "dance" and "plant" with the vowel of "father", as all other words are given.
const broad=/^(?:(?:pass|grass|flask|cask|blast|trance|dance|chance|enhance|glance|branch|ranch|plant|grant|slant|chant|raft|graft|draft|shaft|sample|example|plaster|castle|contrast|broadcast)(?:e?s|e?d|e?rs?|ing|y)?|(?:danc|chanc|enhanc|glanc|sampl)ing|(?:pass|class)(?:ports?|words?|time|rooms?|mates?)|grasslands?|pastimes?|(?:air|space|handi|witch|hover)?craft(?:s|ed|ing|y|smen|sman|smanship)?|rather|enhancements?|granted)$/;

// A transcription without the mistakes that are known.
function settled(word,text) {
  const key=word.toLowerCase(), form=verbForm(key);
  if (corrected.has(key)) return corrected.get(key);
  if (form) return '/'+form+'/';
  return broad.test(key)&&!text.includes('ɑː')?text.replace(/æ(?=s|f|ð|mpl|n[stʃ])/,'ɑː'):text;
}
const entryPhonetic=(word,text)=>settled(word,ipa(text));

// The high-school list has "ɹˈɛgjʊlˌeɪt" for some words, with other letters and the
// stress in front of the vowel. Show them like all others. scripts/mend-stress.cjs
// has added the ones where only the stress was wrong.
const unlike=/[ɹɛɐɚg]|[^ˈˌaeiouæɑɒɔəɜɪʊʌː/ ][ˈˌ][aeiouæɑɒɔəɜɪʊʌ]/;
let school;
function cardPhonetic({word,phonetic}) {
  const own=phonetic?.trim()||'';
  // Without a transcription of its own a card shows none.
  if (!own) return '';
  if (!unlike.test(own)) return settled(word,mended(own));
  school||=require('../assets/school-phonetics.json');
  return settled(word,Object.hasOwn(school,word)?school[word]:mended(own));
}
module.exports={ipa,cardPhonetic,entryPhonetic,corrected};
