'use strict';

const {sceneFrame}=require('./festivalFrame');
const {foregroundFor,fox}=require('./festivalActors');

// Pixel sprites share the 200 x 424 grid of the painted scene. Samples are
// evaluated once per layout, never on the JS thread during an animation.
const ticks=96;
const inputRange=Array.from({length:ticks+1},(_,i)=>i/ticks);
const periods={spring:7680,dragon:6240,moon:9600,christmas:8640,
  newyear:7200,national:8640,eve:7800,laba:8300,lantern:9300,qingming:7440,
  solstice:9000,kitchen:6800,qixi:9600,double9:8200,valentine:9200,arbor:9350,
  women:10560,mother:9450,father:10600,children:7600,teachers:8900,youth:7200,
  labor:10100,easter:7600,thanks:8240,halloween:6880};
function editionMotion(id,emit){
  const light=(x,y,k=0,kind='light')=>emit(kind,5,5,x,y,k,18,2,.92);
  function shower(kind,n,dir=1){
    for(let i=0;i<n;i++){
      const wet=kind==='rain';
      emit(kind,wet?3:5,5,22+i*155/(n-1),51+i%3*5,(i*31)%96,wet?17:52,wet?4:1,.88,
        t=>[wet?-15*t:dir*(8*t+6*wave(t)),(wet?49:53)*t]);
    }
  }
  function birds(x,y){
    for(let i=0;i<3;i++)emit('swallow',8,4,x+11*i,y+i%2*6,i*4,71,1,.88,t=>[60*t,3*wave(t+i/6)-12*t]);
  }
  switch(id){
    case 'newyear':case 'national':{
      const city=id==='newyear';
      for(const [x,y,k] of [[city?53:47,city?75:63,2],[city?168:152,64,26]]){
        emit('flash',9,9,x,y,k,7,2,.96);emit('rays',19,19,x,y,k+2,10,2,.96);
        emit('crown',35,29,x,y,k+5,15,2,.94);emit('embers',35,29,x,y,k+12,14,2,.94,t=>[2*t,5*t]);
      }
      if(city)light(128,81);break;
    }
    case 'eve':case 'laba':case 'kitchen':{
      const x=id==='kitchen'?84:100,y=id==='kitchen'?67:id==='laba'?88:80;
      for(let i=0;i<4;i++)emit(id==='kitchen'?'wick':'mist',4,7,x+i*4-7,y,11*i,37,2,.73,
        t=>[4*wave(t+i/4),-(y-49)*t]);
      light(22,78,20);light(179,72,14);break;
    }
    case 'lantern':
      for(const [x,y,k] of [[23,76,6],[49,63,17],[81,57,28],[146,63,35],[188,78,40],[102,84,8],[139,80,17]])light(x,y,k);
      emit('ripple',15,3,113,114,3,33,2,.84,t=>[6*t,2*t]);break;
    case 'qingming':shower('rain',8);for(const x of [67,144])emit('ripple',15,3,x,107,x%31,19,3,.87);break;
    case 'qixi':case 'women':
      for(let j=0;j<6;j++)light(23+29*j,53+(j*31)%41,j*17);
      for(let j=0;j<2;j++)emit('streak',9,5,91+j*86,51,j*41,18,1,.94,t=>[-64*t,34*t]);break;
    case 'children':
      for(let i=0;i<8;i++)light(76+31*Math.sin(i*Math.PI/4),83-31*Math.cos(i*Math.PI/4),i*6);
      light(76,83,8);break;
    case 'solstice':shower('snow',8);light(136,92,3);break;
    case 'labor':case 'father':
      birds(id==='labor'?102:53,72);light(id==='labor'?146:27,id==='labor'?97:54);
      for(let j=0;j<4;j++)emit('wake',15,3,42+j*37,109+j%2*6,j*18,31,2,.79,t=>[-15*t,2*t]);break;
    case 'halloween':
      for(const [x,y,k] of [[91,82,2],[129,96,20],[110,86,31],[100,105,39]])light(x,y,k);
      for(let i=0;i<4;i++)emit('light',4,4,25+i*46,110,17*i,76,1,.88,t=>[5*wave(t),-36*t]);break;
    case 'valentine':
      for(let i=0;i<5;i++)emit('heart',7,6,26+i*36,102,i*17,55,1,.95,t=>[5*wave(t),-50*t]);
      light(103,96);break;
    case 'teachers':case 'youth':
      for(let i=0;i<4;i++)emit('sprig',6,5,145+i*11,52,i*22,62,1,.93,t=>[8*wave(t)-13*t,58*t]);
      if(id==='youth')birds(12,69);else for(let i=0;i<4;i++)light(22+i*23,64+19*(i%2),i*11);break;
    case 'arbor':shower('rain',6);light(129,73,28);break;
    case 'double9':case 'thanks':shower('sprig',6,-1);birds(44,67);break;
    case 'mother':case 'easter':shower(id==='mother'?'petal':'bloom',5);light(76,82,3);light(101,72,18);break;
  }
  // Continue the horizon animation along the margins. These small,
  // low-opacity details share the existing clock and miss the text column.
  const drifting=({qingming:'ripple',newyear:'ripple',father:'wake',labor:'wake',lantern:'ripple',
    solstice:'frost',double9:'sprig',teachers:'sprig',thanks:'sprig',youth:'sprig',valentine:'petal',
    mother:'petal',eve:'petal',national:'petal',arbor:'bloom',easter:'bloom'})[id]||'light';
  for(const [x,y,k] of [[11,161,9],[189,241,52]]){
    const water=drifting==='ripple'||drifting==='wake';
    if(water)emit(drifting,12,3,x,y,k,28,2,.36,t=>[x<100?5*t:-5*t,4*t],true);
    else if(drifting==='light')emit('light',4,4,x,y,k,28,2,.53,t=>[3*wave(t),-6*t],true);
    else emit(drifting,4,4,x,y,k,77,1,.56,t=>[5*wave(1.6*t),54*t],true);
  }
  const water=['qingming','lantern','newyear','labor','father'].includes(id);
  const mote=water?'ripple':({kitchen:'wick',eve:'bloom',solstice:'snow',valentine:'heart',teachers:'sprig',
    double9:'sprig',thanks:'sprig',mother:'petal',national:'petal',arbor:'bloom',women:'glint',qixi:'glint'})[id]||'light';
  for(let j=0;j<5;j++){
    const x=id==='kitchen'?91+j*11:18+j*40;
    emit(mote,water?15:5,water?3:5,x,342+(j*17)%38,j*17,water?32:60,water?2:1,.81,
      t=>water?[6*t,2*t]:[3*wave(t)+7*t,(mote==='snow'||mote==='sprig'||mote==='petal'?21:-16)*t],true);
  }
}
const wave=t=>Math.sin(t*2*Math.PI);
const ramp=t=>Math.min(1,Math.max(0,t));

