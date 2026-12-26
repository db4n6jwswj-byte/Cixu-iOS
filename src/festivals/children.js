'use strict';

module.exports=(p,dark)=>{
  const {sky,rect,line,dot,ellipse,glow,poly,mix,C,R,cream,sun,stars,cloud,pennants,leaves}=require('./civicInk')(p,dark);
  const ink=C('#5b487f','#352755'),rose='#ef4e73',mint='#48dbc3',yellow='#ffbc35',white='#fff8de';
  const stripe=[rose,yellow,mint,'#8c87ed'];
  sky([[0,C('#fff1dc','#262353')],[49,C('#83e2ff','#345c9f')],[113,C('#ffe0cd','#df70a0')],[139,C('#ffd9e4','#6b478f')],[186,C('#fff3ef','#352442')],[270,C('#fff8ef','#2a254b')],[357,C('#ffc3b4','#743e7e')],[424,C('#ff84b0','#442657')]]);
  require('./civicFlow')(p,dark,'children');
  if(dark)stars(120,37,79);
  for(const [x,y,w] of [[4,73,33],[62,84,47],[115,65,44],[173,79,48],[3,105,51],[97,100,46]]){
    cloud(x,y,w,C(white,'#cc86bb'),C('#ffd9dd','#805aa6'));
  }
  const shrubs=dark?['#49408a','#5d5aaa','#6483bb']:['#669ec6','#72c9cf','#b4e5cd'];
  for(let x=0;x<200;x+=14)leaves(x,120,15,8+R(11),shrubs);
  function tent(x,y,w){
    line(x,y-w-10,x,y,ink);
    poly([[x+1,y-w-10],[x+10,y-w-7],[x+1,y-w-5]],rose);
    rect(x-w+4,y-w*.5,w*2-7,w*.5,ink);
    for(let i=0;i<8;i++){
      const a=x-w+i*w/4,c=i%2?rose:white;
      poly([[x,y-w],[a,y-w*.44],[a+w/4,y-w*.44]],c);
      if(i<3||i>4)rect(a+2,y-w*.44,w/4,w*.44,i%2?'#cc3f73':'#ebc9b9');
      ellipse(a+w/8,y-w*.44,w/8,3,c);dot(a+w/8,y-w*.44+1,sun);
    }
    rect(x-w,y-w*.44-1,2*w,1,ink);
  }
  tent(153,130,36);tent(10,132,23);
  const x=76,y=83;
  // One quarter-turn returns to the same four car colours. The suspension
  // points rotate with the spokes while the little cabins hang upright.
  const angle=p.cue==='wheel'?p.time*Math.PI/2:0;
  function ring(r,c){
    let a=x+r,b=y;
    for(let i=1;i<=64;i++){
      const u=x+r*Math.cos(i*Math.PI/32),v=y+r*Math.sin(i*Math.PI/32);
      line(a,b,u,v,c);a=u;b=v;
    }
  }
  ring(32,ink);ring(31,white);ring(26,ink);ring(25,yellow);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8+angle;
    line(x,y,x+31*Math.cos(a),y+31*Math.sin(a),i%2?white:ink);
  }
  for(const d of [-1,1]){
    poly([[x,y],[x+17*d,127],[x+23*d,127]],ink);
    line(x,y,x+19*d,126,white);
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8+angle,u=x+32*Math.cos(a),v=y+32*Math.sin(a),c=stripe[i%4];
    rect(u-3,v-3,7,8,ink);rect(u-4,v-2,9,6,ink);rect(u-3,v-2,7,6,c);
    rect(u-2,v-1,5,3,'#fff6ab');dot(u,v+3,white);glow(u,v,7,7,sun,dark?.45:.14);
  }
  ellipse(x,y,8,8,ink);ellipse(x,y,7,7,rose);ellipse(x,y,4,4,yellow);
  rect(x-1,y-4,2,9,white);rect(x-4,y-1,9,2,white);
  rect(48,124,58,7,ink);rect(45,123,64,2,yellow);
  for(let i=0;i<200;i+=4)dot(i,134+R(4),stripe[R(4)]);
  pennants(-5,32,68,20,8,stripe);pennants(114,39,106,19,11,stripe);
  // A second ride below the word: undulating rails with separate sleepers.
  for(let i=0;i<200;i++){
    const y=359+Math.round(14*Math.sin((i+17)/22));
    if(!(i%9)){rect(i,y,2,79,ink);line(i,y+3,i+16,y+38,ink);}
    if(!(i%4))rect(i,y,1,6,ink);
    dot(i,y,rose);dot(i,y+1,white);dot(i,y+5,ink);
  }
  for(let i=0;i<4;i++){
    const u=p.cue==='coaster'?-42+252*p.time+i*10:96+i*10,y=359+Math.round(14*Math.sin((u+17)/22));
    ellipse(u,y-9,3,3,ink);rect(u-5,y-7,10,6,ink);rect(u-4,y-6,8,4,stripe[i]);dot(u,y-5,white);
  }
  for(let u=0;u<200;u+=16)leaves(u,397,16,13,shrubs);
  for(const [u,v,c] of [[17,352,yellow],[5,373,mint],[34,377,rose],[180,370,rose],[196,349,mint],[170,401,yellow],[58,410,mint],[118,419,rose]]){
    line(u,v,u<80?46:167,423,ink);
    ellipse(u,v,10,13,ink);ellipse(u,v-1,9,12,c);ellipse(u-3,v-5,3,4,mix(c,white,.4));rect(u-4,v-7,1,3,white);
    rect(u-1,v+13,3,2,c);
  }
};
