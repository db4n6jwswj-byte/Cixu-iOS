'use strict';

// The learner model publishes immutable arrays on every real mutation.
// Weak keys are the actual collection references, never revision numbers:
// restoring a different learner or a same-revision backup cannot reuse data.
const book=require('./readingBook');
const {isNotebookWord}=require('./exampleWords');
const {effectiveDue}=require('./dailyPolicy');
const rank=new Map((book.studyOrder||[]).map((word,i)=>[word.toLowerCase(),i]));
const eventCaches=new WeakMap(), cardCaches=new WeakMap(), historyCaches=new WeakMap(),scheduleDueCache=new WeakMap(),latestVisibleCache=new WeakMap();

function dayKey(date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function zoneKey() {
  // Civil-day aggregation must follow the user's new timezone even when
  // neither cards nor events changed. Some JS hosts have incomplete Intl.
  try {return Intl.DateTimeFormat().resolvedOptions().timeZone||String(new Date().getTimezoneOffset());}
  catch {return String(new Date().getTimezoneOffset());}
}
function status(card) {
  if (card.familiar) return 'familiar';
  if (card.graduatedAt!=null) return 'graduated';
  return card.schedule?'learning':'new';
}
function readyForReview(card,now) {
  const due=effectiveDue(card.schedule);
  return due!=null&&!(card.schedule?.lastReview>now)&&(card.priorityAt!=null||due<=now);
}
function priorityOrder(a,b) {return (b.priorityAt??0)-(a.priorityAt??0);}
function compareEvents(a,b) {
  return a.time-b.time||Number(b.first)-Number(a.first)||
    (a.before?.reps||0)-(b.before?.reps||0)||a.id.localeCompare(b.id);
}
function markedEntry(card) {
  const time=card.familiarLearnedAt??card.familiarReviewedAt;
  if(!card.familiar||time==null)return null;
  return {id:card.familiarMark,cardId:card.id,time,grade:0,marked:true,first:card.familiarLearnedAt!=null};
}
function getEventIndex(events) {
  let index=eventCaches.get(events);
  if(!index){
    index={byCard:null,positions:null,buckets:null,zone:null};
    eventCaches.set(events,index);
  }
  return index;
}
function eventRows(events){
  const index=getEventIndex(events);
  if(!index.byCard){
    const byCard=new Map(),positions=new Map();
    for(let i=0;i<events.length;i++){
      const e=events[i];
      let list=byCard.get(e.cardId),places=positions.get(e.cardId);
      if(!list){byCard.set(e.cardId,list=[]);positions.set(e.cardId,places=[]);}
      list.push(e);places.push(i);
    }
    index.byCard=byCard;index.positions=positions;
  }
  return index.byCard;
}
// Only model.rate calls this after verifying ordered append. Share unchanged
// bucket arrays; copy the touched list and maps, never mutate an older state.
function noteAppend(oldEvents,newEvents,event) {
  const old=eventCaches.get(oldEvents);
  if(!old)return; // Don't build an unused index merely to update it.
  const byCard=old.byCard?new Map(old.byCard):null;
  const positions=old.positions?new Map(old.positions):null;
  if(byCard)byCard.set(event.cardId,(old.byCard.get(event.cardId)||[]).concat(event));
  if(positions)positions.set(event.cardId,(old.positions.get(event.cardId)||[]).concat(oldEvents.length));
  let buckets=null;
  if(old.buckets&&old.zone===zoneKey()){
    buckets=new Map(old.buckets);
    const key=dayKey(new Date(event.time)),before=buckets.get(key);
    const entry=before?{learn:before.learn,review:before.review,entries:before.entries.concat(event)}:{learn:0,review:0,entries:[event]};
    entry[event.first?'learn':'review']++;
    buckets.set(key,entry);
  }
  eventCaches.set(newEvents,{byCard,positions,buckets,zone:buckets?old.zone:null});
}
// Multiple Studio selectors consume the same latest real answer map. Cache
// only within the unchanged time window before the next future event; a
// restored backup or a clock moving backwards must recompute it.
function latestActualAnswers(events,now){
  const cached=latestVisibleCache.get(events);
  if(cached&&cached.now<=now&&now<cached.nextTime)return cached.last;
  const last=new Map();let nextTime=Infinity;
  for(const row of events){
    if(!Number.isFinite(row.time))continue;
    if(row.time>now){nextTime=Math.min(nextTime,row.time);continue;}
    const prior=last.get(row.cardId);
    if(!prior||row.time>=prior.time)last.set(row.cardId,row);
  }
  latestVisibleCache.set(events,{last,now,nextTime});return last;
}
function priorRatings(state,id) {return eventRows(state.events).get(id)||[];}
// Historical corrections rewrite only ratings belonging to one card. Maintain
// global event sequence exactly, including ties, while avoiding another scan.
function replaceCardEvents(events,id,replacements,removed){
  eventRows(events);
  const places=eventCaches.get(events).positions.get(id)||[];
  const updated=events.slice();
  let deletion=-1;
  for(const pos of places){
    const row=events[pos];
    if(row.id===removed)deletion=pos;
    else if(replacements.has(row.id))updated[pos]=replacements.get(row.id);
  }
  if(deletion>=0)updated.splice(deletion,1);
  return updated;
}
function bucketTimes(rows){
  const buckets=new Map();
  let key,from=1,to=0,bucket;
  for(const row of rows){
    if(row.time<from||row.time>=to||!bucket){
      const date=new Date(row.time);key=dayKey(date);
      from=date.setHours(0,0,0,0);to=date.setHours(24,0,0,0);
      bucket=buckets.get(key);
      if(!bucket)buckets.set(key,bucket={learn:0,review:0,entries:[]});
    }
    bucket[row.first?'learn':'review']++;
    bucket.entries.push(row);
  }
  return buckets;
}
function eventBuckets(events,zone){
  const index=getEventIndex(events);
  if(index.zone!==zone||!index.buckets){
    index.buckets=bucketTimes(events);
    index.zone=zone;
  }
  return index.buckets;
}
function getCardIndex(cards){
  let index=cardCaches.get(cards);
  if(index)return index;
  const byId=new Map(),fresh=[],scheduled=[],marks=[];
  for (const card of cards){
    if(!byId.has(card.id))byId.set(card.id,card);
    const kind=status(card);
    if(kind==='familiar'){
      if(card.familiarLearnedAt!=null)marks.push({time:card.familiarLearnedAt,first:true});
      if(card.familiarReviewedAt!=null)marks.push({time:card.familiarReviewedAt,first:false});
    }
    if(kind==='new')fresh.push(card);
    if(kind==='learning'){
      scheduled.push(card);
    }
  }
  index={byId,fresh,scheduled,marks,priorityTimes:[],dueTimes:[],dueAt:new Map(),dueZone:null,
    freshScopes:new Map(),reviewScopes:new Map(),zone:null,buckets:null};
  cardCaches.set(cards,index);
  return index;
}
function cardById(state,id){return getCardIndex(state.cards).byId.get(id);}
function familiarBuckets(index,zone){
  if(index.zone!==zone||!index.buckets){
    index.buckets=bucketTimes(index.marks);
    index.zone=zone;
  }
  return index.buckets;
}
function ensureDueIndex(index,zone){
  if(index.dueZone===zone)return;
  const dueAt=new Map(),dueTimes=[],priorityTimes=[];
  for(const card of index.scheduled){
    let cached=scheduleDueCache.get(card.schedule);
    if(!cached||cached.zone!==zone){cached={zone,due:effectiveDue(card.schedule)};scheduleDueCache.set(card.schedule,cached);}
    const due=cached.due;
    if(due==null)continue;
    dueAt.set(card.id,due);
    if(card.priorityAt!=null)priorityTimes.push(card.schedule.lastReview??-Infinity);else dueTimes.push(Math.max(due,card.schedule.lastReview??-Infinity));
  }
  index.dueZone=zone;index.dueAt=dueAt;index.priorityTimes=priorityTimes.sort((a,b)=>a-b);
  index.dueTimes=dueTimes.sort((a,b)=>a-b);index.reviewScopes.clear();
}
function countAt(times,now){
  let lo=0,hi=times.length;
  while(lo<hi){const mid=(lo+hi)>>>1;if(times[mid]<=now)lo=mid+1;else hi=mid;}
  return lo;
}
function dueCount(index,now,zone){
  ensureDueIndex(index,zone);
  return countAt(index.dueTimes,now)+countAt(index.priorityTimes,now);
}
function daily(state,now=Date.now(),days=7){
  const zone=zoneKey(),events=eventBuckets(state.events,zone);
  const cards=getCardIndex(state.cards),marks=familiarBuckets(cards,zone);
  const cursor=new Date(now);cursor.setHours(12,0,0,0);
  const today=dayKey(cursor);
  const counted=new Map();
  function countDay(day){
    if(counted.has(day))return counted.get(day);
    const count={learn:0,review:0};
    for(const buckets of [events,marks]){
      const bucket=buckets.get(day);
      if(!bucket)continue;
      if(day===today){
        // The backup may include future same-day times. Do not count those.
        for(const row of bucket.entries)if(row.time<=now)count[row.first?'learn':'review']++;
      }else{
        count.learn+=bucket.learn;count.review+=bucket.review;
      }
    }
    counted.set(day,count);
    return count;
  }
  const count=countDay(today);
  let streak=0;
  if(!count.learn&&!count.review)cursor.setDate(cursor.getDate()-1);
  while(true){
    const key=dayKey(cursor);
    if(!events.has(key)&&!marks.has(key))break;
    const totals=countDay(key);
    if(!totals.learn&&!totals.review)break;
    streak++;cursor.setDate(cursor.getDate()-1);
  }
  const week=[];
  cursor.setTime(now);cursor.setHours(12,0,0,0);
  for(let i=0;i<days;i++){
    const day=dayKey(cursor);
    week.unshift({day,...countDay(day)});cursor.setDate(cursor.getDate()-1);
  }
  const fresh=cards.fresh.length;
  const learn=Math.min(fresh,Math.max(0,state.settings.goal-count.learn));
  return {count,fresh,learn,due:dueCount(cards,now,zone),week,streak};
}
function scopeFresh(index,deck){
  let fresh=index.freshScopes.get(deck);
  if(!fresh){
    fresh=index.fresh.filter(c=>!deck||c.deck===deck);
    if(deck===book.deck||fresh.every(c=>c.deck===book.deck)){
      fresh=fresh.map(card=>({card,order:rank.get(card.word.toLowerCase())??Number.MAX_SAFE_INTEGER}))
        .sort((a,b)=>a.order-b.order).map(entry=>entry.card);
    }
    if(fresh.some(card=>card.priorityAt!=null||isNotebookWord(card))){
      fresh.sort((a,b)=>priorityOrder(a,b)||Number(isNotebookWord(b))-Number(isNotebookWord(a))||
        (isNotebookWord(a)?a.created-b.created:0));
    }
    // A queried deck normally exists; cap arbitrary scope keys nonetheless.
    if(index.freshScopes.size<128)index.freshScopes.set(deck,fresh);
  }
  return fresh;
}
function scopeReviews(index,deck,zone){
  ensureDueIndex(index,zone);
  let list=index.reviewScopes.get(deck);
  if(!list){
    list=index.scheduled.filter(c=>!deck||c.deck===deck)
      .sort((a,b)=>priorityOrder(a,b)||(index.dueAt.get(a.id)??Infinity)-(index.dueAt.get(b.id)??Infinity));
    if(index.reviewScopes.size<128)index.reviewScopes.set(deck,list);
  }
  return list;
}
function queue(state,mode='learn',deck='',now=Date.now()){
  const index=getCardIndex(state.cards);
  if(mode==='review')return scopeReviews(index,deck,zoneKey()).filter(card=>index.dueAt.has(card.id)&&!(card.schedule?.lastReview>now)&&(card.priorityAt!=null||index.dueAt.get(card.id)<=now));
  const available=daily(state,now).learn;
  return available?scopeFresh(index,deck).slice(0,available):[];
}
function getLatest(state,id){
  const card=cardById(state,id);
  if(!card)return null;
  return markedEntry(card)||priorRatings(state,id).at(-1)||null;
}
function history(state){
  let scoped=historyCaches.get(state.events);
  if(!scoped)historyCaches.set(state.events,scoped=new WeakMap());
  let result=scoped.get(state.cards);
  if(!result){
    result=state.events.slice();
    for(const card of state.cards){
      const mark=markedEntry(card);if(mark)result.push(mark);
    }
    result.sort((a,b)=>compareEvents(b,a));
    scoped.set(state.cards,result);
  }
  return result.slice(); // Consumers may splice or sort their view.
}

module.exports={status,readyForReview,compareEvents,daily,queue,getLatest,history,priorRatings,latestActualAnswers,noteAppend,cardById,replaceCardEvents};
