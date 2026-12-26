'use strict';
module.exports=function solstice(p,dark){
  const {rect,dot,poly,ellipse,line,rand}=p;
  const {pick,sum,lamp,cloud,ridge,arc,pi,shimmer}=require('./tradInk')(p,dark);
  const paper=pick('#eef9fc','#23334b'),snow=pick('#fffdf1','#bddeef'),blue=pick('#91b5cb','#45688e');
  const ink=pick('#38506c','#18213a'),wood=pick('#a66647','#6f4140'),warm='#ffbd5d',light='#fff4bf';
  p.sky([[0,paper],[49,blue],[105,pick('#f3bda5','#7c7390')],[118,snow]]);
  require('./tradFlow')(p,dark,'solstice');
  ellipse(43,74,15,15,'#fff3cd');p.glow(43,74,36,31,warm,.45);
  cloud(23,79,40,3,snow);
  for(let i=0;i<12;i++){
    const x=i*14,y=82+rand()*13;
    rect(x,y,17,116-y,blue);rect(x-2,y-3,21,4,snow);
    rect(x+7,y-9,4,8,blue);rect(x+3,y+5,4,5,warm);
    rect(x+11,y+5,4,5,ink);
  }
  for(let i=0;i<13;i++){
    const x=rand()*89,y=99+rand()*19,h=15+rand()*36;
    for(let k=1;k<5;k++){
      const u=y-h+k*h*.21;
      poly([[x-k*2,u],[x,u-h*.24],[x+k*2,u]],ink);
      poly([[x-k*2,u-1],[x,u-h*.24-1],[x+k,u-2]],snow);
    }
  }
  rect(85,66,115,54,ink);
  rect(85,73,115,44,wood);
  rect(97,79,94,28,ink);
  for(let i=0;i<6;i++){
    const x=99+i*15;
    rect(x,80,13,26,warm);rect(x,92,13,14,light);rect(x,87,13,1,wood);
  }
  p.glow(141,96,62,30,warm,.53);
  // Steamer baskets and the cook's silhouette.
  for(let i=0;i<4;i++){rect(102,89+4*i,15,5,wood);rect(102,90+4*i,15,1,ink);}
  ellipse(137,92,4,5,wood);ellipse(137,103,8,5,wood);rect(132,86,10,4,snow);
  const ladle=p.cue==='supper'?Math.round(4*Math.sin(p.time*Math.PI*2)):0;
  line(142,102,157,98+ladle,wood);ellipse(159,98+ladle,3,1,ink);rect(149,102,18,4,ink);
  if(p.cue==='supper'&&ladle<=0)ellipse(159,97+ladle,2,1,snow);
  rect(95,106,100,2,ink);rect(90,112,110,4,ink);rect(85,116,115,4,snow);
  poly([[75,74],[98,55],[181,55],[209,74]],ink);
  for(let i=0;i<18;i++)line(98+5*i,55,76+8*i,73,blue);
  poly([[76,72],[98,53],[184,53],[207,71],[196,70],[190,72],[173,69],[145,71],[134,69],[109,70],[94,68]],snow);
  rect(73,74,127,3,ink);rect(78,75,116,1,warm);rect(100,75,1,42,ink);rect(179,75,1,42,ink);
  for(const x of [91,188])lamp(x,86,7);
  // Snow banks mask the foundations, picking up light from the shop.
  for(let x=0;x<200;x++){
    const crest=115+3*Math.sin(x*.07)+2*Math.sin(x*.13);
    const edge=116+Math.floor(5*Math.sin(x*.028)**2);
    const col=x>93?mixSnow(x):snow;
    rect(x,crest,1,Math.max(1,edge-crest),col);
    dot(x,edge,blue);
  }
  function mixSnow(x){return p.mix(snow,'#ffcb8f',.23+.20*Math.sin(x*.37));}
  sum(94,()=>{const x=rand()*200,y=40+rand()*78;ellipse(x,y,rand()*1.2,1,snow);});
  // A place at the counter.
  shimmer(359,423,wood,ink,90);
  ellipse(69,379,65,24,ink);ellipse(69,372,64,24,snow);ellipse(69,372,62,22,blue);
  ellipse(69,372,57,19,light);
  for(let i=0;i<10;i++){
    const a=pi*i/5,x=69+40*Math.sin(a),y=368+Math.cos(a)*13;
    dumpling(x,y);
  }
  dumpling(57,365);dumpling(80,367);
  function dumpling(x,y){
    ellipse(x,y,12,6,'#b07753');ellipse(x,y-2,11,6,'#ffd692');ellipse(x,y-4,9,5,'#fff0bf');
    for(let j=-3;j<4;j++)line(x+j*2-1,y-10+j*j*.53,x+j*2+1,y-6+j*j*.37,'#fffbdf');
  }
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)line(94+j,389+i*5,198+j,360+i*9,j===2?ink:wood);
  ellipse(168,351,22,10,ink);ellipse(168,348,21,9,snow);ellipse(168,348,17,7,'#962f27');ellipse(168,348,14,6,'#58253c');
  for(let i=0;i<9;i++)dot(161+rand()*15,346+rand()*5,warm);
  require('./tradFlow').expose(p,dark,paper,'solstice');
};
