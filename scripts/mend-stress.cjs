'use strict';
// Adds words of the high-school list to assets/school-phonetics.json whose
// stress stands behind the consonants of its syllable: /kənsjˈuːmə/ →
// /kənˈsjuːmə/. Where the dictionary has the mark in the same place, as in
// /ɪnˈevɪtəbl/, it stays. Usage, after build-decks.py: node scripts/mend-stress.cjs
const fs=require('node:fs'), path=require('node:path');
const {DatabaseSync}=require('node:sqlite'), {gunzipSync}=require('node:zlib');
const {ipa}=require('../src/ipa'), {cards}=require('../src/readingBook');
const file=path.join(__dirname,'../assets/school-phonetics.json');
const db=new DatabaseSync(path.join(__dirname,'../assets/dictionary.db'),{readOnly:true});
const found=new Map();
for (const {payload} of db.prepare("SELECT payload FROM pages WHERE name LIKE 'e%'").all())
  for (const [word,text] of JSON.parse(gunzipSync(payload).toString('utf8'))) if (text&&text[0]!=='~') found.set(word,ipa(text));

const vowels='aeiouæɑɒɔəɜɪʊʌ';
// The consonants that can begin a syllable, the longest first.
const begins=/(?:s[ptk][rlwj]|s[ptkfmnlwj]|[pbtdkɡfθ]r|[pbkɡf]l|[tdkɡθ]w|[pbtdkɡfvθmnlh]j|tʃ|dʒ|ʃr|[pbtdkɡfvθðszʃhmnlrwj])$/;
const behind=new RegExp('([^ˈˌ/ '+vowels+'ː]+)([ˈˌ])(?=['+vowels+'])','g');
const place=(text,mark)=>[...text.slice(0,mark)].filter(c=>vowels.includes(c)).length+text.slice(0,mark).match(/[^ˈˌ/ ]?$/)[0];
const school=JSON.parse(fs.readFileSync(file,'utf8')), added=[];
for (const {word,phonetic} of cards) {
  const own=phonetic.trim(), other=found.get(word.toLowerCase())||'';
  if (Object.hasOwn(school,word)||own.includes('·')) continue;
  const kept=new Set([...other.matchAll(/[ˈˌ]/g)].map(({index})=>place(other,index)));
  const text=own.replace(behind,(all,consonants,mark,at)=>{
    if (kept.has(place(own,at+consonants.length))) return all;
    const start=consonants.match(begins)?.[0]||'';
    return consonants.slice(0,consonants.length-start.length)+mark+start;
  });
  if (text!==own) {school[word]=text;added.push(word+' '+own+' → '+text);}
}
fs.writeFileSync(file,JSON.stringify(school));
console.log(added.length+' words\n'+added.join('\n'));
