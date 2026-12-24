'use strict';

const weekday='日一二三四五六';
function chartData(days) {
  let learn=0,review=0,peak=0;
  const rows=days.map(({day,learn:l,review:r},i)=>{
    learn+=l;review+=r;peak=Math.max(peak,l+r);
    const date=new Date(day+'T12:00:00');
    const week=weekday[date.getDay()];
    const stamp=(date.getMonth()+1)+'月'+date.getDate()+'日';
    const today=i===days.length-1;
    return {day,learn:l,review:r,total:l+r,stamp,title:stamp+' · 周'+week,
      axis:today?'今':days.length===7?week:String(date.getDate())};
  });
  const first=rows[0],last=rows[rows.length-1];
  const sameMonth=first.day.slice(0,7)===last.day.slice(0,7);
  const title=first.stamp+' – '+(sameMonth?Number(last.day.slice(-2))+'日':last.stamp);
  // Two equal intervals, always whole numbers, including very small samples.
  const size=Math.max(1,peak/2);
  const power=10**Math.floor(Math.log10(size));
  const step=[1,1.5,2,2.5,3,4,5,6,8,10].map(n=>n*power).find(n=>n>=size&&Number.isInteger(n));
  return {rows,ceiling:step*2,summary:{title,learn,review,total:learn+review}};
}

function dayAt(x,width,count,previous=-1) {
  if(!Number.isFinite(x)||!Number.isFinite(width)||width<=0||count<1)return -1;
  const step=width/count;
  const margin=Math.min(3,step*.12);
  // Keep the current date stable as a finger rests near a boundary.
  if(previous>=0&&previous<count&&x>=previous*step-margin&&x<(previous+1)*step+margin)return previous;
  return Math.max(0,Math.min(count-1,Math.floor(x/step)));
}

// Some native lifts have no coordinates, or report an empty (0,0) point.
// Preserve the last real location instead of jumping to the first column.
function chartPoint(event,fallback){
  const {pageX:x,pageY:y}=event.changedTouches?.[0]??event;
  return Number.isFinite(x)&&Number.isFinite(y)&&(x!==0||y!==0)?{x,y}:fallback;
}

// A drag can move within a day without changing the day or firing a tick.
// Only the lift locks the guide to the centre of that day's bar.
function chartGuide(x,width,count,index,scrubbing) {
  if(index<0||index>=count||!(width>0))return 0;
  if(scrubbing&&Number.isFinite(x))return Math.max(0,Math.min(width,x));
  return (index+.5)*width/count;
}

// VoiceOver traverses the same dates as direct touch. The overview is
// the first stop and the most recent day is the last.
function nextDay(selected,count,direction) {
  if(direction==='increment')return Math.min(selected+1,count-1);
  if(direction==='decrement')return Math.max(-1,selected-1);
  return selected;
}

module.exports={chartData,dayAt,chartPoint,chartGuide,nextDay};
