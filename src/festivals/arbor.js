'use strict';

module.exports=(p,dark)=>{
  const {sky,rect,line,dot,ellipse,glow,poly,mix,C,R,cream,sun,stars,cloud,leaves}=require('./civicInk')(p,dark);
  const soil=C('#875338','#503638'),edge=C('#50333a','#241e2d'),loam=C('#c7854c','#946043');
  const leaf=dark?['#0d3644','#145346','#428458','#8bcf67']:['#196050','#308b48','#78bc43','#d5e560'];
  const gold=C('#ffb51c','#ec7a25'),metal=C('#29656b','#203544'),shine=C('#ecffed','#f6e6bd');
  sky([[0,C('#ebffd9','#153642')],[45,C('#80ded9','#154360')],[106,C('#fbffbc','#548482')],[137,C('#edffdc','#213d39')],[262,C('#f7ffe6','#183533')],[364,C('#a9db7f','#285244')],[424,C('#42895a','#193a39')]]);
  require('./civicFlow')(p,dark,'arbor');
  if(dark)stars(113);
  glow(129,85,79,64,cream,.89);
  for(let i=0;i<7;i++)cloud(i*35-22,60+R(29),31+R(26),C(cream,'#599f9a'),C('#cdf0cf','#438380'));
  for(let j=0;j<3;j++)for(let x=-20;x<224;x+=34){
    const y=111+j*9,Rx=24+R(14),Ry=7+R(11);
    ellipse(x,y,Rx,Ry,mix(leaf[2-j],C('#ffffdd','#90b0a6'),.68-j*.22));
  }
  // Spade, a cutaway of the earth and the new tree with luminous veins.
  line(40,68,73,117,edge);line(41,67,74,117,edge);
  for(let i=0;i<3;i++)line(41+i,68,74+i,117,i===1?sun:loam);
  poly([[56,105],[64,112],[68,109],[66,99],[78,94],[90,118],[81,129],[68,126]],metal);
  poly([[56,105],[68,112],[67,99],[78,94],[90,118],[81,128],[71,126]],C('#98c8b8','#729192'));
  poly([[68,110],[78,94],[90,118],[81,129]],metal);line(69,109,80,124,shine);
  for(let i=0;i<4;i++){
    line(26+i,61,40+i,70,metal);line(46+i,50,40+i,70,metal);
    line(25,60+i,45,48+i,i===1?shine:gold);
  }
  function blade(x,y,d,w,h){
    // The stem stays rooted while the blade tips flex after a raindrop.
    const wind=p.cue==='sprout'&&y<110?Math.sin(p.time*2*Math.PI+y*.09)+.45*Math.cos(p.time*4*Math.PI+y*.12):0;
    const f=(a,b)=>[x+d*w*a+wind*a*a,y-h*b+wind*b*b*2.7*d];
    poly([f(0,0),f(.07,.5),f(.4,.86),f(1,1),f(.88,.36),f(.48,.04)],leaf[1]);
    poly([f(0,0),f(.07,.5),f(.4,.86),f(1,1),f(.53,.5)],leaf[2]);
    line(x,y,...f(1,1),leaf[3]);line(...f(.4,.4),...f(.36,.7),leaf[3]);
    line(...f(.6,.6),...f(.83,.51),leaf[3]);line(...f(.4,.86),...f(1,1),leaf[3]);
    dot(...f(.52,.87),shine);
  }
  for(let i=0;i<4;i++){
    const c=i===1?leaf[3]:leaf[0];
    line(114+i,117,118+i,93,c);line(118+i,93,108+i,69,c);line(108+i,69,116+i,56,c);
  }
  blade(109,69,-1,27,19);blade(111,65,1,20,24);blade(117,87,1,36,27);blade(119,98,-1,36,22);
  blade(119,104,1,27,15);
  for(const [x,y] of [[87,72],[148,92],[93,99],[169,72],[66,64]]){
    const drop=p.cue==='sprout'?(p.time+x*.13)%1:0;
    const v=y+Math.round(14*drop**3);
    ellipse(x,v,2*(1-drop**6),3*(1-drop**6),C('#50b6d9','#72e2dc'));dot(x-1,v-1,cream);
  }
  ellipse(114,126,59,11,soil);
  for(let i=0;i<180;i++){
    const x=58+R(112),y=116+R(19);
    if(Math.hypot((x-114)/57,(y-126)/11)<1)rect(x,y,2+R(5),1+R(2),[edge,loam,soil][R(3)]);
  }
  for(const x of [7,18,27,33,161,167,174,186,193])blade(x,132,R(2)?-1:1,6+R(7),10+R(11));
  for(const [x,y] of [[11,115],[27,102],[39,120],[162,112],[189,101],[178,118]]){
    line(x,y,x-3,y+12,leaf[1]);
    for(let i=0;i<5;i++)ellipse(x+3*Math.sin(i*1.26),y+3*Math.cos(i*1.26),2,2,cream);
    ellipse(x,y,2,2,gold);
  }
  // Rain boots left on the garden path.
  // Grass and reeds grow around the earth, leaving the path open.
  for(let i=0;i<153;i++){
    const x=49+R(126),y=133+R(18);
    if(Math.hypot((x-114)/59,(y-125)/12)>1.4)continue;
    rect(x,y,1+R(5),1,mix(p.pixels[y][x],i%2?loam:soil,.61));
  }
  for(const [x,y,w] of [[-9,190,23],[194,243,17],[10,290,26],[1,330,28],[194,362,23],[167,388,27],[136,418,32],[6,409,18]]){
    leaves(x,y,w,15,leaf);
    for(let j=0;j<3;j++)blade(x+R(w),y+R(8),R(2)?-1:1,8+R(9),10+R(w));
  }
  for(const [x,y] of [[37,340],[17,349]]){
    ellipse(x+22,y+51,30,4,edge);rect(x,y,22,47,edge);rect(x+1,y+2,20,44,gold);
    rect(x+2,y+4,5,34,sun);ellipse(x+20,y+41,20,9,edge);ellipse(x+20,y+40,19,8,gold);
    rect(x+23,y+34,8,2,cream);rect(x,y+45,41,5,edge);rect(x-1,y,24,4,metal);
    rect(x+1,y+6,20,2,'#ee633c');rect(x+3,y+12,1,14,cream);
    for(let i=1;i<10;i++)rect(x+i*4,y+49,2,2,loam);
  }
  for(let i=0;i<21;i++){
    const x=129+R(71),y=424-(x-115)*.66-R(19);
    line(x,y,x-5,y-10,leaf[2]);ellipse(x-5,y-11,2,2,cream);dot(x-5,y-11,sun);
  }
};
