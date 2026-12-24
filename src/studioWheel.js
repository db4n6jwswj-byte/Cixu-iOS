'use strict';
// Stable IDs are also used by the stored, partially answered exercise.
const modes=[
  {id:'context',short:'选词',name:'语境选词',hint:'读一句英文，选出空缺的单词'},
  {id:'pairs',short:'搭配',name:'搭配补全',hint:'看中文提示，补全常用搭配'},
  {id:'dictation',short:'听写',name:'听音拼写',hint:'听发音，写单词，逐字核对'},
  {id:'repeat',short:'跟读',name:'影子跟读',hint:'跟着读单词和例句，每句听两遍'},
];
const sources={all:'当前词库',paper:'北京真题正文',priority:'优先词',learned:'已接触',missed:'错词'};
const sizes=[5,10,20];
const limit=value=>Math.min(modes.length-1,Math.max(0,value));
// PanResponder may coalesce the last drag events and resets dx when the
// responder is granted. Touch-up is the only reliable end of a fast scrub.
function distance(event,origin,estimate){
  const x=event?.changedTouches?.[0]?.pageX??event?.pageX;
  return Number.isFinite(x)&&Number.isFinite(origin)?x-origin:estimate;
}
function swipeIndex(start,dx,width,velocity=0,release=false){
  // Drag the artwork like a page. A short, unambiguous flick advances only one
  // position. Returning to the starting point before release cancels it.
  if(!release)return limit(start-Math.max(-1,Math.min(1,dx/(width*.64))));
  const flick=Math.abs(dx)>10&&dx*velocity>0&&Math.abs(velocity)>.38;
  return limit(start-(Math.abs(dx)>Math.min(width*.135,45)||flick?Math.sign(dx):0));
}
function restorePool(groups,pool){
  return groups?.[pool]?.length?pool:'all';
}
module.exports={modes,sources,sizes,swipeIndex,restorePool,distance};
