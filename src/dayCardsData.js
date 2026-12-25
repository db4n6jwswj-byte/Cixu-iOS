'use strict';

const {spellingKey}=require('./exampleWords');

// A local midnight, not a rolling 24-hour window. Adjacent records usually
// share a day. Group the lightweight references first and resolve only the
// spellings of the day actually on screen.
function localDay(time) {
  return new Date(time).setHours(0,0,0,0);
}
function visitDays(state,now,visit) {
  const cards=new Map();
  let lower=Infinity,upper=-Infinity;
  function add(card,time,first,grade=0) {
    if (!card || !Number.isFinite(time) || time>now) return;
    if (time<lower || time>=upper) {
      lower=localDay(time);
      upper=new Date(lower).setHours(24,0,0,0);
    }
    visit(lower,card,time,first,grade);
  }
  for (const card of state.cards) {
    cards.set(card.id,card);
    // Direct 熟 marks carry their own time, outside the answer log.
    if (card.familiar) {
      add(card,card.familiarLearnedAt,true);
      add(card,card.familiarReviewedAt,false);
    }
  }
  for (const entry of state.events) add(cards.get(entry.cardId),entry.time,entry.first,entry.grade);
}
function dayAlbum(state,now=Date.now()) {
  const today=localDay(now);
  const days=new Map([[today,[]]]);
  visitDays(state,now,(day,card,time,first,grade)=>{
    let group=days.get(day);
    if (!group) days.set(day,group=[]);
    group.push({card,time,first,grade});
  });
  return {days,dates:[...days.keys()].sort((a,b)=>b-a),today};
}

function dayWord(card) {
  return spellingKey(card.word).replace(/\s+/g,' ');
}

// Bars count answers, cards count distinct spellings. Resolve a whole period
// once, then moving a finger across the chart only indexes a small array.
function chartDays(state,days,now=Date.now()) {
  if(!days.length)return {dates:[],latest:null};
  // Parsing YYYY-MM-DD alone would shift negative-offset time zones back a day.
  const dates=days.map(({day})=>localDay(day+'T12:00:00'));
  const unique=new Map(dates.map(day=>[day,new Set()]));
  const start=dates[0],end=dates[dates.length-1];
  let latest=null;
  const older=new Set();
  visitDays(state,now,(day,card)=>{
    if (day>end || (day<start && latest!=null && day<latest)) return;
    const key=dayWord(card);
    if (!key) return;
    if (day<start) {
      // Keep at most one day beyond the window, for a returning learner.
      if (day!==latest) older.clear();
      older.add(key);
    } else unique.get(day)?.add(key);
    if (latest==null || day>latest) latest=day;
  });
  const link=day=>({day,count:(unique.get(day)||older).size});
  return {dates:dates.map(link),latest:latest==null?null:link(latest)};
}

function dayRows(album,day) {
  const byWord=new Map();
  for (const {card,time,first,grade} of album.days.get(day)||[]) {
    const key=dayWord(card);
    if (!key) continue;
    let item=byWord.get(key);
    if (!item) {
      item={key,card,time,learn:false,review:false,missed:grade===1};
      byWord.set(key,item);
    }
    if (first) item.learn=true;else item.review=true;
    // Answers may share a timestamp after an import. Follow the event order
    // on a tie, except for a final direct 熟 mark at that same instant.
    const marked=item.card.familiar&&(item.card.familiarLearnedAt===time||item.card.familiarReviewedAt===time);
    if (time>item.time||(time===item.time&&!marked)) {
      item.card=card;item.time=time;item.missed=grade===1;
    }
  }
  const rows=[...byWord.values()].sort((a,b)=>b.time-a.time);
  return new Map(rows.map(row=>[row.key,row]));
}

// A spelling can belong to both learning and review on the same day.
// The missed pile uses that day's final answer, never a later day's rating.
function dayPiles(rows){
  const piles={all:rows,learn:new Map(),review:new Map(),missed:new Map()};
  for(const [key,item] of rows){
    if(item.learn)piles.learn.set(key,item);
    if(item.review)piles.review.set(key,item);
    if(item.missed)piles.missed.set(key,item);
  }
  return piles;
}

