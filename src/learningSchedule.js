'use strict';
// Genuine FSRS-7 calculation, isolated from calendar availability policy.
require('../shared/scheduler');
const scheduler=globalThis.WordScheduler;
const {priorRatings}=require('./learningIndex');
function nextDay(time){
  const d=new Date(time);d.setDate(d.getDate()+1);return d.setHours(0,0,0,0);
}
function engineState(schedule){
  if(schedule?.kind!=='fsrs')return null;
  const {kind,fsrsDue,...rest}=schedule;
  return {...rest,due:fsrsDue};
}
function advance(before,grade,time,retention=.9,prior=[]){
  if(![1,2,3,4].includes(grade))throw new Error('评分应为 1 至 4。');
  let memory=engineState(before);
  if(before&&!memory)for(const event of prior)memory=scheduler.review(memory,event.grade,event.time,event.retention??.9);
  const calculated=scheduler.review(memory,grade,time,retention);
  const due=Math.max(nextDay(time),new Date(calculated.due).setHours(0,0,0,0));
  return {...calculated,kind:'fsrs',fsrsDue:calculated.due,due};
}
function migrationRatings(state,card){
  return card.schedule&&card.schedule.kind!=='fsrs'?priorRatings(state,card.id):[];
}
function preview(state,card,now=Date.now()){
  const time=Math.max(now,card.schedule?.lastReview??now);
  const prior=migrationRatings(state,card);
  return Object.fromEntries([1,2,3,4].map(grade=>[grade,advance(card.schedule,grade,time,state.settings.retention,prior)]));
}
function retrievability(state,card,now=Date.now()){
  if(!card.schedule)return null;
  let memory=engineState(card.schedule);
  if(!memory)for(const event of priorRatings(state,card.id))memory=scheduler.review(memory,event.grade,event.time,event.retention??.9);
  return memory?scheduler.retrievability(memory,now):null;
}
module.exports={advance,engineState,scheduler,migrationRatings,preview,retrievability};
