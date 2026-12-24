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
  function add(card,time,first) {
    if (!card || !Number.isFinite(time) || time>now) return;
    if (time<lower || time>=upper) {
      lower=localDay(time);
      upper=new Date(lower).setHours(24,0,0,0);
    }
    visit(lower,card,time,first);
  }
  for (const card of state.cards) {
    cards.set(card.id,card);
    // Direct 熟 marks carry their own time, outside the answer log.
    if (card.familiar) {
      add(card,card.familiarLearnedAt,true);
      add(card,card.familiarReviewedAt,false);
    }
  }
  for (const entry of state.events) add(cards.get(entry.cardId),entry.time,entry.first);
}
function dayAlbum(state,now=Date.now()) {
  const today=localDay(now);
  const days=new Map([[today,[]]]);
  visitDays(state,now,(day,card,time,first)=>{
    let group=days.get(day);
    if (!group) days.set(day,group=[]);
    group.push({card,time,first});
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
  for (const {card,time,first} of album.days.get(day)||[]) {
    const key=dayWord(card);
    if (!key) continue;
    let item=byWord.get(key);
    if (!item) {
      item={key,card,time,learn:false,review:false};
      byWord.set(key,item);
    }
    if (first) item.learn=true;else item.review=true;
    if (time>item.time) {item.card=card;item.time=time;}
  }
  const rows=[...byWord.values()].sort((a,b)=>b.time-a.time);
  return new Map(rows.map(row=>[row.key,row]));
}

// The sheet owns this bookmark. It holds no Card references and is never
// serialised. A detail sheet may have edited, reset or removed a card.
function restoreDay(rows,saved) {
  const order=[];
  const unused=new Set(rows.keys());
  for (const key of saved?.order||[]) if (unused.delete(key)) order.push(key);
  for (const key of unused) order.push(key);
  const current=saved?.order?.[saved.position];
  const found=current==null?-1:order.indexOf(current);
  const ended=!!saved?.order?.length && saved.position===saved.order.length;
  const position=found>=0?found:Math.min(saved?.position||0,Math.max(0,order.length-(ended?0:1)));
  return {order,position,back:found>=0 && !!saved.back};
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

function dayStep(session,direction) {
  const position=session.position+direction;
  if (Math.abs(direction)!==1 || position<0 || position>session.order.length) return session;
  return {...session,position,back:false};
}

module.exports={dayAlbum,dayRows,chartDays,restoreDay,shuffleDay,dayStep,localDay};