// Only the order of spelling keys, committed position and face are stored.
// Always resolve the current contents of each card against the live album.
function restoreDay(rows,saved) {
  if(!Array.isArray(saved?.order)||!Number.isInteger(saved.position)||
     saved.position<0||saved.position>saved.order.length)saved=null;
  const order=[];
  const unused=new Set(rows.keys());
  let before=0;
  if(saved)for(const [i,key] of saved.order.entries()){
    if(!unused.delete(key))continue;
    if(i<saved.position)before++;
    order.push(key);
  }
  // Append new words after the saved order. A finished day reopens on the
  // first new word, even if previously reviewed words have since been removed.
  for (const key of unused) order.push(key);
  const current=saved?.order[saved.position];
  const found=current==null?-1:order.indexOf(current);
  const ended=!!saved?.order.length&&saved.position===saved.order.length;
  const position=found>=0?found:Math.min(before,Math.max(0,order.length-(ended?0:1)));
  return {order,position,back:found>=0&&saved.back===true};
}

// Keep the original all-cards key byte-for-byte. A filtered shuffle, finish
// or restart can never replace the full day's bookmark.
const dayKey=(day,pile='all')=>'dailyCards.v1.'+day+(pile==='all'?'':'.'+pile);
const lastDayKey='dailyCards.v1.last';
function readPile(read,day,piles,requested=undefined){
  try{
    const id=requested??read(dayKey(day)+'.filter');
    if(Object.hasOwn(piles,id)&&piles[id].size)return id;
  }catch{}
  return 'all';
}
function readDay(read,day,pile='all'){
  try{
    const value=JSON.parse(read(dayKey(day,pile))||'null');
    return Array.isArray(value?.order)&&value.order.every(key=>typeof key==='string')?value:null;
  }catch{return null;}
}
function writeDay(write,day,{order,position,back,includeKnown},pile='all'){
  try{write(dayKey(day,pile),order.length?JSON.stringify({order,position,back,includeKnown}):null);}catch{}
}
function openingDay(read,album,requested){
  if(album.days.has(requested))return requested;
  try{
    const last=JSON.parse(read(lastDayKey)||'null');
    if(last?.today===album.today&&album.days.has(last.day))return last.day;
  }catch{}
  return album.today;
}
function rememberDay(write,today,day,pile='all'){
  try{write(lastDayKey,JSON.stringify({today,day}));}catch{}
  try{write(dayKey(day)+'.filter',pile==='all'?null:pile);}catch{}
}

function shuffleDay(order,random=Math.random) {
  const shuffled=order.slice();
  for (let i=shuffled.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  // Even for just two cards, the first shuffle must feel like a new order.
  if (shuffled.length>1 && shuffled[0]===order[0]) {
    [shuffled[1],shuffled[0]]=[shuffled[0],shuffled[1]];
  }
  return {order:shuffled,position:0,back:false};
}

// A checkpoint is a stop before a real word, never an extra word or a
// completed review. Shuffle the two parts separately so it cannot be bypassed.
function orderDay(rows,keys,random){
  const missed=[],known=[];
  for(const key of keys)(rows.get(key).missed?missed:known).push(key);
  const mix=group=>random?shuffleDay(group,random).order:group;
  return {order:mix(missed).concat(mix(known)),checkpoint:missed.length};
}
function restartDay(rows,keys,random=undefined){
  return {...orderDay(rows,keys,random),position:0,back:false,includeKnown:false};
}
function focusedDay(rows,saved){
  const {order,position,back}=restoreDay(rows,saved);
  const current=order[position];
  // Keep an existing bookmark on its exact face. Older builds did not save
  // the reader's choice, so infer it only from a known card already in use.
  const same=!!current&&saved?.order?.[saved.position]===current;
  const loose=same&&rows.get(current).missed;
  // At the end of the day there is no card, but the choice still holds.
  const ended=order.length>0&&position===order.length&&saved?.includeKnown===true;
  const includeKnown=ended||same&&(saved.includeKnown===true||
    (saved.includeKnown===undefined&&!loose&&(back||position>0)));
  const keep=same&&(loose||includeKnown);
  const start=position+Number(keep);
  const tail=orderDay(rows,order.slice(start));
  const arranged=order.slice(0,start).concat(tail.order);
  const checkpoint=includeKnown?order.length:start+tail.checkpoint;
  return {order:arranged,position,back:back&&keep,checkpoint,includeKnown};
}

function dayStep(session,direction) {
  const position=session.position+direction;
  if (Math.abs(direction)!==1 || position<0 || position>(session.checkpoint??session.order.length)) return session;
  return {...session,position,back:false};
}

module.exports={dayAlbum,dayRows,dayPiles,chartDays,restoreDay,shuffleDay,focusedDay,restartDay,dayStep,localDay,readPile,readDay,writeDay,openingDay,rememberDay};
