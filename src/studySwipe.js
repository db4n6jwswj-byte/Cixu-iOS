'use strict';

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
  function move(dx, dy, touches = 1) {
    if (touches !== 1 || !Number.isFinite(dx) || !Number.isFinite(dy)) cancelled = true;
    if (cancelled) return { position: 0, detent: false };
    const side = Math.sign(dx);
    if (direction !== side) {
      direction = side;
      peak = 0;
      armed = 0;
    }
    const travel = Math.abs(dx);
    peak = Math.max(travel, peak);
    const horizontal = travel > Math.abs(dy) * 1.25;
    if (!horizontal || travel < snapBack) armed = 0;
    if (horizontal && travel >= threshold) armed = side;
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
    const travel = Math.abs(dx);
    const speed = direction * (Number.isFinite(vx) ? vx : 0);
    if (travel <= Math.abs(dy) * 1.25 || peak - travel > threshold * .23 || speed < -.25) return 0;
    if (armed || (!crossed && travel >= 23 && speed > .5)) return direction;
    return 0;
  }
  return { move, finish };
}

module.exports = { studySwipe };
