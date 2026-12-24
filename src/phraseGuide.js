'use strict';

// Display and search only. No phrase gloss is copied into a headword's
// editable definition, and no cards are created by showing these rows.
const {normalize,spellingKey}=require('./exampleWords');
const {guideFor}=require('./readingGuide');
const {phraseKeys}=require('./phrases');
const own=(data,key)=>Object.hasOwn(data,key)?data[key]:undefined;
const clean=text=>normalize(text).replace(/\s+/g,' ');
const entries=()=>require('../assets/phrases.json');

function phraseForLabel(label) {
  if(!label||/[\u3400-\u9fff]/.test(label))return null;
  const pair=own(require('../assets/phrase-labels.json'),label.trim());
  return !pair?null:typeof pair==='string'?[label.trim(),pair]:pair;
}

function spokenSense(word) {
  return own(require('../assets/spoken-senses.json'),clean(word))||null;
}

function phraseExact(term) {
  const word=clean(term);
  if(!word.includes(' '))return null;
  const {byName,rows}=entries();
  return rows[own(byName,word)]||null;
}

function phrasesFor(word,lemma) {
  const picks=require('../assets/phrase-picks.json');
  const {rows,heads}=entries();
  for(const key of new Set([spellingKey(word),spellingKey(lemma)])){
    if(!key)continue;
    const patterns=guideFor(key)?.patterns||[];
    const chosen=own(picks,key)||[];
    const extra=(own(heads,key)||[]).map(i=>rows[i]);
    const core=key==='give'?['give up','give in']:key==='take'?['take off','take up']:[];
    const used=new Set(),result=[];
    // Keep the original drills ahead of supplemental dictionary entries.
    // The first two are also the ones used during review.
    for(const pair of [...patterns,...core.map(phraseExact).filter(Boolean),...chosen,...extra]){
      const id=clean(pair[0]).replace(/\s*…+$/,'');
      if(id===key||used.has(id))continue;
      used.add(id);
      result.push(pair);
      if(result.length>=Math.max(6,patterns.length))break;
    }
    if(result.length)return result;
  }
  return [];
}

function phraseMatches(term,limit=12) {
  const text=clean(term),chinese=/[\u3400-\u9fff]/.test(text);
  if(text.length<2||limit<=0||text.length>120||!chinese&&!text.includes(' '))return [];
  const {rows,byKey,byName}=entries();
  const found=new Set();
  if(!chinese){
    const direct=own(byName,text);
    if(direct!==undefined)found.add(direct);
    const {keys,open,apart}=phraseKeys(text);
    for(const key of keys)for(const id of own(byKey,key)||[])found.add(id);
    if(apart)for(const id of own(byKey,apart)||[])found.add(id);
    if(found.size<limit){
      for(let i=0;i<rows.length&&found.size<limit;i++)
        if(rows[i][0].toLowerCase().startsWith(text))found.add(i);
      if(open.length>=3&&found.size<limit)
        for(const key in byKey){
          if(key.startsWith(open))for(const id of byKey[key])found.add(id);
          if(found.size>=limit)break;
        }
    }
  }else{
    const contains=[];
    for(let i=0;i<rows.length;i++){
      const gloss=rows[i][1];
      if(!gloss.includes(text))continue;
      if(gloss.split(/[；，、]/).includes(text))found.add(i);
      else if(contains.length<limit)contains.push(i);
      if(found.size>=limit)break;
    }
    for(const id of contains)found.add(id);
  }
  return [...found].slice(0,limit).map(i=>rows[i]);
}

module.exports={phrasesFor,phraseForLabel,phraseExact,phraseMatches,spokenSense};
