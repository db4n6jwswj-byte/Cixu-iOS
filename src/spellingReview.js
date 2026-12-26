'use strict';
const {normalize,spellingKey}=require('./exampleWords');
const {solution,isOral}=require('./practiceFormats');
const tidy=value=>String(value??'').trim().replace(/\s+/g,' ');
const fold=s=>normalize(s).replace(/\s+/g,' ');
const word=c=>c===' '?'空格':c==='-'?'连字符':'“'+c+'”';

function spellingCue(value,hint=false){
  const chars=Array.from(tidy(value));
  const count=chars.filter(c=>/[A-Za-zÀ-ž]/.test(c)).length;
  if(count<2||chars.length>40)return null;
  let initial='';
  const pattern=chars.map(c=>{
    if(!/[A-Za-zÀ-ž]/.test(c))return c;
    if(!initial){initial=c;if(hint)return c;}
    return '_';
  }).join('');
  return {pattern,label:count+' 个字母'+(hint?'，首字母 '+initial:''),count};
}

// Bounded optimal-string-alignment on a submitted spelling, never on a
// live key stroke. Preserve the learner's own letter case for display.
function compareSpelling(expected,attempt){
  const right=tidy(expected),input=tidy(attempt);
  if(!right||!input||right.length>64||input.length>64||
    !/^[A-Za-zÀ-ž'’ ‐‑-]+$/.test(right)||!/^[A-Za-zÀ-ž'’ ‐‑-]+$/.test(input)||
    spellingKey(right)===spellingKey(input))return null;
  const a=fold(input),b=fold(right);
  if(a.length!==input.length||b.length!==right.length)return null;
  const m=a.length,n=b.length;
  const score=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,j)=>i+j));
  const swap=(i,j)=>i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1];
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){
    score[i][j]=Math.min(score[i-1][j]+1,score[i][j-1]+1,score[i-1][j-1]+Number(a[i-1]!==b[j-1]),
      swap(i,j)?score[i-2][j-2]+1:Infinity);
  }
  // A different word is not a long list of typos.
  if(score[m][n]>Math.max(1,Math.min(3,Math.floor(n*.4))))return null;
  let i=m,j=n;
  const changed=new Set(),wrong=new Set(),edits=[];
  while(i||j){
    if(i&&j&&a[i-1]===b[j-1]){i--;j--;continue;}
    const prev=score[i][j]-1;
    if(swap(i,j)&&score[i-2][j-2]===prev){
      edits.push('第 '+(j-1)+'、'+j+' 位写反了');
      changed.add(j-2).add(j-1);wrong.add(i-2).add(i-1);i-=2;j-=2;
    }else if(i&&j&&score[i-1][j-1]===prev){
      edits.push('第 '+j+' 位用'+word(right[j-1])+'，你写了'+word(input[i-1]));
      changed.add(--j);wrong.add(--i);
    }else if(j&&score[i][j-1]===prev){
      edits.push('第 '+j+' 位少了'+word(right[j-1]));
      changed.add(--j);
    }else{
      edits.push('第 '+i+' 位多了'+word(input[i-1]));
      wrong.add(--i);
    }
  }
  const runs=(text,marks)=>{
    const list=[];
    for(let k=0;k<text.length;k++){
      const mark=marks.has(k);
      if(list.at(-1)?.mark===mark)list.at(-1).text+=text[k];
      else list.push({mark,text:text[k]});
    }
    return list;
  };
  return {correct:runs(right,changed),entered:runs(input,wrong),edits:edits.reverse()};
}

function assess(session,value,match){
  const {mode,questions,pos}=session,q=questions[pos];
  const ok=isOral(mode)||match(solution(q),value);
  const assisted=!isOral(mode)&&!!(session.hint||session.contextHint);
  const attempted=tidy(value);
  const trial={card:q.card,ok,...(assisted?{assisted:true}:{}),
    ...(!ok&&/^[A-Za-zÀ-ž'’ ‐‑-]{1,64}$/.test(attempted)?{attempted}:{})};
  return {result:{ok,value},trials:[...session.trials,trial]};
}

function recap(trials){
  const misses=[],helped=[],again=[];
  for(const trial of trials){
    if(!trial.ok)misses.push(trial.card);
    else if(trial.assisted)helped.push(trial.card);
    if(!trial.ok||trial.assisted)again.push(trial.card);
  }
  return {misses,helped,again,independent:trials.length-again.length};
}
module.exports={spellingCue,compareSpelling,assess,recap};
