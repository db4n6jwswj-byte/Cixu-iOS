'use strict';
const {previewMeaning}=require('./libraryData');

// Each tile has its own index, including duplicate letters. A long imported
// expression is cut into small sorts; punctuation stays fixed on the proof.
function proof(card,random=Math.random){
  const word=String(card?.word||'').normalize('NFC').trim().replace(/\s+/g,' ');
  if(!word||word.length>128)return null;
  const parts=word.match(/[\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+/gu);
  const length=Array.from(word.replace(/[^\p{L}\p{N}]/gu,'')).length;
  if(length<2)return null;
  const width=Math.ceil(length/16);
  const letters=[],layout=[];
  for(const part of parts){
    if(!/[\p{L}\p{N}]/u.test(part)){layout.push(part);continue;}
    const run=part.match(/[\p{L}\p{N}]\p{M}*/gu)||[];
    for(let i=0;i<run.length;i+=width){
      layout.push(letters.length);
      letters.push(run.slice(i,i+width).join('').toLowerCase());
    }
  }
  if(letters.length>32||new Set(letters).size<2)return null;
  const tray=letters.slice();
  for(let i=tray.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [tray[i],tray[j]]=[tray[j],tray[i]];
  }
  // A shuffled arrangement can coincidentally be the solution.
  if(tray.every((v,i)=>v===letters[i]))tray.push(tray.shift());
  const meaning=previewMeaning(String(card.meaning||'').trim());
  const clue=meaning.toLowerCase().includes(word.toLowerCase())?
    meaning.replace(new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'giu'),'____'):meaning;
  return {word,letters,tray,layout,clue:clue||'听读音，排出这个词'};
}
function prefix(page,order){
  const i=order.findIndex((tile,n)=>page.tray[tile]!==page.letters[n]);
  return i<0?order.length:i;
}
function tip(page,order){
  const good=order.slice(0,prefix(page,order));
  const tile=page.tray.findIndex((v,i)=>v===page.letters[good.length]&&!good.includes(i));
  return tile<0?good:[...good,tile];
}
// All the tiles in their places.
function solved(page){
  let order=[];
  while(order.length<page.letters.length)order=tip(page,order);
  return order;
}
module.exports={proof,prefix,tip,solved};
