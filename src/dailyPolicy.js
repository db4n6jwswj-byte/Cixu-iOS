'use strict';
// App scheduling policy only. FSRS model state/timestamps are untouched.
function localDayKey(time){
  const d=new Date(time);
  return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function nextLocalDay(time){const d=new Date(time);d.setDate(d.getDate()+1);return d.setHours(0,0,0,0);}
function dayStart(key){
  if(typeof key!=='string'||!/^\d{4,6}-\d{2}-\d{2}$/.test(key))return NaN;
  const [year,month,day]=key.split('-').map(Number);
  const d=new Date(0);d.setFullYear(year,month-1,day);d.setHours(0,0,0,0);
  return localDayKey(+d)===key?+d:NaN;
}
function effectiveDue(schedule){
  if(!Number.isFinite(schedule?.due))return null;
  if(schedule.kind!=='fsrs'||schedule.earlyReview===true)return schedule.due;
  // A planned day remains a planned civil day as the user travels. Older
  // schedules without an explicit day use the displayed local date. Never
  // make an automatic review due on the same local day as its actual answer.
  const remembered=dayStart(schedule.dueDay);
  const planned=Number.isFinite(remembered)?remembered:new Date(schedule.due).setHours(0,0,0,0);
  const available=Math.max(planned,nextLocalDay(schedule.lastReview));
  return Number.isFinite(available)?available:null;
}
module.exports={localDayKey,nextLocalDay,dayStart,effectiveDue};
