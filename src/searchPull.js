'use strict';

// A pull from the top of a page, or anywhere on the home page while it is at
// its top, opens the lookup. Before PanResponder grants a gesture, x0/y0 are
// still zero. Recover the origin here, before the grant resets dy and loses
// the travel so far. Pages only change through the tab bar.
function searchPull(g,{route,height,top,bottom,atTop,reader}) {
  const y=g.moveY-g.dy;
  if (reader||g.numberActiveTouches!==1||y>height-Math.max(87,bottom+65)) return null;
  if (g.dy<=12||g.dy<=Math.abs(g.dx)*1.65||y>=top+92&&!(route===0&&atTop)) return null;
  return {route,initialY:g.dy};
}

module.exports={searchPull};
