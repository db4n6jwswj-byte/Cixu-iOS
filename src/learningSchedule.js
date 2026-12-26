'use strict';
// Genuine FSRS-7 calculation, isolated from calendar availability policy.
require('../shared/scheduler');
const scheduler=globalThis.WordScheduler;
const {priorRatings}=require('./learningIndex');
const {localDayKey,nextLocalDay}=require('./dailyPolicy');
function engineState(schedule){
  if(schedule?.kind!=='fsrs')return null;
  const {kind,fsrsDue,dueDay,earlyReview,...rest}=schedule;
  return {...rest,due:fsrsDue};
}
function calendarSchedule(calculated,time){
  const due=Math.max(nextLocalDay(time),new Date(calculated.due).setHours(0,0,0,0));
  if(!Number.isFinite(due))throw Error('复习日期超出支持范围');
  return {...calculated,kind:'fsrs',fsrsDue:calculated.due,due,dueDay:localDayKey(due)};
}
// Old completed schedules had no next due date. Replay only genuine, complete
// logged grades; never create a synthetic rating or invent a missing record.
function replayGraduation(schedule,rows){
  if(schedule?.kind!=='steps'||schedule.due!==null||rows.length!==schedule.reps||
     !rows.length||rows.at(-1).time!==schedule.lastReview||rows.some((row,i)=>
       ![1,2,3,4].includes(row.grade)||!Number.isFinite(row.time)||(!i?(!row.first||row.before!=null):
       (row.first||row.before?.reps!==i||row.before?.lastReview!==rows[i-1].time||row.time<rows[i-1].time))))return null;
  try{
    let memory=null;
    for(const row of rows)memory=scheduler.review(memory,row.grade,row.time,row.retention??.9);
    return memory?.reps===schedule.reps&&memory.lastReview===schedule.lastReview?calendarSchedule(memory,memory.lastReview):null;
  }catch{return null;} // Preserve an unrepresentable historical row exactly.
}
function advance(before,grade,time,retention=.9,prior=[]){
  if(![1,2,3,4].includes(grade))throw new Error('评分应为 1 至 4。');
  let memory=engineState(before);
  if(before&&!memory)for(const event of prior)memory=scheduler.review(memory,event.grade,event.time,event.retention??.9);
  const calculated=scheduler.review(memory,grade,time,retention);
  return calendarSchedule(calculated,time);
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
  try{
    let memory=engineState(card.schedule);
    if(!memory)for(const event of priorRatings(state,card.id))memory=scheduler.review(memory,event.grade,event.time,event.retention??.9);
    const chance=memory?scheduler.retrievability(memory,now):null;
    return Number.isFinite(chance)?chance:null;
  }catch{return null;}
}
module.exports={advance,engineState,scheduler,migrationRatings,preview,retrievability,replayGraduation};
