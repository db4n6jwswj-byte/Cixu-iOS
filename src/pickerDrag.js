'use strict';

function newDrag(width,count,origin,offset) {
  const step=width/count;
  return {step,count,origin,offset,index:origin,crossed:false,ticked:false};
}
function trackDrag(drag,dx) {
  const {step,count,origin,offset,index}=drag;
  const clamp=x=>Math.max(0,Math.min(count-1,x));
  const finger=offset+dx;
  const band=Math.min(4,step*.09);
  if (finger>=(index+1)*step+band||finger<index*step-band) {
    drag.index=clamp(Math.floor(finger/step));
  }
  drag.crossed ||= drag.index!==origin;
  const tick=index!==drag.index;
  drag.ticked ||= tick;
  // Pull the lens with the finger, then draw it toward the nearest sample.
  const x=clamp(origin+dx/step);
  return {x:step*(x*.68+drag.index*.32),tick};
}
function settleDrag(drag,dx,selected) {
  trackDrag(drag,dx);
  const {index,origin,crossed,count,step}=drag;
  // A short swipe moves one slot. Deliberately returning across a boundary
  // is cancellation and must not activate the short-swipe fallback.
  if (!crossed&&index===origin&&origin===selected&&Math.abs(dx)>Math.min(25,.43*step)) {
    return Math.max(0,Math.min(count-1,origin+Math.sign(dx)));
  }
  return index;
}
module.exports={newDrag,trackDrag,settleDrag};
