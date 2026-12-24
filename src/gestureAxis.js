'use strict';

// This is a distance gate, never a timer. Withheld points blend back in
// over the next four gate widths. No jump when picking up or reversing.
function pullOffset(distance, gate) {
  if (!Number.isFinite(distance) || !Number.isFinite(gate) || gate <= 0) return 0;
  if (distance <= gate) return 0;
  const x = (distance - gate) / (4 * gate);
  const smoothstep = x <= 1 ? x * x * (3 - 2 * x) : 1;
  return gate * smoothstep + (distance - gate);
}

function exitDuration(height,offset,vy,type='') {
  if(!Number.isFinite(height)||height<=0||!Number.isFinite(offset))return 0;
  const remaining=Math.min(height,height-offset);
  if(remaining<1)return 0;
  const speed=Number.isFinite(vy)?Math.max(0,Math.min(3,vy)):0;
  // The full practice scene needs a longer glide even after a fast flick.
  // This runs only after release, never while tracking the finger.
  if(type==='studio')return Math.max(155,Math.round(290*Math.sqrt(remaining/height)/(1+.14*speed)));
  return Math.max(80,Math.round(175*Math.sqrt(remaining/height)/(1+speed*.28)));
}

// One decision per finger sequence. Use total movement since touch-down,
// never the velocity of the most recent frame (or the post-grant deltas).
// Wait through a few points of jitter. A sustained ambiguous diagonal belongs
// to reading/scrolling, not to a horizontal action such as grading a word.
function createAxisLock(){
  /** @type {'x'|'y'|null} */
  let axis=null;
  function reset(){axis=null;}
  function update(dx,dy){
    if(axis)return axis;
    const x=Math.abs(dx),y=Math.abs(dy);
    if(x>=6&&x>=1.3*y)axis='x';
    else if(y>=6&&y>=1.3*x||Math.max(x,y)>=12)axis='y';
    return axis;
  }
  return {reset,update};
}

// Native pickers and scroll views keep their own responder. Only watch the
// direction and tell the container when to suspend its conflicting gesture.
function observeTouchAxis(change){
  const lock=createAxisLock();
  let origin=null,held=null;
  function reset(){
    origin=null;
    lock.reset();
    if(held){held=null;change(null);}
  }
  function start({nativeEvent:{touches}}){
    reset();
    if(touches.length!==1)return;
    const {pageX:x,pageY:y,identifier:id}=touches[0];
    origin={x,y,id};
  }
  function move({nativeEvent:{touches}}){
    if(!origin)return;
    if(touches.length!==1||touches[0].identifier!==origin.id)return reset();
    if(held)return;
    const {pageX,pageY}=touches[0];
    held=lock.update(pageX-origin.x,pageY-origin.y);
    if(held)change(held);
  }
  return {onTouchStart:start,onTouchMove:move,onTouchEnd:reset,onTouchCancel:reset};
}

module.exports={createAxisLock,observeTouchAxis,pullOffset,exitDuration};
