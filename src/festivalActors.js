'use strict';

// Each strip is made of whole, transparent cells: width, height, poses.
const actors={fox:[40,21,11],carp:[30,40,8],lotus:[35,34,6],fly:[24,16,4],blossom:[13,13,8]};
for(const kind of ["skiff","wisp","leaf","butterfly","bat","plane","balloon","satellite","lantern","comet"])actors[kind]=[25,21,8];
// The words and buttons of the home page cover everything below this row. What
// crosses the picture does so right above it. Steam stays with its dish.
const textRow=.53*424;
const lanes={
  newyear:['skiff',202,4],eve:['wisp',352,5],lantern:['lantern',203,7],qingming:['skiff',210,4],
  qixi:['comet',205,9],double9:['leaf',205,14],solstice:['wisp',348,6],laba:['wisp',345,7],
  kitchen:['lantern',201,8],labor:['skiff',203,2],children:['balloon',200,9],national:['lantern',202,6],
  teachers:['leaf',200,9],youth:['plane',202,9],arbor:['butterfly',202,6],valentine:['blossom',204,9],
  women:['satellite',198,7],mother:['butterfly',204,7],father:['skiff',204,5],
  halloween:['bat',198,7],easter:['butterfly',202,6],thanks:['leaf',199,12],
};
const turn=Math.PI*2;
const wave=t=>Math.sin(turn*t);
const smooth=t=>t*t*(3-2*t);
function fox(i){
  // The paws keep to the snow above the words, clear of the light behind them.
  // The fox sniffs, runs, then starts another pass only after the tail is
  // completely offscreen.
  if(i<9)return [151,197,i<4?8:10];
  if(i<35)return [151-87*(i-9)/26,197,(i-9)%8];
  if(i<51)return [64,197,i<38?8:i<46?9:10];
  if(i<73)return [64-90*(i-51)/22,197,(i-51)%8];
  if(i<76)return [-26,197,0,0];
  return [226-75*(i-76)/20,197,(i-76)%8,i===76?0:1];
}
function foregroundFor(id,frame,inputRange){
  const list=[];
  // Frames carry position, pose, opacity and orientation. Translation is
  // continuous; the strip advances by a full cell on each pixel clock tick.
  function add(kind,scale,pose,lifted=false){
    const [width,height,count]=actors[kind];
    const frames=inputRange.map((t,k)=>{
      const i=k%(inputRange.length-1);
      const [x,y,cell,opacity=1,angle=0]=pose(i,i/(inputRange.length-1));
      return {x:frame.x+(x-width*scale/2)*frame.unit,
        y:frame.y+(y-height*scale/2)*frame.unitY,cell,opacity,
        angle:kind==='carp'&&t===1?-360:angle};
    });
    list.push({kind,count,lifted,width:width*scale*frame.unit,height:height*scale*frame.unitY,frames});
  }
  if(id==='christmas')add('fox',.88,fox,true);
  if(id==='moon'){
    // Swim into each turn, rotating with the tangent of the oval. Keep
    // the fish near the right bank, out of the centre of the reading area.
    add('carp',.84,(i,t)=>{
      const a=turn*t;
      const heading=Math.atan2(-9*Math.sin(a),32*Math.cos(a))*180/Math.PI;
      return [176+9*Math.cos(a),205-32*Math.sin(a),i%8,.65+.11*wave(2*t),
        (t>.5?heading-360:heading)+3*wave(i/8)];
    });
    for(const [x,y,scale,offset,drift] of [[23,200,.52,0,13],[56,203,1,5,21],[90,206,.71,11,26]]){
      add('lotus',scale,(i,t)=>[x+drift*wave(t+offset/96),y+.95*wave(3*t+offset/16),
        Math.floor((i+offset)/2)%6,.94+.05*wave(t*4+offset/12)],true);
    }
  }
  if(id==='dragon'){
    add('fly',.86,(i,t)=>{
      const hover=.22*wave(5*t);
      const landing=Math.max(0,wave(t));
      return [186-20*landing+3*wave(t*2)+hover,317+42*wave(t)+3*wave(t*4),
        [0,1,2,3,0,2][i%6],.78];
    });
  }
  if(id==='spring'){
    for(const [x,y,dx,dy,offset,scale] of [[5,171,1,103,48,.61],[194,261,-2,99,0,.84],[66,334,25,74,27,.95]]){
      add('blossom',scale,i=>{
        const j=(i+offset)%96,t=Math.min(1,j/69);
        return [x+dx*t+5*wave(t*1.8),y+dy*(t*.6+smooth(t)*.4),
          Math.floor(Math.min(68,j)/3)%8,Math.max(0,Math.min(.84,j/9,(88-j)/20))];
      });
    }
  }
  if(lanes[id]){
    const [kind,y,dy]=lanes[id];
    const steam=kind==='wisp',lift=kind==='balloon'||kind==='lantern';
    const origin=({solstice:72,laba:154,eve:43})[id]||100;
    add(kind,steam?.85:kind==='blossom'?1.08:.86,(i,t)=>{
      const cell=Math.floor(i/(kind==='butterfly'||kind==='bat'?1:3))%8;
      const fade=Math.min(1,i/9,(95-i)/9);
      if(steam)return [origin+7*wave(t),y+10-18*t,cell,fade*.82];
      if(lift)return [41+26*t+4*wave(2*t),y+12-30*t,cell,fade];
      if(kind==='leaf'||kind==='blossom')return [30+112*t+7*wave(2*t),y-14+27*t+3*wave(3*t),cell,fade];
      const boat=kind==='skiff';
      const x=id==='labor'?102+50*t:boat?54+92*t:12+176*t;
      return [x,y+dy*wave(boat?t*3:t*1.5)+wave(t*5),cell,fade];
    },!steam);
  }
  return list;
}
module.exports={actors,foregroundFor,textRow};
