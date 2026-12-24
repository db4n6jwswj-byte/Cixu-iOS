'use strict';

module.exports=(p,dark)=>{
  const {sky,rect,line,dot,ellipse,glow,poly,mix,C,R,cream,sun,stars,clock,leaves}=require('./civicInk')(p,dark);
  const bricks=C('#cc6343','#914337'),brick2=C('#a74d45','#723638'),linework=C('#6c3945','#392339');
  const rim=C('#fbe2af','#ed9d63'),glass=C('#3e7789','#315871'),lights=C('#b1e1d5','#ffcf74');
  const leaf=dark?['#173340','#19504b','#417a5c','#78a463']:['#267360','#399151','#99c952','#d7e86c'];
  sky([[0,C('#f6e9c5','#102d40')],[44,C('#75ccea','#234a73')],[112,C('#fffbd7','#ef9761')],[158,C('#fff7d6','#293a40')],[259,C('#fffbed','#202d38')],[355,C('#c8dfb4','#28504c')],[424,C('#88ac7a','#143846')]]);
  require('./civicFlow')(p,dark,'youth');
  if(dark)stars(80);
  glow(63,77,77,46,sun,.8);
  rect(20,84,153,41,bricks);rect(19,81,155,4,linework);rect(20,82,153,2,rim);
  for(let i=0;i<500;i++){
    let u=R(153)+20,v=R(39)+86;rect(u,v,2+R(3),1,mix(bricks,brick2,.7));
  }
  for(let j=0;j<3;j++)for(let i=0;i<15;i++){
    const x=23+i*10,y=88+j*12;
    rect(x,y,6,9,linework);rect(x+1,y+1,4,7,glass);rect(x+1,y+1,3,3,R(4)?lights:rim);
    rect(x-1,y+8,8,1,rim);
    if(j===1)rect(x-2,y+10,10,1,brick2);
  }
  // Recessed colonnade and clock tower rising above the plane trees.
  rect(79,60,33,47,linework);rect(80,61,31,41,bricks);
  rect(84,51,23,11,brick2);
  for(let x=85;x<107;x+=5){rect(x,53,3,6,linework);rect(x,54,1,5,rim);}
  poly([[80,52],[95,42],[110,52]],linework);rect(82,52,27,1,rim);
  rect(94,36,2,10,linework);dot(95,35,sun);
  for(const x of [79,83,106,110])rect(x,61,2,42,rim);
  for(let y of [59,80,96]){rect(77,y,37,3,linework);rect(77,y,37,1,rim);}
  clock(95,70,7,linework);
  for(let x=87;x<104;x+=7){rect(x,85,4,10,linework);rect(x+1,85,2,7,lights);}
  rect(67,98,57,25,brick2);rect(66,98,59,3,linework);rect(65,97,61,2,rim);
  for(let x=71;x<=119;x+=12){
    ellipse(x,108,5,5,linework);rect(x-5,108,11,15,linework);
    rect(x-3,108,7,14,glass);rect(x-3,106,7,3,lights);line(x,109,x,122,linework);
    rect(x-6,108,1,15,rim);
  }
  rect(19,123,152,2,rim);
  for(let y=125;y<=131;y+=2)rect(67-(y-125),y,57+2*(y-125),1,linework);
  for(const d of [-1,1]){
    const x=d===1?181:15;
    poly([[x-7,137],[x-3,62],[x+3,57],[x+6,137]],linework);
    line(x-2,113,x+1,83,bricks);
    for(let j=0;j<6;j++){
      const a=x-d*(j*9-14),v=55+R(20);
      line(x,93-j*2,a,v,linework);line(x+1,94-j*2,a,v+1,linework);
      leaves(a,v,13+R(9),10+R(8),leaf);
    }
    for(let j=0;j<4;j++)leaves(x-d*(j*11-9),120+R(8),13,10,leaf);
  }
  // The nearest trunks crop the path like the pair at the school doors.
  for(const [x,d,y] of [[199,-1,321],[0,1,355]]){
    const bark=mix(linework,leaf[0],.56);
    poly([[x,y],[x+19*d,y],[x+7*d,y-11],[x+5*d,y-76],[x-d*7,y-101]],bark);
    line(x+4*d,y-45,x+6*d,y-10,mix(leaf[3],bark,.7));
    for(let k=0;k<8;k++){
      const a=x+d*(k*5-4),b=y-94+R(32);
      line(x,y-49,a,b,bark);line(x,y-50,a,b-2,bark);
      leaves(a,b,9+R(12),7+R(15),leaf.map(col=>mix(col,p.pixels[b][x],.38)));
    }
    leaves(x,y,19,9,leaf);
  }
  // A breeze across the lawn lifts three paper aeroplanes.
  function plane(x,y,w){
    poly([[x,y],[x+w,y-w*.28],[x+w*.54,y+w*.21],[x+w*.37,y+w*.11]],'#fff9e8');
    poly([[x+w*.31,y+w*.055],[x+w*.93,y-w*.24],[x+w*.31,y+w*.24]],glass);
    poly([[x+w*.34,y+w*.07],[x+w,y-w*.28],[x+w*.63,y+w*.26]],cream);
  }
  plane(126,64,27);
  // Red banners light up the side wings.
  for(const x of [46,141]){
    line(x,65,x,82,linework);dot(x,64,sun);
    poly([[x+1,66],[x+5,65],[x+11,67],[x+16,66],[x+16,74],[x+11,75],[x+5,73],[x+1,74]],'#e64432');
    line(x+3,66,x+5,66,'#ff9873');line(x+11,74,x+15,73,'#b92931');
  }
  for(let i=0;i<38;i++)if(R(3))dot(81+i,357+7*Math.sin(i/12),cream);
  plane(117,354,49);plane(56,337,19);
  for(let x=0;x<200;x+=14)leaves(x,402+R(18),20,32,leaf);
  for(let i=0;i<160;i++){
    const x=R(200),y=361+R(62);
    const c=leaf[R(4)];
    line(x,y,x+5,y-7,c);rect(x+4,y-7,4,2,c);
    if(!R(5)){ellipse(x,y,3,2,cream);dot(x,y,sun);}
  }
};
