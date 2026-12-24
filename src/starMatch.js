'use strict';
const {commonMeaning}=require('./meaningGuide');

const clean=v=>String(v||'').trim();
const fold=v=>v.toLowerCase().replace(/[\s，。；、.·…]+/g,'');
function starsFor(cards){
  const entries=[],seen=new Set();
  for(const card of cards){
    const word=clean(card?.word);
    if(!word||seen.has(fold(word)))continue;
    const {focus,meaning}=commonMeaning(card);
    const senses=meaning.replace(/^(?:[a-z]+\.\/)*[a-z]+\.\s*/gmi,'').split(/[，；,;、\n。]/).map(clean).filter(Boolean);
    const gloss=focus||senses[0];
    if(!gloss||!fold(gloss))continue;
    const keys=new Set([gloss,...senses].map(fold).filter(Boolean));
    entries.push({card,word,gloss,keys,n:entries.length});
    seen.add(fold(word));
  }
  return entries;
}
function mapsFor(stars,seed=0){
  const maps=[];
  // Balance the final sky so five words form two groups of 3/2, not 4/1.
  const n=Math.ceil(stars.length/4);
  for(let i=0;i<n;i++)maps.push([]);
  const order=stars.slice();
  let nonce=seed>>>0;
  const random=max=>{nonce=(Math.imul(1664525,nonce)+1013904223)>>>0;return Math.floor(nonce/4294967296*max);};
  function mix(list){
    for(let i=list.length-1;i>0;i--){
      const j=random(i+1);
      [list[i],list[j]]=[list[j],list[i]];
    }
  }
  if(seed)mix(order);
  for(const star of order){
    let sky=maps.filter(m=>m.length<4&&!m.some(other=>other.keys.has(fold(star.gloss))||star.keys.has(fold(other.gloss))))
      .sort((a,b)=>a.length-b.length)[0];
    if(!sky){sky=[];maps.push(sky);}
    sky.push(star);
  }
  return maps.map(left=>{
    const right=left.slice();
    mix(right);
    if(right.length>1&&right.every((x,i)=>x===left[i]))right.push(right.shift());
    return {left,right};
  });
}
function traceTo(rows,y){
  return rows.findIndex(r=>r&&y>=r.y&&y<r.y+r.height);
}
function initialSky(){return {page:0,lit:[],miss:[],pick:null,wrong:null,done:false};}
function retrySky(game){
  if(!game.done||!game.confusions?.length)return game;
  return {...initialSky(),seed:(game.seed||0)+1,retry:game.confusions.filter(Boolean)};
}
function skyRound(stars,game){
  if(!game.retry)return {entries:stars,maps:mapsFor(stars,game.seed)};
  // Keep both ends of each mistaken connection in the same sky. They
  // previously coexisted here, so the meanings are mutually distinct.
  const maps=game.retry.flatMap((group,i)=>
    mapsFor(stars.filter(star=>group.includes(star.n)),game.seed+i));
  return {entries:maps.flatMap(m=>m.left),maps};
}
function chooseStar(game,p){
  if(game.done||game.lit.includes(p.n))return game;
  const a=game.pick;
  if(!a||a.side===p.side)return {...game,pick:a?.n===p.n?null:p,wrong:null};
  if(a.n===p.n)return {...game,lit:[...game.lit,p.n],pick:null,wrong:null};
  const head=a.side===0?a:p;
  const confusions=(game.confusions||[]).slice();
  confusions[game.page]=Array.from(new Set([...(confusions[game.page]||[]),a.n,p.n]));
  return {...game,confusions,wrong:p,miss:game.miss.includes(head.n)?game.miss:[...game.miss,head.n]};
}
module.exports={starsFor,mapsFor,traceTo,initialSky,chooseStar,retrySky,skyRound};
