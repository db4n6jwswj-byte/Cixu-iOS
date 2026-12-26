'use strict';
// Lanterns on a canal. The goldfish is a ribbed silk kite lit from within.
module.exports=function lantern(p,dark){
  const {line,dot,ellipse,rect,poly,rand,mix,glow}=p;
  const {pick,sum,lamp,shimmer,gleam,arc,pi,path}=require('./tradInk')(p,dark);
  const paper=pick('#fff0df','#3b213d'),ink=pick('#592845','#1c1836'),water=pick('#87608e','#372448');
  const scarlet='#e4482d',gold='#ffbe45',fire='#fff1a4',crimson='#ac2343';
  p.sky([[0,paper],[47,pick('#e78576','#312058')],[98,pick('#ffd48a','#aa4263')],[122,water]]);
  require('./tradFlow')(p,dark,'lantern');
  ellipse(50,64,12,12,'#fff3b2');glow(50,64,34,35,gold,.4);
  for(let x=-8;x<220;x+=16){
    const y=81+rand()*15;
    rect(x-6,y,17,114-y,ink);rect(x,y-3,6,5,crimson);
    poly([[x-10,y-2],[x-6,y],[x+2,y-5],[x+12,y-1],[x+10,y+2],[x-6,y+2]],ink);
    for(let j=0;j<3;j++)rect(x-4+4*j,y+3,3,6,rand()<.7?gold:scarlet);
    lamp(x,107,3);
  }
  for(let x=0;x<200;x++)dot(x,54-((x-63)/17)**2,ink);
  for(let i=1;i<17;i++){
    const x=i*12,y=54-((x-63)/17)**2;
    line(x,y-1,x,y+4,ink);lamp(x,y+6,i%2?2:4,i%2?crimson:scarlet);
  }
  // A dramatic forked tail. The drawn ribs repeat at a wider pitch on the fin.
  glow(118,83,64,49,gold,.32);
  for(const flip of [-1,1]){
    const v=(x,h)=>{
      const tail=p.cue==='carpLantern'?Math.max(0,(x-137)/42):0;
      return [x,84+h*flip+(tail?5*tail*Math.sin(2*pi*p.time-1.7*tail):0)];
    };
    poly([v(136,0),v(151,10),v(166,12),v(179,22),v(178,15),v(169,6),v(165,0)],crimson);
    poly([v(137,1),v(152,8),v(165,10),v(177,18),v(168,6),v(162,1)],'#ff7233');
    for(let j=0;j<3;j++)path([v(141,1),v(164,5+j*2),v(175,14+j*2)],gold);
    poly([v(98,17),v(110,25),v(119,25),v(130,29),v(129,23),v(140,23),v(134,11)],scarlet);
    for(let j=0;j<5;j++)line(...v(101+7*j,13),...v(110+6*j,24),gold);
  }
  ellipse(111,84,35,19,crimson);ellipse(110,83,33,18,scarlet);
  ellipse(108,84,30,16,'#ff8a31');ellipse(100,86,21,13,gold);
  for(let i=0;i<5;i++){
    const x=99+i*9;
    for(let k=-2;k<=2;k++){
      if(i>2&&Math.abs(k)===2)continue;
      arc(x+(k%2?4:0),83+6*k,5,3,-pi/2,pi/2,i%2?gold:scarlet);
    }
  }
  arc(92,83,10,15,-pi*.5,pi*.5,crimson);
  ellipse(88,80,6,6,fire);ellipse(87,80,4,4,ink);rect(86,78,2,2,fire);
  ellipse(76,86,3,1,crimson);poly([[101,87],[113,89],[122,98],[107,96]],crimson);
  line(102,89,117,95,gold);line(104,88,115,91,gold);
  for(let i=0;i<3;i++){
    const swing=p.cue==='carpLantern'?Math.round(2*Math.sin(2*pi*p.time-.5*i)):0;
    line(89+13*i,103,89+13*i+swing,110+i,fire);rect(88+13*i+swing,109+i,3,6,scarlet);
  }
  for(let i=0;i<7;i++)gleam(47+rand()*30,75+rand()*19,rand()*2,fire);
  for(const x of [12,191]){rect(x,43,3,90,ink);lamp(x,82,11);lamp(x,108,7);}
  shimmer(114,134,'#e66343',gold,53);
  for(const x of [22,43,89,123,166,196]){
    glow(x,375,15,45,scarlet,.42);
    sum(34,()=>rect(x-8+rand()*13,304+rand()*103,rand()*8,1,rand()<.3?gold:scarlet));
  }
  shimmer(230,417,water,ink,170);
  for(const [x,y,s] of [[14,378,11],[38,348,6],[178,370,10],[141,353,6],[92,391,9]]){
    glow(x,y,s*2,s*3,gold,.45);
    rect(x-s,y-s,s*2,s*2,scarlet);rect(x-s+1,y-s+1,s*2-2,s*2-2,gold);rect(x-s/3,y-s*.62,s*.66,s*1.4,fire);
    line(x-s-2,y+s,x+s+1,y+s,ink);
  }
  for(let i=0;i<3;i++)rect(0,401+i*4,200,3,i===1?crimson:ink);
  for(let i=1;i<200;i+=44){rect(i,392,6,32,ink);rect(i,393,6,1,gold);rect(i,396,6,2,'#cb6442');}
  require('./tradFlow').expose(p,dark,paper,'lantern');
};
