'use strict';

// Each strip is made of whole, transparent cells: width, height, poses.
const actors={fox:[40,21,16],carp:[30,40,8],lotus:[35,34,6],fly:[24,16,4],blossom:[13,13,8]};
for(const kind of ["skiff","wisp","leaf","butterfly","bat","plane","balloon","satellite","lantern","comet"])actors[kind]=[25,21,8];
const lanes={
  newyear:['skiff',350,4],eve:['wisp',352,5],lantern:['lantern',351,7],qingming:['skiff',358,4],
  qixi:['comet',353,9],double9:['leaf',353,14],solstice:['wisp',348,6],laba:['wisp',345,7],
  kitchen:['lantern',356,8],labor:['skiff',351,2],children:['balloon',355,9],national:['lantern',350,6],
  teachers:['leaf',348,9],youth:['plane',350,9],arbor:['butterfly',350,6],valentine:['blossom',352,9],
  women:['satellite',346,7],mother:['butterfly',352,7],father:['skiff',352,5],
  halloween:['bat',346,7],easter:['butterfly',350,6],thanks:['leaf',347,12],
};
const turn=Math.PI*2;
const wave=t=>Math.sin(turn*t);
const smooth=t=>t*t*(3-2*t);
// Keep a little momentum before landing. A full smoothstep would make
// the paws run in place at either end of the path.
const dash=t=>t-.32*wave(t)/turn;
const listen=[8,8,14,10,10,10,14,8,15];
const scent=[8,11,9,12,13,12,9,12,13,9,11,8,14,10,10,15];
const foxStride=[0,-1,-2,-2,-1,0,1,1];
function fox(i){
  // Keep the paws in the lane between the controls. The fox sniffs, runs,
  // then starts another pass only after the tail is completely offscreen.
  const stride=j=>foxStride[j%8];
  if(i<9)return [151,352,listen[i]];
  if(i<35)return [151-87*dash((i-9)/26),352+stride(i-9),(i-9)%8];
  if(i<51)return [64,352,scent[i-35]];
  if(i<73)return [64-90*dash((i-51)/22),352+stride(i-51),(i-51)%8];
  if(i<76)return [-26,352,0,0];
  const t=(i-76)/20;
  return [226-75*(t+.32*t*(1-t)),352+stride(i-76),(i-76)%8,i===76?0:1];
}
function foregroundFor(id,frame,inputRange){
  const list=[];
  // Frames carry position, pose, opacity and orientation. Translation is
  // continuous; the strip advances by a full cell on each pixel clock tick.
  function add(kind,scale,pose){
    const [width,height,count]=actors[kind];
    const frames=inputRange.map((t,k)=>{
      const i=k%(inputRange.length-1);
      const [x,y,cell,opacity=1,angle=0]=pose(i,i/(inputRange.length-1));
      return {x:frame.x+(x-width*scale/2)*frame.unit,
        y:frame.y+(y-height*scale/2)*frame.unitY,cell,opacity,
        angle:kind==='carp'&&t===1?-360:angle};
    });
    list.push({kind,count,width:width*scale*frame.unit,height:height*scale*frame.unitY,frames});
  }
  if(id==='christmas')add('fox',.88,fox);
  if(id==='moon'){
    // Swim into each turn, rotating with the tangent of the oval. Keep
    // the fish near the right bank, out of the centre of the reading area.
    add('carp',.84,(i,t)=>{
      const a=turn*t;
      const heading=Math.atan2(-9*Math.sin(a),32*Math.cos(a))*180/Math.PI;
      return [176+9*Math.cos(a),205-32*Math.sin(a),i%8,.65+.11*wave(2*t),
        (t>.5?heading-360:heading)+3*wave(i/8)];
    });
    for(const [x,y,scale,offset,drift] of [[23,353,.52,0,13],[56,355,1,5,21],[90,358,.71,11,26]]){
      add('lotus',scale,(i,t)=>[x+drift*wave(t+offset/96),y+.95*wave(3*t+offset/16),
        Math.floor((i+offset)/2)%6,.94+.05*wave(t*4+offset/12),3*wave(3*t+offset/16)]);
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
      if(lift)return [41+26*t+4*wave(2*t),y+12-30*t,cell,fade,4*wave(2*t)];
      if(kind==='leaf'||kind==='blossom')return [30+112*t+7*wave(2*t),y-14+27*t+3*wave(3*t),cell,fade,14*wave(2*t)];
      const boat=kind==='skiff';
      const x=id==='labor'?102+50*t:boat?54+92*t:12+176*t;
      const angle=boat?3*wave(3*t+.25):kind==='butterfly'||kind==='bat'?9*wave(3*t):0;
      return [x,y+dy*wave(boat?t*3:t*1.5)+wave(t*5),cell,fade,angle];
    });
  }
  return list;
}
module.exports={actors,foregroundFor,fox,foxStride};