function particlesFor(id,window,top=0) {
  if (!Object.hasOwn(periods,id)||!(window.width>0&&window.height>0))return null;
  const frame=sceneFrame(window,top);
  const {unit,unitY}=frame;
  const tracks=[];
  const near=[];

  // Coordinates are pixel centres. An idle interval with zero opacity on
  // both ends hides the return to the original position between repetitions.
  function emit(kind,w,h,x,y,start,life,repeats,brightness,path=null,foreground=false) {
    const width=w*unit,height=h*unitY;
    const interval=ticks/repeats;
    const frames=inputRange.map((_,i)=>{
      const age=(i+ticks-start)%interval;
      const t=ramp(age/life);
      const [dx,dy]=path?path(t):[0,0];
      const left=frame.x+Math.round(x-(w-1)/2+dx)*unit;
      const upper=frame.y+Math.round(y-(h-1)/2+dy)*unitY;
      const visible=foreground ? left>=0&&left+width<=window.width&&upper+height<=window.height :
        upper>=top+48&&upper+height<=Math.min(window.height,frame.cutoff)+.001;
      const envelope=kind==='paw'?ramp(age)*ramp((1-t)*1.7):
        path?ramp(Math.min(t,1-t)*6):ramp(t*4)*ramp((1-t)*1.6);
      return {x:left,y:upper,opacity:visible?brightness*envelope:0};
    });
    if(frames.some(f=>f.opacity>0))(foreground?near:tracks).push({kind,width,height,frames});
  }
  if(id==='spring') {
    // A wick rises from the gate, then the core, spokes and cooling embers
    // turn on in sequence. The two smaller bursts answer on alternate beats.
    emit('wick',3,7,91,74,42,10,2,.96,t=>[0,-21*t]);
    emit('flash',9,9,91,53,3,7,2,.98);
    emit('rays',19,19,91,54,5,10,2,.98);
    emit('crown',35,29,91,59,8,13,2,.97);
    emit('embers',35,29,91,59,13,14,2,.91,t=>[t,5*t]);
    emit('flash',9,9,114,65,18,7,2,.96);
    emit('ring',17,17,114,66,21,11,2,.95);
    emit('ring',17,17,62,69,34,13,2,.96);
    emit('petal',5,4,40,58,18,56,1,.96,t=>[29*t+6*wave(t),41*t]);
    emit('petal',5,4,18,64,70,51,1,.88,t=>[18*t-4*wave(t),34*t]);
    for(const [x,y,start] of [[195,215,11],[6,277,37],[40,328,5],[157,367,29]]){
      emit('light',5,5,x,y,start,16,2,.64,null,true);
    }
  } else if(id==='dragon') {
    // Each stroke starts on a blade. Leading drops and a low spray travel
    // against the boat while foam lingers on the surface a little longer.
    for(const [x,phase] of [[38,3],[60,5],[82,7],[104,9]]) {
      emit('spray',10,5,x,112,phase,11,4,.98,t=>[-10*t,-30*t*(1-t)+t]);
      emit('wake',18,3,x,114,phase+4,17,4,.97,t=>[-15*t,2*t]);
    }
    emit('foam',15,5,165,104,15,13,4,.94,t=>[-12*t,3*t-12*t*(1-t)]);
    emit('glint',7,7,110,115,17,10,3,.98);
    for(const [x,y,start] of [[78,156,12],[22,277,7],[148,346,27],[54,372,10]]){
      emit('ripple',15,3,x,y,start,30,2,.65,t=>[7*t,3*t],true);
    }
  } else if(id==='moon') {
    // Each petal settles on the lake, briefly splitting the moon's reflection.
    for(const [x,y,dx,phase,life,sway] of [[71,58,44,8,51,5],[58,67,38,52,49,-6],[43,56,41,80,61,5]]) {
      emit('bloom',5,5,x,y,phase,life,1,.97,t=>[dx*t+sway*wave(t), (110-y)*t]);
      emit('ripple',15,3,x+dx,111,(phase+life-4)%ticks,15,1,.96,t=>[-2*t,2*t]);
    }
    emit('glint',7,7,129,114,11,12,3,.97);
    emit('glint',7,7,135,108,27,13,3,.93);
    emit('light',5,5,88,81,86,35,2,.95,t=>[4*wave(t),-21*t]);
    emit('light',5,5,152,94,17,28,2,.88,t=>[-4*wave(t),-19*t]);
    emit('ripple',15,3,170,186,21,25,1,.72,t=>[3*t,3*t],true);
    emit('ripple',15,3,163,244,70,25,1,.72,t=>[-3*t,3*t],true);
  } else if(id!=='christmas'){
    editionMotion(id,emit);
  } else {
    // Leave a small impression on contact. These are world coordinates:
    // when the fox stops to sniff, the marks stay put and gradually fill in.
    for(const phase of [9,15,23,31,51,57,65,84,90]){
      const [x,y,cell]=fox(phase);
      const land=x+(cell===0?-9:8);
      emit('paw',7,3,land,359,phase,28,1,.86,null,true);
      if(cell===6)emit('frost',3,3,land+2,y+5,phase,7,1,.85,t=>[6*t,-19*t*(1-t)],true);
    }
    for(const phase of [0,45]){
      const [x,y]=fox(phase);
      emit('breath',7,4,x-16,y-1,phase,10,1,.56,t=>[-9*t,-7*t*t],true);
    }
    // Distant flurries share a single path per depth plane. Keep the
    // centre of the reading line clear even at the smallest text scale.
    for(const [x,phase,dy] of [[33,8,60],[152,37,46],[95,67,54]])
      emit('flurry',56,42,x,151,phase,84,1,.72,t=>[7*wave(t)+6*t,dy*t],true);
    // Foreground flakes fall faster than the distant flecks. One pulse
    // runs down the tree from the star through four garlands of bulbs.
    for(const [x,phase,life,dx,size] of [[9,3,63,9,5],[28,55,78,-6,3],[65,80,58,11,5],
      [86,29,75,-8,3],[105,1,57,8,5],[128,48,79,12,3],[160,79,65,8,5],[188,28,76,-9,3]]) {
      emit(size===5?'snow':'frost',size,size,x,48,phase,life,1,.96,t=>[dx*t+4*wave(t),70*t]);
    }
    emit('star',15,15,51,53,2,19,3,.97);
    emit('bulbsA',33,39,51,85,9,14,3,.96);
    emit('bulbsB',33,39,51,85,17,16,3,.97);
    for(const [x,y,phase] of [[16,152,32],[182,179,69],[9,284,78],[125,338,20],[190,290,1]]){
      emit('frost',3,3,x,y,phase,69,1,.84,t=>[4*wave(t)+3*t,52*t],true);
    }
  }
  return {ms:periods[id],tracks,near,inputRange,actors:foregroundFor(id,frame,inputRange)};
}

