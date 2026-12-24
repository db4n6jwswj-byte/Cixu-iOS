'use strict';

// The drawing and its animated details share the same 400-unit coordinate
// system. On short displays the illustration shrinks about its top centre.
function drawingFrame({width,height,fontScale}, preview=false) {
  const h=Math.max(460,400*height/Math.max(1,width));
  const compact=height<740||fontScale>1.16;
  const scale=preview?1:Math.min(1,h/844)*(compact?.78:1);
  return {h,scale,compact};
}

// x/y follow the painted branches, oar tips, shoreline and roof. A relative
// displacement, side drift and offset within one loop give each detail its
// own trajectory. No random sampling, timers or layout work during playback.
const artwork={
  spring:{ms:9800,paths:[
    // kind     x    y   dx   dy  drift  size  phase  life  alpha
    ['petal',  74, 112,  38, 119,  14,   10,     2,   26, .67],
    ['petal', 134,  94,  48, 124, -13,    8,    12,   20, .56],
    ['petal',  43, 103,  20, 142,  -9,    7,    18,   24, .55],
    ['petal', 153,  97,  61, 147,  16,   10,    24,   28, .73],
    ['petal',  95, 119,  34,  97,  11,    6,    29,   18, .48],
  ]},
  dragon:{ms:6200,paths:[
    ['wake',  299, 219, -23,  2,    0,   23,    11,   16, .84],
    ['wake',  222, 232, -36,  4,    0,   33,     3,   21, .73],
    ['wake',   70, 236, -26,  3,    0,   21,    23,   17, .89],
    ['wake',  160, 225, -18,  2,    0,   25,    15,   19, .82],
    ['spray', 112, 226, -12,  2,    7,    3,     1,    6, .92],
    ['spray', 191, 222, -11,  2,    6,    3,    19,    6, .88],
    ['spray', 266, 217,  12,  2,    8,    3,    25,    7, .88],
  ]},
  moon:{ms:10600,paths:[
    ['bloom', 113, 138, -21, 55,   -8,    8,     6,   23, .88],
    ['bloom', 341, 129, -24, 66,    7,    7,    21,   25, .8],
    ['light', 179, 203,  -9,-44,    7,    9,    11,   20, .92],
    ['light',  57, 200,   7,-43,   -6,    7,    28,   16, .87],
    ['light', 329, 214,  12,-46,    9,    9,     0,   19, .91],
    ['wake',  269, 236, -20,  3,    0,   24,    14,   23, .87],
  ]},
  christmas:{ms:11700,paths:[
    ['snow',  23,  71,  20, 167,    8,   3.8,    1,   23, .83],
    ['snow',  47,  43,  32, 164,   -7,   3.2,   15,   27, .72],
    ['snow',  84,  87,  18, 153,    6,   4.3,   21,   24, .92],
    ['snow', 119,  49,  19, 147,   -7,   2.9,    8,   29, .79],
    ['snow', 144,  79,  34, 169,    9,   4.6,   25,   26, .89],
    ['snow', 244,  59,  29, 153,    8,   3.6,    4,   24, .88],
    ['snow', 271,  85,  25, 149,   -9,   4.1,   13,   22, .85],
    ['snow', 309,  58,  33, 181,    7,   3.7,   28,   23, .79],
    ['snow', 340,  42,  20, 150,    6,   2.8,   19,   28, .74],
    ['snow', 360,  64,  27, 161,   -6,   3.8,    9,   21, .94],
  ]},
};

const steps=32;
const inputRange=Array.from({length:steps+1},(_,i)=>i/steps);
const ramp=value=>Math.min(1,Math.max(0,value));

function particlesFor(id, window, top=0) {
  if (!Object.hasOwn(artwork,id) || !(window.width>0 && window.height>0)) return null;
  const {ms,paths}=artwork[id];
  const {h,scale,compact}=drawingFrame(window);
  const sx=window.width*scale/400, sy=window.height*scale/h;
  const unit=Math.max(.7,Math.min(1.4,sx,sy));
  // Stay clear of the toolbar and the earliest possible line of type, even
  // when a second study action has consumed all the flexible space.
  const start=top+48;
  const minimum=start+Math.min(compact?82:155,window.height*.18);
  // On tall windows without a status bar (web, iPad), the flexible spacer
  // also keeps the river clear. Reserve the full two-action study layout.
  const free=window.height-590*Math.max(1,window.fontScale||1);
  const end=Math.max(minimum,Math.min(window.height*.29,free));
  const tracks=[];
  for (const [kind,x,y,dx,dy,drift,size,phase,life,alpha] of paths) {
    const width=size*unit;
    const height=kind==='wake'?Math.max(1,unit*1.5):width;
    const frames=inputRange.map((_,i)=>{
      const j=(i+phase)%steps;
      const t=ramp(j/life), wave=Math.sin(2*Math.PI*t);
      const splash=kind==='spray';
      const xx=window.width/2+(x-200+dx*t+(splash?0:drift*wave))*sx;
      const yy=(y+dy*t-(splash?4*drift*t*(1-t):0))*sy;
      // Both sides of the wrap are transparent. The invisible return trip
      // cannot flash across the illustration or interrupt a visible path.
      const margins=Math.min(yy-start-height/2,end-yy-height/2);
      const envelope=ramp(Math.min(t,1-t)*4)*ramp(margins/10);
      const glow=kind==='light'?.65+.35*Math.cos(t*4*Math.PI):1;
      const tilt=kind==='petal'?140*t+38*wave+phase*9:kind==='bloom'?-90*t:0;
      const stretch=kind==='wake'?.35+.65*Math.sin(t*Math.PI):
        kind==='petal'?.69+.31*Math.cos(4*Math.PI*t):1;
      return {x:xx-width/2,y:yy-height/2,opacity:alpha*envelope*glow,tilt,stretch};
    });
    if (frames.some(f=>f.opacity>0)) tracks.push({kind,width,height,frames});
  }
  return tracks.length?{ms,tracks,inputRange}:null;
}

module.exports={drawingFrame,particlesFor};
