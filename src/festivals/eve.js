'use strict';
// In through the paper lattice, then a table seen from above.
module.exports=function eve(p,dark){
  const {rect,line,dot,poly,ellipse,rand,mix,glow}=p;
  const {pick,sum,pi,cos,sin,arc,flower,branch,lamp,seed,shimmer}=require('./tradInk')(p,dark);
  const paper=pick('#fff0d7','#3e232d'),wood=pick('#a54229','#742335'),red=pick('#de4526','#a52235');
  const ink=pick('#65233a','#311b32'),gold='#ffbc52',light='#fff0b3',leaf='#4b8148';
  p.sky([[0,paper],[46,pick('#ffa465','#3a3158')],[83,pick('#ffc897','#8a435c')],[96,wood]]);
  require('./tradFlow')(p,dark,'eve');
  for(let i=0;i<10;i++){
    const x=i*23;
    poly([[x-12,81],[x+4,70-rand()*8],[x+20,81]],ink);rect(x-11,81,32,11,ink);
    for(let j=0;j<4;j++)rect(x-5+j*6,82,4,6,j%2?gold:wood);
  }
  for(let x=0;x<=200;x+=40){rect(x-2,40,4,53,ink);rect(x-2,40,1,50,gold);}
  rect(0,60,200,2,ink);rect(0,86,200,5,ink);rect(0,87,200,1,gold);
  for(let x=0;x<200;x+=20){
    rect(x+7,45,7,17,ink);rect(x+8,45,5,14,wood);
    line(x+2,54,x+10,60,ink);line(x+10,60,x+18,54,ink);
  }
  for(const x of [60,140]){
    poly([[x,51],[x+11,62],[x,73],[x-11,62]],red);
    flower(x,62,7,ink,gold,red,8);
  }
  branch(0,92,1,1,ink,red,'#ff9b63');lamp(20,74,11);lamp(179,71,12);
  const china=pick('#ffd49c','#c98264');
  function plate(x,y,w){
    ellipse(x,y+3,w,y<120?8:10,ink);ellipse(x,y,w,9,china);ellipse(x,y-1,w-2,7,light);
    arc(x,y-1,w-4,6,pi*.1,pi*.89,'#c57844');
  }
  for(const x of [55,148,24,177]){
    const y=x<30||x>170?126:106;
    plate(x,y,18);
    sum(20,()=>seed(x+rand()*22-11,y-5+rand()*7,2.8,wood,x<90?leaf:gold,x<90?'#bbe169':red));
  }
  plate(66,127,24);
  poly([[45,119],[56,124],[58,128],[45,130]],red);ellipse(69,125,16,5,wood);ellipse(71,124,14,4,gold);dot(81,124,ink);
  for(let i=-2;i<=2;i++)line(65+4*i,121,68+4*i,127,red);
  for(let i=0;i<3;i++)seed(150+i*8,122+i,6,ink,'#fe8d25',gold);
  // Copper chimney hotpot with handles.
  glow(100,94,42,31,gold,.56);
  ellipse(100,113,20,6,ink);rect(87,105,26,10,wood);
  ellipse(100,102,25,11,ink);ellipse(100,101,24,10,'#bc5f36');
  arc(99,100,23,9,0,pi,gold);
  for(const x of [74,126])arc(x,100,4,4,0,pi*2,ink);
  ellipse(100,97,25,8,gold);ellipse(100,97,22,6,'#99262c');
  sum(30,()=>ellipse(82+rand()*36,94+rand()*7,2,1,[light,leaf,gold][Math.floor(rand()*3)]));
  poly([[92,99],[96,79],[104,79],[108,99]],wood);poly([[94,99],[97,79],[100,79],[97,99]],gold);
  ellipse(100,79,5,2,gold);ellipse(100,79,4,1,ink);
  if(p.cue==='hotpot'){
    // Small boiling pockets break the surface on either side of the flue.
    for(let i=0;i<9;i++){
      const t=(p.time*2+i*.383)%1,x=100+(i%2?-1:1)*(10+i),y=95+i%4*2;
      if(t<.65)arc(x,y,1+t*2,1,pi,2*pi,light);
      else dot(x,y-(t-.65)*12,light);
    }
    const fire=.45+.22*Math.sin(p.time*pi*6)+.14*Math.cos(p.time*pi*10);
    glow(100,79,12,10,'#ff883e',fire);
    for(let j=0;j<3;j++){
      const t=(p.time+j/3)%1;
      glow(100+4*sin(6*t),78-t*26,2+t*6,5,light,(1-t)*.54);
    }
  }
  for(const [x,y] of [[13,368],[28,360],[8,346],[49,372],[43,351],[24,383]]){
    seed(x,y,13,ink,'#f7801d',gold);ellipse(x-1,y-5,9,6,'#ffb32b');
    poly([[x,y-8],[x+8,y-14],[x+15,y-14],[x+7,y-8]],leaf);
    dot(x,y-9,ink);line(x-7,y-8,x-4,y-9,light);
  }
  ellipse(180,379,47,31,china);ellipse(180,376,44,26,light);
  ellipse(180,376,39,22,china);ellipse(180,376,37,20,light);
  for(let j=0;j<2;j++)for(let i=0;i<4;i++)line(87,383+6*j+i,199,339+9*j+i,[ink,wood,gold,ink][i]);
  branch(188,425,-1,1.76,ink,red,gold);
  require('./tradFlow').expose(p,dark,paper,'eve');
};
