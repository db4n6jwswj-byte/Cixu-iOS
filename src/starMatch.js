'use strict';
const clean=v=>String(v||'').trim();
const fold=v=>v.toLowerCase().replace(/[\s，。；、.·…]+/g,'');
function starsFor(cards){
  const entries=[],seen=new Set();
  for(const card of cards){
    const word=clean(card?.word);
    if(!word||seen.has(fold(word)))continue;
    // Notes in brackets hold separators, "（疾病、战争等的）爆发", and some of them the
    // word itself, "（scroll through 浏览）".
    const full=String(card.meaning||''), short=full.replace(/[（(【\[][^）)】\]]*[）)】\]]/g,note=>
      /[a-z]/i.test(note)?'':note.replace(/\s*[，；,;、。\n]\s*/g,'/'));
    const meaning=fold(short.replace(/^(?:[a-z]+\.\/)*[a-z]+\.\s*/gmi,''))?short:full;
    const senses=meaning.replace(/^(?:[a-z]+\.\/)*[a-z]+\.\s*/gmi,'').split(/[，；,;、\n。]/).map(clean).filter(Boolean);
    const gloss=senses[0];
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
function initialSky(){return {lit:[],miss:[],pick:null,wrong:null};}
function chooseStar(game,p){
  if(game.lit.includes(p.n))return game;
  const a=game.pick;
  if(!a||a.side===p.side)return {...game,pick:a?.n===p.n?null:p,wrong:null};
  if(a.n===p.n)return {...game,lit:[...game.lit,p.n],pick:null,wrong:null};
  const head=a.side===0?a:p;
  return {...game,wrong:p,miss:game.miss.includes(head.n)?game.miss:[...game.miss,head.n]};
}
module.exports={starsFor,mapsFor,traceTo,initialSky,chooseStar};
