'use strict';
// Keep the original five-word cadence, but fit every allowed group into the
// same settled animation timeline. RN rejects descending interpolation input.
function finishRowMotion(index,count){
  const last=Math.max(1,count-1),i=Math.max(0,Math.min(index,last));
  return {start:.025+Math.min(.085,.75/last)*i,offset:Math.min(24,7+i*2)};
}
module.exports={finishRowMotion};
