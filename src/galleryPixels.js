'use strict';

const {blend,contrast}=require('./glassPalette');

// Draw on a small integer grid. The background is static geometry; the
// two distant light planes animate independently of scroll and selection.
const landscapes=['lanterns','river','grove','snow','city','cape'];
const galleryRegion=(tab,shelf)=>tab==='play'?4:tab==='quiet'?5:Math.max(0,Math.min(3,shelf|0));
function galleryPixels(width,height,region){
  const unit=Math.max(3,Math.ceil(width/206),Math.ceil(height/460));
  const w=Math.ceil(width/unit),h=Math.ceil(height/unit);
  if(!w||!h)return null;
  const name=landscapes[region];
  const cells=new Uint8Array(w*h);
  let seed=1767+region*431;
  const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*(seed/4294967296));};
  const dot=(x,y,c)=>{if(x>=0&&y>=0&&x<w&&y<h)cells[y*w+x]=c;};
  function rect(x,y,a,b,c){
    const left=Math.max(0,x),right=Math.min(w,x+a);
    if(right<=left)return;
    for(let j=Math.max(0,y);j<Math.min(h,y+b);j++)cells.fill(c,j*w+left,j*w+right);
  }
  function oval(x,y,rx,ry,c){
    for(let j=-ry;j<=ry;j++){
      const span=Math.round(rx*Math.sqrt(1-(j/(ry+.3))**2));
      rect(x-span,y+j,span*2+1,1,c);
    }
  }
  const step=n=>Math.round(n/unit);
  const center=Math.floor(w/2);
  const moonX=center+Math.min(Math.floor(w*.223),step(118));
  const moonY=step(35),horizon=step(region>=4?108:135);
  const edge=x=>Math.min(x,w-1-x);
  const spark=(x,y,c)=>{rect(x-1,y,3,1,c);rect(x,y-1,1,3,c);};

  // A stepped sky, two banks of clouds and a break around the title.
  for(let band=0;band<4;band++){
    const top=step(12+band*25);
    rect(0,top,w,h-top,band+1);
    for(let x=0;x<w;x+=2){
      if(pick(3))rect(x,top-1,1+pick(4),1,band+1);
    }
  }
  for(let i=0;i<Math.ceil(w/15);i++){
    const x=pick(w),y=step(20)+pick(step(65));
    const r=4+pick(10);
    oval(x,y,r,1+pick(2),5);oval(x+2,y-2,Math.floor(r*.46),2,5);
    rect(x-r-3,y+1,r+4,1,6);rect(x+3,y+3,r,1,6);
  }
  oval(moonX,moonY,step(21),step(21),5);
  oval(moonX,moonY,step(16),step(16),7);
  oval(moonX,moonY,step(12),step(12),8);
  if(name==='snow'||name==='city')oval(moonX+2,moonY-2,step(10),step(10),5);
  rect(moonX-8,moonY+3,7,1,6);rect(moonX+2,moonY+4,8,1,6);
  for(let i=0;i<w/2;i++){
    const x=pick(w),y=1+pick(Math.max(2,step(73)));
    if(cells[y*w+x]<5)dot(x,y,9);
  }
  spark(center-Math.min(step(92),Math.floor(w*.245)),step(33),22);

  // Ridge lines fall away towards the centre, leaving room for the tabs.
  for(let i=0;i<3;i++){
    for(let x=0;x<w;x++){
      const d=Math.sin((x+region*8)*.14+i*2.2)*2.6+Math.cos(x*.32+i)*1.4;
      const base=horizon-step(48)+i*step(15);
      const y=Math.round(base+d-8*Math.cos(2*Math.PI*x/w));
      rect(x,y,1,h-y,10+i);
      if(pick(3)===1)dot(x,y-1,10+i);
    }
  }
  function pine(x,y,height){
    rect(x-1,y-height,2,height,13);
    for(let length=1;length<=height;length++){
      if(length>height-3)break;
      const half=Math.floor(length*.29)-(length%5===0?1:0);
      const j=y-height+length;
      rect(x-half,j,half*2+1,1,13);
      if(length%4!==0)rect(x-half,j,half+1,1,14);
      if(length%4===2)rect(x-half,j,Math.max(1,half),1,name==='snow'?6:15);
    }
  }
  function branch(left,top,len){
    const x=i=>left?i:w-1-i;
    for(let i=0;i<len;i++){
      const y=top+Math.floor(i*.38);
      dot(x(i),y,13);dot(x(i),y+1,13);
      if(i%4===0){
        oval(x(i),y-2,3,2,14);rect(x(i)-1,y-4,3,1,15);
        if(i>3)oval(x(i),y+2,2,1,14);
        if(i%8===4)dot(x(i),y-1,16);
      }
    }
  }
  function house(x,y,b,levels){
    rect(x,y-levels,b,levels,13);
    rect(x,y-levels,2,levels,14);
    for(let k=0;k<Math.ceil(b/2);k++){
      rect(x+k-1,y-levels-k,b+2-2*k,1,12);
      if(name==='snow')dot(x+k-1,y-levels-k,6);
    }
    for(let k=2;k<b-1;k+=3)rect(x+k,y-4,2,2,16);
    rect(x+b-2,y-levels-4,1,4,13);
  }
  function lantern(x,y,size){
    rect(x,0,1,y,14);
    rect(x-2,y-size,5,2,13);
    oval(x,y,size,size-1,17);
    oval(x,y,Math.max(1,size-2),size-1,16);
    rect(x-2,y+size-1,5,1,13);
    rect(x,y+size,1,4,16);
  }

  if(name==='city'){
    for(let x=0;x<w;x+=7){
      const y=horizon-6-pick(19),width=4+pick(5);
      rect(x,y,width,horizon-y,13);
      rect(x+1,y-2,width-2,2,14);
      rect(x,y,1,horizon-y,15);
      if(pick(2))rect(x+2,y-6,1,5,14);
      for(let row=y+2;row<horizon-2;row+=3)for(let i=2;i<width;i+=3)if(pick(4))dot(x+i,row,pick(3)?6:16);
    }
    rect(0,horizon-3,w,2,14);
    rect(center-12,horizon-6,25,3,6);
    for(let x=center-10;x<center+12;x+=4)rect(x,horizon-5,3,1,16);
  }else if(name==='cape'){
    const x=center-Math.floor(w*.19),y=horizon-19;
    for(let i=0;i<12;i++)rect(x-2-Math.floor(i/6),y+i,5+2*Math.floor(i/6),1,i%8<4?6:17);
    rect(x-3,y-1,7,1,13);rect(x-2,y-4,5,3,22);rect(x-3,y-5,7,1,13);rect(x-1,y-6,3,1,13);
    oval(x,horizon-5,18,6,13);oval(x-8,horizon-9,7,3,14);
  }else if(name==='lanterns'){
    for(let x=-8;x<w;x+=16)house(x,horizon-4,13,4+pick(4));
    lantern(4,16,4);lantern(w-5,24,4);
    lantern(Math.round(w*.29),11,3);lantern(w-16,10,2);
  }else if(name==='river'){
    for(let i=0;i<2;i++)for(let x=0;x<Math.min(22,w/5);x+=2){
      const X=i?w-x-1:x,top=pick(4),length=4+pick(22);
      rect(X,top,1,length,14);
      for(let y=top;y<top+length;y+=4)rect(X-1+pick(2),y,2,2,15);
    }
    for(let i=-23;i<=23;i++){
      const y=horizon-4-Math.floor(Math.sqrt(529-i*i)*.45);
      rect(center+i,y,1,2,13);dot(center+i,y-2,14);
      if(i%4===0)rect(center+i,y-3,1,3,14);
    }
  }else{
    for(let x=-2;x<w+9;x+=5)pine(x,horizon-3,6+pick(7)+Math.round(7*Math.cos(2*Math.PI*x/w)));
    if(name==='snow'){
      house(center+Math.round(w*.18),horizon-1,13,8);house(center-Math.round(w*.20),horizon-1,10,6);
    }else{
      branch(true,-1,Math.min(24,Math.ceil(w/6)));branch(false,-2,Math.min(19,Math.ceil(w/7)));
    }
    pine(3,horizon,29);pine(w-4,horizon-2,25);
  }

  const water=['river','cape','city'].includes(name);
  for(let y=horizon;y<h;y++){
    const bank=Math.min(w/2,(h-y)*.35);
    for(let x=0;x<w;x++){
      const d=edge(x);
      let code=water?18:19;
      const wave=3*Math.sin(x*.13+y*.04)+2*Math.cos(x*.09);
      if(y<horizon+5+wave)code=12;
      if(y>horizon+18+wave)code=19;
      if(y>horizon+38+wave)code=20;
      if(y>h-24+wave||d<9+wave)code=18;
      if(d<2+wave||d+5<bank*.18+wave||y>h-9+wave)code=13;
      dot(x,y,code);
    }
    if(water&&y%3===0)for(let j=0;j<4;j++)rect(pick(w),y,2+pick(7),1,pick(2)?14:6);
    if(!water&&y%3===0)for(let j=0;j<w/10;j++)rect(pick(w),y,1+pick(3),1,pick(2)?14:18);
  }
  // Unequal margins and small foreground details avoid a repeated tiled edge.
  for(let i=0;i<2;i++){
    const X=n=>i?w-1-n:n;
    for(let y=horizon+8+pick(10);y<h;y+=12+pick(18)){
      const x=1+pick(3);
      if(water){
        rect(X(x),y-3,1,7,24);rect(X(x),y-6,1,3,25);
        rect(X(x+2),y+1,1,4,23);dot(X(x+3),y,24);
        rect(X(4)-3,y+5,6,1,26);
      }else if(name==='snow'){
        pine(X(x),y,8+pick(8));dot(X(x),y-6,9);
      }else if(name==='lanterns'){
        oval(X(x),y,2,3,27);rect(X(x),y+3,1,3,25);rect(X(x)-1,y-1,3,1,25);
      }else{
        rect(X(x),y-2,1,6,23);rect(X(x+1),y+1,2,1,24);
        dot(X(x+2),y,24);
        if(pick(3)){spark(X(x),y-3,26);dot(X(x),y-3,25);}
        else{dot(X(x),y-2,24);dot(X(x-1),y-3,24);}
      }
    }
  }
  const paths={},lights=['',''];
  // Constrain high-contrast details to the outer gutters and open sky.
  // Paths are colour runs, not a native view for each pixel.
  function layer(c,y){
    if(c===7||c===8||c===22||c>=23)return 32;
    if(y>=horizon&&c<18)return 64;
    return 0;
  }
  for(let y=0;y<h;y++){
    for(let x=0;x<w;){
      const c=cells[y*w+x],start=x;
      while(x<w&&cells[y*w+x]===c)x++;
      const key=c+layer(c,y);
      paths[key]=(paths[key]||'')+'M'+start+' '+y+'h'+(x-start)+'v1H'+start+'Z';
    }
  }
  for(let i=0;i<Math.ceil(h/7);i++){
    const x=pick(2)?1+pick(3):w-2-pick(3),y=pick(h-5);
    lights[i%2]+='M'+x+' '+y+'h1v1h-1Z';
  }
  lights[0]+='M'+(moonX-7)+' '+(moonY-4)+'h1v1h-1Z';
  return {width:w*unit,height:h*unit,box:'0 0 '+w+' '+h,paths,lights};
}

