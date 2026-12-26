'use strict';
// A porcelain bowl, a star anise and a ring of winter provisions.
module.exports=function laba(p,dark){
  const {line,dot,ellipse,poly,rect,rand,mix,glow}=p;
  const {pick,sum,seed,arc,pi,tau,cos,sin,flower,branch}=require('./tradInk')(p,dark);
  const paper=pick('#f9efdb','#382633'),wood=pick('#d79d65','#6e4343'),ink=pick('#6b3933','#382032');
  const blue=pick('#33617c','#2c476c'),milk=pick('#fff9df','#c1d6d6'),cream='#ffe497',date='#b64329';
  p.sky([[0,paper],[41,wood]]);
  require('./tradFlow')(p,dark,'laba');
  const beans=[['#f8a832','#ffed71'],['#752435','#da5d32'],['#768946','#d6c865'],['#301e32','#845e79'],['#ecb77c','#fff3c8']];
  function tray(x,y,w,n){
    const h=w*.61;
    ellipse(x,y+4,w,h,ink);ellipse(x,y,w,h,'#a44924');ellipse(x,y-1,w-2,h-2,cream);ellipse(x,y-1,w-4,h-3,wood);
    sum(49,()=>{
      const a=tau*rand(),r=Math.sqrt(rand())*.83;
      seed(x+w*r*cos(a),y-4+h*r*sin(a),2+rand()*2,ink,...beans[n]);
    });
  }
  tray(10,74,33,0);tray(51,51,22,2);tray(175,66,28,1);tray(196,111,32,3);tray(37,119,23,4);
  for(let i=0;i<17;i++)seed(18+rand()*157,66+rand()*61,2,ink,...beans[i%5]);
  // Floral porcelain foot and blue meander pattern.
  ellipse(103,119,48,15,ink);ellipse(101,121,28,9,blue);ellipse(101,119,27,9,milk);
  ellipse(101,93,46,30,blue);ellipse(101,93,45,28,milk);
  arc(101,92,44,26,0,pi,blue);arc(101,91,44,26,0,pi,blue);
  for(let i=1;i<12;i++){
    const a=i*pi/12;
    flower(101+44*cos(a),92+21*sin(a),3,blue,blue,milk,5);
  }
  ellipse(101,90,47,19,milk);ellipse(101,90,46,18,blue);ellipse(101,90,44,17,milk);
  ellipse(101,91,41,15,'#832f2c');ellipse(101,93,39,12,'#b35438');
  for(let i=0;i<183;i++){
    const a=tau*rand(),r=rand()**.49;
    const x=101+37*r*cos(a),y=92+12*r*sin(a);
    ellipse(x,y,rand()*1.6+1,1,beans[i%5][i%2]);
  }
  for(const [x,y] of [[78,90],[114,97],[103,82],[92,99]])seed(x,y,4,ink,date,'#ff9a55');
  for(let i=0;i<6;i++)line(118+i,89,171+i,47,i<2?blue:milk);
  ellipse(120,88,11,6,blue);ellipse(120,87,10,5,milk);ellipse(119,88,8,3,wood);
  if(p.cue==='porridge'){
    for(let i=0;i<4;i++){
      const t=(p.time+i*.25)%1,u=117+Math.round(3*sin(i*4));
      const y=88-Math.round(5*sin(t*Math.PI));
      ellipse(u,y,2,1,beans[i][0]);dot(u,y-1,cream);
    }
    for(let j=0;j<4;j++){
      const t=(p.time+j*.25)%1;
      const x=90+sin(11*t)*4-j*2,y=86-32*t;
      glow(x,y,3+t*5,5,cream,sin(t*Math.PI)*.55);
      if(t>.1&&t<.85)line(x,y,x+sin(11*t),y-2,cream);
    }
  }
  branch(-4,93,1,1.3,ink,date,'#ffe381');
  // Cinnamon bark, orange peel, berries, anise.
  tray(25,379,51,1);tray(119,415,47,4);
  for(const x of [76,98,157,180]){
    const y=346+rand()*32;
    seed(x,y,11,ink,date,'#ed7541');
    line(x-5,y+3,x+3,y+1,ink);
    flower(x-7,y-10,6,ink,wood,cream,8);
  }
  for(let i=0;i<55;i++)seed(52+rand()*152,362+rand()*62,rand()*3+1,ink,...beans[i%5]);
  for(let i=0;i<3;i++){
    const x=119+i*11,y=356-i*3;
    for(let k=0;k<11;k++)line(x+k,y,164+k+i*10,y+55,k%4===0?ink:date);
    ellipse(x+5,y,5,3,cream);ellipse(x+5,y,4,2,ink);
  }
  branch(0,411,1,1.5,ink,date,'#ffa740');
  require('./tradFlow').expose(p,dark,paper,'laba');
};
