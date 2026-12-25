'use strict';
// One representative pixel slot may cover several questions in a large group.
// Use actual available width and keep the real numeric/accessibility count.
function progressSegments(total,width,gap=6){
  const size=Number.isFinite(total)?Math.max(0,Math.floor(total)):0;
  if(!size)return [];
  const pixels=Number.isFinite(width)?Math.max(1,width):240;
  const capacity=Math.max(1,Math.min(24,Math.floor((pixels+gap)/(12+gap))));
  const count=Math.min(size,capacity);
  return Array.from({length:count},(_,i)=>[Math.floor(i*size/count),Math.floor((i+1)*size/count)]);
}
module.exports={progressSegments};