function galleryPalette(t,region){
  const {dark,ink,muted,accent}=t;
  const paper=t.panel||t.paper;
  const sky=dark?['#5f3455','#165374','#155572','#37466e','#313362','#176482']:
    ['#ffb68f','#76c4ec','#74c9ea','#bfc4ee','#afa5ea','#76c8dd'];
  const canopy=dark?['#952744','#146268','#237956','#445584','#305891','#0b6964']:
    ['#b44445','#18816d','#448443','#548abb','#405a9c','#258c73'];
  const air=sky[region],leaf=canopy[region];
  const distant=blend(air,accent,.39),bright=dark?'#fff2b2':'#ffad48';
  const near=dark?blend(paper,'#041426',.56):blend(paper,leaf,.55);
  const c=[blend(paper,air,.18),blend(paper,air,.32),blend(paper,air,.49),
    blend(paper,distant,.31),blend(paper,distant,.48),
    blend(air,dark?'#c0e7e0':'#ffffff',.36),blend(air,dark?'#daffff':'#ffffff',.7),
    blend(air,bright,.47),bright,blend(air,ink,.66),blend(leaf,air,.7),blend(leaf,air,.36),
    blend(leaf,near,.52),near,leaf,blend(leaf,accent,.6),bright,'#f2805e',
    blend(paper,leaf,.17),blend(paper,leaf,.1),paper,paper,dark?'#fff6cd':'#ffbb49',
    leaf,blend(leaf,accent,.55),bright,blend(air,'#ffffff',.87),'#f47966'];
  const palette={};
  c.forEach((color,i)=>{
    const vivid=[6,8,9,15,16,17,22].includes(i);
    palette[i+32]=blend(paper,color,vivid?.84:i>=23?.52:.64);
    let alpha=i===20?0:i>=5&&i<=9?.4:i===16||i===17||i===22?.34:.72;
    // Text can move through every body row. Never lower its contrast below
    // the base theme's ratio or 4.5:1, whichever is lower.
    let candidate=blend(paper,color,alpha);
    const pass=fg=>contrast(candidate,fg)>=Math.min(4.5,contrast(paper,fg));
    while(alpha>0&&!(pass(ink)&&pass(muted)&&pass(accent))){
      alpha=Math.max(0,alpha-.06);
      candidate=blend(paper,color,alpha);
    }
    palette[i]=candidate;
    palette[i+64]=blend(paper,candidate,.25);
  });
  return palette;
}

module.exports={galleryRegion,galleryPixels,galleryPalette,landscapes};
