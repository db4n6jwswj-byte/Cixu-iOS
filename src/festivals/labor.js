'use strict';

module.exports=(p,dark)=>{
  const {sky,rect,line,dot,ellipse,glow,poly,mix,C,R,cream,sun,stars,cloud,skyLine,bird}=require('./civicInk')(p,dark);
  const steel=C('#28435e','#162542'),bar=C('#52657d','#385170'),gold=C('#ffbd47','#fbab48');
  const red=C('#eb5335','#cf573d'),teal=C('#1e9291','#26778a'),light=C('#f6f9ed','#a2bdcd');
  sky([[0,C('#cff3ed','#163343')],[47,C('#59bfd2','#21416a')],[93,C('#ffe394','#fa8560')],[118,C('#ffb267','#8f4771')]]);
  if(dark)stars(54);
  glow(152,82,57,47,'#ffbe5c',.84);ellipse(152,82,14,14,'#fff2aa');
  for(const [x,y,w] of [[8,62,41],[72,75,44],[134,92,53],[116,52,58],[172,70,34]]){
    cloud(x,y,w,C('#fff9d5','#bd7083'),C('#ffc789','#724574'));
  }
  for(const [x,y] of [[125,69],[136,65],[146,70],[102,56]])bird(x,y,steel);
  skyLine(117,17,C('#997582','#543959'),C('#c8896b','#965462'),sun);
  for(const x of [91,114,181,191]){
    const h=7+R(16);
    rect(x,105-h,3,h+7,bar);rect(x,105-h,3,2,red);
    line(x-4,93,x+12,90,bar);line(x,105-h,x+12,90,bar);
  }
  function container(x,y,w,h,c){
    rect(x,y,w,h,steel);rect(x+1,y+1,w-2,h-2,c);
    rect(x+1,y+1,w-2,1,mix(c,cream,.5));
    for(let i=3;i<w-2;i+=3)rect(x+i,y+2,1,h-3,mix(c,steel,.4));
    rect(x+w-5,y+3,3,2,light);
  }
  // Ship-to-shore gantry crane, truss and spreader cables.
  for(const x of [17,39]){
    line(x+3,67,x,115,steel);rect(x,68,4,49,red);rect(x,69,1,44,gold);
    rect(x-2,112,8,6,steel);
  }
  for(let i=0;i<2;i++){
    line(20,73+i,39,94+i,steel);line(39,73+i,20,94+i,steel);
  }
  for(let x=19;x<40;x+=18){
    rect(x,46,3,23,steel);rect(x,46,1,21,gold);rect(x,45,3,1,red);
    line(x+1,46,0,66,steel);line(x+1,46,x===19?56:91,66,steel);
  }
  rect(0,65,92,1,steel);rect(0,69,92,3,steel);rect(0,69,91,1,gold);
  for(let x=0;x<90;x+=6){line(x,65,x+3,69,bar);line(x+3,69,x+6,65,bar);}
  rect(22,70,14,8,steel);rect(23,71,10,4,teal);line(23,73,29,71,light);
  const lifting=p.cue==='crane',phase=p.time*2*Math.PI;
  const trolley=lifting?Math.round(10*Math.sin(phase)):0;
  const load=lifting?Math.round(10*Math.sin(phase-.15)):0;
  const level=lifting?Math.round(85-6*Math.cos(2*phase)):83;
  rect(64+trolley,70,8,4,steel);rect(65+trolley,71,6,2,red);
  for(let x of [58,78])line(68+trolley,74,x+load,level,steel);
  container(54+load,level,29,11,gold);
  for(let j=0;j<3;j++)for(let i=-1;i<2;i++){
    if(i===1&&!j)continue;
    container(i*19-3,94+j*8,20,9,[red,teal,gold][(i+j+2)%3]);
  }
  // Freighter with bridge, signal mast and a red antifouling stripe.
  rect(0,116,49,8,steel);rect(0,115,49,1,gold);
  rect(138,92,25,23,light);rect(139,84,8,9,red);rect(139,84,8,3,steel);
  rect(134,91,32,2,steel);rect(154,77,1,15,steel);rect(149,82,10,1,steel);
  for(let i=0;i<6;i++)rect(139+4*i,94,3,2,steel);
  for(let i=0;i<7;i++){
    const x=61+i*15;
    if(i>1&&i<5)container(x,97,16,8,[teal,red,teal,gold,red][i]);
    container(x,104,16,8,[red,teal,gold,light,teal,red,gold][i]);
  }
  poly([[49,109],[74,109],[77,112],[174,112],[171,123],[64,123]],steel);
  rect(65,120,107,3,red);rect(77,112,97,1,light);
  for(let i=0;i<11;i++)dot(91+i*7,116,cream);
  require('./civicFlow')(p,dark,'labor');
  for(let i=0;i<56;i++)rect(138+R(22),123+R(18),2+R(8),1,R(2)?gold:cream);
  // The right quay draws forward from the stern. Each fender, rail and
  // reflected warning light gets larger as it approaches the deck.
  const wall=mix(steel,teal,.36),trim=mix(gold,teal,.22);
  const boundary=y=>181+(y-123)*.108+2*Math.sin((y-123)*.049);
  for(let y=123;y<367;y++){
    const x=boundary(y);
    rect(x,y,201-x,1,wall);
    rect(x+4,y,201-x,1,bar);dot(x+4,y,trim);
    if(y%8===0)rect(x,y,201-x,1,steel);
    if(R(2))rect(x-5-R(8),y,1+R(7),1,mix(wall,teal,.7));
  }
  for(const [y,w] of [[134,3],[151,4],[172,5],[201,7],[232,8],[281,10],[325,13]]){
    const x=boundary(y)-w*.31;
    const h=9+3*w;
    ellipse(x,y+1,w+3,w*.55,wall);
    rect(x-w,y-h,w*2,h,steel);rect(x-w+1,y-h,w*.5,h,bar);
    ellipse(x,y-h,w,w*.4,trim);
    for(let k=0;k<2;k++)rect(x-w,y-h+2+k*w,2*w,w*.5,k?red:light);
    glow(x-w+2,y-h,12,17,gold,.47);
    for(let j=0;j<12;j++)rect(x-w-R(8),y+R(h),2+R(w),1,mix(wall,j%2?trim:teal,.7));
  }
  // Catenaries from the mooring posts to the bollards.
  for(const [start,end,h] of [[221,363,23],[271,383,13]]){
    const u=start===221?35:153;
    for(let x=u;x<=200;x++){
      const t=(x-u)/(200-u),y=end+(start-end)*t+h*4*t*(1-t);
      if(x>boundary(start)-1)continue;
      dot(x,y,mix(wall,gold,.71));dot(x,y+1,mix(steel,teal,.28));
    }
  }
  // Deck edge and mooring lines.
  poly([[0,349],[200,383],[200,423],[0,423]],steel);
  for(let i=0;i<11;i++)line(0,349+8*i,200,383+8*i,i?bar:sun);
  for(let x=1;x<200;x+=18){
    const y=354+x*.17;poly([[x,y],[x+8,y+1],[x+4,y+7],[x-4,y+6]],gold);
  }
  for(const [x,y] of [[35,364],[153,386]]){
    ellipse(x,y+5,18,6,steel);rect(x-9,y-14,18,18,bar);rect(x-4,y-13,3,16,teal);
    ellipse(x,y-14,12,4,steel);ellipse(x,y-16,12,3,bar);rect(x-6,y-18,11,1,light);
    for(let i=0;i<4;i++){
      // Keep the foreground hawser by the quayside, under the ferry lane.
      line(x-6,y-4+i,199,y+(x===35?14:-32)+i,i?gold:steel);
      line(x-9,y-5+i,x+8,y-3+i,i===1?cream:gold);
    }
  }
};
