'use strict';
// A Jiangnan river. The opening beneath the bridge and the reflection are
// two different stone arches, broken by the falling rain.
module.exports=function qingming(p,dark){
  const {line,dot,ellipse,rect,poly,rand,mix}=p;
  const {pick,sum,birds,arc,path,pi,ridge,cloud,spray,shimmer}=require('./tradInk')(p,dark);
  const paper=pick('#ebf4eb','#20353d'),water=pick('#83c6bc','#2c676e'),ink=pick('#234f4e','#142d3b');
  const mist=pick('#cde3d9','#699199'),stone=pick('#62827a','#34505b'),white=pick('#fffcdf','#bed1c5');
  p.sky([[0,paper],[52,pick('#a3ced1','#3d6477')],[91,pick('#dce9db','#81a39e')],[101,water]]);
  require('./tradFlow')(p,dark,'qingming');
  p.glow(127,68,45,28,'#fff6da',.36);ellipse(129,65,9,9,pick('#fffae3','#c8d3cc'));
  ridge([[0,78],[31,58],[51,74],[70,67],[95,80],[123,76],[160,55],[195,72],[200,65]],96,pick('#8db3ac','#4d7b80'),mist);
  cloud(112,79,76,5,mist,white);
  ridge([[0,68],[21,75],[48,69],[90,86],[114,87],[137,81],[169,74],[179,63],[200,55]],99,pick('#6b9e93','#396470'),null,2);
  for(let i=0;i<23;i++) {
    const x=i*10,y=83+rand()*7;
    rect(x,y,11,99-y,mix(mist,white,rand()));
    poly([[x-2,y],[x+3,y-5],[x+9,y-4],[x+12,y+1]],ink);
    rect(x+2,y+2,3,4,stone);rect(x+7,y+3,2,3,dark?'#ebae6a':stone);
  }
  birds(76,59,ink,4);
  for(const x of [0,15,28,195,178,163])spray(x,85,16,10,ink,pick('#54836c','#315b54'),pick('#91b576','#6d9674'));
  shimmer(99,143,pick('#bce1ce','#5b9798'),mist,70);
  for(let x=25;x<=184;x++){
    const r=(x-111)/46,top=95-18*Math.max(0,1-((x-110)/78)**2);
    const bottom=100-16*Math.sqrt(Math.max(0,1-r*r));
    rect(x,top,1,bottom-top+1,stone);
    if(rand()<.7)dot(x,bottom-3,mist);
    if(x%5)rect(x,top+2,1,2,mix(ink,stone,.54));
    dot(x,top,white);dot(x,top-3,ink);
    if(x%6===0)rect(x,top-4,1,5,ink);
    if(rand()<.6)rect(x,103+(100-bottom),1,rand()*3,stone);
  }
  arc(111,100,47,17,pi,2*pi,ink);arc(111,100,48,18,pi,2*pi,white);
  // The sole vermilion umbrella.
  if(p.cue==='crossing'){
    // Disappear behind the willows at either bank before the loop wraps.
    const x=Math.round(p.time*226)-13,pace=Math.sin(p.time*24*Math.PI);
    const foot=Math.round(95-18*Math.max(0,1-((x-110)/78)**2));
    const y=foot-9-Math.round(Math.abs(pace));
    line(x,foot-4,x+2*pace,foot-1,ink);line(x+1,foot-4,x-2*pace,foot-1,ink);
    rect(x-1,y+2,3,5,'#4a4342');rect(x,y-3,1,8,ink);
    poly([[x-9,y],[x-5,y-3],[x-1,y-4],[x+3,y-3],[x+8,y]],'#b0453c');
    rect(x-6,y-1,9,1,'#e2764a');dot(x-1,y-5,ink);
    if(pace>0)dot(x-9,y+1+pace*3,white);
  }else{
    rect(106,70,3,6,'#4a4342');rect(107,65,1,8,ink);
    poly([[98,68],[102,65],[106,64],[110,65],[115,68]],'#b0453c');rect(101,67,9,1,'#e2764a');
  }
  path([[30,111],[40,114],[65,114],[72,110]],ink);rect(38,112,29,2,ink);
  ellipse(52,109,10,4,stone);rect(43,109,20,3,ink);line(42,104,34,115,ink);
  // A pair of bowed limbs continue up behind the toolbar. Each tendril
  // starts at its own twig, with a lighter row of new leaves in the rain.
  const sky=p.pixels.slice(0,62).map(row=>row.slice());
  const bark=pick('#476753','#203e47'),bud=pick('#acc955','#85ae74');
  const leaf=pick('#659d58','#387165'),shade=pick('#37755a','#214e50');
  poly([[0,101],[10,91],[17,67],[25,54],[46,44],[60,43],[47,41],[19,51],[6,61],[0,72]],ink);
  path([[9,65],[16,50],[28,37],[43,34],[52,35]],bark);
  path([[27,53],[34,45],[50,38],[66,39],[72,36]],ink);
  function willow(right,w,h){
    const at=x=>right?199-x:x;
    const branch=i=>Math.round((right?18:15)+i*(right?.57:.39)+4*Math.sin(i*.11));
    for(let i=0;i<w;i++){
      const y=branch(i),x=at(i);
      rect(x,y,1,i<w*.33?3:i<w*.7?2:1,bark);
      if(i%9===0)line(x,y,at(i+7),y-5,shade);
    }
    // Keep the generator's stream independent of the added canopy detail.
    sum(w,i=>{
      const k=rand()*h, y=branch(i),x=at(i);
      const bend=j=>x+Math.sin((j-y)*.12+i)*1.45-(j-y)*.065+
        (p.cue==='crossing'?Math.max(0,j-46)*.096*Math.sin(p.time*4*pi+.06*i-.12*j):0);
      const tail=44+Math.floor(5*Math.sin(i*.39)+3*Math.cos(i*1.18));
      if(i%6!==3)for(let j=y;j<tail;j++){
        const a=bend(j);
        if(i%3||j<y+8)dot(a,j,shade);
        if((i+j*3)%7<3)rect(a+(j%2?-1:0),j,1,3,(i+j)%5===0?bud:leaf);
      }
      for(let j=0;j<k;j++){
        if(j%2===0||rand()<.64)rect(bend(tail+j),tail+j,1+rand(),2,rand()<.25?bud:leaf);
      }
    });
    for(let i=w;i<w+9;i++)dot(at(i),branch(w-1)-Math.round((i-w)*.32),shade);
  }
  willow(false,57,38);willow(true,31,28);
  for(let y=0;y<sky.length;y++){
    const f=Math.max(0,Math.min(1,(y-13)/49)),veil=f*f*(3-2*f);
    for(let x=0;x<200;x++)if(sky[y][x]!==p.pixels[y][x])
      dot(x,y,mix(sky[y][x],p.pixels[y][x],veil));
  }
  for(let i=0;i<12;i++){
    const x=rand()*200,y=342+rand()*70,w=3+rand()*10;
    arc(x,y,w,w*.23,.4,5.2,white);arc(x,y,w+3,w*.34,0,pi,mist);
  }
  for(let i=0;i<25;i++){
    const x=rand()*207,y=371+rand()*55;
    ellipse(x,y,12,4,ink);ellipse(x,y-1,11,3,pick('#509362','#367365'));
    line(x-5,y+1,x+1,y-1,pick('#acd57d','#75ad87'));
  }
  for(let i=0;i<17;i++){
    const x=i<10?rand()*36:168+32*rand(),y=340+rand()*55;
    line(x,y,x+10,424,ink);line(x+1,y+14,x-10,y,stone);rect(x-1,y,2,11,pick('#ab7240','#ae8157'));
  }
  require('./tradFlow').expose(p,dark,paper,'qingming');
};