// RN Animated interpolates linearly. Keep the old integral position until
// just before each tick. Only changes need native nodes, fixed lights need
// none for their position. Opacity still blooms naturally between ticks.
function pixelField(clock,frames,key) {
  const xs=[0],ys=[frames[0][key]];
  for(let i=1;i<frames.length;i++) {
    const v=frames[i][key];
    if(ys[ys.length-1]===v)continue;
    xs.push((i-.0001)/ticks,i/ticks);
    ys.push(frames[i-1][key],v);
  }
  if(xs.length===1)return ys[0];
  return clock.interpolate({inputRange:xs,outputRange:ys,extrapolate:'clamp'});
}

// Both axes must advance on the same tick, including a row wrap. Each
// frame carries a transparent gutter to isolate adjacent cells at 3x.
function filmLayout({x,y,w,h,count,repeats,cols},window,top){
  const grid=sceneFrame(window,top);
  const width=w*grid.unit,height=h*grid.unitY;
  const frames=inputRange.map((_,i)=>{
    const cell=Math.floor(i*count*repeats/ticks)%count;
    return {x:-(cell%cols)*width,y:-Math.floor(cell/cols)*height};
  });
  return {box:{left:x*grid.unit,top:y*grid.unitY,width,height},frames,
    sheet:{width:width*cols,height:height*Math.ceil(count/cols)}};
}
module.exports={particlesFor,pixelField,filmLayout};
