'use strict';
// Read both axes in the same coordinate space. Some moves only carry
// touches, while a final coalesced move is typically in changedTouches.
function point(event){
  const changed=event?.changedTouches?.[0],active=event?.touches?.[0];
  if(Number.isFinite(changed?.pageX))return changed;
  return Number.isFinite(active?.pageX)?active:event;
}
function distance(event,origin,estimate){
  const p=point(event),x=p?.pageX;
  // An empty native end sample is not a jump to the far left. A real
  // pageX of zero at the height of the wheel is still a valid endpoint.
  if(x===0&&p.pageY===0)return estimate;
  return Number.isFinite(x)&&Number.isFinite(origin)?x-origin:estimate;
}
// A page drag is reversible and does not rate a word. Use absolute
// coordinates because PanResponder resets the deltas on grant.
function pageTouch(event,edge=23,axis=undefined){
  const offset=distance(event,0,0);
  const top=point(event)?.pageY;
  let horizontal=false;
  let blocked=offset<edge||event.touches?.length>1;
  function capture(e,g){
    // Before grant PanResponder's count can lag the actual live touch.
    if(g.numberActiveTouches>1||(e.touches?.length??g.numberActiveTouches)!==1)blocked=true;
    if(blocked)return null;
    const dx=distance(e,offset,g.dx);
    if(horizontal)return dx;
    const pageY=point(e)?.pageY;
    const dy=Number.isFinite(top)&&Number.isFinite(pageY)?pageY-top:g.dy;
    if(axis){
      const direction=axis(dx,dy);
      if(direction==='y')blocked=true;
      horizontal=direction==='x';
      return horizontal?dx:null;
    }
    const x=Math.abs(dx),y=Math.abs(dy);
    // Let a slight diagonal resolve on a later sample.
    if(x>=5&&(x>y*1.12||x>=12&&x>y))horizontal=true;
    else if(y>=8&&(y>x*1.3||y>=16&&y>=x))blocked=true;
    return horizontal?dx:null;
  }
  // A short iOS flick can arrive without a single move event. There is
  // then no responder release. Accept only an unambiguous single contact.
  function flick(e){
    if(blocked||horizontal||e?.touches?.length||e?.changedTouches?.length>1)return 0;
    const dx=distance(e,offset,0),y=point(e)?.pageY;
    if(!Number.isFinite(y)||!Number.isFinite(top)||Math.abs(dx)<22||Math.abs(dx)<1.3*Math.abs(y-top))return 0;
    return !axis||axis(dx,y-top)==='x'?dx:0;
  }
  function pulled(e){
    if(!axis||blocked||horizontal||!e)return false;
    const y=point(e)?.pageY;
    return Number.isFinite(y)&&Number.isFinite(top)&&y-top>=20&&axis(distance(e,offset,0),y-top)==='y';
  }
  return {offset,capture,flick,pulled};
}
function newSwipe(index,width,time){
  return {index0:index,from:index,width,time,dx:0,armed:0,peak:0};
}
// Latch a deliberate movement even when the last sample is stationary or the
// finger drifts back a few points on lift. Return close to the start to undo.
function trackSwipe(s,dx,time,vx=0){
  const travel=Math.abs(dx),dir=Math.sign(dx);
  const delta=(dx-s.dx)*dir,dt=time-s.time;
  if(dt>=4&&dx!==s.dx)s.velocity=(dx-s.dx)/dt;
  else if(dt>76)s.velocity=0;
  else if(dx!==s.dx&&Number.isFinite(vx))s.velocity=vx;
  const quick=delta>0&&((dt>=4&&delta/dt>=.38)||(Number.isFinite(vx)&&vx*dir>=.38));
  if(travel<=8||dir!==s.armed){s.armed=0;s.peak=0;}
  if(travel>=Math.max(19,Math.min(21,s.width*.05))||(travel>=11&&quick))s.armed=dir;
  if(s.armed)s.peak=Math.max(s.peak,travel);
  s.dx=dx;
  s.time=time;
}
function liftDistance(s,dx){
  // An end event alone can repeat the first coordinate. A deliberate return
  // already has an inward move or entered the cancellation zone before lift.
  if(s.armed&&Math.abs(dx)<=8&&s.peak-Math.abs(s.dx)<6)return s.dx;
  return dx;
}

module.exports={pageTouch,distance,newSwipe,trackSwipe,liftDistance};
