'use strict';
const {normalize}=require('./exampleWords');
const guides=require('../assets/common-meanings.json');
let originals;
let terms;
const compact={expertise:'专业知识和技能',burnout:'精疲力竭',outreach:'向社区提供服务'};
const canonical=s=>String(s||'').trim().replace(/\r\n/g,'\n');

function baseline(card,key) {
  if(!card.id||!key)return false;
  originals ||= new Map(require('./readingBook').cards.map(c=>[c.id,c]));
  const source=originals.get(card.id);
  return !!source&&normalize(source.word)===key&&canonical(card.meaning)===canonical(source.meaning);
}
function editorial(word) {
  const id=normalize(word);
  return Object.hasOwn(guides,id)?guides[id]:null;
}
// An immutable reading order, independent of the displayed example, queue,
// grade, uptime or dictionary I/O. Never write an overlay to the learner DB.
function commonMeaning(card) {
  const word=normalize(card?.word);
  const meaning=canonical(card?.meaning);
  if(!word)return {meaning,focus:'',hint:''};
  const entry=Object.hasOwn(guides,word)?guides[word]:null;
  const stock=baseline(card,word);
  if(entry&&(card.dictionary||stock||meaning===entry[1]||
      entry[3]&&meaning===entry[3]||entry[4]&&meaning===entry[4])){
    return {meaning:entry[1],focus:entry[0],hint:entry[2]||''};
  }
  // Emphasise the first reading gloss only for the curated deck. The first
  // raw dictionary or personal sense is not a frequency estimate.
  const first=stock?meaning.replace(/^(?:[a-z]+\.\/)*[a-z]+\.\s*/i,'').replace(/^(?:（[^）]+）|\([^)]*\))\s*/,'')
    .split(/[，,、；;\n。（(]/)[0].trim():'';
  const pick=Object.hasOwn(compact,word)&&first.includes(compact[word])?compact[word]:first;
  const focus=/[\u3400-\u9fff]/.test(pick)?pick:'';
  return {meaning,focus,hint:''};
}
// Match both the highlighted definition and full senses without indexing
// any discarded dictionary glosses or explanations as translations.
const zhKey=s=>s.replace(/[.·…\s]/g,'');
function translatedWords(query) {
  if(!/[\u3400-\u9fff]/.test(query))return [];
  const text=zhKey(query);
  if(text.length<2)return [];
  if(!terms){
    terms=new Map();
    for(const [word,[focus,meaning]] of Object.entries(guides)){
      const phrases=meaning.replace(/^[a-z]+\.\s*/gmi,'').split(/[，；、\n]/).map(x=>x.replace(/（[^）]+）/g,''));
      for(const k of new Set([focus,...phrases].map(zhKey))){
        if(k.length<2)continue;
        if(!terms.has(k))terms.set(k,[]);
        terms.get(k).push(word);
      }
    }
  }
  return terms.get(text)||[];
}
module.exports={commonMeaning,editorial,translatedWords};
