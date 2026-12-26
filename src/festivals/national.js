'use strict';

module.exports=(p,dark)=>{
  const {sky,rect,line,dot,ellipse,glow,poly,mix,C,R,cream,sun,stars,burst,leaves}=require('./civicInk')(p,dark);
  const ink=C('#632235','#38192f'),shade=C('#a62a30','#731d33'),red=C('#db3e24','#c32a20');
  const outline=C('#723525','#65222b'),eaves=C('#3a4b52','#27304a'),jade=C('#3e8a88','#246672');
  const gold=C('#ffb327','#ffa525'),white=C('#fffbe4','#f6b894');
  sky([[0,C('#fff1cc','#401834')],[47,C('#ffa690','#542052')],[99,C('#fff0a8','#ed5b40')],[124,C('#ffaf74','#842441')],[167,C('#ffefe2','#401927')],[276,C('#fff5ed','#321a2a')],[385,C('#ffc599','#a13235')],[424,C('#dc4041','#5d1932')]]);
  require('./civicFlow')(p,dark,'national');
  stars(74);burst(47,61,19,gold);burst(152,59,17,C('#ffffd6','#ff8640'));burst(177,81,10,gold);
  for(let x=0;x<200;x+=11)leaves(x,103,12,12,dark?['#382536','#473348','#87423e']:['#796046','#a67a40','#db9d49']);
  function flag(x,y,w){
    line(x,y-2,x,y+w*1.1,white);dot(x,y-2,sun);
    if(w>=12&&p.cue==='flag'){
      for(let i=1;i<=w;i++){
        const wave=Math.sin(p.time*2*Math.PI-i*.32);
        const offset=i<w*.52?0:Math.round((i/w-.5)*4*wave);
        rect(x+i,y+offset,1,Math.round(w*2/3),mix('#d7181c','#ff3429',(wave+1)/2));
      }
    }else rect(x+1,y,w,Math.round(w*2/3),'#ec211f');
    if(w<12){dot(x+2,y+1,'#fff039');return;}
    // golden stars on a scarlet 3:2 field
    const X=x+1+w/6,Y=y+w/6;
    rect(X-2,Y-1,5,1,'#ffe750');rect(X,Y-2,1,3,'#ffe750');dot(X-1,Y+1,'#ffe750');dot(X+1,Y+1,'#ffe750');
    for(const [u,v] of [[10,2],[12,4],[12,7],[10,9]])dot(x+1+w*u/30,y+w*v/30,'#ffe750');
  }
  flag(99,45,18);
  // Double hipped roof. Upturned ends silhouette against the fireworks.
  function roof(y,w){
    rect(101-w,y,2*w-1,4,eaves);
    for(let x=102-w;x<100+w;x+=4){rect(x,y,1,4,gold);rect(x+1,y+1,2,2,jade);}
    for(let i=-w-3;i<=w+3;i++){
      const d=Math.abs(i),side=Math.max(0,d-w+17);
      const a=y-12+Math.min(8,Math.round(side*.64)),b=y-1-Math.round(4*Math.max(0,(side-14)/6)**2);
      rect(100+i,a,1,b-a+1,i%3?gold:'#ffcd58');
      dot(100+i,a,outline);dot(100+i,a+1,cream);dot(100+i,b,outline);
    }
    for(let d of [-1,1]){
      rect(100+d*(w-17)-2,y-15,4,3,outline);rect(100+d*(w-17)-2,y-15,4,1,sun);
    }
  }
  rect(51,71,99,31,ink);
  for(let x=53;x<148;x+=5){
    rect(x,72,4,30,red);rect(x+1,74,2,27,gold);
  }
  roof(71,53);roof(88,65);
  for(let i=-5;i<=5;i++){
    const x=99+i*10;
    rect(x,91,3,10,red);rect(x,91,1,9,gold);
    if(i<5){ellipse(x+6,94,2,2,red);dot(x+6,97,sun);}
  }
  for(let i=0;i<4;i++)flag(1+i*10,90,8);
  for(let i=0;i<4;i++)flag(161+i*10,90,8);
  rect(0,102,200,22,shade);rect(1,105,198,17,red);
  rect(0,99,200,3,white);rect(0,103,200,2,ink);
  for(let x=1;x<200;x+=4)rect(x,97,1,3,white);
  for(let d=-2;d<=2;d++){
    const x=100+d*21,y=d?117:115;
    ellipse(x,y,6,6,shade);ellipse(x,y,4,5,ink);rect(x-4,y,9,124-y,ink);rect(x-2,y+1,4,7,gold);
  }
  rect(95,98,11,12,ink);rect(96,99,9,10,gold);ellipse(100,103,2,3,'#f8a976');rect(98,100,4,1,ink);rect(97,106,7,3,eaves);
  for(const x of [48,117]){
    rect(x,105,36,4,shade);
    for(let i=0;i<9;i++)rect(x+1+i*4,106,2,2,cream);
  }
  rect(0,124,200,2,white);
  for(let i=0;i<80;i++)rect(R(200),127+R(13),R(5)+1,1,white);
  for(const x of [15,183]){
    rect(x-3,73,7,62,white);rect(x+2,73,2,62,'#db9474');
    rect(x-5,70,11,3,white);ellipse(x,68,3,3,cream);
    for(let i=0;i<8;i++)line(x-3,80+6*i,x+3,77+6*i,'#e7ac85');
    rect(x-10,77,20,3,white);ellipse(x-9,76,3,3,white);ellipse(x+9,76,3,3,white);
    rect(x-6,129,13,6,white);rect(x-9,134,19,3,white);
  }
  // The peony beds follow the outer edges of the square.
  for(const dir of [-1,1]){
    for(let j=0;j<16;j++){
      const y=229+9*j,x=100+dir*(101-.18*j*j);
      leaves(x,y,9+j*.39,10,['#4c3d34','#53603c','#9a9139'].map(c=>mix(c,p.pixels[y][Math.min(199,Math.max(0,Math.round(x)))],.37)));
      const r=2+R(3);
      ellipse(x,y,r,r,red);ellipse(x-1,y-1,r*.67,r*.67,'#e8675c');dot(x,y,sun);
    }
  }
  for(let x=0;x<200;x+=10){
    const y=354+Math.sin(x/23)*6;
    leaves(x,y+14,14,19,['#4c3d34','#53603c','#9a9139']);
    leaves(x,408,17,30,['#282638','#423d38','#79793e']);
  }
  for(let i=0;i<64;i++){
    const x=R(200),y=346+R(78),r=4+R(7);
    ellipse(x,y,r,r*.86,shade);
    for(let j=0;j<14;j++){
      const u=x+r*.68*Math.cos(j*2.4),v=y+r*.56*Math.sin(j*2.4);
      ellipse(u,v,r*.39,r*.39,j%2?red:'#e4404a');rect(u-1,v-r*.32,3,1,'#ff8490');
    }
    ellipse(x,y,r*.5,r*.49,'#ad132c');ellipse(x,y,2,2,sun);dot(x,y,cream);
  }
};
