'use strict';
const {pullOffset}=require('./gestureAxis');
// Reading is reversible, so the card can accept a shallower diagonal than
// a study rating. The sheet and its card must make the same decision even
// if the native pan recognizer coalesces several moves into the first one.
function dayAxis(){
  let axis=null;
  return (dx,dy)=>{
    if(axis)return axis;
    const x=Math.abs(dx),y=Math.abs(dy);
    // A thumb pulling down often travels toward the centre of the phone.
    // Wait through the initial wobble. A deliberate sideways start still
    // wins immediately and cannot turn into a dismissal later in the arc.
    if(dy>0){
      if(y>=7&&x<=y*1.6||y>=5&&x<=y*.8)axis='y';
      else if(x>=6&&x>y*1.6&&(x>=14||x>=2*y))axis='x';
    }else if(x>=6&&x>=2*y)axis='x';
    else if(Math.max(x,y)>=8)axis=x>y?'x':'y';
    return axis;
  };
}

// Only the vertical owner may call this. A lift can repeat the start
// coordinates on iOS. A deliberate reversal always has an inward sample.
function releasePull(lastY,peak,endY,elapsed,sinceMove,vy,daily=false){
  const repeated=Math.abs(endY)<=6&&lastY>=28&&peak-lastY<6;
  const dy=repeated?lastY:endY;
  if(!Number.isFinite(dy)||dy<(daily?34:26))return false;
  if(dy>=(daily?62:52))return true;
  if(sinceMove>90||peak-dy>=8)return false;
  const speed=daily?.72:.55;
  return vy>=speed||(elapsed>0&&elapsed<160&&dy/elapsed>speed);
}

// Lock the axis early to suppress stray taps, but start visual movement
// continuously at zero after the thumb has cleared its resting area.
function dayDrag(dx){
  const distance=pullOffset(Math.abs(dx),12);
  return distance?Math.sign(dx)*distance:0;
}
const flickDistance=24;
const flickSpeed=.65;

// Commit against actual finger travel, not the shorter display offset.
function daySwipe(width) {
  const travel=Math.round(Math.min(40,Math.max(32,width*.09)));
  const axis=dayAxis();
  // Capture and commitment have different travel thresholds. A finger that
  // already chose the X axis can arc vertically before crossing the second.
  const accepts=(x,y)=>axis(x,y)==='x';
  let side=0,peak=0,armed=false,invalid=false,last=0;
  function move(x,y,touches=1,vx=0) {
    if(touches!==1||!Number.isFinite(x)||!Number.isFinite(y)) invalid=true;
    if(invalid||!accepts(x,y))return false;
    const next=Math.sign(x),distance=Math.abs(x);
    if(side!==next){side=next;peak=0;armed=false;}
    peak=Math.max(peak,distance);
    last=distance;
    // After a horizontal turn is established, an upward arc or a last-frame
    // change in velocity cannot revoke it. Drag back near the start to cancel.
    if(armed){
      if(distance<=Math.max(16,Math.min(22,peak*.28))){armed=false;peak=distance;}
      return false;
    }
    if(distance<travel&&!(distance>=flickDistance&&Number.isFinite(vx)&&vx*side>=flickSpeed))return false;
    armed=true;
    return true;
  }
  function take() {
    if(invalid)return 0;
    invalid=true;
    return armed?-side:0;
  }
  function finish(x,y,vx,iosLift=false) {
    // A coalesced iOS touch-up may repeat the initial point. A real return
    // has already entered the cancel zone or moved back before the lift.
    if(!(iosLift&&armed&&Math.abs(x)<=8&&peak-last<6))move(x,y,1,vx);
    return take();
  }
  function interrupt(activeIOS,single) {
    // A native sheet may take the touch even if RN refuses termination.
    // Use only a previously established turn, never the cancel coordinates.
    if(!activeIOS||!single)invalid=true;
    return take();
  }
  return {accepts,move,finish,interrupt};
}

// PanResponder zeros dx/dy on grant. Page coordinates also include movement
// coalesced into the final touch-up, especially on a very short flick.
function dayPoint(event,start,dx,dy) {
  const changed=event?.changedTouches?.[0],active=event?.touches?.[0];
  const touch=Number.isFinite(changed?.pageX)?changed:Number.isFinite(active?.pageX)?active:event;
  const px=touch?.pageX,py=touch?.pageY;
  if(!start)return {x:px,y:py};
  if(px===0&&py===0)return {x:dx,y:dy};
  return {
    x:Number.isFinite(px)&&Number.isFinite(start.x)?px-start.x:dx,
    y:dy!==undefined&&Number.isFinite(py)&&Number.isFinite(start.y)?py-start.y:dy,
  };
}
// Some recognizers send just a press and a lift for a short drag. Do not
// turn a rejected swipe into a tap on the card underneath it.
function dayTap(start,event) {
  if(!start||!event)return true;
  const {x,y}=dayPoint(event,start,0,0);
  return x*x+y*y<=7*7;
}
// Use the strip's *visible* offset when catching a slide. A turn can be
// reversed before the next card has even reached the centre. Resistance
// starts only after crossing an actual end, not at the catch point.
function dayCursor(origin,position,x,stride,count){
  const target=origin-x/stride;
  // A rapid sequence can put the visible strip more than one place behind
  // the committed index. Never clamp the catch itself to the new page.
  const lo=Math.max(0,Math.min(origin,position-1));
  const hi=Math.min(count,Math.max(origin,position+1));
  const edge=Math.min(hi,Math.max(lo,target));
  return edge+Math.tanh((target-edge)*stride/80)*10/stride;
}

// Short glides need very little settling time. The initial tangent follows
// the last movement towards the destination, without spring overshoot.
function daySettle(distance,velocity,width){
  const speed=Number.isFinite(velocity)?Math.max(0,velocity*Math.sign(distance)):0;
  const travel=Math.abs(distance),pixels=travel*width;
  if(pixels<.5)return {duration:0,tangent:0};
  const duration=Math.round((84+154*Math.min(1.35,travel)**.68)/(1+Math.min(2,speed)*.18));
  return {duration,tangent:Math.max(.32,Math.min(.88,.22*speed*duration/pixels))};
}
// Drag away from the flip key in either direction. The original direction
// remains fixed, so overshooting the start while cancelling won't re-arm it.
function turnProgress(start,from,direction,x,span){
  return Math.max(0,Math.min(1,start+(from?-1:1)*direction*dayDrag(x)/span));
}
function turnDestination(progress,from,direction,vx,dx){
  const turned=from?1-progress:progress;
  const speed=Number.isFinite(vx)?vx*direction:0;
  const commit=direction*dx>=flickDistance&&(turned>=.5||speed>=flickSpeed);
  return commit?!from:from;
}
module.exports={dayAxis,daySwipe,dayPoint,dayTap,dayDrag,dayCursor,daySettle,turnProgress,turnDestination,releasePull};
