'use strict';

const {queue, getLatest, daily, status, readyForReview} = require('./model');
const groupSize=state=>state.settings.groupSize??10;

// Keep "mix" readable for old shortcuts and saved rounds. Automatic starts
// take one kind of word only, even when just one review is due.
function candidates(state, mode='auto', deck=state.homeDeck, now=Date.now()) {
  if (mode!=='learn') {
    const due=queue(state,'review',deck,now);
    if (due.length || mode==='review') return due.slice(0,groupSize(state));
  }
  return queue(state,'learn',deck,now).slice(0,groupSize(state));
}

function startRound(state, mode='auto', deck=state.homeDeck, now=Date.now()) {
  const source=candidates(state,mode,deck,now);
  if (!source.length) return null;
  return {mode:source[0].schedule?'review':'learn',deck,revision:state.revision,position:0,total:source.length,
    items:source.map(card=>({id:card.id,retry:false,context:card.schedule?.reps||0})),answers:[],pending:null};
}

// Keep revealed answers and retries even though their schedule has moved on.
// A change elsewhere can invalidate one word (including its own retry) but
// must not erase unrelated progress in a suspended group.
function fitRound(state, round, now=Date.now(), discardId=undefined, keepCompleted=false) {
  if (!round) return null;
  const updated={...round,revision:state.revision};
  const firstOpen=round.position+Number(!!round.pending);
  let slots;
  const items=round.items.filter((item,index)=>{
    if (item.id===discardId) return false;
    if (index<firstOpen || item.retry) return true;
    const card=state.cards.find(c=>c.id===item.id);
    if (!card || (round.deck && card.deck!==round.deck)) return false;
    const kind=status(card);
    if (kind==='learning') return round.mode!=='learn' && readyForReview(card,now);
    if (kind!=='new' || round.mode==='review') return false;
    slots??=daily(state,now).learn;
    if (!slots) return false;
    slots--;
    return true;
  });
  if (items.length===round.items.length) return updated;
  const answers=round.answers.filter(answer=>answer.id!==discardId);
  const position=answers.length;
  if (!items.length||!items[position]&&!keepCompleted) return null;
  const pending=round.pending?.id===discardId?null:round.pending;
  const total=items.filter(item=>!item.retry).length;

  // Each insertion index belongs to the list at the time of that answer.
  // Unwind in undo order, so later retries cannot shift an earlier index.
  const timeline=items.slice();
  for (let i=answers.length-1;i>=0;i--) {
    const answer=answers[i];
    if (answer.inserted==null) continue;
    const inserted=timeline.findIndex(item=>item.retry&&item.id===answer.id);
    if (inserted<0) return null;
    answers[i]={...answer,inserted};
    timeline.splice(inserted,1);
  }
  return {...updated,items,answers,total,position,pending};
}
function restoreRound(state, value) {
  if (!value || value.revision!==state.revision || !Array.isArray(value.items) ||
      !['mix','learn','review'].includes(value.mode) || typeof value.deck!=='string' ||
      !Number.isInteger(value.total) || value.total<1 || value.total>100 ||
      value.items.length>200 || !Array.isArray(value.answers) ||
      value.position!==value.answers.length || value.position>=value.items.length) return null;
  const ids=new Set(state.cards.map(c=>c.id));
  if (!value.items.every(item=>item&&ids.has(item.id)&&typeof item.retry==='boolean'&&
      (item.context==null||Number.isSafeInteger(item.context)&&item.context>=0))) return null;
  const originals=value.items.filter(item=>!item.retry);
  if (originals.length!==value.total || new Set(originals.map(item=>item.id)).size!==value.total) return null;
  const matches=(answer,i)=>answer&&answer.id===value.items[i].id&&[0,1,2,3,4].includes(answer.grade)&&
    typeof answer.eventId==='string'&&answer.eventId.length>0;
  if (!value.answers.every(matches)) return null;
  if (value.pending) {
    if (!matches(value.pending,value.position)) return null;
    const id=value.pending.id;
    const latest=value.pending.grade===0?state.cards.find(c=>c.id===id)?.familiarMark:getLatest(state,id)?.id;
    if (latest!==value.pending.eventId) return null;
  }
  return value;
}
function mark(round, state, grade) {
  const current=round.items[round.position];
  const card=state.cards.find(c=>c.id===current.id);
  const eventId=grade===0?card.familiarMark:getLatest(state,card.id)?.id;
  const pending={...current,grade,eventId,deferred:grade===1};
  return {...round,revision:state.revision,pending};
}
function next(round) {
  if (!round.pending) return round;
  const answer={...round.pending};
  const items=round.items.slice();
  // Only an old, already revealed miss with an immediate due date can enter
  // this branch. Preserve the original undo positions in a legacy group.
  if (answer.grade===1 && !answer.retry && answer.deferred===false && round.position+1<items.length) {
    answer.inserted=Math.min(items.length,round.position+3);
    items.splice(answer.inserted,0,{id:answer.id,retry:true,context:(answer.context||0)+1});
  }
  return {...round,items,position:round.position+1,answers:round.answers.concat(answer),pending:null};
}
// A separate, optional pass. It never changes the scheduled grade or due
// date, including for a single missed word at the end of a short round.
function missedItems(round) {
  if (round.position!==round.items.length || round.items.some(q=>q.practice)) return [];
  const latest=new Map(round.answers.map(a=>[a.id,a]));
  return [...latest.values()].filter(a=>a.grade===1&&!a.retry)
    .map(a=>({id:a.id,retry:true,practice:true,context:(a.context||0)+1}));
}
function practiceMisses(round) {
  const extra=missedItems(round);
  return extra.length?{...round,items:round.items.concat(extra)}:round;
}
function progress(round) {
  const item=round.items[round.position];
  const retry=item.retry;
  const mode=retry?'retry':round.mode==='mix'?(item.context?'review':'learn'):round.mode;
  const index=round.items.slice(0,round.position).filter(q=>q.retry===retry).length;
  const total=retry?round.items.filter(q=>q.retry).length:round.total;
  return {mode,index,total,canUndo:!!round.pending || round.position>0&&(!item.practice||index>0)};
}
function previous(round, revision) {
  if (round.pending) return {...round,revision,pending:null};
  const answers=round.answers.slice();
  const last=answers.pop();
  if (!last) return round;
  const items=round.items.slice();
  if (last.inserted!=null) items.splice(last.inserted,1);
  return {...round,revision,items,answers,position:round.position-1,pending:null};
}
module.exports={candidates,startRound,fitRound,restoreRound,mark,next,previous,missedItems,practiceMisses,progress};
