'use strict';

// Before PanResponder grants a gesture, x0/y0 are still zero. Recover the
// origin here, before the grant resets dx and dy and loses the initial travel.
function gestureStart(g,screen) {
  const {route,height,width,top,bottom,atTop,reader}=screen;
  const x=g.moveX-g.dx, y=g.moveY-g.dy;
  if (reader||g.numberActiveTouches!==1||y>height-Math.max(87,bottom+65)) return null;
  const distance=Math.abs(g.dx);
  if (g.dy>12&&g.dy>distance*1.65&&(y<top+92||route===0&&atTop)) return {axis:'y',route,initialY:g.dy};
  // Protect screen-edge gestures, the system controls, slider rows and chart.
  if (distance<=10||distance<=Math.abs(g.dy)*1.55||x<12||x>width-12) return null;
  const inControls=route===3&&y>top+48||route===0&&y>height-bottom-245||
    route===1&&y<top+246||route===2&&y<top+366;
  if (inControls&&x>=26&&x<=width-26) return null;
  const target=route-Math.sign(g.dx);
  if(target<0||target>=screen.count)return null;
  return {axis:'x',route,x,y,count:screen.count,threshold:Math.min(30,Math.max(24,width*.072)),
    armed:0,ticked:false,sign:0,peak:0};
}

// The finger can cross the threshold in either direction, but a gesture
// produces at most one detent. A narrow dead band absorbs hand tremor.
function trackSwipe(drag,g,time) {
  const dx=g.moveX-drag.x, distance=Math.abs(dx), sign=Math.sign(dx);
  const target=drag.route-sign;
  if(g.numberActiveTouches!==1||Math.abs(g.moveY-drag.y)>Math.max(25,distance*1.15))return null;
  const valid=target>=0&&target<drag.count&&sign!==0;
  if(sign!==drag.sign) {drag.armed=0;drag.peak=0;drag.sign=sign;}
  drag.peak=Math.max(drag.peak,distance);
  drag.distance=distance;
  drag.time=time;
  drag.velocity=Number.isFinite(g.vx)?g.vx*sign:0;
  const forward=drag.velocity>=0;
  if(!valid||distance<drag.threshold*.65||distance<drag.peak*.50&&!forward) drag.armed=0;
  else if(distance>=drag.threshold&&forward)drag.armed=sign;
  const tick=!!drag.armed&&!drag.ticked;
  if(tick)drag.ticked=true;
  // Keep the backdrop, toolbar and tab bar stationary. Resist travel after
  // the first few points so a large sweep never throws the page offscreen.
  const offset=valid?sign*16*Math.tanh(Math.max(0,distance-8)/38):0;
  return {offset,tick};
}

function releasedTab(drag,time) {
  const {route,sign,armed,distance,peak,velocity}=drag;
  const target=route-sign;
  if (!sign||target<0||target>=drag.count) return route;
  const moving=time-drag.time<90;
  if(moving&&velocity<-.18&&peak-distance>3)return route;
  const flick=moving&&distance>=15&&velocity>.43;
  return armed||flick?target:route;
}

module.exports={gestureStart,trackSwipe,releasedTab};
