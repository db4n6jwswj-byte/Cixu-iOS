'use strict';
const {commonMeaning}=require('./meaningGuide');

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
  const meaning=commonMeaning(card).meaning;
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
// Prefer a direct transposition, otherwise repair the first bad position
// using a misplaced duplicate. A correct tile must never move.
function correction(page,order){
  if(order.length!==page.letters.length)return null;
  const i=prefix(page,order);
  if(i===order.length)return null;
  let target=-1;
  for(let j=i+1;j<order.length;j++){
    const tile=page.tray[order[j]];
    if(tile!==page.letters[i]||tile===page.letters[j])continue;
    if(page.letters[j]===page.tray[order[i]])return [i,j];
    if(target===-1)target=j;
  }
  return target<0?null:[i,target];
}
function round(cards,ids=cards.map((_,i)=>i)){
  const pages=ids.flatMap(id=>{
    const page=proof(cards[id]);
    return page?[{...page,id}]:[];
  });
  return {pages,index:0,order:[],missed:[],state:'set',skipped:ids.length-pages.length};
}
function act(book,action){
  const {pages,index,order,missed,state}=book;
  const page=pages[index];
  if(!page)return book;
  if(state==='printed'){
    if(action!=='next')return book;
    return {...book,index:index+1,order:[],state:'set'};
  }
  if(Number.isInteger(action)){
    if(!page.tray[action]||order.includes(action))return book;
    return {...book,order:[...order,action],state:'set'};
  }
  if(action==='reset'||action==='undo'){
    return {...book,order:action==='reset'?[]:order.slice(0,-1),state:'set'};
  }
  const mark=missed.includes(page.id)?missed:[...missed,page.id];
  if(action==='swap'&&state==='wrong'){
    const pair=correction(page,order);
    if(!pair)return book;
    const [i,j]=pair,sorted=order.slice();
    [sorted[i],sorted[j]]=[sorted[j],sorted[i]];
    return {...book,order:sorted,state:prefix(page,sorted)===sorted.length?'corrected':'wrong',missed:mark};
  }
  if(action==='hint')return {...book,order:tip(page,order),missed:mark,state:'hint'};
  if(action==='reveal')return {...book,state:'printed',missed:mark};
  if(action==='check'&&order.length===page.letters.length){
    if(prefix(page,order)===order.length)return {...book,state:'printed'};
    return {...book,state:'wrong',missed:mark};
  }
  return book;
}
module.exports={proof,prefix,tip,round,act,correction};
