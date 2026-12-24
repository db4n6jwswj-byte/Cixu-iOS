'use strict';
const {createAxisLock}=require('./gestureAxis');

// PanResponder's dx/dy stop at the last move. Touch-up may carry the
// entire final part of a flick or of a deliberate cancellation.
function studyDelta(origin,event,dx,dy) {
  const point=event.changedTouches?.[0]??event;
  if(!origin||point.identifier!=null&&origin.identifier!=null&&point.identifier!==origin.identifier)
    return {dx,dy};
  const x=point.pageX-origin.pageX,y=point.pageY-origin.pageY;
  return Number.isFinite(x)&&Number.isFinite(y)?{dx:x,dy:y}:{dx,dy};
}

// Re-grabbing the spring starts at its current frame. Only the new touch
// contributes to the grade or haptic threshold.
function studyPreview(position,from) {
  return position+from*(1-Math.abs(position));
}

// Distances are in screen points. The short throw is a deliberate flick;
// pulling a long drag back must never be interpreted as a second flick.
function studySwipe(width) {
  const threshold = Math.min(60, Math.max(42, width * .132));
  const snapBack = threshold * .72;
  let armed = 0;
  let peak = 0;
  let direction = 0;
  let crossed = false;
  let cancelled = false;
  const axis = createAxisLock();
  let captured = false;
  // Observe the early motions too. A gesture that began as a scroll must
  // never become a grade. Once the deliberate horizontal throw starts, a
  // curved thumb path can no longer disarm it by changing the y coordinate.
  function capture(dx,dy) {
    if (cancelled) return false;
    if (!captured && axis.update(dx,dy)==='x' && Math.abs(dx)>=9 && Math.abs(dx)>Math.abs(dy)*1.5)
      captured = true;
    return captured;
  }
  function move(dx, dy, touches = 1) {
    if (touches !== 1 || !Number.isFinite(dx) || !Number.isFinite(dy)) cancelled = true;
    if (!capture(dx,dy)) return { position: 0, detent: false };
    const side = Math.sign(dx);
    if (direction !== side) {
      direction = side;
      peak = 0;
      armed = 0;
    }
    const travel = Math.abs(dx);
    peak = Math.max(travel, peak);
    if (travel < snapBack) armed = 0;
    if (travel >= threshold) armed = side;
    // A single tick per gesture even if the thumb oscillates at the edge.
    const detent = !!armed && !crossed;
    if (detent) crossed = true;
    // Linear near the centre, increasingly resistant after the detent.
    const position = side * Math.tanh(travel / threshold * .77);
    return { position, detent };
  }
  function finish(dx, dy, vx) {
    move(dx, dy);
    if (cancelled) return 0;
    cancelled = true;
    if (!captured) return 0;
    const travel = Math.abs(dx);
    const speed = direction * (Number.isFinite(vx) ? vx : 0);
    if (peak - travel > threshold * .23 || speed < -.25) return 0;
    if (armed || (!crossed && travel >= 23 && speed > .5)) return direction;
    return 0;
  }
  return { capture, move, finish };
}

module.exports = { studySwipe,studyDelta,studyPreview };
