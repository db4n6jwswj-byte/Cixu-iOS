'use strict';
const {queue}=require('./model');
const {effectiveDue}=require('./dailyPolicy');
const {localDay}=require('./dayCardsData');

// Add calendar days, not 24-hour intervals across a DST boundary.
function shiftDay(day,n){
  const d=new Date(day);
  return +new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
}

function reviewAgenda(state,now=Date.now()){
  const today=localDay(now);
  const ready=queue(state,'review',state.homeDeck,now);
  const days=new Map([[today,ready.slice()]]);
  const future=state.cards.filter(card=>!card.familiar&&card.graduatedAt==null&&
    (!state.homeDeck||card.deck===state.homeDeck)&&card.priorityAt==null&&
    Number.isFinite(effectiveDue(card.schedule))&&effectiveDue(card.schedule)>now)
    .sort((a,b)=>effectiveDue(a.schedule)-effectiveDue(b.schedule));
  for(const card of future){
    const date=localDay(effectiveDue(card.schedule));
    if(!days.has(date))days.set(date,[]);
    days.get(date).push(card);
  }
  return {today,days,ready:ready.length,dates:[...days.keys()]};
}

function agendaWeek(today,selected){
  const ordinal=day=>{
    const d=new Date(day);
    return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
  };
  const offset=Math.floor((ordinal(selected)-ordinal(today))/604800000)*7;
  return Array.from({length:7},(_,i)=>shiftDay(today,offset+i));
}

module.exports={reviewAgenda,agendaWeek,shiftDay};
