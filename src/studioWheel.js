'use strict';
// Stable IDs are also used by the stored, partially answered exercise.
const modes=[
  {id:'context',short:'选词',name:'语境选词',hint:'Choose the missing word.'},
  {id:'pairs',short:'搭配',name:'搭配补全',hint:'Complete the phrase using the clue.'},
  {id:'dictation',short:'听写',name:'听音拼写',hint:'Spell the word you hear.'},
  {id:'repeat',short:'跟读',name:'影子跟读',hint:'Listen twice, then read along.'},
];
const sources={today:'今天学过',days3:'近 3 天',days7:'近 7 天',days30:'近 30 天',
  missed:'错词',learned:'已接触',priority:'优先词',paper:'北京真题正文',all:'当前词库'};
const sizes=[5,10,20];
const limit=value=>Math.min(modes.length-1,Math.max(0,value));
const {pageTouch,distance,newSwipe,trackSwipe,liftDistance}=require('./pageSwipe');
const {dayAxis}=require('./daySwipe');
const {pullOffset}=require('./gestureAxis');
const wheelTouch=(event,edge=23,axis=dayAxis())=>pageTouch(event,edge,axis);
function previewSwipe(s){
  const progress=Math.min(1,pullOffset(Math.abs(s.dx),9)/Math.max(120,Math.min(176,s.width*.4)));
  const target=limit(s.index0-Math.sign(s.dx));
  return s.from+(target-s.from)*progress;
}
// A detent changes which label is highlighted, never the lens position.
// Preserve the grab offset initially, then centre the lens under the thumb.
function previewRail(s){
  const travel=s.dx/s.step;
  const anchor=s.origin===s.index0?s.from:s.origin;
  const centre=s.offset/s.step-.5;
  const blend=Math.min(1,Math.abs(travel)/Math.max(1,1.25*Math.abs(centre-anchor)));
  return limit(anchor+travel+(centre-anchor)*blend);
}
function settleTime(s,target){
  if(!Number.isFinite(s.shown))return 180;
  const distance=target-s.shown;
  if(Math.abs(distance)<.002)return 0;
  // Only credit velocity towards the destination. On a reversal, settle
  // from what was actually displayed rather than the coalesced lift point.
  const velocity=(s.velocity||0)*(s.step?1:-1)*Math.sign(distance);
  return Math.round(68+138*Math.sqrt(Math.min(1,Math.abs(distance)))/
    (1+Math.max(0,Math.min(2.5,velocity))*.64));
}
function finishSwipe(s,interrupted=false){
  // A native sheet can take over a touch after the horizontal intent is
  // already clear. Never infer a selection from an interrupted tap.
  if(interrupted&&!s.armed&&!s.crossed)return s.index0;
  // The segmented control follows the finger, the artwork behaves like a page.
  // Scrubbing onto another segment and back must cancel even away from its centre.
  // A grab within the four-point hysteresis band can otherwise stay latched
  // to the neighbour even after returning all the way to its original point.
  if(s.step&&s.crossed&&Math.abs(s.dx)<=Math.min(4,s.step*.09))return s.origin;
  if(s.step)return s.crossed||s.origin!==s.index0?s.index:limit(s.index0+s.armed);
  return limit(s.index0-s.armed);
}
function restorePool(groups,pool){
  if(Array.isArray(groups?.[pool]))return pool;
  return groups?.today?'today':'all';
}
module.exports={modes,sources,sizes,wheelTouch,newSwipe,trackSwipe,previewSwipe,previewRail,settleTime,finishSwipe,liftDistance,restorePool,distance};
