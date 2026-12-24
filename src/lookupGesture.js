'use strict';

// A screen point of finger travel is a point of panel travel. Recognition
// already keeps taps out. The release threshold stays at 62 pt independently.
const extension=10;
// The responder resets its accumulated distance on grant, and its last move
// can precede the final touch by several frames. Keep the same window origin
// throughout capture, dragging and lift. Never mix screen and local offsets.
function contactPoint(e){
  const p=e?.changedTouches?.[0]??e?.touches?.[0]??e;
  return Number.isFinite(p?.pageX)&&Number.isFinite(p?.pageY)?p:null;
}
function lookupContact(event){
  const origin=contactPoint(event);
  let x=0,y=0,stamp=origin?.timestamp??event?.timestamp,velocity=0;
  return (e,g,lift=false)=>{
    if(!origin)return g;
    const p=contactPoint(e);
    const now=p?.timestamp??e?.timestamp;
    const same=p&&(p.identifier==null||origin.identifier==null||p.identifier===origin.identifier);
    const valid=same&&(!lift||p.pageX!==0||p.pageY!==0);
    if(!valid&&!lift)return g;
    const dx=valid?p.pageX-origin.pageX:x;
    const dy=valid?p.pageY-origin.pageY:y;
    const dt=now-stamp;
    if(dy!==y){
      velocity=dt>0&&dt<96?(dy-y)/Math.max(8,dt):lift?0:g.vy;
      stamp=now;
    }else if(dt>95)velocity=0;
    x=dx;y=dy;
    return {dx,dy,absolute:true,moveX:origin.pageX+dx,moveY:origin.pageY+dy,
      vx:g.vx,vy:velocity,numberActiveTouches:lift?g.numberActiveTouches:e?.touches?.length??g.numberActiveTouches};
  };
}
function lookupDrag(closing,travel) {
  const length=Math.max(1,travel);
  const threshold=closing?Math.min(86,travel*.38):62;
  return {closing,travel,length,threshold,start:null,dy:0,lastMove:null,velocity:0,
    value:closing?1:0,distance:0,peak:0,armed:false,ticked:false};
}

// The native animation can return its starting position a frame after
// touchdown. Keep the latest displacement but never buzz for a stale frame.
function moveLookup(drag,dy,now=Date.now()) {
  const prior=drag.dy;
  if(drag.lastMove==null||dy!==drag.dy)drag.lastMove=now;
  drag.dy=dy;
  if (drag.start==null) return;
  const {closing,length,threshold,start}=drag;
  // A new finger inherits the visible overpull, never the previous finger's
  // unresisted travel. Going back inward must move the field immediately.
  // Re-anchor on the first inward sample. Overscrolling 100 points must
  // not require 100 points of dead travel before a reversal is visible.
  if(drag.position!=null&&((dy<prior&&drag.value>1)||(dy>prior&&drag.position<0))){
    drag.anchor=drag.value*length;
    drag.anchorDy=prior;
    drag.peak=closing?length-drag.anchor:drag.anchor;
  }
  const origin=drag.anchor??start*length;
  const position=origin+dy-(drag.anchorDy??0);
  drag.position=position;
  const distance=closing?length-position:position;
  drag.distance=distance;
  drag.peak=Math.max(distance,drag.peak);
  // A long pull should keep moving under the finger. Let the field travel
  // at most ten extra points, with diminishing resistance on the way back.
  const edge=Math.max(length,origin);
  const extra=position-edge;
  const room=Math.max(0,length+extension-edge);
  const gain=extra>0?room/(extra+room):1;
  drag.value=Math.max(0,(extra>0?edge+gain*extra:position)/length);
  drag.slope=gain*gain;

  // The real and tactile thresholds are identical. A little hand tremor
  // keeps the action armed, but dragging back far enough disarms it.
  const eligible=closing?dy < -5:dy > 12;
  const slack=Math.min(11,threshold*.22);
  drag.armed=eligible && distance >= threshold-(drag.armed?slack:0);
  if (drag.armed&&!drag.ticked) {
    drag.ticked=true;
    return 'detent';
  }
}

function releaseLookup(drag,dy,vy=0,now=Date.now()) {
  // A tap beside a panel that is already on its way out lets it go. Only a
  // finger that moves has caught it.
  if (drag.leaving&&Math.abs(dy)<5) return {commit:true,cue:null};
  if (drag.start==null) drag.start=drag.closing?1:0;
  // PanResponder keeps its last reported velocity even after a long pause.
  if(!Number.isFinite(vy)||(drag.lastMove!=null&&now-drag.lastMove>95&&Math.abs(drag.dy-dy)<3))vy=0;
  const tick=moveLookup(drag,dy,now);
  // Hand the spring the slope of the *displayed* movement at finger lift.
  // Never throw the field outward from either limit.
  drag.velocity=drag.value>=1?Math.min(0,vy)*drag.slope:drag.value<=0?Math.max(0,vy):vy;
  const {closing,armed,distance,peak,threshold,ticked}=drag;
  const forward=closing?-vy:vy;
  // Velocity alone is too noisy at finger lift. Require actual retreat
  // before cancelling a latched pull, or sustained movement for a flick.
  const retreat=forward < -.36 && peak-distance>5;
  const flick=(closing?-dy:dy)>14 && forward>.27 &&
    distance+Math.min(closing?92:55,forward*90)>=threshold;
  const commit=!retreat&&(armed||flick);
  return {commit,cue:tick||(commit&&!ticked?'select':null)};
}

module.exports={lookupContact,lookupDrag,moveLookup,releaseLookup};
