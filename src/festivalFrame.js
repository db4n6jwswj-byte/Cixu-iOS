'use strict';

// Put row 44 just below the toolbar. The bottom row always reaches the
// home indicator. Keep the entire print on short screens and iPad, including
// the banks on both sides. Sprite positions use these same two scales.
function sceneFrame({width,height},top=0) {
  const y=Math.min(height*.06,Math.max(0,((top+48)*424-height*44)/380));
  const unitY=(height-y)/424;
  const unit=Math.min(width/200,unitY*1.23);
  const x=(width-unit*200)/2;
  return {x,y,unit,unitY,width:200*unit,height:height-y,cutoff:y+123*unitY};
}
module.exports={sceneFrame};
