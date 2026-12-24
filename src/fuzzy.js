'use strict';

// The number of slips between two spellings: a letter too many, one missing,
// a wrong one, or two in the wrong order. What happens more often counts less.
const vowels=/[aeiouy]/;
function slips(a,b,most) {
  if (Math.abs(a.length-b.length)>most+1) return Infinity;
  let before=[], last=[0], row=[];
  for (let j=1;j<=b.length;j++) last[j]=last[j-1]+(b[j-1]===b[j-2]?.6:1);
  for (let i=1;i<=a.length;i++) {
    row[0]=last[0]+(a[i-1]===a[i-2]?.6:1);
    let least=row[0];
    for (let j=1;j<=b.length;j++) {
      const from=a[i-1], to=b[j-1];
      let cost=last[j-1]+(from===to?0:vowels.test(from)&&vowels.test(to)?.8:1);
      cost=Math.min(cost,last[j]+(from===a[i-2]?.6:1),row[j-1]+(to===b[j-2]?.6:1));
      if (i>1&&j>1&&from===b[j-2]&&a[i-2]===to) cost=Math.min(cost,before[j-2]+.75);
      row[j]=cost;
      if (cost<least) least=cost;
    }
    if (least>most) return Infinity;
    const free=before;
    before=last;
    last=row;
    row=free;
  }
  return last[b.length]<=most?last[b.length]:Infinity;
}
const allowed=term=>term.length<4||term.length>32?0:term.length<7?1:2;

// A transposition or an extra repeated letter cannot introduce a new kind
// of letter. A novel letter costs at least .8, so one/two edits can never
// cover more than one/two missing letters. Reject impossible spellings in a
// single pass before allocating distance rows for a whole dictionary page.
function letters(text) {
  let mask=0;
  for (let i=0;i<text.length;i++) mask|=1<<(text.charCodeAt(i)-97);
  return mask;
}
function excess(mask,budget) {
  while (budget-->0) mask&=mask-1;
  return mask!==0;
}
function spellingCost(term) {
  const most=allowed(term), wanted=letters(term);
  return key=>{
    const prefix=term.length>4&&key.length>term.length;
    const full=Math.abs(key.length-term.length)<=most+1;
    if (!full&&!prefix) return Infinity;
    const start=prefix?key.slice(0,term.length):key;
    const initial=letters(start);
    const all=prefix&&full?letters(key):initial;
    if (full&&!excess(wanted&~all,most)&&!excess(all&~wanted,most)) {
      const cost=slips(term,key,most);
      if (cost<Infinity) return cost;
    }
    if (!prefix||excess(wanted&~initial,1)||excess(initial&~wanted,1)) return Infinity;
    return slips(term,start,1)+.5;
  };
}

// Letters that sound like another one at the beginning of a word.
const alike={f:'p',p:'f',c:'ks',k:'cq',s:'cp',g:'j',j:'g',n:'kgp',r:'w',w:'r',z:'sx',x:'z',i:'e',e:'i',a:'eo',o:'ah',u:'e',h:'w'};

module.exports={slips,spellingCost,allowed,alike};
