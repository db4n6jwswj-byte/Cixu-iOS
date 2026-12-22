'use strict';
const {normalize, inLibraryFilter}=require('./exampleWords');
const {status}=require('./model');

// Build once per immutable collection and selected deck. No word indexing on
// a normal scroll, or even on opening the library without using search.
function libraryIndex(cards,deck) {
  const scoped=deck && !cards.every(c=>c.deck===deck) ? cards.filter(c=>c.deck===deck) : cards;
  const groups=new Map([['all',scoped]]);
  const keys=new WeakMap();
  return function select(filter,text) {
    let group=groups.get(filter);
    if (!group) {
      const subset=scoped.filter(c=>inLibraryFilter(c,filter,status));
      group=subset.length===scoped.length ? scoped : subset;
      groups.set(filter,group);
    }
    const q=normalize(text);
    if (!q || !group.length) return group;
    return group.filter(card=>{
      let key=keys.get(card);
      if (!key) {
        key={word:normalize(card.word),meaning:card.meaning.toLowerCase()};
        keys.set(card,key);
      }
      return key.word.includes(q)||key.meaning.includes(q);
    });
  };
}

function previewMeaning(meaning) {
  const end=meaning.search(/[\r\n]/);
  return end<0 ? meaning : meaning.slice(0,end);
}

// SwiftUI List.ForEach estimates the *content*, before listRowInsets.
// Keep a minimum rather than a fixed frame so Dynamic Type can expand it.
function libraryContentHeight(fontScale) {
  return Math.max(53,Math.ceil(44*fontScale)+4);
}

// Add the pronunciation on the title baseline only when both parts fit.
// Long headwords, small displays and large Dynamic Type favour the word.
function rowPronunciation(item,budget) {
  const ipa=item.phonetic?.trim();
  if(!ipa||/[\r\n]/.test(ipa)||item.word.length*11+ipa.length*7+15>budget)return '';
  return /^[[/]/.test(ipa)?ipa:'/'+ipa+'/';
}

module.exports={libraryIndex,previewMeaning,libraryContentHeight,rowPronunciation};
