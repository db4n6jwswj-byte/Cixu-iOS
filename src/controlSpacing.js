'use strict';
// Values are logical points, not device pixels. Keep the dock independent.
// Compact phones retain a reliable 24pt gutter; regular phones get 30pt.
const controlEdge=24;
function homeControlInset(width){return width>=375?30:controlEdge;}
module.exports={controlEdge,homeControlInset};
