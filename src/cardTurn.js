'use strict';

// Orthographic projection of ONE card. A rotateY layer behind flat text can
// intersect it in Core Animation, hiding exactly half the printed surface.
// Sample |cos(angle)| once; the native driver only scales the common parent.
const samples=Array.from({length:33},(_,i)=>i/32);
const projected=samples.map(t=>Math.abs(Math.cos(t*Math.PI)));
function cardTurn(progress,width=360){
  const ramp=(inputRange,outputRange)=>progress.interpolate({inputRange,outputRange,extrapolate:'clamp'});
  const thickness=2/Math.max(100,width);
  const extent=projected.map(c=>thickness+(1-thickness)*c);
  return {
    front:{opacity:ramp([0,.28,.48,1],[1,1,0,0])},
    back:{opacity:ramp([0,.52,.72,1],[0,0,1,1])},
    sheet:{transform:[{scaleX:ramp(samples,extent)}]},
    shade:{opacity:ramp([0,.16,.42,.5,.58,.84,1],[0,0,.19,.32,.19,0,0])},
  };
}

module.exports={cardTurn};
