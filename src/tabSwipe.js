'use strict';
const {createAxisLock}=require('./gestureAxis');
const {lookupContact}=require('./lookupGesture');

function direction(g,attempt){
  if(g.numberActiveTouches!==1)attempt.blocked=true;
  if(attempt.blocked)return null;
  attempt.intent??=createAxisLock();
  return attempt.intent.update(g.dx,g.dy);
}

// Observe in capture, including when the chart or a native picker owns the
// responder. Freezing the enclosing list must not steal the child's touch.
function createTabTouch(setLocked){
  const attempt={blocked:false,intent:createAxisLock()};
  let held=null,contact=null;
  function release(){
    if(held===null)return;
    const route=held;
    held=null;
    setLocked(route,false);
  }
  function begin(g,event){
    release();
    contact=lookupContact(event);
    attempt.intent.reset();
    attempt.blocked=g.numberActiveTouches!==1;
  }
  function observe(g,screen){
    const axis=direction(g,attempt);
    if(!axis){if(attempt.blocked)release();return null;}
    const {route,reader,height,bottom,width}=screen;
    if(axis==='x'&&held===null&&route!==0&&!reader){
      const x=g.moveX-g.dx,y=g.moveY-g.dy;
      if(x>=12&&x<=width-12&&y<=height-Math.max(87,bottom+65)){
        held=route;
        setLocked(held,true);
      }
    }
    return axis;
  }
  return {attempt,begin,observe,release,sample:(event,g,lift=false)=>contact?contact(event,g,lift):g};
}

// Before PanResponder grants a gesture, x0/y0 are still zero. Recover the
// origin here, before the grant resets dx and dy and loses the initial travel.
function gestureStart(g,screen,attempt={blocked:false}) {
  const axis=direction(g,attempt);
  const {route,height,width,top,bottom,reader}=screen;
  const x=g.moveX-g.dx, y=g.moveY-g.dy;
  const distance=Math.abs(g.dx);
  if (route===0) {
    // The home surface cannot pan. Remember a clear sideways or upward
    // start until the next touch so curving down afterwards cannot open search.
    if(axis==='x'||g.dy < -10||distance>=12&&g.dy<=distance*1.35)attempt.blocked=true;
    if(attempt.blocked)return null;
  }
  if (reader||!axis||y>height-Math.max(87,bottom+65)) return null;
  if (axis==='y'&&g.dy>=6&&g.dy>distance*1.65&&(route===0||y<top+92)) return {axis:'y',route,initialX:g.dx,initialY:g.dy};
  if (route===0)return null;
  // Protect screen-edge gestures, the system controls, slider rows and chart.
  if (axis!=='x'||distance<7||x<12||x>width-12) return null;
  const inControls=route===3&&y>top+48||
    route===1&&y<top+246||route===2&&y<top+366;
  if (inControls&&x>=26&&x<=width-26) return null;
  const target=route-Math.sign(g.dx);
  if(target<0||target>=screen.count)return null;
  return {axis:'x',route,x,y,count:screen.count,threshold:Math.min(30,Math.max(24,width*.072)),
    armed:0,ticked:false,sign:0,peak:0};
}

// A drag can start and finish inside the same wide RN Pressable. Claim the
// rejected motion without starting a transition, so release isn't a tap.
function cancelHomePress(g,screen,attempt) {
  return screen.route===0 && attempt.blocked && !screen.reader && g.numberActiveTouches===1 &&
    g.moveY-g.dy<=screen.height-Math.max(87,screen.bottom+65);
}

// PanResponder zeros both deltas at grant. Check the full path again in
// case a brief vertical start turned into a diagonal sweep before lift.
function lookupDistance(drag,g){
  const dy=g.absolute?g.dy:drag.initialY+g.dy;
  const sideways=Math.abs(g.absolute?g.dx:drag.initialX+g.dx);
  if(drag.route===0&&sideways>=16&&dy<sideways*1.35)return null;
  return dy;
}

// The finger can cross the threshold in either direction, but a gesture
// produces at most one detent. A narrow dead band absorbs hand tremor.
function trackSwipe(drag,g,time) {
  const dx=g.moveX-drag.x, distance=Math.abs(dx), sign=Math.sign(dx);
  const target=drag.route-sign;
  // Once horizontal, only a horizontal reversal can undo a turn.
  if(g.numberActiveTouches!==1)return null;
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
  const offset=valid?sign*16*Math.tanh(Math.max(0,distance-10)/18):0;
  return {offset,tick};
}

function releasedTab(drag,time,liftX,liftY) {
  // iOS can send a blank touch or echo both start coordinates at lift.
  // Ignore the echo only after uninterrupted forward travel. A measured
  // pullback, a pause or a different Y still lets the user cancel the turn.
  const blank=liftX===0&&liftY===0;
  const echo=Math.abs(liftX-drag.x)<.5&&Math.abs(liftY-drag.y)<.5&&
    drag.distance>=15&&drag.peak-drag.distance<=2&&drag.velocity>=0&&
    time>=drag.time&&time-drag.time<90;
  // On a fast reversal the last move can still point to the previous tab.
  // Resolve a distinct touch-up once, without a second detent, and don't
  // turn subpixel noise or a stale sample into extra velocity.
  if(Number.isFinite(liftX)&&!blank&&!echo){
    const delta=liftX-drag.x-drag.sign*drag.distance;
    if(Math.abs(delta)>2){
      const dt=time-drag.time;
      const vx=dt>=0&&dt<90?delta/Math.max(12,dt):0;
      drag={...drag};
      trackSwipe(drag,{moveX:liftX,vx,numberActiveTouches:1},time);
    }
  }
  const {route,sign,armed,distance,peak,velocity}=drag;
  const target=route-sign;
  if (!sign||target<0||target>=drag.count) return route;
  const moving=time-drag.time<90;
  if(moving&&velocity<-.18&&peak-distance>3)return route;
  const flick=moving&&distance>=15&&velocity>.43;
  return armed||flick?target:route;
}

module.exports={createTabTouch,gestureStart,trackSwipe,releasedTab,lookupDistance,cancelHomePress};
