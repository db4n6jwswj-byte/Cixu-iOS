'use strict';
// Paper cutting and stove candy in the kitchen window.
module.exports=function kitchen(p,dark){
  const {line,dot,ellipse,poly,rect,rand,glow,mix}=p;
  const {pick,sum,arc,tau,pi,cos,sin,path,flower,seed,lamp}=require('./tradInk')(p,dark);
  const paper=pick('#fff0d5','#3a252b'),wood=pick('#ae5130','#6e3431'),ink=pick('#752331','#311a2a');
  const red=pick('#c82225','#d43121'),light='#fff0ac',gold='#ffbb53',fire='#ff6121';
  p.sky([[0,paper],[47,pick('#ffb655','#bd593a')],[81,light],[96,wood]]);
  require('./tradFlow')(p,dark,'kitchen');
  rect(24,45,3,50,wood);rect(174,45,3,50,wood);rect(0,65,200,3,wood);rect(0,85,200,6,ink);rect(0,88,200,1,gold);
  for(const x of [0,177]){
    for(let i=0;i<4;i++)rect(x+5*i,45,1,44,ink);
    lamp(x+10,60,9,red);
  }
  function cut(x,y,r){
    const diamond=(a,c)=>poly([[x,y-a],[x+a,y],[x,y+a],[x-a,y]],c);
    diamond(r,red);diamond(r-2,light);diamond(r-3,red);
    for(let i=0;i<8;i++){
      const a=tau*i/8,d=r*(i%2?.37:.55);
      const v=(u,h)=>[x+cos(a)*u-sin(a)*h,y+sin(a)*u+cos(a)*h];
      poly([v(.23*r,0),v(d,-r/12),v(d*1.22,0),v(d,r/12)],light);
      dot(...v(d,0),red);
    }
    flower(x,y,r*.21,light,light,red,8);
  }
  cut(122,66,24);cut(45,66,15);cut(155,72,11);
  // Little oil lamp and brass stand.
  glow(84,68,33,30,light,.87);
  ellipse(84,100,14,3,ink);rect(81,82,6,19,ink);rect(82,82,2,18,gold);
  ellipse(84,80,13,5,ink);ellipse(84,78,14,3,gold);
  ellipse(84,78,12,2,wood);rect(84,72,1,7,ink);
  const breath=p.cue==='wick'?Math.sin(2*Math.PI*p.time)+.5*Math.cos(6*Math.PI*p.time):0;
  poly([[84,75],[79,70],[80+breath,66],[85+3*breath,56+breath*3],[85+breath,64],[89,68],[88,72]],fire);
  if(p.cue==='wick')glow(84,68,19,14,gold,.2-.1*breath);
  ellipse(84,70,3,4,gold);ellipse(84,71,2,3,light);
  // Folded strips and open scissors.
  poly([[3,95],[37,92],[85,117],[35,130]],red);
  for(let i=0;i<4;i++)flower(18+12*i,101+i*5,5,light,light,red);
  for(const abc of [[18,114,70,97],[25,123,62,92]]){
    const [x,y,a,b]=abc;
    for(let i=0;i<3;i++)arc(x,y,7-i,4-i,0,tau,ink);
    line(x+7,y-1,40,109,ink);poly([[38,109],[a,b],[41,111]],'#9a9b8d');line(41,111,a,b,ink);
  }
  ellipse(40,109,1,1,gold);
  ellipse(145,116,46,14,ink);ellipse(145,114,44,13,gold);ellipse(145,112,42,13,wood);
  for(let j=0;j<3;j++)for(let i=0;i<4+j;i++){
    const x=118+i*13+(2-j)*6,y=95+j*9;
    ellipse(x,y,8,7,ink);
    for(let k=-2;k<3;k++)ellipse(x+k*2.7,y-1,2,7-k*k*.5,k%2?gold:light);
    rect(x-2,y-9,4,2,ink);
  }
  ellipse(111,395,46,38,ink);rect(65,395,93,29,ink);ellipse(111,399,41,38,'#551626');
  glow(112,380,51,67,fire,.8);
  for(let i=0;i<9;i++){
    const x=82+i*7,y=361+Math.abs(i-4)*5+rand()*14;
    for(let j=0;j<3;j++)poly([[x-7,405],[x-6,y+16+j*5],[x,y+j*8],[x+7,y+18+j*4],[x+9,411]], [fire,gold,light][j]);
  }
  for(let i=0;i<4;i++){
    for(let j=0;j<6;j++)line(77,399+6*i+j,144,415-6*i+j,j===0?gold:ink);
  }
  for(let i=0;i<38;i++)rect(89+rand()*48,336+rand()*36,1,2,rand()<.5?fire:gold);
  require('./tradFlow').expose(p,dark,paper,'kitchen');
};
